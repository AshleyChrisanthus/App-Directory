import type { BookmarkEntry, BookmarkHealth } from '../../types';
import { state } from '../../core/state';
import { getLatestStoredEntries, saveEntry, saveEntriesBatch } from '../../core/storage';
import { DomainCircuitBreaker } from '../../core/queue';
import { getDomain, escapeHtml, renderIconButtonHtml, showToast, timeAgo, sanitizeHttpUrl } from '../../utils/dom';
import { modalDialogController } from '../../utils/dialog';
import { announceThrottled } from '../../utils/announcer';

let isHealthScanning = false;
let healthAbortRequested = false;
let healthFilter = 'all'; // 'all', 'broken', 'healthy', 'untested'
let healthSearchQuery = '';
let currentlyCheckingIds = new Set<string>();

export async function checkUrlHealth(url?: string | null): Promise<BookmarkHealth> {
  if (!url) {
    return {
      status: 'broken',
      error: 'Empty URL',
      code: null,
      lastChecked: new Date().toISOString()
    };
  }

  let targetUrl = url.trim();
  if (!targetUrl.startsWith('http://') && !targetUrl.startsWith('https://')) {
    targetUrl = 'https://' + targetUrl;
  }

  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 6000);

  try {
    await fetch(targetUrl, {
      method: 'GET',
      mode: 'no-cors',
      signal: controller.signal,
      cache: 'no-cache'
    });
    clearTimeout(timeoutId);
    return {
      status: 'healthy',
      code: 200,
      error: null,
      lastChecked: new Date().toISOString()
    };
  } catch (err: any) {
    clearTimeout(timeoutId);

    try {
      const domain = getDomain(targetUrl);
      if (domain) {
        const imgAlive = await new Promise<boolean>(resolve => {
          const img = new Image();
          const timer = setTimeout(() => resolve(false), 2500);
          img.onload = () => {
            clearTimeout(timer);
            resolve(true);
          };
          img.onerror = () => {
            clearTimeout(timer);
            resolve(false);
          };
          img.src = `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
            targetUrl
          )}&size=32`;
        });
        if (imgAlive) {
          return {
            status: 'healthy',
            code: 200,
            error: null,
            lastChecked: new Date().toISOString()
          };
        }
      }
    } catch {}

    const isAborted = err.name === 'AbortError';
    return {
      status: 'broken',
      code: isAborted ? 408 : 0,
      error: isAborted ? 'Connection timed out (6s)' : 'DNS error or host unreachable',
      lastChecked: new Date().toISOString()
    };
  }
}

let savedHealthEditCallback: ((id: string) => void) | null = null;
let savedHealthDeleteCallback: ((id: string) => void) | null = null;
let savedHealthUpdateCallback: (() => void) | null = null;

type HealthStatusKey = 'healthy' | 'broken' | 'untested';

const healthRowMap = new Map<string, HTMLDivElement>();
const boundHealthLists = new WeakSet<HTMLElement>();
let healthSummaryCounts = { total: 0, healthy: 0, broken: 0, untested: 0 };

function getHealthStatusKey(entry: BookmarkEntry): HealthStatusKey {
  if (entry.health?.status === 'healthy') return 'healthy';
  if (entry.health?.status === 'broken') return 'broken';
  return 'untested';
}

function buildHealthStatusBadgeHtml(entry: BookmarkEntry, isChecking: boolean): string {
  if (isChecking) {
    return '<span class="health-status-badge checking">⚡ Testing…</span>';
  }
  if (entry.health?.status === 'healthy') {
    return `<span class="health-status-badge healthy" title="Tested ${
      entry.health?.lastChecked ? timeAgo(entry.health.lastChecked) : ''
    }">🟢 Healthy</span>`;
  }
  if (entry.health?.status === 'broken') {
    return `<span class="health-status-badge broken" title="${escapeHtml(
      entry.health?.error || 'Dead link'
    )}">⚠️ ${escapeHtml(entry.health?.error || 'Broken')}</span>`;
  }
  return '<span class="health-status-badge untested">⚪ Untested</span>';
}

