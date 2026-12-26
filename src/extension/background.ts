// Manifest V3 Background Service Worker for App Directory Companion Extension

import { TAXONOMY_SYSTEM_PROMPT, buildTaxonomyUserPrompt } from './taxonomy';
import { getEntryFolderIds } from '../utils/collections';
import { isSafeHttpUrl } from './pageUtils';
import {
  classifyWithDecisionsApi,
  GEMINI_DECISION_MODEL,
  DEFAULT_GENERATIVE_MODEL,
  DEFAULT_FALLBACK_MODELS,
  migrateDeprecatedModelId,
  migrateDeprecatedFallbackModels
} from './decisions';
import {
  ExtractedPageContext,
  ExtensionSettings,
  ClassificationProgressEvent,
  ClassificationResult,
  ModelAuditEntry,
  BookmarkUpdatePayload,
  PendingQueueOperation
} from './types';

const STORAGE_KEYS = {
  CACHED_FOLDERS: 'ad_cached_folders',
  CACHED_CATEGORIES: 'ad_cached_categories',
  CACHED_ENTRIES: 'ad_cached_entries',
  PENDING_BOOKMARKS: 'ad_pending_bookmarks',
  SETTINGS_GEMINI_KEY: 'ad_gemini_api_key',
  SETTINGS_GEMINI_MODEL: 'ad_gemini_model',
  SETTINGS_GEMINI_FALLBACK_MODELS: 'ad_gemini_fallback_models',
  SETTINGS_DISCOVERED_MODELS: 'ad_discovered_models',
  SETTINGS_BRAVE_KEY: 'ad_brave_api_key',
  SETTINGS_AUTO_CLASSIFY: 'ad_auto_classify',
  SETTINGS_USE_DECISION_FAST_PATH: 'ad_use_decision_fast_path',
  SETTINGS_DECISION_THRESHOLD: 'ad_decision_threshold'
};

const MAX_CACHED_DATA_URI_LENGTH = 8192;

function sanitizeCachedIconUrl(iconUrl: unknown, entryUrl?: string): string | null {
  if (typeof iconUrl !== 'string' || !iconUrl) return null;
  if (iconUrl.startsWith('data:') && iconUrl.length > MAX_CACHED_DATA_URI_LENGTH) {
    if (entryUrl) {
      try {
        const origin = new URL(entryUrl).origin;
        return `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(origin)}&size=64`;
      } catch {
        return null;
      }
    }
    return null;
  }
  return iconUrl;
}

function createSafeSendResponse(sendResponse: (response?: any) => void): (response?: any) => void {
  let responded = false;
  return (response?: any) => {
    if (responded) return;
    responded = true;
    try {
      sendResponse(response);
    } catch (_) {}
  };
}

const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;

async function enqueuePendingItem(
  op: PendingQueueOperation,
  entry: any,
  coalesceExistingUpdate = false
): Promise<number> {
  const currentData = await chrome.storage.local.get([STORAGE_KEYS.PENDING_BOOKMARKS]);
  const rawQueue: any[] = Array.isArray(currentData[STORAGE_KEYS.PENDING_BOOKMARKS])
    ? (currentData[STORAGE_KEYS.PENDING_BOOKMARKS] as any[])
    : [];
  const now = Date.now();
  const queue = rawQueue.filter((item) => {
    if (!item) return false;
    if (typeof item.timestamp === 'number' && now - item.timestamp > SEVEN_DAYS_MS) {
      return false;
    }
    if (coalesceExistingUpdate && item.op === 'update' && item.entry?.id === entry?.id) {
      return false;
    }
    return true;
  });

  queue.push({
    op,
    entry,
    timestamp: now,
    ingestedByOrigins: []
  });
  if (queue.length > 100) {
    queue.splice(0, queue.length - 100);
  }
  await chrome.storage.local.set({ [STORAGE_KEYS.PENDING_BOOKMARKS]: queue });
  return queue.length;
}

async function countOpenAppDirectoryTabs(): Promise<number> {
  try {
    const tabs = await chrome.tabs.query({});
    return tabs.filter((t) => isAppDirectoryTab(t.url, t.title) && !t.discarded).length;
  } catch {
    return 0;
  }
}


// ── Tab Identification Helpers ────────────────────────────
function isAppDirectoryTab(url?: string, title?: string): boolean {
  if (!url) return false;
  let parsed: URL;
  try {
    parsed = new URL(url);
  } catch {
    return false;
  }

  const t = (title || '').toLowerCase();
  const lowerPath = parsed.pathname.toLowerCase();

  if (parsed.protocol === 'https:' && parsed.hostname === 'smooth-harbor-jsy6.here.now') {
    return true;
  }

  if (
    (parsed.protocol === 'http:' || parsed.protocol === 'https:') &&
    (parsed.hostname === 'localhost' || parsed.hostname === '127.0.0.1') &&
    t.includes('app directory')
  ) {
    return true;
  }

  if (
    parsed.protocol === 'file:' &&
    (lowerPath.includes('app%20directory') ||
      lowerPath.includes('app-directory') ||
      (lowerPath.endsWith('/index.html') && t.includes('app directory')))
  ) {
    return true;
  }

  return false;
}

function isSameExtensionSender(sender?: chrome.runtime.MessageSender): boolean {
  return Boolean(sender && sender.id && sender.id === chrome.runtime.id);
}

