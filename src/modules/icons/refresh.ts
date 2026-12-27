import type { BookmarkEntry } from '../../types';
import { state } from '../../core/state';
import { getLatestStoredEntries, saveEntry, saveEntriesBatch } from '../../core/storage';
import { DomainCircuitBreaker, runWorkerQueue, fetchWithBackoff } from '../../core/queue';
import { urlToDataUrl } from '../../utils/icon-converter';
import { ensureProtocol, getDomain, escapeHtml, showToast } from '../../utils/dom';
import { announceThrottled } from '../../utils/announcer';

export function updatePendingIconsUI(): void {
  const count = state.pendingIcons.size;
  const pendingIconsCount = document.getElementById('pendingIconsCount');
  const acceptAllIconsBtn = document.getElementById('acceptAllIconsBtn');
  const dismissAllIconsBtn = document.getElementById('dismissAllIconsBtn');
  const floatingReviewBar = document.getElementById('floatingReviewBar');
  const floatingReviewCount = document.getElementById('floatingReviewCount');
  const floatingReviewPlural = document.getElementById('floatingReviewPlural');

  if (count > 0) {
    if (pendingIconsCount) pendingIconsCount.textContent = String(count);
    if (acceptAllIconsBtn) acceptAllIconsBtn.style.display = 'inline-flex';
    if (dismissAllIconsBtn) dismissAllIconsBtn.style.display = 'inline-flex';

    if (floatingReviewBar) {
      if (floatingReviewCount) floatingReviewCount.textContent = String(count);
      if (floatingReviewPlural) floatingReviewPlural.textContent = count !== 1 ? 's' : '';
      floatingReviewBar.style.display = 'block';
    }
  } else {
    if (acceptAllIconsBtn) acceptAllIconsBtn.style.display = 'none';
    if (dismissAllIconsBtn) dismissAllIconsBtn.style.display = 'none';
    if (floatingReviewBar) floatingReviewBar.style.display = 'none';
  }
}