function writeHealthSummaryNodes(): void {
  const healthStatTotal = document.getElementById('healthStatTotal');
  const healthStatHealthy = document.getElementById('healthStatHealthy');
  const healthStatBroken = document.getElementById('healthStatBroken');
  const healthStatUntested = document.getElementById('healthStatUntested');

  if (healthStatTotal) healthStatTotal.textContent = String(healthSummaryCounts.total);
  if (healthStatHealthy) healthStatHealthy.textContent = String(healthSummaryCounts.healthy);
  if (healthStatBroken) healthStatBroken.textContent = String(healthSummaryCounts.broken);
  if (healthStatUntested) healthStatUntested.textContent = String(healthSummaryCounts.untested);
}

function adjustHealthSummaryCount(prevStatus: HealthStatusKey, nextStatus: HealthStatusKey): void {
  if (prevStatus === nextStatus) return;
  healthSummaryCounts[prevStatus] = Math.max(0, healthSummaryCounts[prevStatus] - 1);
  healthSummaryCounts[nextStatus] = healthSummaryCounts[nextStatus] + 1;

  const statIdMap: Record<HealthStatusKey, string> = {
    healthy: 'healthStatHealthy',
    broken: 'healthStatBroken',
    untested: 'healthStatUntested'
  };
  const prevEl = document.getElementById(statIdMap[prevStatus]);
  const nextEl = document.getElementById(statIdMap[nextStatus]);
  if (prevEl) prevEl.textContent = String(healthSummaryCounts[prevStatus]);
  if (nextEl) nextEl.textContent = String(healthSummaryCounts[nextStatus]);
}

function entryMatchesHealthFilters(entry: BookmarkEntry): boolean {
  const statusKey = getHealthStatusKey(entry);
  if (healthFilter !== 'all' && statusKey !== healthFilter) return false;
  if (healthSearchQuery) {
    const q = healthSearchQuery.toLowerCase();
    return (
      (entry.name || '').toLowerCase().includes(q) ||
      (entry.url || '').toLowerCase().includes(q)
    );
  }
  return true;
}

function createHealthRowElement(entry: BookmarkEntry): HTMLDivElement {
  const row = document.createElement('div');
  const isChecking = currentlyCheckingIds.has(entry.id);
  const isBroken = !isChecking && entry.health?.status === 'broken';

  row.className = `health-item-row ${isBroken ? 'is-broken' : ''}`;
  row.dataset.entryId = entry.id;

  const domain = getDomain(entry.url);
  const iconSrc = entry.iconUrl || entry.icon || '';
  const iconHtml = iconSrc
    ? `<img src="${escapeHtml(iconSrc)}" alt="">`
    : '<span class="icon-fallback">🌐</span>';

  row.innerHTML = `
      <div class="health-item-left">
        <div class="health-item-icon">
          ${iconHtml}
        </div>
        <div class="health-item-info">
          <div class="health-item-name">${escapeHtml(entry.name)}</div>
          <div class="health-item-url">${escapeHtml(domain || entry.url)}</div>
        </div>
      </div>
      <div class="health-item-right">
        ${buildHealthStatusBadgeHtml(entry, isChecking)}
        <div class="health-actions-cell">
          ${renderIconButtonHtml({ className: 'health-action-btn health-retest-btn', ariaLabel: `Re-test link for ${entry.name}`, title: 'Re-test this link', iconHtml: '🔄' })}
          ${renderIconButtonHtml({ className: 'health-action-btn health-edit-btn', ariaLabel: `Edit website URL for ${entry.name}`, title: 'Edit website URL', iconHtml: '✏️' })}
          ${renderIconButtonHtml({ className: 'health-action-btn health-visit-btn', ariaLabel: `Open ${entry.name} in new tab`, title: 'Open website in new tab', iconHtml: '↗️' })}
          ${renderIconButtonHtml({ className: 'health-action-btn btn-delete health-delete-btn', ariaLabel: `Delete ${entry.name}`, title: 'Delete bookmark', iconHtml: '🗑️' })}
        </div>
      </div>
    `;

  return row;
}