function isExtensionPageSender(sender?: chrome.runtime.MessageSender): boolean {
  if (!isSameExtensionSender(sender)) return false;
  const senderUrl = sender?.url || '';
  if (!senderUrl) return false;
  try {
    const extBase = chrome.runtime.getURL('');
    return Boolean(extBase && senderUrl.startsWith(extBase));
  } catch {
    return false;
  }
}

function isTrustedAppDirectorySender(sender?: chrome.runtime.MessageSender): boolean {
  if (!isSameExtensionSender(sender)) return false;
  if (isExtensionPageSender(sender)) return true;
  return isAppDirectoryTab(sender?.url || sender?.tab?.url, sender?.tab?.title);
}

// ── Auto-Upgrade Open App Directory Tabs on Install/Reload ──
chrome.runtime.onInstalled.addListener(async () => {
  try {
    const tabs = await chrome.tabs.query({});
    const upgradeTasks = tabs
      .filter((tab) => {
        if (!tab.id || !tab.url) return false;
        const u = tab.url.toLowerCase();
        if (
          u.startsWith('chrome://') ||
          u.startsWith('edge://') ||
          u.startsWith('about:') ||
          u.startsWith('chrome-extension://')
        ) {
          return false;
        }
        return isAppDirectoryTab(tab.url, tab.title);
      })
      .map((tab) =>
        chrome.scripting.executeScript({
          target: { tabId: tab.id! },
          files: ['dist/bridge.js']
        })
      );

    await Promise.allSettled(upgradeTasks);
  } catch (_) {}
});

// ── Trigger In-Page Injected Modal ───────────────────────
async function triggerModalOnActiveTab(tab?: chrome.tabs.Tab): Promise<void> {
  let targetTab = tab;
  if (!targetTab || !targetTab.id) {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    targetTab = activeTab;
  }
  if (!targetTab || !targetTab.id || !targetTab.url) return;

  // Cannot inject scripts on browser internal pages
  if (
    targetTab.url.startsWith('chrome://') ||
    targetTab.url.startsWith('edge://') ||
    targetTab.url.startsWith('chrome-extension://') ||
    targetTab.url.startsWith('about:')
  ) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(targetTab.id, { type: 'TOGGLE_INJECTED_MODAL' });
  } catch {
    // If content script is not yet injected into this tab, inject dynamically
    try {
      await chrome.scripting.executeScript({
        target: { tabId: targetTab.id },
        files: ['dist/content.js']
      });
      await chrome.tabs.sendMessage(targetTab.id, { type: 'TOGGLE_INJECTED_MODAL' });
    } catch (err) {
      console.warn('[AppDirectory Extension] Failed to inject content script:', err);
    }
  }
}

// ── Trigger In-Page Command Palette ───────────────────────
async function triggerPaletteOnActiveTab(tab?: chrome.tabs.Tab): Promise<void> {
  let targetTab = tab;
  if (!targetTab || !targetTab.id) {
    const [activeTab] = await chrome.tabs.query({ active: true, currentWindow: true });
    targetTab = activeTab;
  }
  if (!targetTab || !targetTab.id || !targetTab.url) return;

  if (
    targetTab.url.startsWith('chrome://') ||
    targetTab.url.startsWith('edge://') ||
    targetTab.url.startsWith('chrome-extension://') ||
    targetTab.url.startsWith('about:')
  ) {
    return;
  }

  try {
    await chrome.tabs.sendMessage(targetTab.id, { type: 'TOGGLE_PALETTE_MODAL' });
  } catch {
    try {
      await chrome.scripting.executeScript({
        target: { tabId: targetTab.id },
        files: ['dist/content.js']
      });
      await chrome.tabs.sendMessage(targetTab.id, { type: 'TOGGLE_PALETTE_MODAL' });
    } catch (err) {
      console.warn('[AppDirectory Extension] Failed to inject content script:', err);
    }
  }
}

// Extension icon click
let lastActionClickTime = 0;
chrome.action.onClicked.addListener((tab) => {
  const now = Date.now();
  if (now - lastActionClickTime < 400) return;
  lastActionClickTime = now;
  triggerModalOnActiveTab(tab);
});

// Keyboard shortcut (Alt+A / Alt+D / Ctrl+Shift+K)
let lastCommandTriggerTime = 0;
chrome.commands.onCommand.addListener((command) => {
  if (command === 'add-to-app-directory') {
    const now = Date.now();
    if (now - lastCommandTriggerTime < 400) return;
    lastCommandTriggerTime = now;
    triggerModalOnActiveTab();
  } else if (command === 'open-command-palette') {
    const now = Date.now();
    if (now - lastCommandTriggerTime < 400) return;
    lastCommandTriggerTime = now;
    triggerPaletteOnActiveTab();
  }
});