export function updateCardPendingState(id: string, onUpdate?: () => void): void {
  const grid = document.getElementById('grid');
  if (!grid) return;

  const pendingIcon = state.pendingIcons.get(id);

  // 1. Update Card view if present
  const card = grid.querySelector(`.card[data-id="${id}"]`);
  if (card) {
    const cardTop = card.querySelector('.card-top');
    let pendingBox = card.querySelector('.card-pending-icon-box') as HTMLElement | null;

    if (pendingIcon) {
      card.classList.add('has-pending-icon');
      if (!pendingBox && cardTop) {
        pendingBox = document.createElement('div');
        pendingBox.className = 'card-pending-icon-box';
        pendingBox.title = 'New icon proposed';
        pendingBox.innerHTML = `
          <span class="pending-badge">New Icon</span>
          <div class="pending-preview-row">
            <div class="card-icon new-icon-preview" title="New icon preview">
              <img src="${escapeHtml(pendingIcon)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">
            </div>
            <button type="button" class="btn-accept accept-icon-btn" title="Accept new icon">✓ Accept</button>
            <button type="button" class="btn btn-ghost dismiss-icon-btn" title="Dismiss new icon">✕</button>
          </div>
        `;
        const acceptBtn = pendingBox.querySelector('.accept-icon-btn');
        if (acceptBtn) {
          acceptBtn.addEventListener('click', e => {
            e.stopPropagation();
            acceptPendingIcon(id, onUpdate);
          });
        }
        const dismissBtn = pendingBox.querySelector('.dismiss-icon-btn');
        if (dismissBtn) {
          dismissBtn.addEventListener('click', e => {
            e.stopPropagation();
            dismissPendingIcon(id, onUpdate);
          });
        }
        cardTop.appendChild(pendingBox);
      }
    } else {
      card.classList.remove('has-pending-icon');
      if (pendingBox) {
        pendingBox.remove();
      }
      const entry = state.entries.find(e => e.id === id);
      if (entry) {
        const iconDiv = card.querySelector('.card-icon:not(.new-icon-preview)');
        if (iconDiv) {
          const iconSrc = entry.icon || (entry as any).iconUrl;
          iconDiv.innerHTML = iconSrc
            ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">`
            : '<span class="icon-fallback">🌐</span>';
        }
      }
    }
  }

  // 2. Update Table row view if present
  const tableRow = grid.querySelector(`.table-row[data-id="${id}"]`);
  if (tableRow) {
    const tableMain = tableRow.querySelector('.table-cell-main');
    let tablePill = tableRow.querySelector('.table-pending-pill') as HTMLElement | null;

    if (pendingIcon) {
      tableRow.classList.add('has-pending-icon');
      if (!tablePill && tableMain) {
        tablePill = document.createElement('div');
        tablePill.className = 'table-pending-pill';
        tablePill.title = 'New icon proposed';
        tablePill.innerHTML = `
          <span class="pending-badge">New Icon</span>
          <div class="table-new-icon-preview" title="New icon preview">
            <img src="${escapeHtml(pendingIcon)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>🌐</span>'">
          </div>
          <button type="button" class="btn-accept accept-icon-btn table-accept-btn" title="Accept new icon">✓ Accept</button>
          <button type="button" class="btn btn-ghost dismiss-icon-btn table-dismiss-btn" title="Dismiss new icon">✕</button>
        `;
        const acceptBtn = tablePill.querySelector('.accept-icon-btn');
        if (acceptBtn) {
          acceptBtn.addEventListener('click', e => {
            e.stopPropagation();
            acceptPendingIcon(id, onUpdate);
          });
        }
        const dismissBtn = tablePill.querySelector('.dismiss-icon-btn');
        if (dismissBtn) {
          dismissBtn.addEventListener('click', e => {
            e.stopPropagation();
            dismissPendingIcon(id, onUpdate);
          });
        }
        tableMain.appendChild(tablePill);
      }
    } else {
      tableRow.classList.remove('has-pending-icon');
      if (tablePill) {
        tablePill.remove();
      }
      const entry = state.entries.find(e => e.id === id);
      if (entry) {
        const iconFrame = tableRow.querySelector('.table-icon-frame');
        if (iconFrame) {
          const iconSrc = entry.icon || (entry as any).iconUrl;
          iconFrame.innerHTML = iconSrc
            ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span style=\\'font-size:12px;\\'>🌐</span>'">`
            : '<span style="font-size:12px;">🌐</span>';
        }
      }
    }
  }
}

function isValidIconDataUrl(value: unknown): value is string {
  return typeof value === 'string' && value.startsWith('data:image') && value.length > 250;
}

export async function fetchMultiSourceBestIcon(
  url: string,
  timeoutMs = 4000
): Promise<string | null> {
  if (!url) return null;
  const targetUrl = ensureProtocol(url.trim());
  const domain = getDomain(targetUrl);
  if (!domain) return null;

  let origin = '';
  try {
    origin = new URL(targetUrl).origin;
  } catch {
    origin = `https://${domain}`;
  }

  const sources = [
    `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
      targetUrl
    )}&size=128`,
    `${origin}/apple-touch-icon.png`,
    `https://logo.clearbit.com/${domain}`,
    `https://icons.duckduckgo.com/ip3/${domain}.ico`
  ];

  const controllers = sources.map(() => new AbortController());
  const settled: boolean[] = sources.map(() => false);
  const results: Array<string | null> = sources.map(() => null);

  return new Promise<string | null>(resolve => {
    let resolved = false;

    const finalize = (winner: string | null) => {
      if (resolved) return;
      resolved = true;
      for (const ctrl of controllers) {
        try {
          ctrl.abort();
        } catch (_) {}
      }
      resolve(winner);
    };

    const evaluatePriority = () => {
      if (resolved) return;
      for (let i = 0; i < sources.length; i++) {
        if (!settled[i]) {
          // Higher-priority source is still pending; wait for it
          return;
        }
        if (results[i]) {
          // All higher-priority sources failed; confirm this winner and abort lower-priority probes
          for (let j = i + 1; j < controllers.length; j++) {
            try {
              controllers[j].abort();
            } catch (_) {}
          }
          finalize(results[i]);
          return;
        }
      }
      // All sources settled with no valid icon
      finalize(null);
    };

    sources.forEach((src, idx) => {
      urlToDataUrl(src, { timeoutMs, signal: controllers[idx].signal })
        .then(dataUrl => {
          results[idx] = isValidIconDataUrl(dataUrl) ? dataUrl : null;
        })
        .catch(() => {
          results[idx] = null;
        })
        .finally(() => {
          settled[idx] = true;
          evaluatePriority();
        });
    });
  });
}