function bindHealthListDelegation(healthList: HTMLElement): void {
  if (boundHealthLists.has(healthList)) return;
  boundHealthLists.add(healthList);

  healthList.addEventListener('click', (e: MouseEvent) => {
    const target = e.target as HTMLElement | null;
    if (!target) return;

    const row = target.closest('.health-item-row') as HTMLElement | null;
    const entryId = row?.dataset?.entryId;
    if (!entryId) return;

    const entry = getLatestStoredEntries().find(item => item.id === entryId);
    if (!entry) return;

    if (target.closest('.health-retest-btn')) {
      e.stopPropagation();
      testSingleBookmarkHealth(entry.id, savedHealthUpdateCallback || undefined);
      return;
    }

    if (target.closest('.health-edit-btn')) {
      e.stopPropagation();
      closeHealthModal();
      if (savedHealthEditCallback) savedHealthEditCallback(entry.id);
      return;
    }

    if (target.closest('.health-visit-btn')) {
      e.stopPropagation();
      const safeUrl = sanitizeHttpUrl(entry.url);
      if (!safeUrl) {
        showToast('Blocked unsafe URL scheme (only http:// and https:// are allowed).');
        return;
      }
      window.open(safeUrl, '_blank', 'noopener,noreferrer');
      return;
    }

    if (target.closest('.health-delete-btn')) {
      e.stopPropagation();
      if (confirm(`Delete bookmark "${entry.name}"?`)) {
        if (savedHealthDeleteCallback) savedHealthDeleteCallback(entry.id);
        renderHealthModalList(
          savedHealthEditCallback || undefined,
          savedHealthDeleteCallback || undefined,
          savedHealthUpdateCallback || undefined
        );
      }
    }
  });

  // Delegated image fallback (avoids inline onerror handlers)
  healthList.addEventListener(
    'error',
    (e: Event) => {
      const target = e.target as HTMLElement | null;
      if (target && target.tagName === 'IMG' && target.parentElement) {
        target.parentElement.innerHTML = '<span class="icon-fallback">🌐</span>';
      }
    },
    true
  );
}

function patchSingleHealthRow(entry: BookmarkEntry, isChecking: boolean): void {
  const healthList = document.getElementById('healthList');
  const healthEmpty = document.getElementById('healthEmpty');
  if (!healthList) return;

  const existingRow = healthRowMap.get(entry.id);
  const shouldBeVisible = isChecking ? Boolean(existingRow) : entryMatchesHealthFilters(entry);

  if (!shouldBeVisible) {
    if (existingRow) {
      existingRow.remove();
      healthRowMap.delete(entry.id);
      if (healthEmpty && healthRowMap.size === 0) {
        healthEmpty.style.display = 'block';
      }
    }
    return;
  }

  if (existingRow) {
    const isBroken = !isChecking && entry.health?.status === 'broken';
    existingRow.classList.toggle('is-broken', isBroken);
    const badgeEl = existingRow.querySelector('.health-status-badge');
    const nextBadgeHtml = buildHealthStatusBadgeHtml(entry, isChecking);
    if (badgeEl) {
      badgeEl.outerHTML = nextBadgeHtml;
    }
    return;
  }

  // Newly matches active filter: insert without clearing other rows
  const row = createHealthRowElement(entry);
  healthRowMap.set(entry.id, row);
  healthList.appendChild(row);
  if (healthEmpty) healthEmpty.style.display = 'none';
}

export function openHealthModal(
  onEditRequested?: (id: string) => void,
  onDeleteRequested?: (id: string) => void,
  onUpdate?: () => void
): void {
  if (typeof onEditRequested === 'function') savedHealthEditCallback = onEditRequested;
  if (typeof onDeleteRequested === 'function') savedHealthDeleteCallback = onDeleteRequested;
  if (typeof onUpdate === 'function') savedHealthUpdateCallback = onUpdate;

  healthSearchQuery = '';
  healthFilter = 'all';

  const healthSearchInput = document.getElementById('healthSearchInput') as HTMLInputElement | null;
  const healthSearchClear = document.getElementById('healthSearchClear');
  const healthFilterPills = document.getElementById('healthFilterPills');
  const healthModalBackdrop = document.getElementById('healthModalBackdrop');

  if (healthSearchInput) healthSearchInput.value = '';
  if (healthSearchClear) healthSearchClear.style.display = 'none';

  if (healthFilterPills) {
    healthFilterPills.querySelectorAll('.pill-filter-btn').forEach(btn => {
      const active = btn.getAttribute('data-health') === 'all';
      btn.classList.toggle('active', active);
      btn.setAttribute('aria-pressed', String(active));
    });
  }

  renderHealthModalList(savedHealthEditCallback || undefined, savedHealthDeleteCallback || undefined, savedHealthUpdateCallback || undefined);

  const healthModal = document.getElementById('healthModal');
  if (healthModalBackdrop) {
    healthModalBackdrop.classList.add('active');
    if (healthModal) {
      modalDialogController.open({
        backdropEl: healthModalBackdrop,
        dialogEl: healthModal,
        initialFocus: healthSearchInput || healthModal,
        onRequestClose: closeHealthModal
      });
    }
  }
}