// ── Message Router ───────────────────────────────────────
chrome.runtime.onMessage.addListener((message, sender, sendResponse) => {
  if (!message || typeof message !== 'object') return false;
  const safeSendResponse = createSafeSendResponse(sendResponse);

  if (!isSameExtensionSender(sender)) {
    safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
    return false;
  }

  switch (message.type) {
    case 'OPEN_OPTIONS_PAGE': {
      try {
        chrome.runtime.openOptionsPage();
        safeSendResponse({ success: true });
      } catch (err: any) {
        safeSendResponse({ success: false, error: err?.message || 'Failed to open options page' });
      }
      return false;
    }

    case 'GET_AI_STATUS': {
      (async () => {
        try {
          const res = await chrome.storage.local.get([
            STORAGE_KEYS.SETTINGS_GEMINI_KEY,
            STORAGE_KEYS.SETTINGS_BRAVE_KEY,
            STORAGE_KEYS.SETTINGS_AUTO_CLASSIFY,
            STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH
          ]);
          safeSendResponse({
            hasGeminiApiKey: Boolean(String(res[STORAGE_KEYS.SETTINGS_GEMINI_KEY] || '').trim()),
            hasBraveApiKey: Boolean(String(res[STORAGE_KEYS.SETTINGS_BRAVE_KEY] || '').trim()),
            autoClassify: res[STORAGE_KEYS.SETTINGS_AUTO_CLASSIFY] !== false,
            useDecisionFastPath: res[STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH] !== false
          });
        } catch (err: any) {
          safeSendResponse({
            hasGeminiApiKey: false,
            hasBraveApiKey: false,
            autoClassify: true,
            useDecisionFastPath: true
          });
        }
      })();
      return true;
    }

    case 'GET_APP_DIRECTORY_STATE': {
      (async () => {
        try {
          const res = await chrome.storage.local.get([
            STORAGE_KEYS.CACHED_FOLDERS,
            STORAGE_KEYS.CACHED_CATEGORIES,
            STORAGE_KEYS.CACHED_ENTRIES
          ]);
          safeSendResponse({
            folders: res[STORAGE_KEYS.CACHED_FOLDERS] || [],
            categories: res[STORAGE_KEYS.CACHED_CATEGORIES] || [],
            entries: res[STORAGE_KEYS.CACHED_ENTRIES] || []
          });
        } catch (err: any) {
          console.warn('[AppDirectory] GET_APP_DIRECTORY_STATE failed:', err);
          safeSendResponse({
            folders: [],
            categories: [],
            entries: [],
            error: err?.message || 'Failed to load state'
          });
        }
      })();
      return true; // Async response
    }

    case 'CACHE_APP_DIRECTORY_STATE': {
      if (!isTrustedAppDirectorySender(sender)) {
        safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
        return false;
      }
      (async () => {
        try {
          const toSet: Record<string, any> = {
            [STORAGE_KEYS.CACHED_FOLDERS]: message.folders || [],
            [STORAGE_KEYS.CACHED_CATEGORIES]: message.categories || []
          };
          if (Array.isArray(message.entries)) {
            toSet[STORAGE_KEYS.CACHED_ENTRIES] = message.entries.map((entry: any) =>
              entry && typeof entry === 'object'
                ? { ...entry, iconUrl: sanitizeCachedIconUrl(entry.iconUrl, entry.url) }
                : entry
            );
          }
          await chrome.storage.local.set(toSet);
          safeSendResponse({ success: true });
        } catch (err: any) {
          console.warn('[AppDirectory] CACHE_APP_DIRECTORY_STATE failed:', err);
          safeSendResponse({
            success: false,
            error: err?.message || 'Failed to cache App Directory state'
          });
        }
      })();
      return true;
    }

    case 'GET_SETTINGS': {
      if (!isExtensionPageSender(sender) && !isTrustedAppDirectorySender(sender)) {
        safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
        return false;
      }
      (async () => {
        try {
          const res = await chrome.storage.local.get([
            STORAGE_KEYS.SETTINGS_GEMINI_KEY,
            STORAGE_KEYS.SETTINGS_GEMINI_MODEL,
            STORAGE_KEYS.SETTINGS_GEMINI_FALLBACK_MODELS,
            STORAGE_KEYS.SETTINGS_DISCOVERED_MODELS,
            STORAGE_KEYS.SETTINGS_BRAVE_KEY,
            STORAGE_KEYS.SETTINGS_AUTO_CLASSIFY,
            STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH,
            STORAGE_KEYS.SETTINGS_DECISION_THRESHOLD
          ]);
          const migratedModel = migrateDeprecatedModelId(
            res[STORAGE_KEYS.SETTINGS_GEMINI_MODEL] as string | undefined
          );
          const migratedFallbacks = migrateDeprecatedFallbackModels(
            res[STORAGE_KEYS.SETTINGS_GEMINI_FALLBACK_MODELS],
            migratedModel
          );
          safeSendResponse({
            geminiApiKey: res[STORAGE_KEYS.SETTINGS_GEMINI_KEY] || '',
            geminiModel: migratedModel,
            geminiFallbackModels: migratedFallbacks,
            discoveredModels: res[STORAGE_KEYS.SETTINGS_DISCOVERED_MODELS] || [],
            braveApiKey: res[STORAGE_KEYS.SETTINGS_BRAVE_KEY] || '',
            autoClassify: res[STORAGE_KEYS.SETTINGS_AUTO_CLASSIFY] !== false,
            useDecisionFastPath: res[STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH] !== false,
            decisionConfidenceThreshold: typeof res[STORAGE_KEYS.SETTINGS_DECISION_THRESHOLD] === 'number'
              ? res[STORAGE_KEYS.SETTINGS_DECISION_THRESHOLD]
              : 0.75
          });
        } catch (err: any) {
          console.warn('[AppDirectory] GET_SETTINGS failed:', err);
          safeSendResponse({
            geminiApiKey: '',
            geminiModel: DEFAULT_GENERATIVE_MODEL,
            geminiFallbackModels: [...DEFAULT_FALLBACK_MODELS],
            discoveredModels: [],
            braveApiKey: '',
            autoClassify: true,
            useDecisionFastPath: true,
            decisionConfidenceThreshold: 0.75
          });
        }
      })();
      return true;
    }

    case 'SAVE_SETTINGS': {
      if (!isExtensionPageSender(sender) && !isTrustedAppDirectorySender(sender)) {
        safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
        return false;
      }
      (async () => {
        try {
          const s = message.settings || {};
          const toSet: Record<string, any> = {
            [STORAGE_KEYS.SETTINGS_GEMINI_KEY]: s.geminiApiKey || '',
            [STORAGE_KEYS.SETTINGS_GEMINI_MODEL]: migrateDeprecatedModelId(s.geminiModel),
            [STORAGE_KEYS.SETTINGS_BRAVE_KEY]: s.braveApiKey || '',
            [STORAGE_KEYS.SETTINGS_AUTO_CLASSIFY]: s.autoClassify !== false,
            [STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH]: s.useDecisionFastPath !== false
          };
          if (typeof s.decisionConfidenceThreshold === 'number') {
            toSet[STORAGE_KEYS.SETTINGS_DECISION_THRESHOLD] = s.decisionConfidenceThreshold;
          }
          if (Array.isArray(s.geminiFallbackModels)) {
            toSet[STORAGE_KEYS.SETTINGS_GEMINI_FALLBACK_MODELS] = s.geminiFallbackModels;
          }
          if (Array.isArray(s.discoveredModels)) {
            toSet[STORAGE_KEYS.SETTINGS_DISCOVERED_MODELS] = s.discoveredModels;
          }
          await chrome.storage.local.set(toSet);
          safeSendResponse({ success: true });
        } catch (err: any) {
          console.warn('[AppDirectory] SAVE_SETTINGS failed:', err);
          safeSendResponse({ success: false, error: err?.message || 'Failed to save settings' });
        }
      })();
      return true;
    }

    case 'CLASSIFY_WEBSITE': {
      const pageContext: ExtractedPageContext = message.pageContext;
      const availableCategories: string[] = Array.isArray(message.availableCategories)
        ? message.availableCategories
        : [];
      const forceSearch: boolean = !!message.forceSearch;

      executeClassificationWorkflow(pageContext, availableCategories, forceSearch)
        .then((result) => safeSendResponse(result))
        .catch((err) => {
          safeSendResponse({ success: false, error: err?.message || 'UNKNOWN_ERROR', recommendedTags: [] });
        });
      return true; // Async response
    }

    case 'GET_PENDING_BOOKMARKS': {
      if (!isTrustedAppDirectorySender(sender)) {
        safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
        return false;
      }
      const origin = typeof message.origin === 'string' ? message.origin : '';
      (async () => {
        try {
          const res = await chrome.storage.local.get([STORAGE_KEYS.PENDING_BOOKMARKS]);
          const stored = res[STORAGE_KEYS.PENDING_BOOKMARKS];
          const rawQueue: any[] = Array.isArray(stored) ? (stored as any[]) : [];
          const now = Date.now();
          const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
          const pendingEntries: any[] = [];

          for (const item of rawQueue) {
            if (!item) continue;
            const isStructured = item.entry && typeof item.timestamp === 'number';
            const entryData = isStructured ? item.entry : item;
            const timestamp = isStructured ? item.timestamp : now;
            const ingestedByOrigins: string[] =
              isStructured && Array.isArray(item.ingestedByOrigins) ? item.ingestedByOrigins : [];

            if (now - timestamp > SEVEN_DAYS_MS) continue;

            // If no origin specified or this origin has not ingested yet, include it
            if (!origin || !ingestedByOrigins.includes(origin)) {
              pendingEntries.push({
                ...entryData,
                __pendingOp: item.op === 'update' ? 'update' : 'create'
              });
            }
          }

          safeSendResponse({ pendingEntries });
        } catch (err: any) {
          console.warn('[AppDirectory] GET_PENDING_BOOKMARKS failed:', err);
          safeSendResponse({ pendingEntries: [], error: err?.message || 'Failed to read pending bookmarks' });
        }
      })();
      return true; // Async response
    }

    case 'MARK_PENDING_INGESTED': {
      if (!isTrustedAppDirectorySender(sender)) {
        safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
        return false;
      }
      const origin = typeof message.origin === 'string' ? message.origin : '';
      const entryIds: string[] = Array.isArray(message.entryIds) ? message.entryIds : [];

      (async () => {
        try {
          const res = await chrome.storage.local.get([STORAGE_KEYS.PENDING_BOOKMARKS]);
          const stored = res[STORAGE_KEYS.PENDING_BOOKMARKS];
          const rawQueue: any[] = Array.isArray(stored) ? (stored as any[]) : [];
          const now = Date.now();
          const SEVEN_DAYS_MS = 7 * 24 * 60 * 60 * 1000;
          const updatedQueue: any[] = [];

          for (const item of rawQueue) {
            if (!item) continue;
            const isStructured = item.entry && typeof item.timestamp === 'number';
            const entryData = isStructured ? item.entry : item;
            const timestamp = isStructured ? item.timestamp : now;
            const ingestedByOrigins: string[] =
              isStructured && Array.isArray(item.ingestedByOrigins) ? [...item.ingestedByOrigins] : [];

            if (now - timestamp > SEVEN_DAYS_MS) continue;

            const isMatch = entryIds.length === 0 || entryIds.includes(entryData.id);
            if (isMatch && origin && !ingestedByOrigins.includes(origin)) {
              ingestedByOrigins.push(origin);
            }

            // Retain if fewer than 2 distinct origins ingested it (e.g. local vs hosted)
            if (ingestedByOrigins.length < 2) {
              updatedQueue.push({
                ...(isStructured && item.op ? { op: item.op } : {}),
                entry: entryData,
                timestamp,
                ingestedByOrigins
              });
            }
          }

          await chrome.storage.local.set({ [STORAGE_KEYS.PENDING_BOOKMARKS]: updatedQueue });
          safeSendResponse({ success: true, remaining: updatedQueue.length });
        } catch (err: any) {
          console.warn('[AppDirectory] MARK_PENDING_INGESTED failed:', err);
          safeSendResponse({ success: false, error: err?.message || 'Failed to update pending queue' });
        }
      })();
      return true; // Async response
    }

    case 'CLEAR_PENDING_BOOKMARKS': {
      if (!isTrustedAppDirectorySender(sender)) {
        safeSendResponse({ success: false, error: 'UNAUTHORIZED_SENDER' });
        return false;
      }
      (async () => {
        try {
          await chrome.storage.local.set({ [STORAGE_KEYS.PENDING_BOOKMARKS]: [] });
          safeSendResponse({ success: true });
        } catch (err: any) {
          console.warn('[AppDirectory] CLEAR_PENDING_BOOKMARKS failed:', err);
          safeSendResponse({ success: false, error: err?.message || 'Failed to clear pending bookmarks' });
        }
      })();
      return true;
    }

    case 'SAVE_BOOKMARK': {
      (async () => {
        try {
          const entry = message.entry;
          if (!entry) {
            safeSendResponse({ success: false, error: 'No entry provided' });
            return;
          }
          if (!isSafeHttpUrl(entry.url)) {
            safeSendResponse({ success: false, error: 'Unsupported URL scheme' });
            return;
          }

          // Persist immediately to PENDING_BOOKMARKS so awake App Directory tabs auto-ingest
          // via chrome.storage.onChanged without blocking on slow or discarded tabs.
          const pendingCount = await enqueuePendingItem('create', entry);

          // Synchronize newly added categories to CACHED_CATEGORIES (best-effort)
          if (Array.isArray(entry.categories) && entry.categories.length > 0) {
            try {
              const catRes = await chrome.storage.local.get([STORAGE_KEYS.CACHED_CATEGORIES]);
              const rawCats = catRes[STORAGE_KEYS.CACHED_CATEGORIES];
              const existingCats: string[] = Array.isArray(rawCats)
                ? [...(rawCats as string[])]
                : [];
              let updated = false;
              for (const cat of entry.categories) {
                const trimmed = (cat || '').trim();
                if (trimmed && !existingCats.includes(trimmed)) {
                  existingCats.push(trimmed);
                  updated = true;
                }
              }
              if (updated) {
                existingCats.sort((a, b) => a.localeCompare(b));
                await chrome.storage.local.set({ [STORAGE_KEYS.CACHED_CATEGORIES]: existingCats });
              }
            } catch (catErr) {
              console.warn('[AppDirectory] Failed to update cached categories:', catErr);
            }
          }

          // Update CACHED_ENTRIES so subsequent checks know about this entry immediately (best-effort)
          try {
            const entRes = await chrome.storage.local.get([STORAGE_KEYS.CACHED_ENTRIES]);
            const rawEntries = entRes[STORAGE_KEYS.CACHED_ENTRIES];
            const entriesList: any[] = Array.isArray(rawEntries) ? [...rawEntries] : [];
            const existingIdx = entriesList.findIndex((e) => e.id === entry.id || e.url === entry.url);
            const folderIds = getEntryFolderIds(entry);
            const cachedItem = {
              id: entry.id,
              name: entry.name,
              url: entry.url,
              icon: entry.icon || null,
              iconUrl: sanitizeCachedIconUrl(entry.iconUrl, entry.url),
              categories: entry.categories || [],
              folderIds,
              folderId: folderIds[0] || null,
              hiddenFromMain: folderIds.length > 0 && Boolean(entry.hiddenFromMain),
              dateAdded: entry.dateAdded,
              description: entry.description || '',
              visitCount: entry.visitCount || 0,
              isFavorite: !!entry.isFavorite
            };
            if (existingIdx !== -1) {
              entriesList[existingIdx] = cachedItem;
            } else {
              entriesList.unshift(cachedItem);
            }
            await chrome.storage.local.set({ [STORAGE_KEYS.CACHED_ENTRIES]: entriesList });
          } catch (cacheErr) {
            console.warn('[AppDirectory] Failed to update cached entries:', cacheErr);
          }

          // Non-blocking open-tab check for UI status subtitle (no 2s per-tab message timeout)
          const openAppDirTabCount = await countOpenAppDirectoryTabs();
          if (openAppDirTabCount > 0) {
            safeSendResponse({
              success: true,
              direct: true,
              tabCount: openAppDirTabCount,
              pendingCount
            });
          } else {
            safeSendResponse({
              success: true,
              queued: true,
              pendingCount
            });
          }
        } catch (err: any) {
          console.error('[AppDirectory] SAVE_BOOKMARK failed:', err);
          safeSendResponse({
            success: false,
            error: err?.message || 'Failed to save bookmark'
          });
        }
      })();
      return true; // Async response
    }

    case 'UPDATE_BOOKMARK': {
      (async () => {
        try {
          const update = message.update as BookmarkUpdatePayload | undefined;
          if (!update || !update.id || !update.url) {
            safeSendResponse({ success: false, error: 'Invalid bookmark update payload' });
            return;
          }
          if (!isSafeHttpUrl(update.url)) {
            safeSendResponse({ success: false, error: 'Unsupported URL scheme' });
            return;
          }

          const pendingCount = await enqueuePendingItem('update', update, true);

          // Update CACHED_ENTRIES in place so Alt+K and Alt+A reflect the new link right away
          try {
            const entRes = await chrome.storage.local.get([STORAGE_KEYS.CACHED_ENTRIES]);
            const rawEntries = entRes[STORAGE_KEYS.CACHED_ENTRIES];
            const entriesList: any[] = Array.isArray(rawEntries) ? [...rawEntries] : [];
            const existingIdx = entriesList.findIndex((e) => e && e.id === update.id);
            if (existingIdx !== -1) {
              const prev = entriesList[existingIdx];
              const nextCached: any = {
                ...prev,
                url: update.url
              };
              if (typeof update.name === 'string' && update.name.trim()) {
                nextCached.name = update.name.trim();
              }
              if (typeof update.description === 'string') {
                nextCached.description = update.description;
              }
              if (update.iconUrl !== undefined) {
                nextCached.iconUrl = sanitizeCachedIconUrl(update.iconUrl, update.url);
                nextCached.icon = null;
              }
              entriesList[existingIdx] = nextCached;
              await chrome.storage.local.set({ [STORAGE_KEYS.CACHED_ENTRIES]: entriesList });
            }
          } catch (cacheErr) {
            console.warn('[AppDirectory] Failed to update cached entry in place:', cacheErr);
          }

          const openAppDirTabCount = await countOpenAppDirectoryTabs();
          if (openAppDirTabCount > 0) {
            safeSendResponse({
              success: true,
              direct: true,
              tabCount: openAppDirTabCount,
              pendingCount
            });
          } else {
            safeSendResponse({
              success: true,
              queued: true,
              pendingCount
            });
          }
        } catch (err: any) {
          console.error('[AppDirectory] UPDATE_BOOKMARK failed:', err);
          safeSendResponse({
            success: false,
            error: err?.message || 'Failed to update bookmark'
          });
        }
      })();
      return true; // Async response
    }

    case 'OPEN_BOOKMARK_URL': {
      const url = typeof message.url === 'string' ? message.url.trim() : '';
      const mode = message.mode; // 'current' | 'new-tab' | 'background-tab'
      const id = typeof message.id === 'string' ? message.id : '';
      if (!url) {
        safeSendResponse({ success: false, error: 'No URL provided' });
        return false;
      }
      if (!isSafeHttpUrl(url)) {
        safeSendResponse({ success: false, error: 'Unsupported URL scheme' });
        return false;
      }

      // Update visit count in cached entries
      (async () => {
        try {
          const entRes = await chrome.storage.local.get([STORAGE_KEYS.CACHED_ENTRIES]);
          const rawEntries = entRes[STORAGE_KEYS.CACHED_ENTRIES];
          const entriesList: any[] = Array.isArray(rawEntries) ? [...rawEntries] : [];
          const existingIdx = entriesList.findIndex((e) => (id && e.id === id) || e.url === url);
          if (existingIdx !== -1) {
            entriesList[existingIdx] = {
              ...entriesList[existingIdx],
              visitCount: (entriesList[existingIdx].visitCount || 0) + 1
            };
            await chrome.storage.local.set({ [STORAGE_KEYS.CACHED_ENTRIES]: entriesList });
          }
        } catch (_) {}
      })();

      // Broadcast visit event to any open App Directory tabs
      (async () => {
        try {
          const tabs = await chrome.tabs.query({});
          const appDirTabs = tabs.filter((t) => isAppDirectoryTab(t.url, t.title));
          for (const tab of appDirTabs) {
            if (tab.id) {
              chrome.tabs.sendMessage(tab.id, {
                type: 'RECORD_BOOKMARK_VISIT',
                id,
                url
              }).catch(() => {});
            }
          }
        } catch (_) {}
      })();

      const senderTab = sender.tab;
      if (mode === 'current') {
        if (senderTab && typeof senderTab.id === 'number') {
          chrome.tabs.update(senderTab.id, { url });
        } else {
          chrome.tabs.create({ url, active: true });
        }
      } else if (mode === 'new-tab') {
        chrome.tabs.create({
          url,
          active: true,
          index: senderTab ? senderTab.index + 1 : undefined
        });
      } else if (mode === 'background-tab') {
        chrome.tabs.create({
          url,
          active: false,
          index: senderTab ? senderTab.index + 1 : undefined
        });
      }

      safeSendResponse({ success: true });
      return false;
    }

    default:
      return false;
  }
});