export async function refreshEntryIcon(id: string, btnElement: HTMLElement | null = null, onUpdate?: () => void): Promise<void> {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === id);
  if (!entry) return;

  if (btnElement) btnElement.classList.add('is-spinning');
  showToast(`Checking for updated icon for "${entry.name}" across multiple sources...`);

  try {
    const candidateDataUrl = await fetchMultiSourceBestIcon(entry.url);
    const currentIcon = entry.icon || (entry as any).iconUrl;

    if (candidateDataUrl && candidateDataUrl !== currentIcon) {
      state.pendingIcons.set(id, candidateDataUrl);
      updatePendingIconsUI();
      updateCardPendingState(id, onUpdate);
      showToast(`New HD icon found for "${entry.name}"! Click "✓ Accept" to apply.`);
    } else {
      showToast(`Icon for "${entry.name}" is already up to date.`);
    }
  } finally {
    if (btnElement) btnElement.classList.remove('is-spinning');
  }
}

export async function refreshAllIcons(onUpdate?: () => void): Promise<void> {
  const diskList = getLatestStoredEntries();
  if (diskList.length === 0) {
    showToast('No sites to refresh.');
    return;
  }

  const refreshAllBtn = document.getElementById('refreshAllBtn') as HTMLButtonElement | null;
  const refreshProgressBar = document.getElementById('refreshProgressBar');
  const refreshProgressFill = document.getElementById('refreshProgressFill');
  const refreshProgressLabel = document.getElementById('refreshProgressLabel');
  const refreshProgressCount = document.getElementById('refreshProgressCount');
  const refreshBtnLabel = refreshAllBtn ? refreshAllBtn.querySelector('.btn-label') : null;
  const originalBtnText = refreshBtnLabel ? refreshBtnLabel.textContent : 'Refresh Icons';

  if (refreshAllBtn) {
    refreshAllBtn.classList.add('is-loading');
    refreshAllBtn.disabled = true;
  }
  if (refreshProgressBar) {
    refreshProgressBar.style.display = 'block';
    if (refreshProgressFill) refreshProgressFill.style.width = '0%';
    if (refreshProgressCount) refreshProgressCount.textContent = `0 / ${diskList.length}`;
    if (refreshProgressLabel)
      refreshProgressLabel.textContent = 'Checking for updated icons in parallel across multiple sources...';
  }
  announceThrottled('icon-refresh', `Checking icons for ${diskList.length} bookmarks`, 3000, true);

  let foundCount = 0;
  const concurrency = 4;
  const circuitBreaker = new DomainCircuitBreaker(2);

  await runWorkerQueue(
    diskList,
    concurrency,
    async entry => {
      const domain = getDomain(ensureProtocol(entry.url));
      const candidateDataUrl = await fetchWithBackoff(
        async () => {
          const icon = await fetchMultiSourceBestIcon(entry.url);
          if (!icon) {
            throw new Error(`No icon found for ${domain || entry.url}`);
          }
          return icon;
        },
        {
          maxRetries: 1,
          baseDelay: 400,
          isTripped: () => circuitBreaker.isTripped(domain)
        }
      );

      const currentIcon = entry.icon || (entry as any).iconUrl;
      if (candidateDataUrl && candidateDataUrl !== currentIcon) {
        state.pendingIcons.set(entry.id, candidateDataUrl);
        foundCount++;
        updatePendingIconsUI();
        updateCardPendingState(entry.id, onUpdate);
      }
    },
    (completed, total) => {
      const pct = Math.round((completed / total) * 100);
      if (refreshProgressFill) refreshProgressFill.style.width = `${pct}%`;
      if (refreshProgressCount) refreshProgressCount.textContent = `${completed} / ${total} (${pct}%)`;
      if (refreshBtnLabel) refreshBtnLabel.textContent = `Checking (${pct}%)...`;
      announceThrottled('icon-refresh', `Icon refresh ${pct}% complete (${completed} of ${total})`, 3000, completed === total);
    },
    circuitBreaker
  );

  if (refreshProgressLabel) {
    refreshProgressLabel.textContent =
      foundCount > 0
        ? `Done! Found ${foundCount} new icon update${foundCount !== 1 ? 's' : ''}.`
        : 'Done! All icons are already up to date.';
  }

  setTimeout(() => {
    if (refreshProgressBar) refreshProgressBar.style.display = 'none';
    if (refreshAllBtn) {
      refreshAllBtn.classList.remove('is-loading');
      refreshAllBtn.disabled = false;
      if (refreshBtnLabel) refreshBtnLabel.textContent = originalBtnText;
    }
  }, 1200);

  updatePendingIconsUI();

  if (foundCount > 0) {
    showToast(`Found ${foundCount} new icon update${foundCount !== 1 ? 's' : ''}! Review or click "Accept All".`);
  } else {
    showToast('All icons are already up to date!');
  }
}

