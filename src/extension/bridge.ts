// Content script that acts as a bridge between the local App Directory page and the extension background worker.

import { postSameWindowMessage } from './pageUtils';

// Clean up any stale bridge listeners from previous script injections
if (typeof (window as any).__APP_DIRECTORY_BRIDGE_CLEANUP__ === 'function') {
  try {
    (window as any).__APP_DIRECTORY_BRIDGE_CLEANUP__();
  } catch (_) {}
}

function isExtensionContextValid(): boolean {
  try {
    return typeof chrome !== 'undefined' &&
      typeof chrome.runtime !== 'undefined' &&
      !!chrome.runtime.id;
  } catch {
    return false;
  }
}

function onFocus(): void {
  checkAndIngestPending();
}

function onVisibilityChange(): void {
  if (document.visibilityState === 'visible') {
    checkAndIngestPending();
  }
}

function cleanupListeners(): void {
  try {
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onVisibilityChange);
  } catch (_) {}
}

function getBridgeOrigin(): string {
  if (typeof window === 'undefined') return 'unknown';
  return window.location.protocol === 'file:' ? 'file://' : window.location.origin;
}

function checkAndIngestPending(): void {
  if (!isExtensionContextValid()) {
    cleanupListeners();
    return;
  }

  try {
    chrome.runtime.sendMessage({
      type: 'GET_PENDING_BOOKMARKS',
      origin: getBridgeOrigin()
    }, (response) => {
      try {
        if (!isExtensionContextValid()) return;
        if (chrome.runtime.lastError) return;
        if (response && Array.isArray(response.pendingEntries) && response.pendingEntries.length > 0) {
          postSameWindowMessage({
            type: 'APP_DIRECTORY_INGEST_PENDING',
            entries: response.pendingEntries
          });
        }
      } catch (_) {
        // Context invalidated when extension is reloaded/updated
      }
    });
  } catch (_) {
    cleanupListeners();
  }
}

function pushSettingsToWebapp(): void {
  if (!isExtensionContextValid()) return;
  try {
    chrome.runtime.sendMessage({ type: 'GET_SETTINGS' }, (response) => {
      if (!isExtensionContextValid() || chrome.runtime.lastError) return;
      if (response) {
        postSameWindowMessage({
          type: 'APP_DIRECTORY_EXTENSION_SETTINGS',
          settings: response
        });
      }
    });
  } catch (_) {}
}

const handleBridgePayload = (data: any): void => {
  if (!isExtensionContextValid()) return;
  if (!data || typeof data !== 'object') return;

  const { type, folders, categories, entries, entryIds, settings } = data;

  if (type === 'APP_DIRECTORY_SYNC_RESPONSE' || type === 'APP_DIRECTORY_READY') {
    // Cache latest folders, categories, and entries in extension storage
    try {
      chrome.runtime.sendMessage(
        {
          type: 'CACHE_APP_DIRECTORY_STATE',
          folders: folders || [],
          categories: categories || [],
          entries: Array.isArray(entries) ? entries : []
        },
        () => {
          void chrome.runtime?.lastError;
        }
      );
    } catch (_) {}

    // Check if there are any pending bookmarks queued while App Directory was closed or asleep
    checkAndIngestPending();
  } else if (type === 'APP_DIRECTORY_INGEST_SUCCESS') {
    // App Directory ingested pending bookmarks; record ingestion for this origin
    try {
      chrome.runtime.sendMessage(
        {
          type: 'MARK_PENDING_INGESTED',
          origin: getBridgeOrigin(),
          entryIds: Array.isArray(entryIds) ? entryIds : []
        },
        () => {
          void chrome.runtime?.lastError;
        }
      );
    } catch (_) {}
  } else if (type === 'APP_DIRECTORY_SAVE_SETTINGS') {
    try {
      chrome.runtime.sendMessage(
        {
          type: 'SAVE_SETTINGS',
          settings: settings || {}
        },
        () => {
          void chrome.runtime?.lastError;
        }
      );
    } catch (_) {}
  } else if (type === 'APP_DIRECTORY_REQUEST_SETTINGS') {
    pushSettingsToWebapp();
  }
};