// ── Streamed Port Connection for Real-Time State Badging ──
chrome.runtime.onConnect.addListener((port) => {
  if (!isSameExtensionSender(port.sender)) {
    try {
      port.disconnect();
    } catch (_) {}
    return;
  }
  if (port.name === 'ad-classify') {
    port.onMessage.addListener(async (msg) => {
      if (!msg || msg.type !== 'START_CLASSIFY') return;
      try {
        const result = await executeClassificationWorkflow(
          msg.pageContext,
          msg.availableCategories || [],
          !!msg.forceSearch,
          (progress) => {
            try {
              port.postMessage({ type: 'PROGRESS', progress });
            } catch (_) {}
          }
        );
        try {
          port.postMessage({ type: 'RESULT', result });
        } catch (_) {}
      } catch (err: any) {
        try {
          port.postMessage({
            type: 'RESULT',
            result: {
              success: false,
              error: err?.message || 'UNKNOWN_ERROR',
              recommendedTags: []
            }
          });
        } catch (_) {}
      }
    });
  }
});

// ── Master Classification Engine with Ordered Fallbacks ──
async function executeClassificationWorkflow(
  pageContext: ExtractedPageContext,
  availableCategories: string[],
  forceSearch: boolean,
  onProgress?: (event: ClassificationProgressEvent) => void
): Promise<ClassificationResult> {
  const res = await chrome.storage.local.get([
    STORAGE_KEYS.SETTINGS_GEMINI_KEY,
    STORAGE_KEYS.SETTINGS_GEMINI_MODEL,
    STORAGE_KEYS.SETTINGS_GEMINI_FALLBACK_MODELS,
    STORAGE_KEYS.SETTINGS_BRAVE_KEY,
    STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH,
    STORAGE_KEYS.SETTINGS_DECISION_THRESHOLD
  ]);

  const geminiApiKey = String(res[STORAGE_KEYS.SETTINGS_GEMINI_KEY] || '').trim();
  const primaryModel = migrateDeprecatedModelId(
    res[STORAGE_KEYS.SETTINGS_GEMINI_MODEL] as string | undefined
  );
  const fallbackModels: string[] = migrateDeprecatedFallbackModels(
    res[STORAGE_KEYS.SETTINGS_GEMINI_FALLBACK_MODELS],
    primaryModel
  );
  const braveApiKey = String(res[STORAGE_KEYS.SETTINGS_BRAVE_KEY] || '').trim();
  const useDecisionFastPath = res[STORAGE_KEYS.SETTINGS_USE_DECISION_FAST_PATH] !== false;
  const rawThreshold = res[STORAGE_KEYS.SETTINGS_DECISION_THRESHOLD];
  const decisionThreshold: number = typeof rawThreshold === 'number'
    ? rawThreshold
    : 0.75;

  if (!geminiApiKey) {
    return {
      success: false,
      error: 'NO_API_KEY',
      recommendedTags: []
    };
  }

  let searchSnippets: string[] = [];
  let method: 'DOM_DIRECT' | 'BRAVE_GROUNDED' = 'DOM_DIRECT';

  // Determine if Brave Search should be queried
  const shouldSearch = (pageContext?.isSparse || forceSearch) && !!braveApiKey;
  if (shouldSearch) {
    onProgress?.({
      stage: 'BRAVE_SEARCH',
      message: 'Grounding with Brave Search results...'
    });

    try {
      const query = `${pageContext.title} ${pageContext.hostname} what is it product summary`;
      const braveUrl = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=4`;
      const braveResp = await fetch(braveUrl, {
        headers: {
          'Accept': 'application/json',
          'X-Subscription-Token': braveApiKey
        }
      });
      if (braveResp.ok) {
        const braveData = await braveResp.json();
        const results = braveData.web?.results || [];
        for (const r of results) {
          if (r.title && r.description) {
            searchSnippets.push(`${r.title}: ${r.description}`);
          }
        }
        if (searchSnippets.length > 0) {
          method = 'BRAVE_GROUNDED';
        }
      }
    } catch (bErr) {
      console.warn('[AppDirectory] Brave Search failed, falling back to DOM text:', bErr);
    }
  }

  const auditChain: ModelAuditEntry[] = [];
  let decisionHintTags: string[] | undefined;

  // Stage 1: Fast existing-tag scoring & new-tag routing via gemini-decision-2
  if (useDecisionFastPath && availableCategories.length > 0) {
    const decisionResult = await classifyWithDecisionsApi(
      geminiApiKey,
      pageContext,
      availableCategories,
      searchSnippets,
      decisionThreshold,
      onProgress,
      auditChain
    );

    if (decisionResult.error === 'INVALID_API_KEY') {
      onProgress?.({
        stage: 'ERROR',
        model: GEMINI_DECISION_MODEL,
        errorReason: 'INVALID_API_KEY',
        message: 'Invalid Gemini API Key.'
      });
      return {
        success: false,
        error: 'INVALID_API_KEY',
        recommendedTags: [],
        auditChain
      };
    }

    if (!decisionResult.shouldRouteToGenerative && decisionResult.matchedTags.length > 0) {
      return {
        success: true,
        method,
        recommendedTags: decisionResult.matchedTags,
        newTags: [],
        reasoning: `Matched existing taxonomy via ${GEMINI_DECISION_MODEL} (new-tag score: ${decisionResult.needsNewTagScore.toFixed(2)}).`,
        suggestedNewTag: null,
        modelUsed: GEMINI_DECISION_MODEL,
        auditChain
      };
    }

    if (decisionResult.matchedTags.length > 0) {
      decisionHintTags = decisionResult.matchedTags;
    }
  }

  // Build prompt for Stage 2 generative fallback
  const userPrompt = buildTaxonomyUserPrompt(
    pageContext,
    availableCategories,
    searchSnippets,
    decisionHintTags
  );

  // Construct ordered list of models to try
  const modelsToTry: string[] = [];
  if (primaryModel) modelsToTry.push(primaryModel);
  for (const fm of fallbackModels) {
    const trimmed = (fm || '').trim();
    if (trimmed && !modelsToTry.includes(trimmed)) {
      modelsToTry.push(trimmed);
    }
  }
  if (modelsToTry.length === 0) {
    modelsToTry.push(DEFAULT_GENERATIVE_MODEL);
  }

  let lastError = 'UNKNOWN_ERROR';

  for (let idx = 0; idx < modelsToTry.length; idx++) {
    const currentModel = modelsToTry[idx];
    const isPrimary = idx === 0;
    const cleanModelName = currentModel.replace(/^models\//, '');

    onProgress?.({
      stage: 'ATTEMPTING',
      model: currentModel,
      attemptIndex: idx + 1,
      totalModels: modelsToTry.length,
      message: isPrimary
        ? `Querying ${cleanModelName}...`
        : `Cascading to fallback (${cleanModelName})...`
    });

    const startTime = Date.now();
    let response: Response | null = null;
    let fetchError: any = null;

    try {
      const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(cleanModelName)}:generateContent`;
      response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-goog-api-key': geminiApiKey
        },
        body: JSON.stringify({
          system_instruction: {
            parts: [{ text: TAXONOMY_SYSTEM_PROMPT }]
          },
          contents: [
            {
              role: 'user',
              parts: [{ text: userPrompt }]
            }
          ],
          generationConfig: {
            response_mime_type: 'application/json',
            temperature: 0.15
          }
        })
      });
    } catch (err) {
      fetchError = err;
    }

    const latencyMs = Date.now() - startTime;

    if (fetchError || !response || !response.ok) {
      const status = response ? response.status : 0;
      let errorReason = 'NETWORK_ERROR';
      if (status === 429) {
        errorReason = 'RATE_LIMIT_EXCEEDED';
      } else if (status === 503) {
        errorReason = 'SERVICE_OVERLOADED_503';
      } else if (status === 400 || status === 403) {
        errorReason = 'INVALID_API_KEY';
      } else if (status > 0) {
        errorReason = `HTTP_${status}`;
      }

      auditChain.push({
        model: currentModel,
        status: 'FAILED',
        error: errorReason,
        latencyMs
      });

      lastError = errorReason;

      if (errorReason === 'INVALID_API_KEY') {
        onProgress?.({
          stage: 'ERROR',
          model: currentModel,
          errorReason,
          message: 'Invalid Gemini API Key.'
        });
        return {
          success: false,
          error: 'INVALID_API_KEY',
          recommendedTags: [],
          auditChain
        };
      }

      const hasNext = idx + 1 < modelsToTry.length;
      if (hasNext) {
        const nextModel = modelsToTry[idx + 1];
        const cleanNextName = nextModel.replace(/^models\//, '');
        const friendlyReason = status === 429
          ? 'Rate limited (429)'
          : status === 503
          ? 'Overloaded (503)'
          : `Unavailable (${errorReason})`;

        onProgress?.({
          stage: 'FALLBACK_SWITCH',
          model: currentModel,
          targetModel: nextModel,
          errorReason,
          attemptIndex: idx + 1,
          totalModels: modelsToTry.length,
          message: `⚠️ ${cleanModelName} ${friendlyReason} → Trying ${cleanNextName}...`
        });
        continue;
      } else {
        onProgress?.({
          stage: 'ERROR',
          model: currentModel,
          errorReason,
          message: `All models failed. Last error: ${errorReason}`
        });
        return {
          success: false,
          error: lastError,
          recommendedTags: [],
          auditChain
        };
      }
    }

    try {
      const data = await response.json();
      const rawText = data.candidates?.[0]?.content?.parts?.[0]?.text;
      if (!rawText) {
        auditChain.push({
          model: currentModel,
          status: 'FAILED',
          error: 'NO_RESPONSE_TEXT',
          latencyMs
        });
        continue;
      }

      const parsed = JSON.parse(rawText);
      const recommendedTags: string[] = Array.isArray(parsed.recommendedTags)
        ? parsed.recommendedTags.map((t: any) => String(t).trim()).filter(Boolean)
        : [];

      const newTags: string[] = [];
      if (Array.isArray(parsed.newTags)) {
        for (const nt of parsed.newTags) {
          const trimmed = String(nt).trim();
          if (trimmed && !newTags.includes(trimmed)) newTags.push(trimmed);
        }
      }
      if (parsed.suggestedNewTag) {
        const snt = String(parsed.suggestedNewTag).trim();
        if (snt && snt.toLowerCase() !== 'null' && snt.toLowerCase() !== 'none' && !newTags.includes(snt)) {
          newTags.push(snt);
        }
      }

      for (const nt of newTags) {
        if (!recommendedTags.includes(nt)) {
          recommendedTags.push(nt);
        }
      }

      const reasoning = typeof parsed.reasoning === 'string' ? parsed.reasoning.trim() : '';

      auditChain.push({
        model: currentModel,
        status: 'SUCCESS',
        latencyMs
      });

      onProgress?.({
        stage: 'SUCCESS',
        model: currentModel,
        message: `Classified via ${cleanModelName} (${latencyMs}ms)`
      });

      return {
        success: true,
        method,
        recommendedTags,
        newTags,
        reasoning,
        suggestedNewTag: newTags[0] || null,
        modelUsed: currentModel,
        auditChain
      };
    } catch (parseErr: any) {
      console.warn(`[AppDirectory] Parse error from ${currentModel}:`, parseErr);
      auditChain.push({
        model: currentModel,
        status: 'FAILED',
        error: 'PARSE_ERROR',
        latencyMs
      });
      continue;
    }
  }

  return {
    success: false,
    error: lastError,
    recommendedTags: [],
    auditChain
  };
}