export function acceptPendingIcon(id: string, onUpdate?: () => void): void {
  const newIcon = state.pendingIcons.get(id);
  if (!newIcon) return;

  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === id);
  if (entry) {
    entry.iconUrl = newIcon;
    delete entry.icon;
    entry.dateModified = new Date().toISOString();
    saveEntry(entry);
    state.pendingIcons.delete(id);
    updatePendingIconsUI();
    updateCardPendingState(id, onUpdate);
    if (onUpdate) onUpdate();
    showToast(`Icon updated for "${entry.name}"!`);
  }
}

export function dismissPendingIcon(id: string, onUpdate?: () => void): void {
  const diskList = getLatestStoredEntries();
  const entry = diskList.find(e => e.id === id);
  state.pendingIcons.delete(id);
  updatePendingIconsUI();
  updateCardPendingState(id, onUpdate);
  if (entry) {
    showToast(`Dismissed icon update for "${entry.name}".`);
  }
}

export function acceptAllPendingIcons(onUpdate?: () => void): void {
  if (state.pendingIcons.size === 0) return;

  const diskList = getLatestStoredEntries();
  let count = 0;
  const acceptedIds = Array.from(state.pendingIcons.keys());

  const modifiedEntries: BookmarkEntry[] = [];
  for (const [id, newIcon] of state.pendingIcons.entries()) {
    const entry = diskList.find(e => e.id === id);
    if (entry) {
      entry.iconUrl = newIcon;
      delete entry.icon;
      entry.dateModified = new Date().toISOString();
      modifiedEntries.push(entry);
      count++;
    }
  }

  if (modifiedEntries.length > 0) {
    saveEntriesBatch(modifiedEntries);
  }
  state.pendingIcons.clear();
  updatePendingIconsUI();
  acceptedIds.forEach(id => updateCardPendingState(id, onUpdate));
  if (onUpdate) onUpdate();
  showToast(`Accepted and updated ${count} icon${count !== 1 ? 's' : ''}!`);
}

export function dismissAllPendingIcons(onUpdate?: () => void): void {
  const dismissedIds = Array.from(state.pendingIcons.keys());
  state.pendingIcons.clear();
  updatePendingIconsUI();
  dismissedIds.forEach(id => updateCardPendingState(id, onUpdate));
  showToast('All proposed icon updates dismissed.');
}

export async function cacheExistingIconsOffline(onUpdate?: () => void): Promise<void> {
  const unCached = state.entries.filter(e => {
    const icon = e.icon || (e as any).iconUrl;
    return icon && !icon.startsWith('data:');
  });
  if (unCached.length === 0) return;

  const modifiedEntries: BookmarkEntry[] = [];
  await runWorkerQueue(unCached, 8, async (entry) => {
    try {
      const currentIcon = entry.iconUrl || entry.icon;
      const dataUrl = await urlToDataUrl(currentIcon);
      if (dataUrl && dataUrl.startsWith('data:image')) {
        entry.iconUrl = dataUrl;
        delete entry.icon;
        modifiedEntries.push(entry);
      }
    } catch (_) {}
  });

  if (modifiedEntries.length > 0) {
    saveEntriesBatch(modifiedEntries);
    if (onUpdate) onUpdate();
  }
}