// Listen for messages from the App Directory web page (same window & exact origin only)
const onWindowMessage = (event: MessageEvent): void => {
  if (!isExtensionContextValid()) return;
  if (event.source !== window) return;
  if (window.location.protocol === 'file:') return;
  if (!window.location.origin || window.location.origin === 'null') return;
  if (event.origin !== window.location.origin) return;
  handleBridgePayload(event.data);
};
window.addEventListener('message', onWindowMessage);

// Dedicated same-window channel when running on file:// (where event.origin is 'null')
const onFileBridgeMessage = (event: Event): void => {
  if (window.location.protocol !== 'file:') return;
  handleBridgePayload((event as CustomEvent).detail);
};
if (window.location.protocol === 'file:') {
  window.addEventListener('app-directory-bridge-message', onFileBridgeMessage);
}

// Listen for direct bookmark saves forwarded from the extension background worker
let lastForwardedBookmarkId = '';
let lastForwardedBookmarkTime = 0;

const onRuntimeMessage = (message: any, _sender: any, sendResponse: (res?: any) => void): boolean | void => {
  try {
    if (!isExtensionContextValid()) return;
    if (message && message.type === 'SAVE_BOOKMARK_DIRECT' && message.entry) {
      const entryId = message.entry.id || message.entry.url || '';
      const now = Date.now();
      if (entryId && entryId === lastForwardedBookmarkId && now - lastForwardedBookmarkTime < 1500) {
        sendResponse({ success: true, deduped: true });
        return;
      }
      lastForwardedBookmarkId = entryId;
      lastForwardedBookmarkTime = now;

      postSameWindowMessage({
        type: 'APP_DIRECTORY_NEW_BOOKMARK',
        entry: message.entry
      });
      sendResponse({ success: true });
    } else if (message && message.type === 'RECORD_BOOKMARK_VISIT') {
      postSameWindowMessage({
        type: 'APP_DIRECTORY_RECORD_VISIT',
        id: message.id,
        url: message.url
      });
      sendResponse({ success: true });
    }
  } catch (_) {}
};

try {
  if (isExtensionContextValid() && chrome.runtime?.onMessage) {
    chrome.runtime.onMessage.addListener(onRuntimeMessage);
  }
} catch (_) {}

// Auto-sync whenever user focuses or switches back to this tab
window.addEventListener('focus', onFocus);
document.addEventListener('visibilitychange', onVisibilityChange);

// 100% event-driven sync on storage change (zero timer wakeups / zero idle battery consumption)
const onStorageChanged = (changes: { [key: string]: chrome.storage.StorageChange }, areaName: string): void => {
  try {
    if (!isExtensionContextValid()) return;
    if (areaName === 'local') {
      if (changes.ad_pending_bookmarks) {
        const newPending = changes.ad_pending_bookmarks.newValue;
        if (Array.isArray(newPending) && newPending.length > 0) {
          checkAndIngestPending();
        }
      }
      if (
        changes.ad_gemini_api_key ||
        changes.ad_gemini_model ||
        changes.ad_gemini_fallback_models ||
        changes.ad_discovered_models ||
        changes.ad_brave_api_key ||
        changes.ad_auto_classify
      ) {
        pushSettingsToWebapp();
      }
    }
  } catch (_) {}
};

try {
  if (isExtensionContextValid() && chrome.storage?.onChanged) {
    chrome.storage.onChanged.addListener(onStorageChanged);
  }
} catch (_) {}

// Global cleanup handler for future reloads/injections
(window as any).__APP_DIRECTORY_BRIDGE_CLEANUP__ = () => {
  try {
    window.removeEventListener('message', onWindowMessage);
    window.removeEventListener('app-directory-bridge-message', onFileBridgeMessage);
    window.removeEventListener('focus', onFocus);
    document.removeEventListener('visibilitychange', onVisibilityChange);
    if (typeof chrome !== 'undefined' && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.removeListener(onRuntimeMessage);
    }
    if (typeof chrome !== 'undefined' && chrome.storage?.onChanged) {
      chrome.storage.onChanged.removeListener(onStorageChanged);
    }
  } catch (_) {}
};

// Initial ping to request App Directory state and push extension settings if already loaded
setTimeout(() => {
  if (isExtensionContextValid()) {
    postSameWindowMessage({ type: 'APP_DIRECTORY_PING' });
    pushSettingsToWebapp();
  }
}, 300);