export function closeHealthModal(): void {
  if (isHealthScanning) {
    stopHealthScan();
  }
  const healthModalBackdrop = document.getElementById('healthModalBackdrop');
  if (healthModalBackdrop) {
    healthModalBackdrop.classList.remove('active');
    modalDialogController.close(healthModalBackdrop);
  }
}

export function updateHealthSummaryCards(): void {
  const list = getLatestStoredEntries();
  let healthy = 0;
  let broken = 0;
  let untested = 0;

  for (const e of list) {
    if (e.health?.status === 'healthy') healthy++;
    else if (e.health?.status === 'broken') broken++;
    else untested++;
  }

  healthSummaryCounts = { total: list.length, healthy, broken, untested };
  writeHealthSummaryNodes();
}

export function getFilteredHealthEntries() {
  const list = getLatestStoredEntries();
  return list.filter(entryMatchesHealthFilters);
}

export function renderHealthModalList(
  onEditRequested?: (id: string) => void,
  onDeleteRequested?: (id: string) => void,
  onUpdate?: () => void
): void {
  if (typeof onEditRequested === 'function') savedHealthEditCallback = onEditRequested;
  if (typeof onDeleteRequested === 'function') savedHealthDeleteCallback = onDeleteRequested;
  if (typeof onUpdate === 'function') savedHealthUpdateCallback = onUpdate;

  const healthList = document.getElementById('healthList');
  const healthEmpty = document.getElementById('healthEmpty');
  if (!healthList) return;

  bindHealthListDelegation(healthList);

  const filtered = getFilteredHealthEntries();
  updateHealthSummaryCards();
  healthRowMap.clear();

  if (filtered.length === 0) {
    healthList.innerHTML = '';
    if (healthEmpty) healthEmpty.style.display = 'block';
    return;
  }

  if (healthEmpty) healthEmpty.style.display = 'none';
  healthList.innerHTML = '';

  const frag = document.createDocumentFragment();
  for (const entry of filtered) {
    const row = createHealthRowElement(entry);
    healthRowMap.set(entry.id, row);
    frag.appendChild(row);
  }
  healthList.appendChild(frag);
}

export async function testSingleBookmarkHealth(entryId: string, onUpdate?: () => void): Promise<void> {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === entryId);
  if (!entry) return;

  const prevStatus = getHealthStatusKey(entry);
  currentlyCheckingIds.add(entryId);
  patchSingleHealthRow(entry, true);

  const result = await checkUrlHealth(entry.url);
  entry.health = result;
  (entry as any).dateModified = new Date().toISOString();

  currentlyCheckingIds.delete(entryId);
  const nextStatus = getHealthStatusKey(entry);
  adjustHealthSummaryCount(prevStatus, nextStatus);
  patchSingleHealthRow(entry, false);
  saveEntry(entry);

  const cb = onUpdate || savedHealthUpdateCallback;
  if (cb) cb();
  showToast(`"${entry.name}": ${result.status === 'healthy' ? '🟢 Healthy' : '⚠️ ' + result.error}`);
}

