"use strict";
(() => {
  // src/extension/pageUtils.ts
  function postSameWindowMessage(payload) {
    if (typeof window === "undefined") return;
    if (window.location.protocol === "file:") {
      window.dispatchEvent(new CustomEvent("app-directory-bridge-message", { detail: payload }));
      return;
    }
    if (typeof window.postMessage === "function" && window.location.origin && window.location.origin !== "null") {
      window.postMessage(payload, window.location.origin);
    }
  }

  // src/extension/bridge.ts
  if (typeof window.__APP_DIRECTORY_BRIDGE_CLEANUP__ === "function") {
    try {
      window.__APP_DIRECTORY_BRIDGE_CLEANUP__();
    } catch (_) {
    }
  }
  function isExtensionContextValid() {
    try {
      return typeof chrome !== "undefined" && typeof chrome.runtime !== "undefined" && !!chrome.runtime.id;
    } catch {
      return false;
    }
  }
  function onFocus() {
    checkAndIngestPending();
  }
  function onVisibilityChange() {
    if (document.visibilityState === "visible") {
      checkAndIngestPending();
    }
  }
  function cleanupListeners() {
    try {
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
    } catch (_) {
    }
  }
  function getBridgeOrigin() {
    if (typeof window === "undefined") return "unknown";
    return window.location.protocol === "file:" ? "file://" : window.location.origin;
  }
  function checkAndIngestPending() {
    if (!isExtensionContextValid()) {
      cleanupListeners();
      return;
    }
    try {
      chrome.runtime.sendMessage({
        type: "GET_PENDING_BOOKMARKS",
        origin: getBridgeOrigin()
      }, (response) => {
        try {
          if (!isExtensionContextValid()) return;
          if (chrome.runtime.lastError) return;
          if (response && Array.isArray(response.pendingEntries) && response.pendingEntries.length > 0) {
            postSameWindowMessage({
              type: "APP_DIRECTORY_INGEST_PENDING",
              entries: response.pendingEntries
            });
          }
        } catch (_) {
        }
      });
    } catch (_) {
      cleanupListeners();
    }
  }
  function pushSettingsToWebapp() {
    if (!isExtensionContextValid()) return;
    try {
      chrome.runtime.sendMessage({ type: "GET_SETTINGS" }, (response) => {
        if (!isExtensionContextValid() || chrome.runtime.lastError) return;
        if (response) {
          postSameWindowMessage({
            type: "APP_DIRECTORY_EXTENSION_SETTINGS",
            settings: response
          });
        }
      });
    } catch (_) {
    }
  }
  var handleBridgePayload = (data) => {
    if (!isExtensionContextValid()) return;
    if (!data || typeof data !== "object") return;
    const { type, folders, categories, entries, entryIds, settings } = data;
    if (type === "APP_DIRECTORY_SYNC_RESPONSE" || type === "APP_DIRECTORY_READY") {
      try {
        chrome.runtime.sendMessage(
          {
            type: "CACHE_APP_DIRECTORY_STATE",
            folders: folders || [],
            categories: categories || [],
            entries: Array.isArray(entries) ? entries : []
          },
          () => {
            void chrome.runtime?.lastError;
          }
        );
      } catch (_) {
      }
      checkAndIngestPending();
    } else if (type === "APP_DIRECTORY_INGEST_SUCCESS") {
      try {
        chrome.runtime.sendMessage(
          {
            type: "MARK_PENDING_INGESTED",
            origin: getBridgeOrigin(),
            entryIds: Array.isArray(entryIds) ? entryIds : []
          },
          () => {
            void chrome.runtime?.lastError;
          }
        );
      } catch (_) {
      }
    } else if (type === "APP_DIRECTORY_SAVE_SETTINGS") {
      try {
        chrome.runtime.sendMessage(
          {
            type: "SAVE_SETTINGS",
            settings: settings || {}
          },
          () => {
            void chrome.runtime?.lastError;
          }
        );
      } catch (_) {
      }
    } else if (type === "APP_DIRECTORY_REQUEST_SETTINGS") {
      pushSettingsToWebapp();
    }
  };
  var onWindowMessage = (event) => {
    if (!isExtensionContextValid()) return;
    if (event.source !== window) return;
    if (window.location.protocol === "file:") return;
    if (!window.location.origin || window.location.origin === "null") return;
    if (event.origin !== window.location.origin) return;
    handleBridgePayload(event.data);
  };
  window.addEventListener("message", onWindowMessage);
  var onFileBridgeMessage = (event) => {
    if (window.location.protocol !== "file:") return;
    handleBridgePayload(event.detail);
  };
  if (window.location.protocol === "file:") {
    window.addEventListener("app-directory-bridge-message", onFileBridgeMessage);
  }
  var lastForwardedBookmarkId = "";
  var lastForwardedBookmarkTime = 0;
  var onRuntimeMessage = (message, _sender, sendResponse) => {
    try {
      if (!isExtensionContextValid()) return;
      if (message && message.type === "SAVE_BOOKMARK_DIRECT" && message.entry) {
        const entryId = message.entry.id || message.entry.url || "";
        const now = Date.now();
        if (entryId && entryId === lastForwardedBookmarkId && now - lastForwardedBookmarkTime < 1500) {
          sendResponse({ success: true, deduped: true });
          return;
        }
        lastForwardedBookmarkId = entryId;
        lastForwardedBookmarkTime = now;
        postSameWindowMessage({
          type: "APP_DIRECTORY_NEW_BOOKMARK",
          entry: message.entry
        });
        sendResponse({ success: true });
      } else if (message && message.type === "RECORD_BOOKMARK_VISIT") {
        postSameWindowMessage({
          type: "APP_DIRECTORY_RECORD_VISIT",
          id: message.id,
          url: message.url
        });
        sendResponse({ success: true });
      }
    } catch (_) {
    }
  };
  try {
    if (isExtensionContextValid() && chrome.runtime?.onMessage) {
      chrome.runtime.onMessage.addListener(onRuntimeMessage);
    }
  } catch (_) {
  }
  window.addEventListener("focus", onFocus);
  document.addEventListener("visibilitychange", onVisibilityChange);
  var onStorageChanged = (changes, areaName) => {
    try {
      if (!isExtensionContextValid()) return;
      if (areaName === "local") {
        if (changes.ad_pending_bookmarks) {
          const newPending = changes.ad_pending_bookmarks.newValue;
          if (Array.isArray(newPending) && newPending.length > 0) {
            checkAndIngestPending();
          }
        }
        if (changes.ad_gemini_api_key || changes.ad_gemini_model || changes.ad_gemini_fallback_models || changes.ad_discovered_models || changes.ad_brave_api_key || changes.ad_auto_classify) {
          pushSettingsToWebapp();
        }
      }
    } catch (_) {
    }
  };
  try {
    if (isExtensionContextValid() && chrome.storage?.onChanged) {
      chrome.storage.onChanged.addListener(onStorageChanged);
    }
  } catch (_) {
  }
  window.__APP_DIRECTORY_BRIDGE_CLEANUP__ = () => {
    try {
      window.removeEventListener("message", onWindowMessage);
      window.removeEventListener("app-directory-bridge-message", onFileBridgeMessage);
      window.removeEventListener("focus", onFocus);
      document.removeEventListener("visibilitychange", onVisibilityChange);
      if (typeof chrome !== "undefined" && chrome.runtime?.onMessage) {
        chrome.runtime.onMessage.removeListener(onRuntimeMessage);
      }
      if (typeof chrome !== "undefined" && chrome.storage?.onChanged) {
        chrome.storage.onChanged.removeListener(onStorageChanged);
      }
    } catch (_) {
    }
  };
  setTimeout(() => {
    if (isExtensionContextValid()) {
      postSameWindowMessage({ type: "APP_DIRECTORY_PING" });
      pushSettingsToWebapp();
    }
  }, 300);
})();
//# sourceMappingURL=bridge.js.map