export async function startHealthScan(onlyBroken = false, onUpdate?: () => void): Promise<void> {
  if (isHealthScanning) return;
  const diskList = getLatestStoredEntries();
  let targets = diskList;
  if (onlyBroken) {
    targets = diskList.filter(e => e.health && e.health.status === 'broken');
  }

  if (targets.length === 0) {
    showToast('No links match the scan criteria.');
    return;
  }

  isHealthScanning = true;
  healthAbortRequested = false;

  const healthProgressWrap = document.getElementById('healthProgressWrap');
  const healthStopBtn = document.getElementById('healthStopBtn');
  const healthScanAllBtn = document.getElementById('healthScanAllBtn') as HTMLButtonElement | null;
  const healthScanBrokenBtn = document.getElementById('healthScanBrokenBtn') as HTMLButtonElement | null;
  const healthProgressFill = document.getElementById('healthProgressFill');
  const healthProgressPercent = document.getElementById('healthProgressPercent');
  const healthProgressStatusText = document.getElementById('healthProgressStatusText');

  if (healthProgressWrap) healthProgressWrap.style.display = 'flex';
  if (healthStopBtn) healthStopBtn.style.display = 'inline-flex';
  if (healthScanAllBtn) healthScanAllBtn.disabled = true;
  if (healthScanBrokenBtn) healthScanBrokenBtn.disabled = true;

  const total = targets.length;
  let completed = 0;

  const queue = [...targets];
  const workerCount = Math.min(4, queue.length);
  const circuitBreaker = new DomainCircuitBreaker(2);

  const checkedEntries: typeof targets = [];

  async function worker(): Promise<void> {
    while (queue.length > 0 && !healthAbortRequested) {
      const item = queue.shift();
      if (!item) break;

      const domain = getDomain(item.url);
      const prevStatus = getHealthStatusKey(item);
      currentlyCheckingIds.add(item.id);
      patchSingleHealthRow(item, true);

      let healthRes: BookmarkHealth;
      if (domain && circuitBreaker.isTripped(domain)) {
        healthRes = {
          status: 'broken',
          code: 0,
          error: 'Host circuit breaker tripped (consecutive failures)',
          lastChecked: new Date().toISOString()
        };
      } else {
        healthRes = await checkUrlHealth(item.url);
        if (healthRes.status === 'healthy' && domain) {
          circuitBreaker.recordSuccess(domain);
        } else if (healthRes.status === 'broken' && domain) {
          circuitBreaker.recordFailure(domain);
        }
      }

      item.health = healthRes;
      (item as any).dateModified = new Date().toISOString();
      checkedEntries.push(item);
      currentlyCheckingIds.delete(item.id);
      completed++;

      const nextStatus = getHealthStatusKey(item);
      adjustHealthSummaryCount(prevStatus, nextStatus);
      patchSingleHealthRow(item, false);

      const pct = Math.round((completed / total) * 100);
      if (healthProgressFill) healthProgressFill.style.width = `${pct}%`;
      if (healthProgressPercent) healthProgressPercent.textContent = `${pct}%`;
      if (healthProgressStatusText) {
        healthProgressStatusText.textContent = `Testing (${completed}/${total}): ${item.name}…`;
      }
      announceThrottled('health-scan', `Health scan ${pct}% complete (${completed} of ${total})`, 3000, completed === total);
    }
  }

  const workers = Array.from({ length: workerCount }, () => worker());
  await Promise.all(workers);

  if (checkedEntries.length > 0) {
    saveEntriesBatch(checkedEntries);
  }
  isHealthScanning = false;

  if (healthProgressWrap) healthProgressWrap.style.display = 'none';
  if (healthStopBtn) healthStopBtn.style.display = 'none';
  if (healthScanAllBtn) healthScanAllBtn.disabled = false;
  if (healthScanBrokenBtn) healthScanBrokenBtn.disabled = false;

  currentlyCheckingIds.clear();
  renderHealthModalList(savedHealthEditCallback || undefined, savedHealthDeleteCallback || undefined, onUpdate || savedHealthUpdateCallback || undefined);
  const finishCb = onUpdate || savedHealthUpdateCallback;
  if (finishCb) finishCb();

  const brokenCount = diskList.filter(e => e.health && e.health.status === 'broken').length;
  if (healthAbortRequested) {
    showToast(`Health scan cancelled. Tested ${completed}/${total} links.`);
  } else {
    showToast(`Health check complete! ${brokenCount} broken link${brokenCount !== 1 ? 's' : ''} identified.`);
  }
}

export function stopHealthScan(): void {
  healthAbortRequested = true;
}

export function setHealthSearchQuery(q: string): void {
  healthSearchQuery = q;
}

export function setHealthFilter(filter: string): void {
  healthFilter = filter;
}

