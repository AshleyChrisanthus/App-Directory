"use strict";
(() => {
  var __defProp = Object.defineProperty;
  var __defNormalProp = (obj, key, value) => key in obj ? __defProp(obj, key, { enumerable: true, configurable: true, writable: true, value }) : obj[key] = value;
  var __publicField = (obj, key, value) => __defNormalProp(obj, typeof key !== "symbol" ? key + "" : key, value);

  // src/core/constants.ts
  var STORAGE_KEY = "appDirectory_entries";
  var THEME_KEY = "appDirectory_theme";
  var STORAGE_FOLDERS_KEY = "appDirectory_folders";
  var SIDEBAR_STATE_KEY = "appDirectory_sidebarCollapsed";
  var FILTER_MODE_KEY = "app_directory_cat_filter_mode";
  var PIN_FAVORITES_KEY = "appDirectory_pinFavorites";
  var INSIGHTS_STATE_KEY = "app_directory_insights_open";
  var ACTIVE_PRESET_KEY = "appDirectory_activePreset";
  var CUSTOM_THEME_KEY = "appDirectory_customTheme";
  var CAT_COLORS_KEY = "appDirectory_categoryColors";
  var VIEW_LAYOUT_KEY = "app_directory_view_layout";
  var DEFAULT_CATEGORIES = [
    "Development",
    "Social",
    "News",
    "Entertainment",
    "Productivity",
    "Other"
  ];
  var DEFAULT_FOLDERS = [
    { id: "f-work", name: "Work", icon: "\u{1F4BC}", color: "#0a84ff", dateAdded: "2026-01-01T00:00:00.000Z" },
    { id: "f-personal", name: "Personal", icon: "\u{1F3E0}", color: "#10b981", dateAdded: "2026-01-01T00:00:00.000Z" },
    { id: "f-research", name: "Research", icon: "\u{1F52C}", color: "#88c0d0", dateAdded: "2026-01-01T00:00:00.000Z" }
  ];
  var KNOWN_APP_ICONS = [
    {
      test: (url) => /notebook(lm)?\.google\.com|google\.com\/notebooklm/i.test(url),
      icon: "https://notebooklm.google.com/_/static/branding/v4/dark_mode/favicon/apple-touch-icon.png"
    },
    {
      test: (url) => /gemini\.google\.com|bard\.google\.com/i.test(url),
      icon: "https://www.gstatic.com/lamda/images/favicon_v1_150160cddff7f294ce30.svg"
    },
    {
      test: (url) => /drive\.google\.com/i.test(url),
      icon: "https://ssl.gstatic.com/docs/doclist/images/drive_2022q3_32dp.png"
    },
    {
      test: (url) => /docs\.google\.com\/(document|d\/)/i.test(url),
      icon: "https://ssl.gstatic.com/docs/documents/images/kix-favicon7.ico"
    },
    {
      test: (url) => /sheets\.google\.com|docs\.google\.com\/spreadsheets/i.test(url),
      icon: "https://ssl.gstatic.com/docs/spreadsheets/images/favicon_table_auto_sized.ico"
    },
    {
      test: (url) => /slides\.google\.com|docs\.google\.com\/presentation/i.test(url),
      icon: "https://ssl.gstatic.com/docs/presentations/images/favicon_show_auto_sized.ico"
    },
    {
      test: (url) => /keep\.google\.com/i.test(url),
      icon: "https://ssl.gstatic.com/keep/keep_2020q4v2.ico"
    },
    {
      test: (url) => /colab\.research\.google\.com/i.test(url),
      icon: "https://colab.research.google.com/img/favicon.ico"
    },
    {
      test: (url) => /meet\.google\.com/i.test(url),
      icon: "https://fonts.gstatic.com/s/i/productlogos/meet_2020q4/v6/web-512dp/logo_meet_2020q4_color_2x_web_512dp.png"
    },
    {
      test: (url) => /mail\.google\.com/i.test(url),
      icon: "https://ssl.gstatic.com/ui/v1/icons/mail/rfr/gmail.ico"
    },
    {
      test: (url) => /calendar\.google\.com/i.test(url),
      icon: "https://calendar.google.com/googlecalendar/images/favicons_2020q4/calendar_31.ico"
    },
    {
      test: (url) => /music\.youtube\.com/i.test(url),
      icon: "https://music.youtube.com/img/favicon_144.png"
    },
    {
      test: (url) => /photos\.google\.com/i.test(url),
      icon: "https://ssl.gstatic.com/social/photosui/images/logo/1x/photos_96dp.png"
    },
    {
      test: (url) => /maps\.google\.com/i.test(url),
      icon: "https://maps.gstatic.com/mapfiles/maps_lite/pwa/icons/pwa_icon_192.png"
    },
    {
      test: (url) => /chatgpt\.com|chat\.openai\.com/i.test(url),
      icon: "https://chatgpt.com/favicon.ico"
    },
    {
      test: (url) => /claude\.ai/i.test(url),
      icon: "https://claude.ai/favicon.ico"
    },
    {
      test: (url) => /github\.com/i.test(url),
      icon: "https://github.githubassets.com/favicons/favicon.svg"
    }
  ];

  // src/core/state.ts
  var AppState = class {
    constructor() {
      __publicField(this, "entries", []);
      __publicField(this, "folders", [...DEFAULT_FOLDERS]);
      __publicField(this, "activeFolderId", "all");
      __publicField(this, "editingFolderId", null);
      __publicField(this, "editingId", null);
      __publicField(this, "selectedCategories", []);
      __publicField(this, "selectedModalFolderIds", []);
      __publicField(this, "includeHiddenInSearch", false);
      __publicField(this, "selectedFilterCategories", /* @__PURE__ */ new Set());
      __publicField(this, "catFilterMode", localStorage.getItem(FILTER_MODE_KEY) || "union");
      __publicField(this, "pinFavorites", localStorage.getItem(PIN_FAVORITES_KEY) === "true");
      __publicField(this, "isInsightsOpen", localStorage.getItem(INSIGHTS_STATE_KEY) === "true");
      __publicField(this, "pendingIcons", /* @__PURE__ */ new Map());
      __publicField(this, "currentViewMode", localStorage.getItem(VIEW_LAYOUT_KEY) || "cards");
      __publicField(this, "customThemeColors", {});
      __publicField(this, "categoryColors", {});
      __publicField(this, "activeThemePreset", localStorage.getItem(ACTIVE_PRESET_KEY) || "default");
    }
  };
  var state = new AppState();

  // src/utils/collections.ts
  var SPECIAL_FOLDER_IDS = /* @__PURE__ */ new Set(["all", "favorites", "unorganized", "broken"]);
  function isUserCollectionId(id) {
    return Boolean(id) && !SPECIAL_FOLDER_IDS.has(id);
  }
  function getEntryFolderIds(entry) {
    if (!entry) return [];
    if (Array.isArray(entry.folderIds)) {
      const seen = /* @__PURE__ */ new Set();
      const clean = [];
      for (const raw of entry.folderIds) {
        if (typeof raw === "string") {
          const trimmed = raw.trim();
          if (trimmed && !seen.has(trimmed)) {
            seen.add(trimmed);
            clean.push(trimmed);
          }
        }
      }
      return clean;
    }
    if (typeof entry.folderId === "string" && entry.folderId.trim()) {
      return [entry.folderId.trim()];
    }
    return [];
  }
  function entryBelongsToCollection(entry, folderId) {
    return getEntryFolderIds(entry).includes(folderId);
  }
  function syncLegacyFolderFields(entry, folderIds, hiddenFromMain) {
    const seen = /* @__PURE__ */ new Set();
    const cleanIds = [];
    for (const raw of folderIds) {
      if (typeof raw === "string") {
        const trimmed = raw.trim();
        if (trimmed && !seen.has(trimmed)) {
          seen.add(trimmed);
          cleanIds.push(trimmed);
        }
      }
    }
    entry.folderIds = cleanIds;
    entry.folderId = cleanIds[0] ?? null;
    entry.hiddenFromMain = cleanIds.length > 0 ? Boolean(hiddenFromMain ?? entry.hiddenFromMain) : false;
    return entry;
  }

  // src/core/idb.ts
  var IDB_DB_NAME = "app_directory_db";
  var IDB_VERSION = 2;
  var STORE_ENTRIES = "entries";
  var STORE_FOLDERS = "folders";
  var STORE_HANDLES = "handles";
  var dbInstance = null;
  var dbOpeningPromise = null;
  function openAppDB() {
    if (dbInstance) {
      return Promise.resolve(dbInstance);
    }
    if (dbOpeningPromise) {
      return dbOpeningPromise;
    }
    dbOpeningPromise = new Promise((resolve, reject) => {
      if (typeof indexedDB === "undefined") {
        return reject(new Error("IndexedDB is not supported in this environment"));
      }
      const req = indexedDB.open(IDB_DB_NAME, IDB_VERSION);
      req.onupgradeneeded = (e) => {
        const db = e.target.result;
        if (!db.objectStoreNames.contains(STORE_HANDLES)) {
          db.createObjectStore(STORE_HANDLES);
        }
        if (!db.objectStoreNames.contains(STORE_ENTRIES)) {
          db.createObjectStore(STORE_ENTRIES, { keyPath: "id" });
        }
        if (!db.objectStoreNames.contains(STORE_FOLDERS)) {
          db.createObjectStore(STORE_FOLDERS, { keyPath: "id" });
        }
      };
      req.onsuccess = () => {
        dbInstance = req.result;
        dbOpeningPromise = null;
        dbInstance.onversionchange = () => {
          dbInstance?.close();
          dbInstance = null;
        };
        resolve(dbInstance);
      };
      req.onerror = () => {
        dbOpeningPromise = null;
        reject(req.error);
      };
      req.onblocked = () => {
        console.warn("[IndexedDB] Database upgrade blocked by another tab");
      };
    });
    return dbOpeningPromise;
  }
  async function idbGetAllEntries() {
    const db = await openAppDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, "readonly");
      const store = tx.objectStore(STORE_ENTRIES);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSetAllEntries(entries) {
    const db = await openAppDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_ENTRIES, "readwrite");
      const store = tx.objectStore(STORE_ENTRIES);
      store.clear();
      for (const entry of entries) {
        if (entry) {
          if (!entry.id) {
            entry.id = "entry_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
          }
          store.put(entry);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  async function idbGetAllFolders() {
    const db = await openAppDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_FOLDERS, "readonly");
      const store = tx.objectStore(STORE_FOLDERS);
      const req = store.getAll();
      req.onsuccess = () => resolve(req.result || []);
      req.onerror = () => reject(req.error);
    });
  }
  async function idbSetAllFolders(folders) {
    const db = await openAppDB();
    return new Promise((resolve, reject) => {
      const tx = db.transaction(STORE_FOLDERS, "readwrite");
      const store = tx.objectStore(STORE_FOLDERS);
      store.clear();
      for (const folder of folders) {
        if (folder) {
          if (!folder.id) {
            folder.id = "folder_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
          }
          store.put(folder);
        }
      }
      tx.oncomplete = () => resolve();
      tx.onerror = () => reject(tx.error);
      tx.onabort = () => reject(tx.error);
    });
  }
  async function idbGetHandle(key) {
    try {
      const db = await openAppDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_HANDLES, "readonly");
        const store = tx.objectStore(STORE_HANDLES);
        const req = store.get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => resolve(null);
      });
    } catch {
      return null;
    }
  }
  async function idbSaveHandle(key, handle) {
    try {
      const db = await openAppDB();
      return new Promise((resolve) => {
        const tx = db.transaction(STORE_HANDLES, "readwrite");
        const store = tx.objectStore(STORE_HANDLES);
        const req = store.put(handle, key);
        req.onsuccess = () => resolve(true);
        req.onerror = () => resolve(false);
      });
    } catch {
      return false;
    }
  }

  // src/core/storage.ts
  var MIGRATED_FLAG_KEY = "appDirectory_idb_migrated";
  var broadcastChannel = null;
  try {
    if (typeof BroadcastChannel !== "undefined") {
      broadcastChannel = new BroadcastChannel("app_directory_sync_v1");
    }
  } catch (_) {
  }
  function notifyOtherTabs(type = "SYNC_DATA") {
    if (broadcastChannel) {
      try {
        broadcastChannel.postMessage({ type });
      } catch (_) {
      }
    }
  }
  function onBroadcastMessage(handler) {
    if (broadcastChannel) {
      broadcastChannel.onmessage = (event) => {
        if (event.data) {
          handler(event.data);
        }
      };
    }
  }
  function migrateEntry(entry) {
    if (!entry) return null;
    if (!entry.id) {
      entry.id = "entry_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 9);
    }
    if (!entry.categories) {
      if (entry.category && typeof entry.category === "string") {
        entry.categories = [entry.category.trim()];
      } else {
        entry.categories = [];
      }
    }
    delete entry.category;
    if (entry.iconUrl || entry.icon) {
      entry.iconUrl = entry.iconUrl || entry.icon;
      if (entry.icon && (entry.icon === entry.iconUrl || !entry.customIcon)) {
        delete entry.icon;
      }
    }
    const folderIds = getEntryFolderIds(entry);
    syncLegacyFolderFields(entry, folderIds, Boolean(entry.hiddenFromMain));
    return entry;
  }
  function getLatestStoredEntries() {
    if (state.entries && state.entries.length > 0) {
      return [...state.entries];
    }
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      if (raw) {
        const list = JSON.parse(raw);
        if (Array.isArray(list) && list.length > 0) {
          return list.map(migrateEntry).filter(Boolean);
        }
      }
    } catch (_) {
    }
    return [...state.entries || []];
  }
  async function initStorage() {
    try {
      await openAppDB();
      let entries = await idbGetAllEntries();
      let folders = await idbGetAllFolders();
      if (entries.length > 0) {
        let needsMigrationWrite = false;
        entries = entries.map((raw) => {
          const rawAny = raw;
          const hadFolderIds = Array.isArray(rawAny?.folderIds);
          const normalizedIds = getEntryFolderIds(rawAny);
          const expectedLegacyId = normalizedIds[0] ?? null;
          const rawFolderId = rawAny?.folderId || null;
          const hadOrphanHidden = Boolean(rawAny?.hiddenFromMain) && normalizedIds.length === 0;
          const hadDirtyIds = hadFolderIds && rawAny.folderIds.length !== normalizedIds.length;
          if (!hadFolderIds || rawFolderId !== expectedLegacyId || hadOrphanHidden || hadDirtyIds) {
            needsMigrationWrite = true;
          }
          return migrateEntry({ ...rawAny });
        }).filter(Boolean);
        if (needsMigrationWrite) {
          await idbSetAllEntries(entries);
        }
      }
      const alreadyMigrated = localStorage.getItem(MIGRATED_FLAG_KEY) === "true";
      if (entries.length === 0 && !alreadyMigrated) {
        try {
          const rawEntries = localStorage.getItem(STORAGE_KEY);
          if (rawEntries) {
            const parsed = JSON.parse(rawEntries);
            if (Array.isArray(parsed) && parsed.length > 0) {
              const migrated = parsed.map(migrateEntry).filter(Boolean);
              if (migrated.length > 0) {
                await idbSetAllEntries(migrated);
                entries = migrated;
                console.log(`[Storage] Auto-migrated ${entries.length} entries from localStorage to IndexedDB.`);
              }
            }
          }
        } catch (err) {
          console.warn("[Storage] Error reading localStorage during entries migration:", err);
        }
      }
      if (folders.length === 0) {
        try {
          const rawFolders = localStorage.getItem(STORAGE_FOLDERS_KEY);
          if (rawFolders) {
            const parsed = JSON.parse(rawFolders);
            if (Array.isArray(parsed) && parsed.length > 0) {
              await idbSetAllFolders(parsed);
              folders = parsed;
              console.log(`[Storage] Auto-migrated ${folders.length} folders from localStorage to IndexedDB.`);
            }
          }
        } catch (err) {
          console.warn("[Storage] Error reading localStorage during folders migration:", err);
        }
        if (folders.length === 0) {
          folders = [...DEFAULT_FOLDERS];
          await idbSetAllFolders(folders);
        }
      }
      if (!alreadyMigrated && (entries.length > 0 || folders.length > 0)) {
        try {
          localStorage.setItem(MIGRATED_FLAG_KEY, "true");
          localStorage.removeItem(STORAGE_KEY);
          localStorage.removeItem(STORAGE_FOLDERS_KEY);
        } catch (_) {
        }
      }
      state.entries = entries;
      state.folders = folders;
    } catch (err) {
      console.error("[Storage] IndexedDB initialization failed, falling back to localStorage:", err);
      loadFallbackFromLocalStorage();
    }
  }
  function loadFallbackFromLocalStorage() {
    try {
      const raw = localStorage.getItem(STORAGE_KEY);
      const list = raw ? JSON.parse(raw) : [];
      state.entries = Array.isArray(list) ? list.map(migrateEntry).filter(Boolean) : [];
    } catch {
      state.entries = [];
    }
    try {
      const rawF = localStorage.getItem(STORAGE_FOLDERS_KEY);
      const fList = rawF ? JSON.parse(rawF) : null;
      state.folders = Array.isArray(fList) && fList.length > 0 ? fList : [...DEFAULT_FOLDERS];
    } catch {
      state.folders = [...DEFAULT_FOLDERS];
    }
  }
  async function reloadFromStorage() {
    try {
      const [entries, folders] = await Promise.all([idbGetAllEntries(), idbGetAllFolders()]);
      state.entries = entries.map((e) => migrateEntry({ ...e })).filter(Boolean);
      if (folders && folders.length > 0) {
        state.folders = folders;
      }
    } catch (err) {
      console.warn("[Storage] Failed to reload from IndexedDB:", err);
    }
  }
  function loadEntries() {
    return state.entries;
  }
  function saveEntries(targetList = null) {
    if (targetList) {
      state.entries = targetList;
    } else if (!state.entries) {
      state.entries = [];
    }
    return idbSetAllEntries(state.entries).then(() => {
      notifyOtherTabs("SYNC_DATA");
      try {
        if (typeof window.__APP_SYNC_MANAGER__ !== "undefined") {
          window.__APP_SYNC_MANAGER__.schedulePush();
        }
      } catch (_) {
      }
    }).catch((err) => {
      console.error("[Storage] Failed to save entries to IndexedDB:", err);
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify(state.entries));
      } catch (_) {
      }
    });
  }
  function loadFolders() {
    return state.folders;
  }
  function saveFolders(data = state.folders, notify = true) {
    state.folders = data;
    return idbSetAllFolders(state.folders).then(() => {
      if (notify) notifyOtherTabs("SYNC_DATA");
      try {
        if (typeof window.__APP_SYNC_MANAGER__ !== "undefined") {
          window.__APP_SYNC_MANAGER__.schedulePush();
        }
      } catch (_) {
      }
    }).catch((err) => {
      console.error("[Storage] Failed to save folders to IndexedDB:", err);
      try {
        localStorage.setItem(STORAGE_FOLDERS_KEY, JSON.stringify(state.folders));
      } catch (_) {
      }
    });
  }

  // src/utils/dom.ts
  var shortDateFormatter = typeof Intl !== "undefined" ? new Intl.DateTimeFormat(void 0, {
    year: "numeric",
    month: "short",
    day: "numeric"
  }) : null;
  var fullDateFormatter = typeof Intl !== "undefined" ? new Intl.DateTimeFormat(void 0, {
    year: "numeric",
    month: "short",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit"
  }) : null;
  var shortDateCache = /* @__PURE__ */ new Map();
  var fullDateCache = /* @__PURE__ */ new Map();
  var domainCache = /* @__PURE__ */ new Map();
  function escapeHtml(str) {
    if (!str) return "";
    return String(str).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#39;");
  }
  function showToast(message, duration = 3e3) {
    const container = document.getElementById("toastContainer");
    if (!container) return;
    const toast = document.createElement("div");
    toast.className = "toast";
    toast.textContent = message;
    container.appendChild(toast);
    setTimeout(() => toast.remove(), duration);
  }
  function generateId() {
    return typeof crypto !== "undefined" && crypto.randomUUID ? crypto.randomUUID() : "xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx".replace(/[xy]/g, (c) => {
      const r = Math.random() * 16 | 0;
      return (c === "x" ? r : r & 3 | 8).toString(16);
    });
  }
  function formatDate(iso) {
    if (!iso) return "\u2014";
    const cached = shortDateCache.get(iso);
    if (cached) return cached;
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return "\u2014";
    const formatted = shortDateFormatter ? shortDateFormatter.format(ts) : new Date(ts).toLocaleDateString();
    shortDateCache.set(iso, formatted);
    return formatted;
  }
  function formatDateFull(iso) {
    if (!iso) return "\u2014";
    const cached = fullDateCache.get(iso);
    if (cached) return cached;
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return "\u2014";
    const formatted = fullDateFormatter ? fullDateFormatter.format(ts) : new Date(ts).toLocaleString();
    fullDateCache.set(iso, formatted);
    return formatted;
  }
  function timeAgo(iso) {
    if (!iso) return "";
    const ts = Date.parse(iso);
    if (Number.isNaN(ts)) return "";
    const diff = Date.now() - ts;
    const mins = Math.floor(diff / 6e4);
    if (mins < 1) return "just now";
    if (mins < 60) return `${mins}m ago`;
    const hrs = Math.floor(mins / 60);
    if (hrs < 24) return `${hrs}h ago`;
    const days = Math.floor(hrs / 24);
    if (days < 30) return `${days}d ago`;
    return formatDate(iso);
  }
  function ensureProtocol(url) {
    if (!url) return "";
    let clean = url.trim();
    if (!/^https?:\/\//i.test(clean)) {
      clean = "https://" + clean;
    }
    return clean;
  }
  function getDomain(url) {
    if (!url) return "";
    const cached = domainCache.get(url);
    if (cached !== void 0) return cached;
    try {
      const host = new URL(ensureProtocol(url)).hostname;
      domainCache.set(url, host);
      return host;
    } catch {
      domainCache.set(url, url);
      return url;
    }
  }
  function getFaviconUrl(url) {
    if (!url) return "";
    try {
      const full = ensureProtocol(url);
      for (const entry of KNOWN_APP_ICONS) {
        if (entry.test(full)) {
          return entry.icon;
        }
      }
      return `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
        full
      )}&size=128`;
    } catch {
      return "";
    }
  }

  // src/modules/theme/presets.ts
  var THEME_PRESETS = [
    {
      id: "default",
      name: "Modern Apple",
      desc: "Clean porcelain slate & sleek dark glassmorphism",
      dark: {
        "--bg-primary": "#0d0d0f",
        "--bg-secondary": "#1c1c1e",
        "--card-bg": "#1c1c1e",
        "--bg-hover": "#3a3a3c",
        "--text-primary": "#f5f5f7",
        "--text-secondary": "#a1a1a6",
        "--border-light": "#2c2c2e",
        "--accent": "#0a84ff",
        "--accent-hover": "#409cff",
        "--tag-bg": "rgba(10,132,255,0.15)",
        "--tag-text": "#0a84ff"
      },
      light: {
        "--bg-primary": "#f5f5f7",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#e8e8ec",
        "--text-primary": "#1d1d1f",
        "--text-secondary": "#6e6e73",
        "--border-light": "#e5e5ea",
        "--accent": "#0071e3",
        "--accent-hover": "#0077ed",
        "--tag-bg": "rgba(0,113,227,0.1)",
        "--tag-text": "#0071e3"
      },
      swatches: {
        dark: ["#0d0d0f", "#1c1c1e", "#0a84ff", "#f5f5f7"],
        light: ["#f5f5f7", "#ffffff", "#0071e3", "#1d1d1f"]
      }
    },
    {
      id: "midnight-sapphire",
      name: "Ocean Sapphire",
      desc: "Deep navy obsidian & crisp polar azure",
      dark: {
        "--bg-primary": "#0b1329",
        "--bg-secondary": "#111c44",
        "--card-bg": "#152259",
        "--bg-hover": "#1e2f75",
        "--text-primary": "#f0f9ff",
        "--text-secondary": "#94a3b8",
        "--border-light": "#1e293b",
        "--accent": "#38bdf8",
        "--accent-hover": "#7dd3fc",
        "--tag-bg": "rgba(56,189,248,0.15)",
        "--tag-text": "#38bdf8"
      },
      light: {
        "--bg-primary": "#f0f7ff",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#e0f0fe",
        "--text-primary": "#0c2744",
        "--text-secondary": "#486581",
        "--border-light": "#d0e5f9",
        "--accent": "#0284c7",
        "--accent-hover": "#0369a1",
        "--tag-bg": "rgba(2,132,199,0.12)",
        "--tag-text": "#0284c7"
      },
      swatches: {
        dark: ["#0b1329", "#152259", "#38bdf8", "#f0f9ff"],
        light: ["#f0f7ff", "#ffffff", "#0284c7", "#0c2744"]
      }
    },
    {
      id: "cyberpunk-neon",
      name: "Cyberpunk Neon",
      desc: "Onyx night & vivid fuchsia / magenta",
      dark: {
        "--bg-primary": "#09090b",
        "--bg-secondary": "#18181b",
        "--card-bg": "#18181b",
        "--bg-hover": "#27272a",
        "--text-primary": "#fafafa",
        "--text-secondary": "#a1a1aa",
        "--border-light": "#27272a",
        "--accent": "#ec4899",
        "--accent-hover": "#f472b6",
        "--tag-bg": "rgba(236,72,153,0.18)",
        "--tag-text": "#f472b6"
      },
      light: {
        "--bg-primary": "#fdf4f8",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#fce7f3",
        "--text-primary": "#3f0c2c",
        "--text-secondary": "#831843",
        "--border-light": "#fbcfe8",
        "--accent": "#db2777",
        "--accent-hover": "#be185d",
        "--tag-bg": "rgba(219,39,119,0.12)",
        "--tag-text": "#db2777"
      },
      swatches: {
        dark: ["#09090b", "#18181b", "#ec4899", "#fafafa"],
        light: ["#fdf4f8", "#ffffff", "#db2777", "#3f0c2c"]
      }
    },
    {
      id: "emerald-forest",
      name: "Emerald Forest",
      desc: "Deep pine woods & fresh botanical sage",
      dark: {
        "--bg-primary": "#041c14",
        "--bg-secondary": "#062c20",
        "--card-bg": "#0b3b2c",
        "--bg-hover": "#124e3c",
        "--text-primary": "#ecfdf5",
        "--text-secondary": "#a7f3d0",
        "--border-light": "#064e3b",
        "--accent": "#10b981",
        "--accent-hover": "#34d399",
        "--tag-bg": "rgba(16,185,129,0.18)",
        "--tag-text": "#34d399"
      },
      light: {
        "--bg-primary": "#f0fdf4",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#dcfce7",
        "--text-primary": "#064e3b",
        "--text-secondary": "#047857",
        "--border-light": "#bbf7d0",
        "--accent": "#059669",
        "--accent-hover": "#047857",
        "--tag-bg": "rgba(5,150,105,0.12)",
        "--tag-text": "#059669"
      },
      swatches: {
        dark: ["#041c14", "#0b3b2c", "#10b981", "#ecfdf5"],
        light: ["#f0fdf4", "#ffffff", "#059669", "#064e3b"]
      }
    },
    {
      id: "sunset-amber",
      name: "Sunset Amber",
      desc: "Volcanic charcoal & warm coral sand",
      dark: {
        "--bg-primary": "#1c1917",
        "--bg-secondary": "#292524",
        "--card-bg": "#292524",
        "--bg-hover": "#44403c",
        "--text-primary": "#fafaf9",
        "--text-secondary": "#a8a29e",
        "--border-light": "#44403c",
        "--accent": "#f97316",
        "--accent-hover": "#fb923c",
        "--tag-bg": "rgba(249,115,22,0.18)",
        "--tag-text": "#fb923c"
      },
      light: {
        "--bg-primary": "#fff7ed",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#ffedd5",
        "--text-primary": "#431407",
        "--text-secondary": "#9a3412",
        "--border-light": "#fed7aa",
        "--accent": "#ea580c",
        "--accent-hover": "#c2410c",
        "--tag-bg": "rgba(234,88,12,0.12)",
        "--tag-text": "#ea580c"
      },
      swatches: {
        dark: ["#1c1917", "#292524", "#f97316", "#fafaf9"],
        light: ["#fff7ed", "#ffffff", "#ea580c", "#431407"]
      }
    },
    {
      id: "rose-velvet",
      name: "Rose Velvet",
      desc: "Plum midnight & delicate blush ros\xE9",
      dark: {
        "--bg-primary": "#1a101f",
        "--bg-secondary": "#291830",
        "--card-bg": "#291830",
        "--bg-hover": "#3d2348",
        "--text-primary": "#fff1f2",
        "--text-secondary": "#fda4af",
        "--border-light": "#4c1d35",
        "--accent": "#f43f5e",
        "--accent-hover": "#fb7185",
        "--tag-bg": "rgba(244,63,94,0.18)",
        "--tag-text": "#fb7185"
      },
      light: {
        "--bg-primary": "#fff1f2",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#ffe4e6",
        "--text-primary": "#4c0519",
        "--text-secondary": "#9f1239",
        "--border-light": "#fecdd3",
        "--accent": "#e11d48",
        "--accent-hover": "#be123c",
        "--tag-bg": "rgba(225,29,72,0.12)",
        "--tag-text": "#e11d48"
      },
      swatches: {
        dark: ["#1a101f", "#291830", "#f43f5e", "#fff1f2"],
        light: ["#fff1f2", "#ffffff", "#e11d48", "#4c0519"]
      }
    },
    {
      id: "nordic-frost",
      name: "Nordic Frost",
      desc: "Polar slate & icy Scandinavian breeze",
      dark: {
        "--bg-primary": "#242933",
        "--bg-secondary": "#2e3440",
        "--card-bg": "#2e3440",
        "--bg-hover": "#3b4252",
        "--text-primary": "#eceff4",
        "--text-secondary": "#d8dee9",
        "--border-light": "#3b4252",
        "--accent": "#88c0d0",
        "--accent-hover": "#81a1c1",
        "--tag-bg": "rgba(136,192,208,0.18)",
        "--tag-text": "#88c0d0"
      },
      light: {
        "--bg-primary": "#f4f6f9",
        "--bg-secondary": "#ffffff",
        "--card-bg": "#ffffff",
        "--bg-hover": "#e5e9f0",
        "--text-primary": "#2e3440",
        "--text-secondary": "#4c566a",
        "--border-light": "#d8dee9",
        "--accent": "#5e81ac",
        "--accent-hover": "#81a1c1",
        "--tag-bg": "rgba(94,129,172,0.12)",
        "--tag-text": "#5e81ac"
      },
      swatches: {
        dark: ["#242933", "#2e3440", "#88c0d0", "#eceff4"],
        light: ["#f4f6f9", "#ffffff", "#5e81ac", "#2e3440"]
      }
    }
  ];

  // src/responsive-ui/atmosphereService.ts
  var RESPONSIVE_UI_CONFIG_KEY = "responsive_ui_config_v1";
  var RESPONSIVE_UI_WEATHER_CACHE_KEY = "responsive_ui_weather_cache_v1";
  var DEFAULT_RESPONSIVE_UI_CONFIG = {
    locationMode: "auto",
    manualLocation: null,
    detectedLocation: null,
    skyOverride: "auto",
    weatherEffects: true,
    showWeatherPill: true,
    showAmbientHeader: false
  };
  var SKY_PALETTES = {
    dawn: {
      baseGradient: "linear-gradient(170deg, #5b6884 0%, #8e8fa8 48%, #e2cfc4 100%)",
      horizonGlow: "radial-gradient(ellipse 85% 45% at 50% 95%, rgba(245, 198, 170, 0.55), transparent 72%)",
      cloudTint: "rgba(255, 240, 234, 0.24)",
      sunGlow: "rgba(255, 200, 145, 0.28)",
      sunPosition: { top: "44%", right: "20%" }
    },
    day: {
      baseGradient: "linear-gradient(175deg, #5d95ce 0%, #8ebde4 52%, #dceaf7 100%)",
      horizonGlow: "radial-gradient(ellipse 90% 45% at 50% 95%, rgba(255, 250, 240, 0.5), transparent 75%)",
      cloudTint: "rgba(255, 255, 255, 0.28)",
      sunGlow: "rgba(255, 246, 205, 0.38)",
      sunPosition: { top: "12%", right: "24%" }
    },
    goldenHour: {
      baseGradient: "linear-gradient(172deg, #4b5d7a 0%, #98868f 44%, #dfb687 100%)",
      horizonGlow: "radial-gradient(ellipse 90% 50% at 45% 96%, rgba(244, 177, 112, 0.55), transparent 72%)",
      cloudTint: "rgba(255, 224, 189, 0.24)",
      sunGlow: "rgba(248, 178, 108, 0.38)",
      sunPosition: { top: "38%", right: "26%" }
    },
    dusk: {
      baseGradient: "linear-gradient(174deg, #4e6987 0%, #7f93a8 50%, #cbb796 100%)",
      horizonGlow: "radial-gradient(ellipse 90% 48% at 55% 96%, rgba(219, 189, 140, 0.55), transparent 74%)",
      cloudTint: "rgba(245, 236, 222, 0.2)",
      sunGlow: "rgba(232, 192, 138, 0.3)",
      sunPosition: { top: "42%", right: "28%" }
    },
    night: {
      baseGradient: "linear-gradient(175deg, #090f1d 0%, #132038 52%, #1f304c 100%)",
      horizonGlow: "radial-gradient(ellipse 90% 45% at 50% 98%, rgba(56, 86, 130, 0.35), transparent 75%)",
      cloudTint: "rgba(148, 173, 212, 0.1)",
      sunGlow: "rgba(186, 210, 245, 0.14)",
      sunPosition: { top: "14%", right: "18%" }
    }
  };
  var DEFAULT_WEATHER = {
    temperature: 22,
    conditionCode: 2,
    conditionText: "Partly cloudy",
    isDay: true,
    high: 25,
    low: 15,
    humidity: 62,
    windSpeed: 14,
    city: "Melbourne",
    hourly: [
      { time: "Now", temp: 22, code: 2, isDay: true },
      { time: "1 PM", temp: 23, code: 2, isDay: true },
      { time: "2 PM", temp: 24, code: 1, isDay: true },
      { time: "3 PM", temp: 25, code: 1, isDay: true },
      { time: "4 PM", temp: 24, code: 2, isDay: true },
      { time: "5 PM", temp: 22, code: 2, isDay: true },
      { time: "6 PM", temp: 20, code: 1, isDay: false }
    ]
  };
  function isValidLocationMode(value) {
    return value === "auto" || value === "once" || value === "manual";
  }
  function isValidSavedLocation(value) {
    if (!value || typeof value !== "object") return false;
    const candidate = value;
    return typeof candidate.lat === "number" && Number.isFinite(candidate.lat) && typeof candidate.lon === "number" && Number.isFinite(candidate.lon) && typeof candidate.name === "string" && candidate.name.length > 0;
  }
  function loadResponsiveUiConfig() {
    try {
      if (typeof localStorage === "undefined") return { ...DEFAULT_RESPONSIVE_UI_CONFIG };
      const raw = localStorage.getItem(RESPONSIVE_UI_CONFIG_KEY);
      if (!raw) return { ...DEFAULT_RESPONSIVE_UI_CONFIG };
      const parsed = JSON.parse(raw);
      return {
        ...DEFAULT_RESPONSIVE_UI_CONFIG,
        ...parsed,
        locationMode: isValidLocationMode(parsed.locationMode) ? parsed.locationMode : DEFAULT_RESPONSIVE_UI_CONFIG.locationMode,
        manualLocation: isValidSavedLocation(parsed.manualLocation) ? parsed.manualLocation : null,
        detectedLocation: isValidSavedLocation(parsed.detectedLocation) ? parsed.detectedLocation : null
      };
    } catch {
      return { ...DEFAULT_RESPONSIVE_UI_CONFIG };
    }
  }
  function saveResponsiveUiConfig(config) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(RESPONSIVE_UI_CONFIG_KEY, JSON.stringify(config));
      }
    } catch {
    }
  }
  function loadCachedWeather() {
    try {
      if (typeof localStorage === "undefined") return null;
      const raw = localStorage.getItem(RESPONSIVE_UI_WEATHER_CACHE_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (typeof parsed.temperature !== "number") return null;
      return parsed;
    } catch {
      return null;
    }
  }
  function saveCachedWeather(weather) {
    try {
      if (typeof localStorage !== "undefined") {
        localStorage.setItem(RESPONSIVE_UI_WEATHER_CACHE_KEY, JSON.stringify(weather));
      }
    } catch {
    }
  }
  function calculateFallbackTimeOfDay(date = /* @__PURE__ */ new Date()) {
    const time = date.getHours() + date.getMinutes() / 60;
    if (time >= 5 && time < 7.5) return "dawn";
    if (time >= 7.5 && time < 16.5) return "day";
    if (time >= 16.5 && time < 18.5) return "goldenHour";
    if (time >= 18.5 && time < 20.5) return "dusk";
    return "night";
  }
  function parseIsoMinutesOfDay(iso) {
    if (!iso || typeof iso !== "string") return null;
    const match = iso.match(/T(\d{2}):(\d{2})/);
    if (!match) return null;
    const hours = Number(match[1]);
    const minutes = Number(match[2]);
    if (!Number.isFinite(hours) || !Number.isFinite(minutes)) return null;
    return hours * 60 + minutes;
  }
  function calculateSolarTimeOfDay(weather, now = /* @__PURE__ */ new Date()) {
    const sunriseMins = parseIsoMinutesOfDay(weather?.sunriseIso);
    const sunsetMins = parseIsoMinutesOfDay(weather?.sunsetIso);
    if (sunriseMins !== null && sunsetMins !== null && typeof weather?.utcOffsetSeconds === "number" && Number.isFinite(weather.utcOffsetSeconds)) {
      const shifted = new Date(now.getTime() + weather.utcOffsetSeconds * 1e3);
      const nowMins = shifted.getUTCHours() * 60 + shifted.getUTCMinutes();
      if (nowMins >= sunriseMins - 45 && nowMins < sunriseMins + 60) return "dawn";
      if (nowMins >= sunriseMins + 60 && nowMins < sunsetMins - 90) return "day";
      if (nowMins >= sunsetMins - 90 && nowMins < sunsetMins + 15) return "goldenHour";
      if (nowMins >= sunsetMins + 15 && nowMins < sunsetMins + 75) return "dusk";
      return "night";
    }
    return calculateFallbackTimeOfDay(now);
  }
  function getSkyPolarity(timeOfDay) {
    return timeOfDay === "night" ? "dark" : "light";
  }
  function getTimeOfDayLabel(timeOfDay) {
    switch (timeOfDay) {
      case "dawn":
        return "Dawn";
      case "day":
        return "Daylight";
      case "goldenHour":
        return "Golden Hour";
      case "dusk":
        return "Dusk";
      case "night":
        return "Night";
    }
  }
  function getWeatherConditionText(code) {
    switch (code) {
      case 0:
        return "Clear sky";
      case 1:
        return "Mainly clear";
      case 2:
        return "Partly cloudy";
      case 3:
        return "Overcast";
      case 45:
      case 48:
        return "Fog & mist";
      case 51:
      case 53:
      case 55:
        return "Light drizzle";
      case 61:
      case 63:
        return "Moderate rain";
      case 65:
        return "Heavy rain";
      case 80:
      case 81:
      case 82:
        return "Rain showers";
      case 71:
      case 73:
      case 75:
      case 85:
      case 86:
        return "Snowfall";
      case 95:
      case 96:
      case 99:
        return "Thunderstorm";
      default:
        return "Fair weather";
    }
  }
  function formatLocationLabel(loc) {
    return [loc.name, loc.region, loc.country].filter(Boolean).join(", ");
  }
  function getLocationLocalTimeLabel(utcOffsetSeconds, now = /* @__PURE__ */ new Date()) {
    if (typeof utcOffsetSeconds === "number" && Number.isFinite(utcOffsetSeconds)) {
      const shifted = new Date(now.getTime() + utcOffsetSeconds * 1e3);
      const day = shifted.toLocaleDateString("en-US", { weekday: "short", timeZone: "UTC" });
      const monthDay = shifted.toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        timeZone: "UTC"
      });
      const time = shifted.toLocaleTimeString("en-US", {
        hour: "numeric",
        minute: "2-digit",
        hour12: true,
        timeZone: "UTC"
      });
      return { day, monthDay, time };
    }
    return {
      day: now.toLocaleDateString("en-US", { weekday: "short" }),
      monthDay: now.toLocaleDateString("en-US", { month: "short", day: "numeric" }),
      time: now.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit", hour12: true })
    };
  }
  async function searchLocations(query) {
    const trimmed = query.trim();
    if (trimmed.length < 2) return [];
    try {
      const res = await fetch(
        `https://geocoding-api.open-meteo.com/v1/search?name=${encodeURIComponent(trimmed)}&count=6&language=en&format=json`
      );
      if (!res.ok) return [];
      const data = await res.json();
      const results = Array.isArray(data?.results) ? data.results : [];
      const seen = /* @__PURE__ */ new Set();
      const locations = [];
      for (const item of results) {
        if (typeof item.latitude !== "number" || typeof item.longitude !== "number" || !item.name) {
          continue;
        }
        const key = `${item.name}|${item.admin1 || ""}|${item.country || ""}`;
        if (seen.has(key)) continue;
        seen.add(key);
        locations.push({
          name: String(item.name),
          region: item.admin1 ? String(item.admin1) : void 0,
          country: item.country ? String(item.country) : void 0,
          lat: item.latitude,
          lon: item.longitude,
          timezone: item.timezone ? String(item.timezone) : void 0
        });
      }
      return locations;
    } catch {
      return [];
    }
  }
  async function reverseGeocodeLocation(lat, lon, fallback = "Local") {
    try {
      const res = await fetch(
        `https://api.bigdatacloud.net/data/reverse-geocode-client?latitude=${lat}&longitude=${lon}&localityLanguage=en`
      );
      if (!res.ok) return { name: fallback, lat, lon };
      const data = await res.json();
      const name = String(data.city || data.locality || data.principalSubdivision || fallback);
      const rawRegion = data.principalSubdivision ? String(data.principalSubdivision) : void 0;
      const region = rawRegion && rawRegion !== name ? rawRegion : void 0;
      const country = data.countryName ? String(data.countryName) : void 0;
      return {
        name,
        region,
        country,
        lat,
        lon
      };
    } catch {
      return { name: fallback, lat, lon };
    }
  }
  async function resolveCityName(lat, lon, fallback = "Local") {
    const loc = await reverseGeocodeLocation(lat, lon, fallback);
    return loc.name;
  }
  function findCurrentHourIndex(hourlyTimes, currentTimeIso) {
    if (!Array.isArray(hourlyTimes) || hourlyTimes.length === 0) return 0;
    const targetPrefix = currentTimeIso ? currentTimeIso.slice(0, 13) : (/* @__PURE__ */ new Date()).toISOString().slice(0, 13);
    const exact = hourlyTimes.findIndex((t) => t.startsWith(targetPrefix));
    if (exact >= 0) return exact;
    const nowHour = (/* @__PURE__ */ new Date()).getHours();
    return Math.min(nowHour, Math.max(0, hourlyTimes.length - 1));
  }
  function formatHourLabelFromIso(iso) {
    const match = iso.match(/T(\d{2}):/);
    if (!match) return iso;
    const hour24 = Number(match[1]);
    const suffix = hour24 >= 12 ? "PM" : "AM";
    const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
    return `${hour12} ${suffix}`;
  }
  async function fetchLiveWeather(lat = -37.8136, lon = 144.9631, cityName) {
    try {
      const weatherUrl = `https://api.open-meteo.com/v1/forecast?latitude=${lat}&longitude=${lon}&current=temperature_2m,relative_humidity_2m,is_day,weather_code,wind_speed_10m&hourly=temperature_2m,weather_code,is_day&daily=temperature_2m_max,temperature_2m_min,sunrise,sunset&timezone=auto&forecast_days=2`;
      const [weatherRes, resolvedCity] = await Promise.all([
        fetch(weatherUrl),
        cityName ? Promise.resolve(cityName) : resolveCityName(lat, lon, "Melbourne")
      ]);
      if (!weatherRes.ok) throw new Error("Weather API error");
      const data = await weatherRes.json();
      const current = data.current || {};
      const currentCode = typeof current.weather_code === "number" ? current.weather_code : 1;
      const isDay = current.is_day === 1;
      const hourlyArr = [];
      if (Array.isArray(data.hourly?.time)) {
        const startIdx = findCurrentHourIndex(data.hourly.time, current.time);
        for (let i = startIdx; i < startIdx + 8 && i < data.hourly.time.length; i++) {
          hourlyArr.push({
            time: i === startIdx ? "Now" : formatHourLabelFromIso(data.hourly.time[i]),
            temp: Math.round(data.hourly.temperature_2m[i]),
            code: data.hourly.weather_code[i],
            isDay: data.hourly.is_day[i] === 1
          });
        }
      }
      const result = {
        temperature: Math.round(current.temperature_2m ?? DEFAULT_WEATHER.temperature),
        conditionCode: currentCode,
        conditionText: getWeatherConditionText(currentCode),
        isDay,
        high: Math.round(data.daily?.temperature_2m_max?.[0] ?? (current.temperature_2m ?? 20) + 3),
        low: Math.round(data.daily?.temperature_2m_min?.[0] ?? (current.temperature_2m ?? 20) - 4),
        humidity: Math.round(current.relative_humidity_2m ?? 50),
        windSpeed: Math.round(current.wind_speed_10m ?? 10),
        city: resolvedCity,
        hourly: hourlyArr.length > 0 ? hourlyArr : DEFAULT_WEATHER.hourly,
        sunriseIso: Array.isArray(data.daily?.sunrise) ? data.daily.sunrise[0] : void 0,
        sunsetIso: Array.isArray(data.daily?.sunset) ? data.daily.sunset[0] : void 0,
        utcOffsetSeconds: typeof data.utc_offset_seconds === "number" ? data.utc_offset_seconds : void 0,
        timezone: typeof data.timezone === "string" ? data.timezone : void 0,
        fetchedAt: Date.now()
      };
      saveCachedWeather(result);
      return result;
    } catch {
      return loadCachedWeather() || { ...DEFAULT_WEATHER, city: cityName || DEFAULT_WEATHER.city };
    }
  }
  function getResponsiveSurfaceTokens(polarity) {
    if (polarity === "dark") {
      return {
        "--bg-primary": "#090f1d",
        "--bg-secondary": "#0f172a",
        "--bg-tertiary": "#182236",
        "--bg-hover": "rgba(255, 255, 255, 0.1)",
        "--card-bg": "#0f172a",
        "--card-border": "rgba(255, 255, 255, 0.14)",
        "--modal-bg": "#0f1523",
        "--modal-backdrop": "rgba(4, 8, 18, 0.56)",
        "--input-bg": "rgba(255, 255, 255, 0.07)",
        "--input-border": "rgba(255, 255, 255, 0.16)",
        "--input-focus": "#60a5fa",
        "--text-primary": "#f4f6fa",
        "--text-secondary": "#b8c4d8",
        "--text-tertiary": "#7c8ca6",
        "--border": "rgba(255, 255, 255, 0.14)",
        "--border-light": "rgba(255, 255, 255, 0.12)",
        "--accent": "#60a5fa",
        "--accent-hover": "#93c5fd",
        "--accent-bg": "rgba(96, 165, 250, 0.16)",
        "--tag-bg": "rgba(96, 165, 250, 0.18)",
        "--tag-text": "#93c5fd",
        "--toast-bg": "#182236",
        "--toast-text": "#f4f6fa",
        "--scrollbar-thumb": "rgba(255, 255, 255, 0.22)"
      };
    }
    return {
      "--bg-primary": "#dceaf7",
      "--bg-secondary": "#ffffff",
      "--bg-tertiary": "rgba(255, 255, 255, 0.72)",
      "--bg-hover": "rgba(15, 23, 42, 0.06)",
      "--card-bg": "#ffffff",
      "--card-border": "rgba(255, 255, 255, 0.74)",
      "--modal-bg": "#ffffff",
      "--modal-backdrop": "rgba(15, 23, 42, 0.34)",
      "--input-bg": "rgba(255, 255, 255, 0.55)",
      "--input-border": "rgba(15, 23, 42, 0.12)",
      "--input-focus": "#0284c7",
      "--text-primary": "#141416",
      "--text-secondary": "#475569",
      "--text-tertiary": "#64748b",
      "--border": "rgba(15, 23, 42, 0.12)",
      "--border-light": "rgba(15, 23, 42, 0.09)",
      "--accent": "#0284c7",
      "--accent-hover": "#0369a1",
      "--accent-bg": "rgba(2, 132, 199, 0.12)",
      "--tag-bg": "rgba(2, 132, 199, 0.12)",
      "--tag-text": "#0369a1",
      "--toast-bg": "#ffffff",
      "--toast-text": "#141416",
      "--scrollbar-thumb": "rgba(15, 23, 42, 0.2)"
    };
  }

  // src/responsive-ui/controller.ts
  function esc(value) {
    return value.replaceAll("&", "&amp;").replaceAll("<", "&lt;").replaceAll(">", "&gt;").replaceAll('"', "&quot;").replaceAll("'", "&#39;");
  }
  function getWeatherGlyphSvg(code, isDay, size = 16) {
    if (code === 0) {
      return isDay ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>` : `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#c7d2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
    }
    if (code >= 51 && code <= 67 || code >= 80 && code <= 82) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6M8 14v6M12 16v6"/></svg>`;
    }
    if (code >= 71 && code <= 77 || code === 85 || code === 86) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#bfdbfe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M8 15h.01M8 19h.01M12 17h.01M12 21h.01M16 15h.01M16 19h.01"/></svg>`;
    }
    if (code >= 95) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M6 16.326A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 .5 8.973"/><path d="m13 12-3 5h4l-3 5"/></svg>`;
    }
    if (code === 3 || code === 45 || code === 48) {
      return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#94a3b8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/></svg>`;
    }
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#fbbf24" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.947 12.65a4 4 0 0 0-5.925-4.128"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/></svg>`;
  }
  var SKY_OPTIONS = [
    { value: "auto", label: "Auto (Solar)" },
    { value: "dawn", label: "Dawn" },
    { value: "day", label: "Day" },
    { value: "goldenHour", label: "Golden" },
    { value: "dusk", label: "Dusk" },
    { value: "night", label: "Night" }
  ];
  var ResponsiveUiController = class {
    constructor() {
      __publicField(this, "isActive", false);
      __publicField(this, "config", loadResponsiveUiConfig());
      __publicField(this, "weather", loadCachedWeather() || DEFAULT_WEATHER);
      __publicField(this, "isRefreshingWeather", false);
      __publicField(this, "isDetectingLocation", false);
      __publicField(this, "locationError", null);
      __publicField(this, "isPopoverOpen", false);
      __publicField(this, "clockTimer", null);
      __publicField(this, "weatherTimer", null);
      __publicField(this, "ambientClockTimer", null);
      __publicField(this, "onPolarityChangeCb", null);
      __publicField(this, "onOpenSettingsCb", null);
      __publicField(this, "settingsContainerId", null);
      __publicField(this, "lastPolarity", null);
      __publicField(this, "listenersBound", false);
    }
    init(opts) {
      this.onPolarityChangeCb = opts?.onPolarityChange || null;
      this.onOpenSettingsCb = opts?.onOpenSettings || null;
      if (!this.listenersBound && typeof document !== "undefined") {
        this.listenersBound = true;
        document.addEventListener("visibilitychange", () => this.handleVisibilityOrFocus());
        window.addEventListener("focus", () => this.handleVisibilityOrFocus());
        window.addEventListener("mousedown", (e) => {
          if (!this.isPopoverOpen) return;
          const host = document.getElementById("ruiWeatherPillHost");
          if (host && !host.contains(e.target)) {
            this.isPopoverOpen = false;
            this.renderWeatherPill();
          }
        });
        window.addEventListener("keydown", (e) => {
          if (e.key === "Escape" && this.isPopoverOpen) {
            this.isPopoverOpen = false;
            this.renderWeatherPill();
          }
        });
      }
    }
    getConfig() {
      return this.config;
    }
    getAutoTimeOfDay() {
      return calculateSolarTimeOfDay(this.weather, /* @__PURE__ */ new Date());
    }
    getEffectiveTimeOfDay() {
      return this.config.skyOverride === "auto" ? this.getAutoTimeOfDay() : this.config.skyOverride;
    }
    getEffectivePolarity() {
      return getSkyPolarity(this.getEffectiveTimeOfDay());
    }
    setActive(active) {
      this.isActive = active;
      this.config = loadResponsiveUiConfig();
      if (!active) {
        this.stopTimers();
        this.isDetectingLocation = false;
        this.locationError = null;
        this.isPopoverOpen = false;
        this.lastPolarity = null;
        this.unmountDom();
        return;
      }
      this.syncPolarityAndRender();
      this.startTimers();
      void this.refreshWeather();
    }
    updateConfig(patch) {
      this.config = { ...this.config, ...patch };
      saveResponsiveUiConfig(this.config);
      if (this.isActive) {
        this.syncPolarityAndRender();
      }
      if (this.settingsContainerId) {
        this.renderSettingsPanel(this.settingsContainerId);
      }
    }
    async selectManualLocation(loc) {
      this.locationError = null;
      this.config = {
        ...this.config,
        locationMode: "manual",
        manualLocation: loc
      };
      saveResponsiveUiConfig(this.config);
      await this.refreshWeather();
      if (this.settingsContainerId) {
        this.renderSettingsPanel(this.settingsContainerId);
      }
    }
    async enableAutoLocation() {
      this.locationError = null;
      this.config = {
        ...this.config,
        locationMode: "auto"
      };
      saveResponsiveUiConfig(this.config);
      await this.refreshWeather();
      if (this.settingsContainerId) {
        this.renderSettingsPanel(this.settingsContainerId);
      }
    }
    async enableOneTimeLocation() {
      this.locationError = null;
      if (this.config.detectedLocation) {
        this.config = {
          ...this.config,
          locationMode: "once"
        };
        saveResponsiveUiConfig(this.config);
        await this.refreshWeather();
        if (this.settingsContainerId) {
          this.renderSettingsPanel(this.settingsContainerId);
        }
        return;
      }
      await this.detectOneTimeLocation();
    }
    async detectOneTimeLocation() {
      if (this.isDetectingLocation) return;
      this.locationError = null;
      this.config = {
        ...this.config,
        locationMode: "once"
      };
      saveResponsiveUiConfig(this.config);
      if (typeof navigator === "undefined" || !navigator.geolocation) {
        this.locationError = "Geolocation is not supported in this browser.";
        if (this.isActive) this.renderWeatherPill();
        if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);
        return;
      }
      this.isDetectingLocation = true;
      if (this.isActive) this.renderWeatherPill();
      if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);
      try {
        const pos = await new Promise((resolve, reject) => {
          navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 1e4 });
        });
        const loc = await reverseGeocodeLocation(
          pos.coords.latitude,
          pos.coords.longitude,
          "Local"
        );
        this.config = {
          ...this.config,
          locationMode: "once",
          detectedLocation: loc
        };
        saveResponsiveUiConfig(this.config);
        this.locationError = null;
        await this.refreshWeather();
      } catch (err) {
        const geoErr = err;
        switch (geoErr?.code) {
          case 1:
            this.locationError = "Location permission denied. Allow access and try again.";
            break;
          case 2:
            this.locationError = "Location unavailable. Please check device location settings.";
            break;
          case 3:
            this.locationError = "Location request timed out. Please try again.";
            break;
          default:
            this.locationError = "Unable to detect your location.";
            break;
        }
      } finally {
        this.isDetectingLocation = false;
        if (this.isActive) this.renderWeatherPill();
        if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);
      }
    }
    async refreshWeather() {
      if (!this.isActive) return;
      this.isRefreshingWeather = true;
      this.renderWeatherPill();
      if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);
      try {
        if (this.config.locationMode === "manual") {
          const loc = this.config.manualLocation;
          this.weather = loc ? await fetchLiveWeather(loc.lat, loc.lon, loc.name) : await fetchLiveWeather();
        } else if (this.config.locationMode === "once") {
          const loc = this.config.detectedLocation;
          this.weather = loc ? await fetchLiveWeather(loc.lat, loc.lon, loc.name) : await fetchLiveWeather();
        } else if (typeof navigator !== "undefined" && navigator.geolocation) {
          this.weather = await new Promise((resolve) => {
            navigator.geolocation.getCurrentPosition(
              async (pos) => resolve(await fetchLiveWeather(pos.coords.latitude, pos.coords.longitude)),
              async () => resolve(await fetchLiveWeather()),
              { timeout: 6e3 }
            );
          });
        } else {
          this.weather = await fetchLiveWeather();
        }
      } finally {
        this.isRefreshingWeather = false;
        if (this.isActive) {
          this.syncPolarityAndRender();
        }
        if (this.settingsContainerId) {
          this.renderSettingsPanel(this.settingsContainerId);
        }
      }
    }
    renderSettingsPanel(containerId) {
      this.settingsContainerId = containerId;
      const container = document.getElementById(containerId);
      if (!container) return;
      if (!this.isActive) {
        container.innerHTML = "";
        container.style.display = "none";
        return;
      }
      container.style.display = "block";
      const timeOfDay = this.getEffectiveTimeOfDay();
      const autoPhase = this.getAutoTimeOfDay();
      const activeSavedLoc = this.config.locationMode === "manual" ? this.config.manualLocation : this.config.locationMode === "once" ? this.config.detectedLocation : null;
      container.innerHTML = `
      <div class="rui-settings-panel">
        <div class="rui-settings-head">
          <div>
            <div class="rui-settings-title">Responsive UI Atmosphere</div>
            <div class="rui-settings-sub">${esc(this.weather.city)} \xB7 ${this.weather.temperature}\xB0 ${esc(this.weather.conditionText)} \xB7 ${esc(getTimeOfDayLabel(timeOfDay))}</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="ruiRefreshWeatherBtn">
            ${this.isRefreshingWeather ? "Refreshing\u2026" : "\u21BB Refresh"}
          </button>
        </div>

        <div class="rui-settings-block">
          <div class="rui-settings-label-row">
            <span class="rui-settings-label">Location Source</span>
            ${activeSavedLoc ? `<span class="rui-settings-active-loc">${esc(formatLocationLabel(activeSavedLoc))}</span>` : ""}
          </div>
          <div class="rui-segmented-three">
            <button type="button" id="ruiLocAutoBtn" class="rui-seg-btn ${this.config.locationMode === "auto" ? "active" : ""}">Auto GPS</button>
            <button type="button" id="ruiLocOnceBtn" class="rui-seg-btn ${this.config.locationMode === "once" ? "active" : ""}">One-Time GPS</button>
            <button type="button" id="ruiLocManualBtn" class="rui-seg-btn ${this.config.locationMode === "manual" ? "active" : ""}">Manual City</button>
          </div>
          ${this.config.locationMode === "once" ? `
            <div class="rui-once-loc-row">
              <div class="rui-once-loc-info">
                <strong>${this.config.detectedLocation ? esc(formatLocationLabel(this.config.detectedLocation)) : "No GPS location saved yet."}</strong>
                <small>${this.config.detectedLocation ? "Reused until you manually reload it" : "Prompts device GPS once and saves your location"}</small>
              </div>
              <button type="button" id="ruiReloadOnceLocBtn" class="rui-once-loc-btn" ${this.isDetectingLocation ? "disabled" : ""}>
                ${this.isDetectingLocation ? "Detecting\u2026" : this.config.detectedLocation ? "\u21BB Reload Location" : "Detect Location"}
              </button>
            </div>
            ${this.locationError ? `<div class="rui-loc-error">${esc(this.locationError)}</div>` : ""}
          ` : ""}
          ${this.config.locationMode === "manual" ? `
            <div class="rui-city-search-wrap">
              <input type="text" id="ruiCitySearchInput" class="rui-city-input" placeholder="Search any city (e.g. Tokyo, London, Sydney)\u2026" autocomplete="off" />
              <div id="ruiCityResults" class="rui-city-results" style="display: none;"></div>
            </div>
          ` : ""}
        </div>

        <div class="rui-settings-block">
          <div class="rui-settings-label-row">
            <span class="rui-settings-label">Sky Phase</span>
            ${this.config.skyOverride === "auto" ? `<span class="rui-settings-sub">Live: ${esc(getTimeOfDayLabel(autoPhase))}</span>` : ""}
          </div>
          <div class="rui-sky-grid">
            ${SKY_OPTIONS.map(
        (opt) => `
              <button type="button" class="rui-sky-btn ${this.config.skyOverride === opt.value ? "active" : ""}" data-sky="${opt.value}">
                ${esc(opt.label)}
              </button>
            `
      ).join("")}
          </div>
        </div>

        <div class="rui-settings-block">
          <span class="rui-settings-label">Surface &amp; Effects</span>
          <div class="rui-toggle-list">
            <label class="rui-toggle-row">
              <span>Weather Particles &amp; Stars</span>
              <input type="checkbox" id="ruiToggleFx" ${this.config.weatherEffects ? "checked" : ""} />
            </label>
            <label class="rui-toggle-row">
              <span>Header Weather &amp; Sky Pill</span>
              <input type="checkbox" id="ruiTogglePill" ${this.config.showWeatherPill ? "checked" : ""} />
            </label>
            <label class="rui-toggle-row">
              <span>Ambient Clock &amp; Sky Banner</span>
              <input type="checkbox" id="ruiToggleBanner" ${this.config.showAmbientHeader ? "checked" : ""} />
            </label>
          </div>
        </div>
      </div>
    `;
      document.getElementById("ruiRefreshWeatherBtn")?.addEventListener("click", () => {
        void this.refreshWeather();
      });
      document.getElementById("ruiLocAutoBtn")?.addEventListener("click", () => {
        void this.enableAutoLocation();
      });
      document.getElementById("ruiLocOnceBtn")?.addEventListener("click", () => {
        void this.enableOneTimeLocation();
      });
      document.getElementById("ruiLocManualBtn")?.addEventListener("click", () => {
        this.locationError = null;
        this.updateConfig({ locationMode: "manual" });
        if (this.config.manualLocation) {
          void this.refreshWeather();
        }
      });
      document.getElementById("ruiReloadOnceLocBtn")?.addEventListener("click", () => {
        void this.detectOneTimeLocation();
      });
      container.querySelectorAll(".rui-sky-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sky = btn.dataset.sky || "auto";
          this.updateConfig({ skyOverride: sky });
        });
      });
      document.getElementById("ruiToggleFx")?.addEventListener(
        "change",
        (e) => this.updateConfig({ weatherEffects: e.target.checked })
      );
      document.getElementById("ruiTogglePill")?.addEventListener(
        "change",
        (e) => this.updateConfig({ showWeatherPill: e.target.checked })
      );
      document.getElementById("ruiToggleBanner")?.addEventListener(
        "change",
        (e) => this.updateConfig({ showAmbientHeader: e.target.checked })
      );
      const searchInput2 = document.getElementById("ruiCitySearchInput");
      const resultsEl = document.getElementById("ruiCityResults");
      if (searchInput2 && resultsEl) {
        let debounceTimer = null;
        searchInput2.addEventListener("input", () => {
          if (debounceTimer) clearTimeout(debounceTimer);
          const q = searchInput2.value.trim();
          if (q.length < 2) {
            resultsEl.style.display = "none";
            resultsEl.innerHTML = "";
            return;
          }
          resultsEl.style.display = "block";
          resultsEl.innerHTML = '<div class="rui-city-status">Searching cities\u2026</div>';
          debounceTimer = setTimeout(async () => {
            const matches = await searchLocations(q);
            if (matches.length === 0) {
              resultsEl.innerHTML = '<div class="rui-city-status">No matching cities found.</div>';
              return;
            }
            resultsEl.innerHTML = matches.map(
              (loc, idx) => `
            <button type="button" class="rui-city-option" data-idx="${idx}">
              <span>${esc(formatLocationLabel(loc))}</span>
              <small>${esc(loc.timezone || `${loc.lat.toFixed(1)}, ${loc.lon.toFixed(1)}`)}</small>
            </button>
          `
            ).join("");
            resultsEl.querySelectorAll(".rui-city-option").forEach((optBtn) => {
              optBtn.addEventListener("click", () => {
                const loc = matches[Number(optBtn.dataset.idx)];
                if (loc) void this.selectManualLocation(loc);
              });
            });
          }, 300);
        });
      }
    }
    syncPolarityAndRender() {
      const polarity = this.getEffectivePolarity();
      const polarityChanged = this.lastPolarity !== polarity;
      this.lastPolarity = polarity;
      document.documentElement.setAttribute("data-mode", "responsive-ui");
      document.documentElement.setAttribute("data-theme", polarity);
      if (polarityChanged && this.onPolarityChangeCb) {
        this.onPolarityChangeCb(polarity);
      }
      this.renderAtmosphere();
      this.renderWeatherPill();
      this.renderAmbientBanner();
    }
    handleVisibilityOrFocus() {
      if (!this.isActive) return;
      if (document.hidden) {
        this.stopClockTimers();
        return;
      }
      this.syncPolarityAndRender();
      this.startClockTimers();
    }
    startTimers() {
      this.stopTimers();
      this.startClockTimers();
      this.weatherTimer = setInterval(() => {
        if (!document.hidden) void this.refreshWeather();
      }, 15 * 6e4);
    }
    startClockTimers() {
      this.stopClockTimers();
      if (document.hidden) return;
      this.clockTimer = setInterval(() => this.syncPolarityAndRender(), 6e4);
      if (this.config.showAmbientHeader) {
        this.ambientClockTimer = setInterval(() => this.renderAmbientBanner(), 1e3);
      }
    }
    stopClockTimers() {
      if (this.clockTimer) {
        clearInterval(this.clockTimer);
        this.clockTimer = null;
      }
      if (this.ambientClockTimer) {
        clearInterval(this.ambientClockTimer);
        this.ambientClockTimer = null;
      }
    }
    stopTimers() {
      this.stopClockTimers();
      if (this.weatherTimer) {
        clearInterval(this.weatherTimer);
        this.weatherTimer = null;
      }
    }
    unmountDom() {
      document.getElementById("ruiAtmosphereRoot")?.remove();
      document.getElementById("ruiWeatherPillHost")?.remove();
      document.getElementById("ruiAmbientBannerHost")?.remove();
      if (this.settingsContainerId) {
        this.renderSettingsPanel(this.settingsContainerId);
      }
    }
    renderAtmosphere() {
      if (!this.isActive || typeof document === "undefined") return;
      let root = document.getElementById("ruiAtmosphereRoot");
      if (!root) {
        root = document.createElement("div");
        root.id = "ruiAtmosphereRoot";
        root.className = "rui-atmosphere";
        root.setAttribute("aria-hidden", "true");
        document.body.prepend(root);
      }
      const timeOfDay = this.getEffectiveTimeOfDay();
      const palette = SKY_PALETTES[timeOfDay] || SKY_PALETTES.dusk;
      const code = this.weather.conditionCode;
      const isOvercast = code === 3 || code === 45 || code === 48;
      const isRain = code >= 51 && code <= 67 || code >= 80 && code <= 82 || code >= 95;
      const isSnow = code >= 71 && code <= 77 || code === 85 || code === 86;
      const isStorm = code >= 95;
      const fx = this.config.weatherEffects;
      const starsHtml = fx && timeOfDay === "night" && !isRain && !isOvercast ? `<div class="rui-stars-layer">${Array.from({ length: 32 }).map(
        (_, i) => `<div class="rui-star rui-animate-star" style="top:${(i * 19 + 7) % 72}%;left:${(i * 31 + 11) % 94}%;width:${i % 2 + 1.5}px;height:${i % 2 + 1.5}px;animation-delay:${i % 7 * 0.6}s"></div>`
      ).join("")}</div>` : "";
      const rainHtml = fx && isRain ? `<div class="rui-rain-layer">${Array.from({ length: 24 }).map(
        (_, i) => `<div class="rui-rain-drop rui-animate-rain" style="left:${i * 4.3 % 100}%;animation-duration:${0.95 + i % 4 * 0.15}s;animation-delay:${i % 9 * 0.12}s"></div>`
      ).join("")}</div>` : "";
      const snowHtml = fx && isSnow ? `<div class="rui-snow-layer">${Array.from({ length: 20 }).map(
        (_, i) => `<div class="rui-snow-flake rui-animate-snow" style="left:${i * 5.2 % 100}%;width:${i % 3 + 2.5}px;height:${i % 3 + 2.5}px;animation-duration:${6 + i % 4}s;animation-delay:${i % 6 * 0.8}s"></div>`
      ).join("")}</div>` : "";
      root.innerHTML = `
      <div class="rui-sky-layer" style="background:${palette.baseGradient}"></div>
      <div class="rui-sky-layer" style="background:${palette.horizonGlow}"></div>
      <div class="rui-sun-glow" style="top:${palette.sunPosition.top};right:${palette.sunPosition.right};background:${palette.sunGlow}"></div>
      <div class="rui-cloud rui-cloud-1 ${fx ? "rui-animate-cloud-drift" : ""}" style="background:${palette.cloudTint}"></div>
      <div class="rui-cloud rui-cloud-2 ${fx ? "rui-animate-cloud-drift" : ""}" style="background:${palette.cloudTint};animation-delay:-12s"></div>
      ${isOvercast || isRain ? `<div class="rui-sky-layer" style="background:${timeOfDay === "night" ? "rgba(2,6,23,0.30)" : "rgba(100,116,139,0.18)"}"></div>` : ""}
      ${starsHtml}
      ${rainHtml}
      ${snowHtml}
      ${isStorm && fx ? '<div class="rui-sky-layer" style="background:rgba(30,27,75,0.22);mix-blend-mode:multiply"></div>' : ""}
      <svg class="rui-grain-svg">
        <filter id="rui-sky-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#rui-sky-grain)" />
      </svg>
    `;
    }
    renderWeatherPill() {
      const existingHost = document.getElementById("ruiWeatherPillHost");
      if (!this.isActive || !this.config.showWeatherPill) {
        existingHost?.remove();
        return;
      }
      const headerRight = document.querySelector(".header-right");
      if (!headerRight) return;
      let host = existingHost;
      if (!host) {
        host = document.createElement("div");
        host.id = "ruiWeatherPillHost";
        host.className = "rui-weather-pill-host";
        const cloudBtn = document.getElementById("cloudSyncBtn");
        if (cloudBtn && cloudBtn.parentElement === headerRight) {
          headerRight.insertBefore(host, cloudBtn);
        } else {
          headerRight.appendChild(host);
        }
      }
      const timeOfDay = this.getEffectiveTimeOfDay();
      const locBadgeLabel = this.config.locationMode === "manual" ? "Manual" : this.config.locationMode === "once" ? "Saved GPS" : "GPS";
      host.innerHTML = `
      <button type="button" id="ruiWeatherPillBtn" class="rui-pill rui-weather-pill" title="${esc(this.weather.city)}: ${this.weather.temperature}\xB0 \xB7 ${esc(this.weather.conditionText)}">
        ${getWeatherGlyphSvg(this.weather.conditionCode, this.weather.isDay, 15)}
        <span class="rui-weather-temp">${this.weather.temperature}\xB0</span>
        <span class="rui-weather-city">${esc(this.weather.city)}</span>
      </button>
      ${this.isPopoverOpen ? `
        <div class="rui-sheet rui-weather-popover rui-animate-fade-in">
          <div class="rui-popover-top">
            <div class="rui-popover-loc">
              <strong>${esc(this.weather.city)}</strong>
              <span class="rui-loc-badge">${locBadgeLabel}</span>
            </div>
            <div class="rui-popover-actions">
              ${this.config.locationMode === "once" ? `<button type="button" id="ruiPopoverReloadLocBtn" class="rui-popover-icon-btn" title="Reload device location (One-Time GPS)" ${this.isDetectingLocation ? "disabled" : ""}>
                      <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>
                    </button>` : ""}
              <button type="button" id="ruiPopoverRefreshBtn" class="rui-popover-icon-btn" title="Refresh live weather">
                ${this.isRefreshingWeather ? "\u21BB\u2026" : "\u21BB"}
              </button>
            </div>
          </div>
          <div class="rui-popover-hero">
            <div>
              <div class="rui-popover-big-temp">${this.weather.temperature}\xB0</div>
              <div class="rui-popover-cond">${esc(this.weather.conditionText)}</div>
              <div class="rui-popover-hl">H: ${this.weather.high}\xB0 \xB7 L: ${this.weather.low}\xB0</div>
            </div>
            <div class="rui-popover-glyph-box">
              ${getWeatherGlyphSvg(this.weather.conditionCode, this.weather.isDay, 34)}
            </div>
          </div>
          <div class="rui-popover-metrics">
            <span>Humidity ${this.weather.humidity}%</span>
            <span>Wind ${this.weather.windSpeed} km/h</span>
          </div>
          <div class="rui-popover-hourly rui-no-scrollbar">
            ${this.weather.hourly.map(
        (h) => `
              <div class="rui-hour-chip">
                <small>${esc(h.time)}</small>
                ${getWeatherGlyphSvg(h.code, h.isDay, 14)}
                <strong>${h.temp}\xB0</strong>
              </div>
            `
      ).join("")}
          </div>
          <div class="rui-popover-sky">
            <div class="rui-popover-sky-head">
              <span>Sky (${esc(getTimeOfDayLabel(timeOfDay))})</span>
              <button type="button" id="ruiPopoverOpenSettingsBtn" class="rui-link-btn">Location &amp; FX</button>
            </div>
            <div class="rui-sky-grid">
              ${SKY_OPTIONS.map(
        (opt) => `
                <button type="button" class="rui-sky-btn ${this.config.skyOverride === opt.value ? "active" : ""}" data-sky="${opt.value}">
                  ${esc(opt.value === "auto" ? "Auto" : opt.label)}
                </button>
              `
      ).join("")}
            </div>
          </div>
        </div>
      ` : ""}
    `;
      document.getElementById("ruiWeatherPillBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        this.isPopoverOpen = !this.isPopoverOpen;
        this.renderWeatherPill();
      });
      document.getElementById("ruiPopoverReloadLocBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        void this.detectOneTimeLocation();
      });
      document.getElementById("ruiPopoverRefreshBtn")?.addEventListener("click", (e) => {
        e.stopPropagation();
        void this.refreshWeather();
      });
      document.getElementById("ruiPopoverOpenSettingsBtn")?.addEventListener("click", () => {
        this.isPopoverOpen = false;
        this.renderWeatherPill();
        if (this.onOpenSettingsCb) this.onOpenSettingsCb();
      });
      host.querySelectorAll(".rui-sky-btn").forEach((btn) => {
        btn.addEventListener("click", () => {
          const sky = btn.dataset.sky || "auto";
          this.updateConfig({ skyOverride: sky });
        });
      });
    }
    renderAmbientBanner() {
      const existing = document.getElementById("ruiAmbientBannerHost");
      if (!this.isActive || !this.config.showAmbientHeader) {
        existing?.remove();
        return;
      }
      const mainArea = document.querySelector(".main-content-area");
      if (!mainArea) return;
      let host = existing;
      if (!host) {
        host = document.createElement("div");
        host.id = "ruiAmbientBannerHost";
        mainArea.prepend(host);
      }
      const clock = getLocationLocalTimeLabel(this.weather.utcOffsetSeconds, /* @__PURE__ */ new Date());
      const phaseLabel = getTimeOfDayLabel(this.getEffectiveTimeOfDay());
      host.innerHTML = `
      <section class="rui-card rui-ambient-banner" aria-label="Ambient atmosphere summary">
        <div class="rui-ambient-clock">
          <span class="rui-ambient-day">${esc(clock.day)}</span>
          <span class="rui-ambient-time">${esc(clock.monthDay)} \xB7 ${esc(clock.time)}</span>
        </div>
        <div class="rui-ambient-weather">
          <div class="rui-ambient-meta">
            <strong>${esc(this.weather.city)} \xB7 ${esc(phaseLabel)}</strong>
            <small>${esc(this.weather.conditionText)} \xB7 H ${this.weather.high}\xB0 / L ${this.weather.low}\xB0</small>
          </div>
          <div class="rui-ambient-temp-pill">
            ${getWeatherGlyphSvg(this.weather.conditionCode, this.weather.isDay, 20)}
            <span>${this.weather.temperature}\xB0</span>
          </div>
        </div>
      </section>
    `;
    }
  };
  var responsiveUiController = new ResponsiveUiController();

  // src/modules/theme/theme.ts
  function hexToRgb(hex) {
    if (!hex) return null;
    let clean = hex.replace("#", "");
    if (clean.length === 3) {
      clean = clean.split("").map((c) => c + c).join("");
    }
    if (clean.length !== 6) return null;
    const num = parseInt(clean, 16);
    return {
      r: num >> 16 & 255,
      g: num >> 8 & 255,
      b: num & 255
    };
  }
  function rgbToHex(r, g, b) {
    return "#" + [r, g, b].map((x) => x.toString(16).padStart(2, "0")).join("");
  }
  function hslToHex(h, s, l) {
    s /= 100;
    l /= 100;
    const a = s * Math.min(l, 1 - l);
    const f = (n) => {
      const k = (n + h / 30) % 12;
      const color = l - a * Math.max(Math.min(k - 3, 9 - k, 1), -1);
      return Math.round(255 * color).toString(16).padStart(2, "0");
    };
    return `#${f(0)}${f(8)}${f(4)}`;
  }
  function getCategoryTagStyle(categoryName) {
    if (!categoryName) return "";
    const color = state.categoryColors[categoryName.toLowerCase()];
    if (!color) return "";
    const rgb = hexToRgb(color);
    if (!rgb) return `style="color: ${color};"`;
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const bgAlpha = isDark ? 0.2 : 0.12;
    const borderAlpha = isDark ? 0.4 : 0.25;
    return `style="--tag-color: ${color}; color: ${color}; background: rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${bgAlpha}); border: 1px solid rgba(${rgb.r}, ${rgb.g}, ${rgb.b}, ${borderAlpha});"`;
  }
  function getActivePreset() {
    const id = localStorage.getItem(ACTIVE_PRESET_KEY) || "default";
    return THEME_PRESETS.find((p) => p.id === id) || THEME_PRESETS[0];
  }
  function applyCustomThemeProperties(colorsObj) {
    const root = document.documentElement;
    Object.entries(colorsObj).forEach(([prop, val]) => {
      if (val) {
        root.style.setProperty(prop, val);
      }
    });
    if (colorsObj["--card-bg"]) {
      root.style.setProperty("--modal-bg", colorsObj["--card-bg"]);
    }
    if (colorsObj["--bg-primary"]) {
      root.style.setProperty("--input-bg", colorsObj["--bg-primary"]);
    }
    if (colorsObj["--border-light"]) {
      root.style.setProperty("--input-border", colorsObj["--border-light"]);
      root.style.setProperty("--card-border", colorsObj["--border-light"]);
    }
  }
  function clearCustomThemeProperties() {
    const root = document.documentElement;
    [
      "--bg-primary",
      "--bg-secondary",
      "--bg-tertiary",
      "--card-bg",
      "--modal-bg",
      "--input-bg",
      "--input-border",
      "--card-border",
      "--bg-hover",
      "--text-primary",
      "--text-secondary",
      "--border-light",
      "--accent",
      "--accent-hover",
      "--tag-bg",
      "--tag-text"
    ].forEach((prop) => root.style.removeProperty(prop));
  }
  function getStoredThemeMode() {
    try {
      const saved = localStorage.getItem(THEME_KEY);
      if (saved === "light" || saved === "dark" || saved === "responsive-ui") {
        return saved;
      }
    } catch {
    }
    return "dark";
  }
  function resolveThemePolarity(mode) {
    if (mode === "light" || mode === "dark") return mode;
    const cfg = loadResponsiveUiConfig();
    if (cfg.skyOverride !== "auto") {
      return getSkyPolarity(cfg.skyOverride);
    }
    return getSkyPolarity(calculateSolarTimeOfDay(loadCachedWeather()));
  }
  function applyResponsiveUiPalette(polarity) {
    clearCustomThemeProperties();
    applyCustomThemeProperties(getResponsiveSurfaceTokens(polarity));
    try {
      const raw = localStorage.getItem(CUSTOM_THEME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const overrides = parsed[polarity] || parsed;
          if (overrides && typeof overrides === "object") {
            applyCustomThemeProperties(overrides);
          }
        }
      }
    } catch (_) {
    }
  }
  function applyPresetPaletteForMode(mode) {
    if (mode === "responsive-ui") {
      applyResponsiveUiPalette(resolveThemePolarity("responsive-ui"));
      return;
    }
    const preset = getActivePreset();
    const colors = preset[mode] || preset.dark;
    clearCustomThemeProperties();
    applyCustomThemeProperties(colors);
    try {
      const raw = localStorage.getItem(CUSTOM_THEME_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (parsed && typeof parsed === "object") {
          const overrides = parsed[mode] || parsed;
          if (overrides && typeof overrides === "object") {
            applyCustomThemeProperties(overrides);
          }
        }
      }
    } catch (_) {
    }
  }
  function syncModeSwitcherUI() {
    const activeMode = getStoredThemeMode();
    const switcher = document.getElementById("themeModeSwitcher");
    if (switcher) {
      switcher.querySelectorAll("[data-theme-mode]").forEach((btn) => {
        const isMatch = btn.dataset.themeMode === activeMode;
        btn.classList.toggle("active", isMatch);
        btn.setAttribute("aria-pressed", String(isMatch));
      });
    }
    const palettesHint = document.querySelector("#palettesTab > .theme-hint");
    const palettesGrid = document.getElementById("presetPalettesGrid");
    if (palettesHint) {
      palettesHint.style.display = activeMode === "responsive-ui" ? "none" : "";
    }
    if (palettesGrid) {
      palettesGrid.style.display = activeMode === "responsive-ui" ? "none" : "";
    }
    responsiveUiController.renderSettingsPanel("ruiSettingsContainer");
  }
  function setThemeMode(mode, onThemeChanged) {
    localStorage.setItem(THEME_KEY, mode);
    const root = document.documentElement;
    if (mode === "responsive-ui") {
      const polarity = resolveThemePolarity("responsive-ui");
      root.setAttribute("data-mode", "responsive-ui");
      root.setAttribute("data-theme", polarity);
      applyResponsiveUiPalette(polarity);
      responsiveUiController.setActive(true);
    } else {
      root.removeAttribute("data-mode");
      root.setAttribute("data-theme", mode);
      responsiveUiController.setActive(false);
      applyPresetPaletteForMode(mode);
    }
    syncColorPickersFromDOM();
    renderPresetPalettes();
    syncModeSwitcherUI();
    notifyOtherTabs("SYNC_THEME");
    if (onThemeChanged) onThemeChanged();
    return mode;
  }
  function initTheme(onThemeChanged) {
    const theme = getStoredThemeMode();
    const root = document.documentElement;
    if (theme === "responsive-ui") {
      const polarity = resolveThemePolarity("responsive-ui");
      root.setAttribute("data-mode", "responsive-ui");
      root.setAttribute("data-theme", polarity);
      applyResponsiveUiPalette(polarity);
      responsiveUiController.setActive(true);
    } else {
      root.removeAttribute("data-mode");
      root.setAttribute("data-theme", theme);
      responsiveUiController.setActive(false);
      applyPresetPaletteForMode(theme);
    }
    try {
      const catCols = localStorage.getItem(CAT_COLORS_KEY);
      if (catCols) {
        state.categoryColors = JSON.parse(catCols) || {};
      }
    } catch {
      state.categoryColors = {};
    }
    syncModeSwitcherUI();
    if (onThemeChanged) onThemeChanged();
  }
  function cycleTheme(onThemeChanged) {
    const current = getStoredThemeMode();
    const next = current === "dark" ? "light" : current === "light" ? "responsive-ui" : "dark";
    return setThemeMode(next, onThemeChanged);
  }
  function renderPresetPalettes() {
    const presetPalettesGrid = document.getElementById("presetPalettesGrid");
    if (!presetPalettesGrid) return;
    const currentMode = resolveThemePolarity(getStoredThemeMode());
    const activePreset = getActivePreset();
    presetPalettesGrid.innerHTML = "";
    THEME_PRESETS.forEach((preset) => {
      const card = document.createElement("div");
      const isActive = preset.id === activePreset.id;
      card.className = `palette-card ${isActive ? "active" : ""}`;
      const swatches = preset.swatches && preset.swatches[currentMode] || preset.swatches && preset.swatches.dark || [];
      card.innerHTML = `
      <div class="palette-preview-bar">
        ${swatches.map((c) => `<div class="palette-swatch" style="background: ${c};"></div>`).join("")}
      </div>
      <div class="palette-name">${escapeHtml(preset.name)}</div>
      <div class="palette-desc">${escapeHtml(preset.desc)}</div>
    `;
      card.addEventListener("click", () => {
        applyPreset(preset);
      });
      presetPalettesGrid.appendChild(card);
    });
  }
  function applyPreset(preset, onThemeChanged) {
    localStorage.setItem(ACTIVE_PRESET_KEY, preset.id);
    const currentMode = getStoredThemeMode();
    applyPresetPaletteForMode(currentMode);
    syncColorPickersFromDOM();
    renderPresetPalettes();
    notifyOtherTabs("SYNC_THEME");
    if (onThemeChanged) onThemeChanged();
    showToast(`Applied "${preset.name}" theme family!`);
  }
  function syncColorPickersFromDOM() {
    const computed = getComputedStyle(document.documentElement);
    const pickers = [
      { id: "colorAccent", hexId: "hexAccent", prop: "--accent" },
      { id: "colorAccentHover", hexId: "hexAccentHover", prop: "--accent-hover" },
      { id: "colorBgPrimary", hexId: "hexBgPrimary", prop: "--bg-primary" },
      { id: "colorCardBg", hexId: "hexCardBg", prop: "--card-bg" },
      { id: "colorBgSecondary", hexId: "hexBgSecondary", prop: "--bg-secondary" },
      { id: "colorBgHover", hexId: "hexBgHover", prop: "--bg-hover" },
      { id: "colorTextPrimary", hexId: "hexTextPrimary", prop: "--text-primary" },
      { id: "colorTextSecondary", hexId: "hexTextSecondary", prop: "--text-secondary" },
      { id: "colorBorder", hexId: "hexBorder", prop: "--border-light" },
      { id: "colorTagText", hexId: "hexTagText", prop: "--tag-text" },
      { id: "colorTagBg", hexId: "hexTagBg", prop: "--tag-bg" }
    ];
    pickers.forEach(({ id, hexId, prop }) => {
      const input = document.getElementById(id);
      const hexInput = document.getElementById(hexId);
      const val = computed.getPropertyValue(prop).trim();
      if (!val) return;
      let hex = val;
      if (val.startsWith("rgb")) {
        const parts = val.match(/\d+/g);
        if (parts && parts.length >= 3) {
          hex = rgbToHex(Number(parts[0]), Number(parts[1]), Number(parts[2]));
        }
      }
      if (input && hex.startsWith("#") && hex.length === 7) {
        input.value = hex;
      }
      if (hexInput) {
        hexInput.value = hex;
      }
    });
  }
  function renderCategoryColorsList(onUpdate) {
    const list = document.getElementById("categoryColorsList");
    if (!list) return;
    const allCats = /* @__PURE__ */ new Set();
    state.entries.forEach((e) => (e.categories || []).forEach((c) => allCats.add(c)));
    Object.keys(state.categoryColors).forEach((c) => allCats.add(c));
    const sorted = Array.from(allCats).sort((a, b) => a.localeCompare(b));
    list.innerHTML = "";
    if (sorted.length === 0) {
      list.innerHTML = '<p class="cat-modal-empty" style="grid-column: 1/-1;">No categories in use yet.</p>';
      return;
    }
    sorted.forEach((cat) => {
      const key = cat.toLowerCase();
      const currentColor = state.categoryColors[key] || "#0a84ff";
      const hasCustom = !!state.categoryColors[key];
      const row = document.createElement("div");
      row.className = "cat-color-row";
      row.innerHTML = `
      <div class="cat-color-name-wrap">
        <span class="cat-color-name">${escapeHtml(cat)}</span>
        <span class="cat-color-preview-pill" ${getCategoryTagStyle(cat)}>Preview</span>
      </div>
      <div class="cat-color-picker-wrap">
        <input type="color" value="${currentColor}" title="Choose color for ${escapeHtml(cat)}">
        ${hasCustom ? `<button type="button" class="cat-color-clear-btn" title="Reset to default">\u2715</button>` : ""}
      </div>
    `;
      const picker = row.querySelector('input[type="color"]');
      if (picker) {
        picker.addEventListener("input", (e) => {
          const val = e.target.value;
          state.categoryColors[key] = val;
          localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
          const pill = row.querySelector(".cat-color-preview-pill");
          if (pill) {
            pill.outerHTML = `<span class="cat-color-preview-pill" ${getCategoryTagStyle(cat)}>Preview</span>`;
          }
          notifyOtherTabs("SYNC_THEME");
          if (onUpdate) onUpdate();
        });
      }
      const clearBtn = row.querySelector(".cat-color-clear-btn");
      if (clearBtn) {
        clearBtn.addEventListener("click", () => {
          delete state.categoryColors[key];
          localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
          notifyOtherTabs("SYNC_THEME");
          renderCategoryColorsList(onUpdate);
          if (onUpdate) onUpdate();
        });
      }
      list.appendChild(row);
    });
  }
  function resetAllThemeToDefault(onThemeChanged) {
    localStorage.removeItem(ACTIVE_PRESET_KEY);
    localStorage.removeItem(CUSTOM_THEME_KEY);
    localStorage.removeItem(CAT_COLORS_KEY);
    state.activeThemePreset = "default";
    state.customThemeColors = {};
    state.categoryColors = {};
    clearCustomThemeProperties();
    const currentMode = getStoredThemeMode();
    applyPresetPaletteForMode(currentMode);
    syncColorPickersFromDOM();
    renderPresetPalettes();
    renderCategoryColorsList(onThemeChanged);
    notifyOtherTabs("SYNC_THEME");
    if (onThemeChanged) onThemeChanged();
    showToast("Theme and colors reset to default.");
  }
  function resetCategoryColors(onThemeChanged) {
    state.categoryColors = {};
    localStorage.removeItem(CAT_COLORS_KEY);
    renderCategoryColorsList(onThemeChanged);
    notifyOtherTabs("SYNC_THEME");
    if (onThemeChanged) onThemeChanged();
    showToast("Category colors reset to default.");
  }
  function autoColorizeCategories(onThemeChanged) {
    const allCats = /* @__PURE__ */ new Set();
    state.entries.forEach((e) => (e.categories || []).forEach((c) => allCats.add(c)));
    const sorted = Array.from(allCats).sort((a, b) => a.localeCompare(b));
    if (sorted.length === 0) {
      showToast("No categories to colorize.");
      return;
    }
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const lightness = isDark ? 65 : 45;
    const saturation = isDark ? 80 : 70;
    const step = 360 / sorted.length;
    sorted.forEach((cat, idx) => {
      const hue = Math.round((idx * step + 200) % 360);
      state.categoryColors[cat.toLowerCase()] = hslToHex(hue, saturation, lightness);
    });
    localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
    renderCategoryColorsList(onThemeChanged);
    notifyOtherTabs("SYNC_THEME");
    if (onThemeChanged) onThemeChanged();
    showToast(`Auto-colorized ${sorted.length} categories!`);
  }
  function exportThemeJson() {
    const config = {
      theme: getStoredThemeMode(),
      activePreset: localStorage.getItem(ACTIVE_PRESET_KEY) || "default",
      customColors: state.customThemeColors,
      categoryColors: state.categoryColors
    };
    navigator.clipboard.writeText(JSON.stringify(config, null, 2)).then(() => showToast("Theme configuration copied to clipboard!")).catch(() => showToast("Failed to copy theme to clipboard."));
  }
  function importThemeJson(onThemeChanged) {
    const textarea = document.getElementById("importThemeJsonInput");
    if (!textarea || !textarea.value.trim()) {
      showToast("Please paste a theme JSON configuration.");
      return;
    }
    try {
      const config = JSON.parse(textarea.value.trim());
      if (config.theme && (config.theme === "dark" || config.theme === "light" || config.theme === "responsive-ui")) {
        localStorage.setItem(THEME_KEY, config.theme);
      }
      if (config.activePreset && typeof config.activePreset === "string") {
        localStorage.setItem(ACTIVE_PRESET_KEY, config.activePreset);
        state.activeThemePreset = config.activePreset;
      }
      if (config.customColors && typeof config.customColors === "object") {
        state.customThemeColors = config.customColors;
        localStorage.setItem(CUSTOM_THEME_KEY, JSON.stringify(state.customThemeColors));
      }
      if (config.categoryColors && typeof config.categoryColors === "object") {
        state.categoryColors = config.categoryColors;
        localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
      }
      const nextMode = getStoredThemeMode();
      setThemeMode(nextMode);
      const polarity = resolveThemePolarity(nextMode);
      if (state.customThemeColors && state.customThemeColors[polarity]) {
        applyCustomThemeProperties(state.customThemeColors[polarity]);
      }
      syncColorPickersFromDOM();
      renderPresetPalettes();
      renderCategoryColorsList(onThemeChanged);
      notifyOtherTabs("SYNC_THEME");
      if (onThemeChanged) onThemeChanged();
      textarea.value = "";
      showToast("Theme configuration imported successfully!");
    } catch (err) {
      showToast("Invalid theme JSON format.");
    }
  }
  function openThemeModal() {
    syncModeSwitcherUI();
    renderPresetPalettes();
    syncColorPickersFromDOM();
    renderCategoryColorsList();
    const themeModalBackdrop2 = document.getElementById("themeModalBackdrop");
    if (themeModalBackdrop2) themeModalBackdrop2.classList.add("active");
    document.body.style.overflow = "hidden";
  }
  function closeThemeModal() {
    const themeModalBackdrop2 = document.getElementById("themeModalBackdrop");
    if (themeModalBackdrop2) themeModalBackdrop2.classList.remove("active");
    document.body.style.overflow = "";
  }

  // src/modules/navigation/top-nav.ts
  function initTopNavReveal() {
    const topNavWrapper = document.getElementById("topNavWrapper");
    const topNavPlaceholder = document.getElementById("topNavPlaceholder");
    const catFilterDropdown2 = document.getElementById("catFilterDropdown");
    const searchInput2 = document.getElementById("searchInput");
    if (!topNavWrapper) return;
    let lastScrollY = window.scrollY;
    let isMouseNearTop = false;
    let scrollDeltaAccumulator = 0;
    let isScrollingDown = false;
    let scrollTimeout = null;
    let hideAnimationTimer = null;
    let staticNavHeight = 135;
    function updateTopNavReveal() {
      if (!topNavWrapper) return;
      const scrollY = window.scrollY;
      if (!topNavWrapper.classList.contains("is-scrolled")) {
        staticNavHeight = topNavWrapper.offsetHeight || staticNavHeight;
      }
      const scrollThreshold = staticNavHeight + 20;
      const isScrolled = scrollY > scrollThreshold;
      const delta = scrollY - lastScrollY;
      if (delta > 0) {
        isScrollingDown = true;
        scrollDeltaAccumulator = 0;
      } else if (delta < 0) {
        scrollDeltaAccumulator += Math.abs(delta);
        if (scrollDeltaAccumulator > 15) {
          isScrollingDown = false;
        }
      }
      clearTimeout(scrollTimeout);
      scrollTimeout = setTimeout(() => {
        isScrollingDown = false;
        scrollDeltaAccumulator = 0;
      }, 150);
      if (isScrolled) {
        if (topNavPlaceholder) {
          topNavPlaceholder.style.height = `${staticNavHeight}px`;
          topNavPlaceholder.style.display = "block";
        }
        topNavWrapper.classList.add("is-scrolled");
        const isDropdownOpen = catFilterDropdown2 && catFilterDropdown2.classList.contains("open");
        const isSearchFocused = searchInput2 && document.activeElement === searchInput2;
        const shouldReveal = isDropdownOpen || isSearchFocused || !isScrollingDown && isMouseNearTop || !isScrollingDown && scrollDeltaAccumulator > 15;
        if (shouldReveal) {
          clearTimeout(hideAnimationTimer);
          topNavWrapper.classList.add("is-animating");
          topNavWrapper.classList.add("is-revealed");
        } else {
          topNavWrapper.classList.remove("is-revealed");
          clearTimeout(hideAnimationTimer);
          hideAnimationTimer = setTimeout(() => {
            if (!topNavWrapper.classList.contains("is-revealed")) {
              topNavWrapper.classList.remove("is-animating");
            }
          }, 280);
        }
      } else {
        clearTimeout(hideAnimationTimer);
        topNavWrapper.classList.remove("is-animating", "is-revealed", "is-scrolled");
        if (topNavPlaceholder) {
          topNavPlaceholder.style.display = "none";
        }
      }
      lastScrollY = scrollY;
    }
    window.addEventListener("scroll", updateTopNavReveal, { passive: true });
    document.addEventListener("mousemove", (e) => {
      if (!topNavWrapper) return;
      const isRevealed = topNavWrapper.classList.contains("is-revealed");
      const currentHeight = topNavWrapper.offsetHeight || staticNavHeight;
      const threshold = isRevealed ? currentHeight + 25 : 50;
      const wasNear = isMouseNearTop;
      isMouseNearTop = e.clientY <= threshold;
      if (wasNear !== isMouseNearTop && window.scrollY > staticNavHeight + 20 && !isScrollingDown) {
        updateTopNavReveal();
      }
    });
    topNavWrapper.addEventListener("mouseenter", () => {
      isMouseNearTop = true;
      if (window.scrollY > staticNavHeight + 20 && !isScrollingDown) updateTopNavReveal();
    });
    topNavWrapper.addEventListener("mouseleave", (e) => {
      const currentHeight = topNavWrapper.offsetHeight || staticNavHeight;
      if (e.clientY > currentHeight) {
        isMouseNearTop = false;
        if (window.scrollY > staticNavHeight + 20) updateTopNavReveal();
      }
    });
    window.addEventListener("resize", () => {
      if (topNavWrapper && !topNavWrapper.classList.contains("is-scrolled")) {
        staticNavHeight = topNavWrapper.offsetHeight || staticNavHeight;
      }
    });
  }

  // src/utils/icon-converter.ts
  async function urlToDataUrl(imageUrl) {
    if (!imageUrl || imageUrl.startsWith("data:")) {
      return imageUrl || "";
    }
    const blobToDataUrl = (blob) => new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const imageToDataUrl = (src) => new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.onload = () => {
        try {
          const maxDim = 128;
          let w = img.naturalWidth || img.width || 64;
          let h = img.naturalHeight || img.height || 64;
          if (w > maxDim || h > maxDim) {
            if (w > h) {
              h = Math.round(h * maxDim / w);
              w = maxDim;
            } else {
              w = Math.round(w * maxDim / h);
              h = maxDim;
            }
          }
          const canvas = document.createElement("canvas");
          canvas.width = w || 64;
          canvas.height = h || 64;
          const ctx = canvas.getContext("2d");
          if (!ctx) return reject(new Error("Canvas context not available"));
          ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
          resolve(canvas.toDataURL("image/png"));
        } catch (err) {
          reject(err);
        }
      };
      img.onerror = reject;
      img.src = src;
    });
    try {
      const resp = await fetch(imageUrl, { mode: "cors" });
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob && blob.size > 0) {
          const dataUrl = await blobToDataUrl(blob);
          if (dataUrl && dataUrl.startsWith("data:image")) return dataUrl;
        }
      }
    } catch (_) {
    }
    try {
      const dataUrl = await imageToDataUrl(imageUrl);
      if (dataUrl && dataUrl.startsWith("data:image")) {
        return dataUrl;
      }
    } catch (_) {
    }
    try {
      const cleanUrl = imageUrl.replace(/^https?:\/\//i, "");
      const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(cleanUrl)}&w=128&output=png`;
      const resp = await fetch(proxyUrl, { mode: "cors" });
      if (resp.ok) {
        const blob = await resp.blob();
        if (blob && blob.size > 0) {
          const dataUrl = await blobToDataUrl(blob);
          if (dataUrl && dataUrl.startsWith("data:image")) return dataUrl;
        }
      }
    } catch (_) {
    }
    return imageUrl;
  }

  // src/utils/auto-fill.ts
  function cleanPageTitle(rawTitle, domain = "") {
    if (!rawTitle) return "";
    let title = rawTitle.trim();
    if (typeof document !== "undefined") {
      try {
        const txt = document.createElement("textarea");
        txt.innerHTML = title;
        if (txt.value) {
          title = txt.value;
        }
      } catch {
      }
    }
    if (domain) {
      const cleanDom = domain.replace(/^www\./i, "").split(".")[0];
      const regexes = [
        new RegExp(`\\s*[-|\u2013\u2014\u2022\xB7]\\s*${cleanDom}.*$`, "i"),
        new RegExp(`^${cleanDom}\\s*[-|\u2013\u2014\u2022\xB7]\\s*`, "i")
      ];
      for (const r of regexes) {
        if (title.length > 20 && r.test(title)) {
          title = title.replace(r, "").trim();
        }
      }
    }
    return title.replace(/\s+/g, " ").trim();
  }
  function fallbackTitleFromUrl(url) {
    try {
      const domain = getDomain(url);
      if (!domain) return "";
      const parts = domain.replace(/^www\./i, "").split(".");
      const main = parts[0] || "";
      return main.charAt(0).toUpperCase() + main.slice(1);
    } catch {
      return "";
    }
  }
  function cleanDescription(rawDesc) {
    if (!rawDesc) return "";
    let desc = rawDesc.trim();
    if (typeof document !== "undefined") {
      try {
        const txt = document.createElement("textarea");
        txt.innerHTML = desc;
        if (txt.value) desc = txt.value;
      } catch {
      }
    }
    return desc.replace(/\s+/g, " ").trim();
  }
  async function fetchWebsiteMetadata(url) {
    if (!url) return null;
    let targetUrl = url.trim();
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      targetUrl = "https://" + targetUrl;
    }
    const domain = getDomain(targetUrl);
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4500);
      const mUrl = `https://api.microlink.io?url=${encodeURIComponent(targetUrl)}`;
      const res = await fetch(mUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        const json = await res.json();
        if (json && json.status === "success" && json.data) {
          const rawTitle = json.data.title || "";
          const cleanedTitle = cleanPageTitle(rawTitle, domain) || fallbackTitleFromUrl(targetUrl);
          const rawDesc = json.data.description || "";
          const description = cleanDescription(rawDesc);
          const scrapedIcon = json.data.logo?.url || json.data.icon?.url || "";
          if (cleanedTitle || description) {
            return {
              title: cleanedTitle,
              description,
              iconUrl: scrapedIcon,
              url: targetUrl
            };
          }
        }
      }
    } catch {
    }
    try {
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 4e3);
      const proxyUrl = `https://api.codetabs.com/v1/proxy?quest=${encodeURIComponent(targetUrl)}`;
      const res = await fetch(proxyUrl, { signal: controller.signal });
      clearTimeout(timeoutId);
      if (res.ok) {
        let html = "";
        if (typeof res.text === "function") {
          try {
            html = await res.text();
          } catch {
          }
        }
        if (!html && typeof res.json === "function") {
          try {
            const j = await res.json();
            if (j && typeof j.contents === "string") html = j.contents;
          } catch {
          }
        }
        if (html && html.length > 50) {
          const parser = new DOMParser();
          const doc = parser.parseFromString(html, "text/html");
          const ogTitle = doc.querySelector('meta[property="og:title"]')?.getAttribute("content");
          const twTitle = doc.querySelector('meta[name="twitter:title"]')?.getAttribute("content");
          const docTitle = doc.querySelector("title")?.textContent;
          const rawTitle = ogTitle || twTitle || docTitle || "";
          const cleanedTitle = cleanPageTitle(rawTitle, domain) || fallbackTitleFromUrl(targetUrl);
          const ogDesc = doc.querySelector('meta[property="og:description"]')?.getAttribute("content");
          const metaDesc = doc.querySelector('meta[name="description"]')?.getAttribute("content");
          const twDesc = doc.querySelector('meta[name="twitter:description"]')?.getAttribute("content");
          const description = cleanDescription(ogDesc || metaDesc || twDesc || "");
          const iconLink = doc.querySelector('link[rel="apple-touch-icon"]')?.getAttribute("href") || doc.querySelector('link[rel="icon"]')?.getAttribute("href") || doc.querySelector('link[rel="shortcut icon"]')?.getAttribute("href");
          let resolvedIcon = "";
          if (iconLink) {
            try {
              resolvedIcon = new URL(iconLink, targetUrl).href;
            } catch {
            }
          }
          if (cleanedTitle || description) {
            return {
              title: cleanedTitle,
              description,
              iconUrl: resolvedIcon,
              url: targetUrl
            };
          }
        }
      }
    } catch {
    }
    const fallbackTitle = fallbackTitleFromUrl(targetUrl);
    return {
      title: fallbackTitle,
      description: "",
      iconUrl: "",
      url: targetUrl
    };
  }

  // src/modules/icons/picker.ts
  var selectedCandidateId = "google";
  function getCandidateSources(url, scrapedIconUrl = "") {
    if (!url) return [];
    const targetUrl = ensureProtocol(url.trim());
    const domain = getDomain(targetUrl);
    if (!domain) return [];
    let origin = "";
    try {
      origin = new URL(targetUrl).origin;
    } catch {
      origin = `https://${domain}`;
    }
    return [
      {
        id: "google",
        name: "Google HD",
        iconSrc: `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
          targetUrl
        )}&size=128`,
        tag: "\u{1F310}"
      },
      {
        id: "apple",
        name: "Touch Icon",
        iconSrc: scrapedIconUrl || `${origin}/apple-touch-icon.png`,
        tag: "\u{1F34E}"
      },
      {
        id: "ddg",
        name: "DuckDuckGo",
        iconSrc: `https://icons.duckduckgo.com/ip3/${domain}.ico`,
        tag: "\u{1F986}"
      },
      {
        id: "clearbit",
        name: "Brand Logo",
        iconSrc: `https://logo.clearbit.com/${domain}`,
        tag: "\u{1F3E2}"
      }
    ];
  }
  function renderIconCandidates(url, scrapedIconUrl = "", forceSelectedId = null) {
    const iconCandidatesGrid = document.getElementById("iconCandidatesGrid");
    const iconCandidatesWrapper = document.getElementById("iconCandidatesWrapper");
    const entryIcon2 = document.getElementById("entryIcon");
    const entryIconPreview2 = document.getElementById("entryIconPreview");
    if (!iconCandidatesGrid || !iconCandidatesWrapper) return;
    if (!url || !url.includes(".") && !url.startsWith("localhost")) {
      iconCandidatesWrapper.style.display = "none";
      return;
    }
    const candidates = getCandidateSources(url, scrapedIconUrl);
    if (candidates.length === 0) {
      iconCandidatesWrapper.style.display = "none";
      return;
    }
    if (forceSelectedId) {
      selectedCandidateId = forceSelectedId;
    } else if (!selectedCandidateId) {
      selectedCandidateId = "google";
    }
    iconCandidatesWrapper.style.display = "flex";
    iconCandidatesGrid.innerHTML = "";
    candidates.forEach((cand) => {
      const card = document.createElement("div");
      const isActive = cand.id === selectedCandidateId;
      card.className = `icon-candidate-card ${isActive ? "is-active" : ""}`;
      card.setAttribute("data-candidate-id", cand.id);
      card.innerHTML = `
      ${isActive ? '<div class="candidate-check-badge">\u2713</div>' : ""}
      <div class="candidate-icon-box">
        <img src="${escapeHtml(cand.iconSrc)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">
      </div>
      <span class="candidate-source-name" title="${cand.name}">${cand.tag} ${cand.name}</span>
    `;
      card.addEventListener("click", (e) => {
        e.preventDefault();
        selectedCandidateId = cand.id;
        if (entryIcon2) entryIcon2.value = cand.iconSrc;
        if (entryIconPreview2) {
          entryIconPreview2.innerHTML = `<img src="${escapeHtml(cand.iconSrc)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">`;
        }
        renderIconCandidates(url, scrapedIconUrl, cand.id);
      });
      iconCandidatesGrid.appendChild(card);
    });
  }

  // src/core/queue.ts
  var DomainCircuitBreaker = class {
    constructor(failureThreshold = 2) {
      __publicField(this, "failureThreshold");
      __publicField(this, "failures");
      __publicField(this, "tripped");
      this.failureThreshold = failureThreshold;
      this.failures = /* @__PURE__ */ new Map();
      this.tripped = /* @__PURE__ */ new Set();
    }
    isTripped(domain) {
      if (!domain) return false;
      return this.tripped.has(domain.toLowerCase());
    }
    recordSuccess(domain) {
      if (!domain) return;
      const key = domain.toLowerCase();
      this.failures.delete(key);
    }
    recordFailure(domain) {
      if (!domain) return;
      const key = domain.toLowerCase();
      const count = (this.failures.get(key) || 0) + 1;
      this.failures.set(key, count);
      if (count >= this.failureThreshold) {
        this.tripped.add(key);
      }
    }
    reset() {
      this.failures.clear();
      this.tripped.clear();
    }
  };
  async function fetchWithBackoff(taskFn, options = {}) {
    const maxRetries = options.maxRetries ?? 2;
    const baseDelay = options.baseDelay ?? 400;
    const isTripped = options.isTripped || (() => false);
    for (let attempt = 0; attempt <= maxRetries; attempt++) {
      if (isTripped()) {
        throw new Error("Circuit tripped for domain");
      }
      try {
        return await taskFn();
      } catch (err) {
        if (attempt === maxRetries || isTripped()) {
          throw err;
        }
        const delay = baseDelay * Math.pow(2, attempt) + Math.random() * 150;
        await new Promise((resolve) => setTimeout(resolve, delay));
      }
    }
    throw new Error("Retries exceeded");
  }
  async function runWorkerQueue(items, concurrency, taskFn, onProgress, circuitBreaker = null) {
    let index = 0;
    let completed = 0;
    const total = items.length;
    if (total === 0) return;
    const workerCount = Math.min(concurrency || 4, total);
    const workers = Array.from({ length: workerCount }, async () => {
      while (index < total) {
        const i = index++;
        const item = items[i];
        const domain = item.url ? getDomain(ensureProtocol(item.url)) : "";
        if (circuitBreaker && domain && circuitBreaker.isTripped(domain)) {
          completed++;
          if (onProgress) onProgress(completed, total, item, true);
          continue;
        }
        try {
          await taskFn(item, i);
          if (circuitBreaker && domain) circuitBreaker.recordSuccess(domain);
        } catch (err) {
          if (circuitBreaker && domain) circuitBreaker.recordFailure(domain);
        }
        completed++;
        if (onProgress) onProgress(completed, total, item, false);
      }
    });
    await Promise.all(workers);
  }

  // src/modules/icons/refresh.ts
  function updatePendingIconsUI() {
    const count = state.pendingIcons.size;
    const pendingIconsCount = document.getElementById("pendingIconsCount");
    const acceptAllIconsBtn2 = document.getElementById("acceptAllIconsBtn");
    const dismissAllIconsBtn2 = document.getElementById("dismissAllIconsBtn");
    const floatingReviewBar = document.getElementById("floatingReviewBar");
    const floatingReviewCount = document.getElementById("floatingReviewCount");
    const floatingReviewPlural = document.getElementById("floatingReviewPlural");
    if (count > 0) {
      if (pendingIconsCount) pendingIconsCount.textContent = String(count);
      if (acceptAllIconsBtn2) acceptAllIconsBtn2.style.display = "inline-flex";
      if (dismissAllIconsBtn2) dismissAllIconsBtn2.style.display = "inline-flex";
      if (floatingReviewBar) {
        if (floatingReviewCount) floatingReviewCount.textContent = String(count);
        if (floatingReviewPlural) floatingReviewPlural.textContent = count !== 1 ? "s" : "";
        floatingReviewBar.style.display = "block";
      }
    } else {
      if (acceptAllIconsBtn2) acceptAllIconsBtn2.style.display = "none";
      if (dismissAllIconsBtn2) dismissAllIconsBtn2.style.display = "none";
      if (floatingReviewBar) floatingReviewBar.style.display = "none";
    }
  }
  function updateCardPendingState(id, onUpdate) {
    const grid = document.getElementById("grid");
    if (!grid) return;
    const pendingIcon = state.pendingIcons.get(id);
    const card = grid.querySelector(`.card[data-id="${id}"]`);
    if (card) {
      const cardTop = card.querySelector(".card-top");
      let pendingBox = card.querySelector(".card-pending-icon-box");
      if (pendingIcon) {
        card.classList.add("has-pending-icon");
        if (!pendingBox && cardTop) {
          pendingBox = document.createElement("div");
          pendingBox.className = "card-pending-icon-box";
          pendingBox.title = "New icon proposed";
          pendingBox.innerHTML = `
          <span class="pending-badge">New Icon</span>
          <div class="pending-preview-row">
            <div class="card-icon new-icon-preview" title="New icon preview">
              <img src="${escapeHtml(pendingIcon)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">
            </div>
            <button type="button" class="btn-accept accept-icon-btn" title="Accept new icon">\u2713 Accept</button>
            <button type="button" class="btn btn-ghost dismiss-icon-btn" title="Dismiss new icon">\u2715</button>
          </div>
        `;
          const acceptBtn = pendingBox.querySelector(".accept-icon-btn");
          if (acceptBtn) {
            acceptBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              acceptPendingIcon(id, onUpdate);
            });
          }
          const dismissBtn = pendingBox.querySelector(".dismiss-icon-btn");
          if (dismissBtn) {
            dismissBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              dismissPendingIcon(id, onUpdate);
            });
          }
          cardTop.appendChild(pendingBox);
        }
      } else {
        card.classList.remove("has-pending-icon");
        if (pendingBox) {
          pendingBox.remove();
        }
        const entry = state.entries.find((e) => e.id === id);
        if (entry) {
          const iconDiv = card.querySelector(".card-icon:not(.new-icon-preview)");
          if (iconDiv) {
            const iconSrc = entry.icon || entry.iconUrl;
            iconDiv.innerHTML = iconSrc ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">` : '<span class="icon-fallback">\u{1F310}</span>';
          }
        }
      }
    }
    const tableRow = grid.querySelector(`.table-row[data-id="${id}"]`);
    if (tableRow) {
      const tableMain = tableRow.querySelector(".table-cell-main");
      let tablePill = tableRow.querySelector(".table-pending-pill");
      if (pendingIcon) {
        tableRow.classList.add("has-pending-icon");
        if (!tablePill && tableMain) {
          tablePill = document.createElement("div");
          tablePill.className = "table-pending-pill";
          tablePill.title = "New icon proposed";
          tablePill.innerHTML = `
          <span class="pending-badge">New Icon</span>
          <div class="table-new-icon-preview" title="New icon preview">
            <img src="${escapeHtml(pendingIcon)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">
          </div>
          <button type="button" class="btn-accept accept-icon-btn table-accept-btn" title="Accept new icon">\u2713 Accept</button>
          <button type="button" class="btn btn-ghost dismiss-icon-btn table-dismiss-btn" title="Dismiss new icon">\u2715</button>
        `;
          const acceptBtn = tablePill.querySelector(".accept-icon-btn");
          if (acceptBtn) {
            acceptBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              acceptPendingIcon(id, onUpdate);
            });
          }
          const dismissBtn = tablePill.querySelector(".dismiss-icon-btn");
          if (dismissBtn) {
            dismissBtn.addEventListener("click", (e) => {
              e.stopPropagation();
              dismissPendingIcon(id, onUpdate);
            });
          }
          tableMain.appendChild(tablePill);
        }
      } else {
        tableRow.classList.remove("has-pending-icon");
        if (tablePill) {
          tablePill.remove();
        }
        const entry = state.entries.find((e) => e.id === id);
        if (entry) {
          const iconFrame = tableRow.querySelector(".table-icon-frame");
          if (iconFrame) {
            const iconSrc = entry.icon || entry.iconUrl;
            iconFrame.innerHTML = iconSrc ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span style=\\'font-size:12px;\\'>\u{1F310}</span>'">` : '<span style="font-size:12px;">\u{1F310}</span>';
          }
        }
      }
    }
  }
  async function fetchMultiSourceBestIcon(url) {
    if (!url) return null;
    const targetUrl = ensureProtocol(url.trim());
    const domain = getDomain(targetUrl);
    if (!domain) return null;
    let origin = "";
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
    for (const src of sources) {
      try {
        const dataUrl = await urlToDataUrl(src);
        if (dataUrl && dataUrl.length > 250) {
          return dataUrl;
        }
      } catch {
      }
    }
    return null;
  }
  async function refreshEntryIcon(id, btnElement = null, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === id);
    if (!entry) return;
    if (btnElement) btnElement.classList.add("is-spinning");
    showToast(`Checking for updated icon for "${entry.name}" across multiple sources...`);
    try {
      const candidateDataUrl = await fetchMultiSourceBestIcon(entry.url);
      const currentIcon = entry.icon || entry.iconUrl;
      if (candidateDataUrl && candidateDataUrl !== currentIcon) {
        state.pendingIcons.set(id, candidateDataUrl);
        updatePendingIconsUI();
        updateCardPendingState(id, onUpdate);
        showToast(`New HD icon found for "${entry.name}"! Click "\u2713 Accept" to apply.`);
      } else {
        showToast(`Icon for "${entry.name}" is already up to date.`);
      }
    } finally {
      if (btnElement) btnElement.classList.remove("is-spinning");
    }
  }
  async function refreshAllIcons(onUpdate) {
    const diskList = getLatestStoredEntries();
    if (diskList.length === 0) {
      showToast("No sites to refresh.");
      return;
    }
    const refreshAllBtn2 = document.getElementById("refreshAllBtn");
    const refreshProgressBar = document.getElementById("refreshProgressBar");
    const refreshProgressFill = document.getElementById("refreshProgressFill");
    const refreshProgressLabel = document.getElementById("refreshProgressLabel");
    const refreshProgressCount = document.getElementById("refreshProgressCount");
    const refreshBtnLabel = refreshAllBtn2 ? refreshAllBtn2.querySelector(".btn-label") : null;
    const originalBtnText = refreshBtnLabel ? refreshBtnLabel.textContent : "Refresh Icons";
    if (refreshAllBtn2) {
      refreshAllBtn2.classList.add("is-loading");
      refreshAllBtn2.disabled = true;
    }
    if (refreshProgressBar) {
      refreshProgressBar.style.display = "block";
      if (refreshProgressFill) refreshProgressFill.style.width = "0%";
      if (refreshProgressCount) refreshProgressCount.textContent = `0 / ${diskList.length}`;
      if (refreshProgressLabel)
        refreshProgressLabel.textContent = "Checking for updated icons in parallel across multiple sources...";
    }
    let foundCount = 0;
    const concurrency = 4;
    const circuitBreaker = new DomainCircuitBreaker(2);
    await runWorkerQueue(
      diskList,
      concurrency,
      async (entry) => {
        const domain = getDomain(ensureProtocol(entry.url));
        const candidateDataUrl = await fetchWithBackoff(
          async () => {
            return await fetchMultiSourceBestIcon(entry.url);
          },
          {
            maxRetries: 1,
            baseDelay: 400,
            isTripped: () => circuitBreaker.isTripped(domain)
          }
        );
        const currentIcon = entry.icon || entry.iconUrl;
        if (candidateDataUrl && candidateDataUrl !== currentIcon) {
          state.pendingIcons.set(entry.id, candidateDataUrl);
          foundCount++;
          updatePendingIconsUI();
          updateCardPendingState(entry.id, onUpdate);
        }
      },
      (completed, total) => {
        const pct = Math.round(completed / total * 100);
        if (refreshProgressFill) refreshProgressFill.style.width = `${pct}%`;
        if (refreshProgressCount) refreshProgressCount.textContent = `${completed} / ${total} (${pct}%)`;
        if (refreshBtnLabel) refreshBtnLabel.textContent = `Checking (${pct}%)...`;
      },
      circuitBreaker
    );
    if (refreshProgressLabel) {
      refreshProgressLabel.textContent = foundCount > 0 ? `Done! Found ${foundCount} new icon update${foundCount !== 1 ? "s" : ""}.` : "Done! All icons are already up to date.";
    }
    setTimeout(() => {
      if (refreshProgressBar) refreshProgressBar.style.display = "none";
      if (refreshAllBtn2) {
        refreshAllBtn2.classList.remove("is-loading");
        refreshAllBtn2.disabled = false;
        if (refreshBtnLabel) refreshBtnLabel.textContent = originalBtnText;
      }
    }, 1200);
    updatePendingIconsUI();
    if (foundCount > 0) {
      showToast(`Found ${foundCount} new icon update${foundCount !== 1 ? "s" : ""}! Review or click "Accept All".`);
    } else {
      showToast("All icons are already up to date!");
    }
  }
  function acceptPendingIcon(id, onUpdate) {
    const newIcon = state.pendingIcons.get(id);
    if (!newIcon) return;
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === id);
    if (entry) {
      entry.iconUrl = newIcon;
      delete entry.icon;
      entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
      saveEntries(diskList);
      state.pendingIcons.delete(id);
      updatePendingIconsUI();
      updateCardPendingState(id, onUpdate);
      if (onUpdate) onUpdate();
      showToast(`Icon updated for "${entry.name}"!`);
    }
  }
  function dismissPendingIcon(id, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === id);
    state.pendingIcons.delete(id);
    updatePendingIconsUI();
    updateCardPendingState(id, onUpdate);
    if (entry) {
      showToast(`Dismissed icon update for "${entry.name}".`);
    }
  }
  function acceptAllPendingIcons(onUpdate) {
    if (state.pendingIcons.size === 0) return;
    const diskList = getLatestStoredEntries();
    let count = 0;
    const acceptedIds = Array.from(state.pendingIcons.keys());
    for (const [id, newIcon] of state.pendingIcons.entries()) {
      const entry = diskList.find((e) => e.id === id);
      if (entry) {
        entry.iconUrl = newIcon;
        delete entry.icon;
        entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        count++;
      }
    }
    saveEntries(diskList);
    state.pendingIcons.clear();
    updatePendingIconsUI();
    acceptedIds.forEach((id) => updateCardPendingState(id, onUpdate));
    if (onUpdate) onUpdate();
    showToast(`Accepted and updated ${count} icon${count !== 1 ? "s" : ""}!`);
  }
  function dismissAllPendingIcons(onUpdate) {
    const dismissedIds = Array.from(state.pendingIcons.keys());
    state.pendingIcons.clear();
    updatePendingIconsUI();
    dismissedIds.forEach((id) => updateCardPendingState(id, onUpdate));
    showToast("All proposed icon updates dismissed.");
  }
  async function cacheExistingIconsOffline(onUpdate) {
    const unCached = state.entries.filter((e) => {
      const icon = e.icon || e.iconUrl;
      return icon && !icon.startsWith("data:");
    });
    if (unCached.length === 0) return;
    let changed = false;
    await runWorkerQueue(unCached, 8, async (entry) => {
      try {
        const currentIcon = entry.iconUrl || entry.icon;
        const dataUrl = await urlToDataUrl(currentIcon);
        if (dataUrl && dataUrl.startsWith("data:image")) {
          entry.iconUrl = dataUrl;
          delete entry.icon;
          changed = true;
        }
      } catch (_) {
      }
    });
    if (changed) {
      saveEntries(state.entries);
      if (onUpdate) onUpdate();
    }
  }

  // src/modules/categories/manager.ts
  function getAllCategories() {
    const custom = state.entries.flatMap((e) => e.categories || []).map((c) => c.trim()).filter((c) => c && !DEFAULT_CATEGORIES.includes(c));
    const merged = [...DEFAULT_CATEGORIES, ...custom];
    return [...new Set(merged)];
  }
  function updateModeToggleUI() {
    const modeUnionBtn2 = document.getElementById("modeUnionBtn");
    const modeIntersectBtn2 = document.getElementById("modeIntersectBtn");
    if (modeUnionBtn2 && modeIntersectBtn2) {
      if (state.catFilterMode === "intersect") {
        modeUnionBtn2.classList.remove("active");
        modeIntersectBtn2.classList.add("active");
      } else {
        modeUnionBtn2.classList.add("active");
        modeIntersectBtn2.classList.remove("active");
      }
    }
  }
  function updateCatFilterLabel() {
    const catFilterLabel = document.getElementById("catFilterLabel");
    const catFilterBtn2 = document.getElementById("catFilterBtn");
    const catFilterBtnGroup = document.getElementById("catFilterBtnGroup");
    if (!catFilterLabel || !catFilterBtn2) return;
    const allCats = getAllCategories();
    const count = state.selectedFilterCategories.size;
    if (count === 0 || state.catFilterMode === "union" && count === allCats.length) {
      catFilterLabel.textContent = "All Categories";
      catFilterBtn2.classList.remove("has-filter");
      if (catFilterBtnGroup) catFilterBtnGroup.classList.remove("has-filter");
      return;
    }
    catFilterBtn2.classList.add("has-filter");
    if (catFilterBtnGroup) catFilterBtnGroup.classList.add("has-filter");
    const list = Array.from(state.selectedFilterCategories);
    if (state.catFilterMode === "intersect") {
      if (count === 1) {
        catFilterLabel.textContent = `${list[0]} (All)`;
      } else if (count === 2) {
        catFilterLabel.textContent = `${list.join(" & ")}`;
      } else {
        catFilterLabel.textContent = `${count} Categories (All)`;
      }
    } else {
      if (count === 1) {
        catFilterLabel.textContent = list[0];
      } else if (count === 2) {
        catFilterLabel.textContent = list.join(", ");
      } else {
        catFilterLabel.textContent = `${count} Categories (Any)`;
      }
    }
  }
  function updateMobileCategoryTrackActiveState() {
    const track = document.getElementById("mobileCategoryTrack");
    if (!track) return;
    const allCats = getAllCategories();
    const isAllActive = state.selectedFilterCategories.size === 0 || state.catFilterMode === "union" && state.selectedFilterCategories.size === allCats.length;
    track.querySelectorAll(".mobile-cat-chip").forEach((btn) => {
      const cat = btn.getAttribute("data-cat");
      if (cat === "__all__") {
        btn.classList.toggle("is-active", isAllActive);
      } else if (cat) {
        btn.classList.toggle("is-active", !isAllActive && state.selectedFilterCategories.has(cat));
      }
    });
  }
  function populateCategories(onFilterChanged) {
    const catFilterSearchInput2 = document.getElementById("catFilterSearchInput");
    const catFilterSearchClearBtn2 = document.getElementById("catFilterSearchClearBtn");
    const catFilterList2 = document.getElementById("catFilterList");
    const allCats = getAllCategories();
    const catSet = new Set(allCats);
    for (const selected of state.selectedFilterCategories) {
      if (!catSet.has(selected)) {
        state.selectedFilterCategories.delete(selected);
      }
    }
    const counts = {};
    state.entries.forEach((e) => {
      (e.categories || []).forEach((cat) => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    const query = catFilterSearchInput2 ? catFilterSearchInput2.value.toLowerCase().trim() : "";
    if (catFilterSearchClearBtn2) {
      catFilterSearchClearBtn2.style.display = query ? "inline-flex" : "none";
    }
    const filteredCats = query ? allCats.filter((cat) => cat.toLowerCase().includes(query)) : allCats;
    if (catFilterList2) {
      catFilterList2.innerHTML = "";
      const frag = document.createDocumentFragment();
      if (filteredCats.length === 0) {
        const empty = document.createElement("div");
        empty.className = "dropdown-empty-search";
        empty.textContent = `No categories match "${query}"`;
        frag.appendChild(empty);
      } else {
        filteredCats.forEach((cat) => {
          const item = document.createElement("label");
          item.className = "dropdown-item";
          const isChecked = state.selectedFilterCategories.has(cat);
          const count = counts[cat] || 0;
          item.innerHTML = `
          <input type="checkbox" value="${escapeHtml(cat)}" ${isChecked ? "checked" : ""}>
          <span class="dropdown-item-name">${escapeHtml(cat)}</span>
          <span class="dropdown-item-count">${count}</span>
        `;
          const cb = item.querySelector("input");
          if (cb) {
            cb.addEventListener("change", () => {
              if (cb.checked) {
                state.selectedFilterCategories.add(cat);
              } else {
                state.selectedFilterCategories.delete(cat);
              }
              updateCatFilterLabel();
              updateMobileCategoryTrackActiveState();
              if (onFilterChanged) onFilterChanged();
            });
          }
          frag.appendChild(item);
        });
      }
      catFilterList2.appendChild(frag);
    }
    updateCatFilterLabel();
    renderMobileCategoryTrack(onFilterChanged);
    const datalist = document.getElementById("categorySuggestions");
    if (datalist) {
      datalist.innerHTML = "";
      const dlFrag = document.createDocumentFragment();
      allCats.forEach((cat) => {
        const opt = document.createElement("option");
        opt.value = cat;
        dlFrag.appendChild(opt);
      });
      datalist.appendChild(dlFrag);
    }
  }
  function renderMobileCategoryTrack(onFilterChanged) {
    const track = document.getElementById("mobileCategoryTrack");
    if (!track) return;
    track.innerHTML = "";
    const frag = document.createDocumentFragment();
    const allCats = getAllCategories();
    const total = state.entries.length;
    const isAllActive = state.selectedFilterCategories.size === 0 || state.catFilterMode === "union" && state.selectedFilterCategories.size === allCats.length;
    const allChip = document.createElement("button");
    allChip.type = "button";
    allChip.setAttribute("data-cat", "__all__");
    allChip.className = `mobile-cat-chip ${isAllActive ? "is-active" : ""}`;
    allChip.innerHTML = `<span class="mobile-cat-name">All</span> <span class="mobile-cat-count">${total}</span>`;
    allChip.addEventListener("click", () => {
      if (state.selectedFilterCategories.size === 0) return;
      state.selectedFilterCategories.clear();
      const catFilterList2 = document.getElementById("catFilterList");
      if (catFilterList2) {
        catFilterList2.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          cb.checked = false;
        });
      }
      updateCatFilterLabel();
      updateMobileCategoryTrackActiveState();
      if (onFilterChanged) onFilterChanged();
    });
    frag.appendChild(allChip);
    const counts = {};
    state.entries.forEach((e) => {
      (e.categories || []).forEach((cat) => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    allCats.forEach((cat) => {
      const isCatActive = !isAllActive && state.selectedFilterCategories.has(cat);
      const count = counts[cat] || 0;
      const chip = document.createElement("button");
      chip.type = "button";
      chip.setAttribute("data-cat", cat);
      chip.className = `mobile-cat-chip ${isCatActive ? "is-active" : ""}`;
      chip.innerHTML = `<span class="mobile-cat-name">${escapeHtml(cat)}</span> <span class="mobile-cat-count">${count}</span>`;
      chip.addEventListener("click", () => {
        if (state.selectedFilterCategories.has(cat) && state.selectedFilterCategories.size === 1) {
          state.selectedFilterCategories.clear();
        } else {
          state.selectedFilterCategories.clear();
          state.selectedFilterCategories.add(cat);
        }
        const catFilterList2 = document.getElementById("catFilterList");
        if (catFilterList2) {
          catFilterList2.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
            const input = cb;
            input.checked = state.selectedFilterCategories.has(input.value);
          });
        }
        updateCatFilterLabel();
        updateMobileCategoryTrackActiveState();
        if (onFilterChanged) onFilterChanged();
      });
      frag.appendChild(chip);
    });
    track.appendChild(frag);
  }
  function renderCategoryChips() {
    const container = document.getElementById("categoryTags");
    if (!container) return;
    container.innerHTML = "";
    state.selectedCategories.forEach((cat) => {
      const chip = document.createElement("span");
      chip.className = "tag-chip";
      const customStyle = getCategoryTagStyle(cat);
      if (customStyle) {
        const match = customStyle.match(/style="([^"]+)"/);
        if (match) chip.setAttribute("style", match[1]);
      }
      chip.innerHTML = `${escapeHtml(cat)}<button type="button" class="tag-chip-remove" title="Remove">&times;</button>`;
      const removeBtn = chip.querySelector(".tag-chip-remove");
      if (removeBtn) {
        removeBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          state.selectedCategories = state.selectedCategories.filter((c) => c !== cat);
          renderCategoryChips();
          renderCategorySuggestions();
        });
      }
      container.appendChild(chip);
    });
  }
  var suggestionHighlightedIndex = -1;
  function renderCategorySuggestions() {
    const categorySuggestionsPopup2 = document.getElementById("categorySuggestionsPopup");
    const entryCategory2 = document.getElementById("entryCategory");
    if (!categorySuggestionsPopup2 || !entryCategory2) return;
    const allCats = getAllCategories();
    const query = entryCategory2.value.trim().toLowerCase();
    const available = allCats.filter((cat) => !state.selectedCategories.includes(cat));
    const matches = query ? available.filter((cat) => cat.toLowerCase().includes(query)) : available;
    const counts = {};
    state.entries.forEach((e) => {
      (e.categories || []).forEach((cat) => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    categorySuggestionsPopup2.innerHTML = "";
    suggestionHighlightedIndex = -1;
    if (matches.length === 0) {
      categorySuggestionsPopup2.style.display = "none";
      return;
    }
    matches.forEach((cat) => {
      const count = counts[cat] || 0;
      const item = document.createElement("div");
      item.className = "suggestion-item";
      item.innerHTML = `
      <span class="suggestion-name">${escapeHtml(cat)}</span>
      <span class="suggestion-count">${count} site${count !== 1 ? "s" : ""}</span>
    `;
      item.addEventListener("mousedown", (e) => {
        e.preventDefault();
        addTag(cat);
      });
      categorySuggestionsPopup2.appendChild(item);
    });
    categorySuggestionsPopup2.style.display = "flex";
  }
  function hideCategorySuggestions() {
    const categorySuggestionsPopup2 = document.getElementById("categorySuggestionsPopup");
    if (categorySuggestionsPopup2) {
      categorySuggestionsPopup2.style.display = "none";
      suggestionHighlightedIndex = -1;
    }
  }
  function setSuggestionHighlight(newIndex) {
    const categorySuggestionsPopup2 = document.getElementById("categorySuggestionsPopup");
    if (!categorySuggestionsPopup2) return;
    const items = categorySuggestionsPopup2.querySelectorAll(".suggestion-item");
    items.forEach((el) => el.classList.remove("is-focused"));
    if (items.length === 0) {
      suggestionHighlightedIndex = -1;
      return;
    }
    if (newIndex < 0) {
      suggestionHighlightedIndex = items.length - 1;
    } else if (newIndex >= items.length) {
      suggestionHighlightedIndex = 0;
    } else {
      suggestionHighlightedIndex = newIndex;
    }
    const target = items[suggestionHighlightedIndex];
    if (target) {
      target.classList.add("is-focused");
      target.scrollIntoView({ block: "nearest" });
    }
  }
  function addTag(val) {
    const clean = (val || "").trim();
    if (clean && !state.selectedCategories.includes(clean)) {
      state.selectedCategories.push(clean);
      renderCategoryChips();
    }
    const entryCategory2 = document.getElementById("entryCategory");
    if (entryCategory2) {
      entryCategory2.value = "";
    }
    hideCategorySuggestions();
  }
  function getUsedCategories() {
    const counts = {};
    state.entries.forEach((e) => {
      (e.categories || []).forEach((cat) => {
        counts[cat] = (counts[cat] || 0) + 1;
      });
    });
    return Object.entries(counts).sort((a, b) => a[0].localeCompare(b[0]));
  }

  // src/utils/emoji-library.ts
  var EMOJI_CATEGORIES = [
    {
      id: "smileys",
      name: "Smileys & People",
      icon: "\u{1F600}",
      emojis: [
        { e: "\u{1F600}", k: "grinning happy smile face" },
        { e: "\u{1F603}", k: "smiley happy joy" },
        { e: "\u{1F604}", k: "smile laugh happy" },
        { e: "\u{1F601}", k: "beam grin smile" },
        { e: "\u{1F606}", k: "laughing lol haha" },
        { e: "\u{1F605}", k: "sweat smile relief" },
        { e: "\u{1F602}", k: "joy laugh cry tears lol" },
        { e: "\u{1F923}", k: "rofl rolling laugh lol" },
        { e: "\u{1F60A}", k: "blush smile warm happy" },
        { e: "\u{1F607}", k: "angel innocent halo" },
        { e: "\u{1F642}", k: "slight smile happy" },
        { e: "\u{1F643}", k: "upside down silly" },
        { e: "\u{1F609}", k: "wink flirt" },
        { e: "\u{1F60C}", k: "relieved calm peace" },
        { e: "\u{1F60D}", k: "heart eyes love crush" },
        { e: "\u{1F970}", k: "smiling hearts love affection" },
        { e: "\u{1F618}", k: "kiss blow love" },
        { e: "\u{1F60B}", k: "yum delicious food tasty" },
        { e: "\u{1F61B}", k: "tongue silly joke" },
        { e: "\u{1F61C}", k: "wink tongue crazy" },
        { e: "\u{1F92A}", k: "zany goofy wild" },
        { e: "\u{1F60E}", k: "sunglasses cool boss" },
        { e: "\u{1F913}", k: "nerd glasses smart tech geek" },
        { e: "\u{1F9D0}", k: "monocle inspect curious examine" },
        { e: "\u{1F973}", k: "party celebrate hat horn" },
        { e: "\u{1F60F}", k: "smirk sly" },
        { e: "\u{1F916}", k: "robot ai bot tech machine" },
        { e: "\u{1F47B}", k: "ghost spooky halloween boo" },
        { e: "\u{1F480}", k: "skull dead death rip" },
        { e: "\u{1F47D}", k: "alien ufo space extraterrestrial" },
        { e: "\u{1F920}", k: "cowboy hat western" },
        { e: "\u{1F91D}", k: "handshake deal partner agree business" },
        { e: "\u{1F44D}", k: "thumbs up like approve good yes" },
        { e: "\u{1F64C}", k: "hands raised celebrate praise yay" },
        { e: "\u{1F44F}", k: "clap applause bravo congrats" },
        { e: "\u{1F525}", k: "fire hot lit trending popular" },
        { e: "\u2728", k: "sparkles clean magic shine star" },
        { e: "\u2B50", k: "star favorite rating bookmark" },
        { e: "\u{1F4A1}", k: "lightbulb idea smart think innovation" },
        { e: "\u{1F9E0}", k: "brain mind think knowledge smart learn" },
        { e: "\u2764\uFE0F", k: "heart love like red" },
        { e: "\u{1F496}", k: "sparkle heart love pink" },
        { e: "\u{1F4AF}", k: "100 hundred perfect score grade" }
      ]
    },
    {
      id: "nature",
      name: "Animals & Nature",
      icon: "\u{1F332}",
      emojis: [
        { e: "\u{1F436}", k: "dog puppy pet canine" },
        { e: "\u{1F431}", k: "cat kitten feline pet" },
        { e: "\u{1F42D}", k: "mouse rodent" },
        { e: "\u{1F439}", k: "hamster pet" },
        { e: "\u{1F430}", k: "rabbit bunny pet" },
        { e: "\u{1F98A}", k: "fox animal wild" },
        { e: "\u{1F43B}", k: "bear animal" },
        { e: "\u{1F43C}", k: "panda animal cute" },
        { e: "\u{1F428}", k: "koala australia animal" },
        { e: "\u{1F42F}", k: "tiger animal wild cat" },
        { e: "\u{1F981}", k: "lion king beast animal" },
        { e: "\u{1F42E}", k: "cow cattle farm" },
        { e: "\u{1F437}", k: "pig pork farm" },
        { e: "\u{1F438}", k: "frog toad nature" },
        { e: "\u{1F435}", k: "monkey ape animal" },
        { e: "\u{1F414}", k: "chicken hen farm bird" },
        { e: "\u{1F427}", k: "penguin bird arctic linux" },
        { e: "\u{1F426}", k: "bird tweet twitter fly" },
        { e: "\u{1F986}", k: "duck bird quack" },
        { e: "\u{1F985}", k: "eagle bird raptor prey" },
        { e: "\u{1F989}", k: "owl bird night wisdom" },
        { e: "\u{1F987}", k: "bat night vampire" },
        { e: "\u{1F43A}", k: "wolf animal pack" },
        { e: "\u{1F984}", k: "unicorn magic startup fantasy" },
        { e: "\u{1F41D}", k: "bee honey insect bug buzz" },
        { e: "\u{1F41B}", k: "bug caterpillar debug code insect" },
        { e: "\u{1F98B}", k: "butterfly insect pretty wings" },
        { e: "\u{1F577}\uFE0F", k: "spider web insect crawl" },
        { e: "\u{1F422}", k: "turtle tortoise slow reptile" },
        { e: "\u{1F40D}", k: "snake python code reptile" },
        { e: "\u{1F419}", k: "octopus tentacle sea github" },
        { e: "\u{1F42C}", k: "dolphin sea marine ocean" },
        { e: "\u{1F433}", k: "whale ocean docker container" },
        { e: "\u{1F988}", k: "shark fish ocean danger" },
        { e: "\u{1F332}", k: "evergreen tree forest nature pine" },
        { e: "\u{1F333}", k: "tree nature forest green" },
        { e: "\u{1F334}", k: "palm tree beach tropical vacation" },
        { e: "\u{1F331}", k: "seedling sprout plant grow spring" },
        { e: "\u{1F33F}", k: "herb plant leaf nature organic" },
        { e: "\u{1F340}", k: "four leaf clover luck lucky irish" },
        { e: "\u{1F338}", k: "cherry blossom flower sakura spring" },
        { e: "\u{1F33B}", k: "sunflower flower bright sun" },
        { e: "\u{1F33A}", k: "hibiscus flower tropical" },
        { e: "\u{1F341}", k: "maple leaf autumn fall canada" },
        { e: "\u{1F344}", k: "mushroom fungus mario nature" }
      ]
    },
    {
      id: "food",
      name: "Food & Drink",
      icon: "\u2615",
      emojis: [
        { e: "\u{1F34F}", k: "green apple fruit food" },
        { e: "\u{1F34E}", k: "red apple fruit tech food" },
        { e: "\u{1F34C}", k: "banana fruit monkey yellow" },
        { e: "\u{1F349}", k: "watermelon fruit summer sweet" },
        { e: "\u{1F347}", k: "grapes fruit wine purple" },
        { e: "\u{1F353}", k: "strawberry berry fruit red" },
        { e: "\u{1F352}", k: "cherries fruit cherry" },
        { e: "\u{1F351}", k: "peach fruit" },
        { e: "\u{1F34D}", k: "pineapple fruit tropical" },
        { e: "\u{1F951}", k: "avocado vegetable food healthy" },
        { e: "\u{1F336}\uFE0F", k: "hot pepper chili spicy" },
        { e: "\u{1F33D}", k: "corn maize vegetable" },
        { e: "\u{1F950}", k: "croissant bread bakery french breakfast" },
        { e: "\u{1F35E}", k: "bread loaf bakery" },
        { e: "\u{1F9C0}", k: "cheese cheddar food swiss" },
        { e: "\u{1F373}", k: "cooking egg breakfast fry pan" },
        { e: "\u{1F953}", k: "bacon meat breakfast food" },
        { e: "\u{1F969}", k: "meat steak cut beef" },
        { e: "\u{1F357}", k: "poultry leg chicken drumstick food" },
        { e: "\u{1F354}", k: "hamburger burger fast food" },
        { e: "\u{1F35F}", k: "french fries chips fast food" },
        { e: "\u{1F355}", k: "pizza slice cheese italian food" },
        { e: "\u{1F96A}", k: "sandwich sub lunch food" },
        { e: "\u{1F32E}", k: "taco mexican food" },
        { e: "\u{1F957}", k: "salad green healthy diet" },
        { e: "\u{1F35D}", k: "spaghetti pasta noodle italian" },
        { e: "\u{1F35C}", k: "ramen noodle bowl soup" },
        { e: "\u{1F363}", k: "sushi japanese fish food" },
        { e: "\u{1F366}", k: "ice cream soft serve dessert sweet" },
        { e: "\u{1F369}", k: "doughnut donut sweet pastry" },
        { e: "\u{1F36A}", k: "cookie biscuit sweet chocolate chip" },
        { e: "\u{1F382}", k: "birthday cake celebration party dessert" },
        { e: "\u{1F36B}", k: "chocolate bar sweet candy" },
        { e: "\u{1F37F}", k: "popcorn movie cinema snack" },
        { e: "\u2615", k: "coffee cafe espresso hot drink tea caffeine" },
        { e: "\u{1F375}", k: "tea green matcha hot drink" },
        { e: "\u{1F9CB}", k: "boba bubble tea milk drink" },
        { e: "\u{1F37A}", k: "beer drink alcohol pub pint" },
        { e: "\u{1F37B}", k: "cheers beers pub drink toast" },
        { e: "\u{1F377}", k: "wine glass red alcohol drink" },
        { e: "\u{1F378}", k: "cocktail martini drink bar" }
      ]
    },
    {
      id: "activities",
      name: "Activities & Sports",
      icon: "\u{1F3AE}",
      emojis: [
        { e: "\u26BD", k: "soccer ball football sport" },
        { e: "\u{1F3C0}", k: "basketball ball sport nba" },
        { e: "\u{1F3C8}", k: "american football nfl sport" },
        { e: "\u26BE", k: "baseball ball sport mlb" },
        { e: "\u{1F3BE}", k: "tennis ball sport court" },
        { e: "\u{1F3D0}", k: "volleyball ball sport beach" },
        { e: "\u{1F3D3}", k: "ping pong table tennis paddle" },
        { e: "\u{1F3F8}", k: "badminton racket shuttlecock sport" },
        { e: "\u{1F94A}", k: "boxing glove fight punch sport" },
        { e: "\u{1F3AF}", k: "bullseye target goal direct hit accurate" },
        { e: "\u{1F3AE}", k: "video game controller gaming play playstation xbox" },
        { e: "\u{1F579}\uFE0F", k: "joystick arcade retro game controller" },
        { e: "\u{1F3B2}", k: "dice game board roll chance" },
        { e: "\u{1F9E9}", k: "jigsaw puzzle piece problem solve fit" },
        { e: "\u{1F3A8}", k: "artist palette design art painting draw color creative" },
        { e: "\u{1F3AD}", k: "theater masks drama acting stage" },
        { e: "\u{1F3AA}", k: "circus tent event show" },
        { e: "\u{1F39F}\uFE0F", k: "ticket admission event entry" },
        { e: "\u{1F3C6}", k: "trophy champion win prize award first" },
        { e: "\u{1F947}", k: "first place medal gold winner" },
        { e: "\u{1F948}", k: "second place medal silver winner" },
        { e: "\u{1F949}", k: "third place medal bronze winner" },
        { e: "\u{1F3C5}", k: "sports medal military award" }
      ]
    },
    {
      id: "travel",
      name: "Travel & Places",
      icon: "\u{1F680}",
      emojis: [
        { e: "\u{1F697}", k: "car automobile vehicle drive auto" },
        { e: "\u{1F3CE}\uFE0F", k: "racing car race speed f1 fast" },
        { e: "\u{1F693}", k: "police car law patrol cop" },
        { e: "\u{1F691}", k: "ambulance emergency medical hospital" },
        { e: "\u{1F692}", k: "fire engine truck emergency rescue" },
        { e: "\u{1F6F5}", k: "scooter motorcycle moped vespa" },
        { e: "\u{1F6B2}", k: "bicycle bike cycle pedal ride" },
        { e: "\u2708\uFE0F", k: "airplane flight airport travel fly" },
        { e: "\u{1F6EB}", k: "airplane departure takeoff flight" },
        { e: "\u{1F6EC}", k: "airplane landing arrival flight" },
        { e: "\u{1F680}", k: "rocket launch startup space ship speed fast blast" },
        { e: "\u{1F6F8}", k: "ufo flying saucer alien space sci-fi" },
        { e: "\u{1F681}", k: "helicopter chopper fly travel" },
        { e: "\u26F5", k: "sailboat boat yacht water ocean" },
        { e: "\u{1F6A2}", k: "ship boat cruise ocean vessel" },
        { e: "\u2693", k: "anchor boat marine sea navy" },
        { e: "\u{1F3E0}", k: "house home building residence living personal" },
        { e: "\u{1F3E1}", k: "house garden home building" },
        { e: "\u{1F3E2}", k: "office building company business work agency" },
        { e: "\u{1F3E5}", k: "hospital medical doctor clinic health" },
        { e: "\u{1F3E6}", k: "bank finance building money credit" },
        { e: "\u{1F3E8}", k: "hotel building stay travel vacation" },
        { e: "\u{1F3EB}", k: "school building education study student" },
        { e: "\u{1F3F0}", k: "castle palace fairy tale fantasy royal" },
        { e: "\u{1F5FA}\uFE0F", k: "world map geography travel atlas explore" },
        { e: "\u{1F9ED}", k: "compass navigate direction explore discover" },
        { e: "\u26F0\uFE0F", k: "mountain nature climb peak hike" },
        { e: "\u{1F30B}", k: "volcano mountain lava erupt" },
        { e: "\u{1F3D6}\uFE0F", k: "beach umbrella sand ocean vacation sea" }
      ]
    },
    {
      id: "objects",
      name: "Objects & Tech",
      icon: "\u{1F4BB}",
      emojis: [
        { e: "\u{1F4C1}", k: "file folder directory organize files archive collection" },
        { e: "\u{1F4C2}", k: "open folder files docs directory" },
        { e: "\u{1F5C2}\uFE0F", k: "card index dividers organize directory" },
        { e: "\u{1F4BC}", k: "briefcase work job business portfolio career bag" },
        { e: "\u{1F4BB}", k: "laptop computer code tech developer macbook pc" },
        { e: "\u{1F5A5}\uFE0F", k: "desktop computer monitor display pc workstation" },
        { e: "\u2328\uFE0F", k: "keyboard type code key input" },
        { e: "\u{1F5B1}\uFE0F", k: "computer mouse click pointer tech" },
        { e: "\u{1F4F1}", k: "mobile phone smartphone iphone android app" },
        { e: "\u260E\uFE0F", k: "telephone phone call contact support" },
        { e: "\u{1F50B}", k: "battery charge power energy level" },
        { e: "\u{1F50C}", k: "electric plug power connect socket adapter" },
        { e: "\u{1F4A1}", k: "lightbulb idea smart think innovation creative" },
        { e: "\u{1F4DA}", k: "books reading education library study school docs documentation" },
        { e: "\u{1F4D6}", k: "open book reading literature novel" },
        { e: "\u{1F516}", k: "bookmark favorite tag mark save" },
        { e: "\u{1F3F7}\uFE0F", k: "label price tag category mark" },
        { e: "\u{1F4B0}", k: "money bag dollar rich cash wealth investment bank" },
        { e: "\u{1FA99}", k: "coin currency money gold cash crypto" },
        { e: "\u{1F4B5}", k: "dollar bill cash money green currency" },
        { e: "\u{1F4B3}", k: "credit card payment purchase visa mastercard buy pay" },
        { e: "\u{1F48E}", k: "gem stone diamond crystal jewel valuable" },
        { e: "\u2696\uFE0F", k: "balance scale law justice legal court" },
        { e: "\u{1F9F0}", k: "toolbox tools toolkit repair fix utilities maintenance" },
        { e: "\u{1F6E0}\uFE0F", k: "hammer wrench tools repair settings build dev devops" },
        { e: "\u{1F527}", k: "wrench tool spanner fix configure" },
        { e: "\u{1F528}", k: "hammer tool build construction strike" },
        { e: "\u2699\uFE0F", k: "gear settings options configuration preferences system" },
        { e: "\u{1F6E1}\uFE0F", k: "shield protect defense security antivirus guard safe" },
        { e: "\u{1F512}", k: "lock closed private secure password secret encrypted" },
        { e: "\u{1F513}", k: "unlock open access public released" },
        { e: "\u{1F511}", k: "key password access secret auth api unlock login" },
        { e: "\u{1F5DD}\uFE0F", k: "old key secret antique access unlock" },
        { e: "\u{1F52C}", k: "microscope science research lab study biology chemistry analyze" },
        { e: "\u{1F52D}", k: "telescope astronomy space star look explore view" },
        { e: "\u{1F9EA}", k: "test tube chemistry science experiment flask lab" },
        { e: "\u{1F48A}", k: "pill medicine pharmacy drug prescription health" },
        { e: "\u{1F4E6}", k: "package box delivery shipping parcel amazon storage" },
        { e: "\u{1F4C5}", k: "calendar date schedule event appointment" },
        { e: "\u{1F4CA}", k: "bar chart graph stats metrics analytics insights dashboard" },
        { e: "\u{1F4C8}", k: "chart increasing trend growth metrics stock up" },
        { e: "\u{1F4C9}", k: "chart decreasing loss down drop decline" },
        { e: "\u{1F4CB}", k: "clipboard copy paste task list checklist notes plan" },
        { e: "\u{1F4CC}", k: "pushpin pin map location sticky note notice" },
        { e: "\u{1F4CE}", k: "paperclip attach attachment file link" },
        { e: "\u2702\uFE0F", k: "scissors cut snip tool craft edit" },
        { e: "\u{1F5D1}\uFE0F", k: "wastebasket trash bin delete remove recycle" }
      ]
    },
    {
      id: "symbols",
      name: "Symbols & Flags",
      icon: "\u26A1",
      emojis: [
        { e: "\u26A1", k: "high voltage lightning bolt power fast energy flash zap speed" },
        { e: "\u2728", k: "sparkles clean magic shine star ai new" },
        { e: "\u2B50", k: "star favorite rating bookmark yellow" },
        { e: "\u{1F31F}", k: "glowing star shine bright sparkle special" },
        { e: "\u{1F4A5}", k: "boom collision explosion bang blast" },
        { e: "\u{1F4AB}", k: "dizzy star trail spark" },
        { e: "\u2764\uFE0F", k: "red heart love like romance favorite" },
        { e: "\u{1F499}", k: "blue heart love like" },
        { e: "\u{1F49A}", k: "green heart nature love" },
        { e: "\u{1F49C}", k: "purple heart love" },
        { e: "\u{1F5A4}", k: "black heart dark love" },
        { e: "\u{1F90D}", k: "white heart pure love" },
        { e: "\u{1F494}", k: "broken heart sad breakup sorrow" },
        { e: "\u2705", k: "check mark green verified done complete ok pass task" },
        { e: "\u274C", k: "cross mark red cancel no wrong fail error bad" },
        { e: "\u26A0\uFE0F", k: "warning alert caution hazard attention broken" },
        { e: "\u{1F6AB}", k: "no entry forbidden banned stop proscribed" },
        { e: "\u{1F6D1}", k: "stop sign red octagonal halt pause" },
        { e: "\u{1F4AF}", k: "100 hundred perfect score rank full" },
        { e: "\u{1F514}", k: "bell notification alert alarm sound ring" },
        { e: "\u{1F515}", k: "bell with slash mute silent quiet no notifications" },
        { e: "\u{1F3B5}", k: "musical note song sound audio melody tune" },
        { e: "\u{1F3B6}", k: "musical notes audio soundtrack music playlist" },
        { e: "\u{1F310}", k: "globe with meridians world internet web online network domain" },
        { e: "\u267B\uFE0F", k: "recycling symbol green environment sustainable reuse" },
        { e: "\u{1F6A9}", k: "triangular flag post mark goal priority milestone" },
        { e: "\u{1F3C1}", k: "chequered flag finish race complete win" }
      ]
    }
  ];

  // src/modules/folders/emoji-picker.ts
  var DEFAULT_RECENT_EMOJIS = ["\u{1F4C1}", "\u{1F4BC}", "\u{1F3E0}", "\u{1F52C}", "\u{1F6E0}\uFE0F", "\u{1F3A8}", "\u26A1", "\u{1F4DA}"];
  var activeEmojiCategoryId = "all";
  function getRecentEmojis() {
    try {
      const stored = localStorage.getItem("appDirectory_recentEmojis");
      if (stored) {
        const arr = JSON.parse(stored);
        if (Array.isArray(arr) && arr.length > 0) return arr;
      }
    } catch {
    }
    return DEFAULT_RECENT_EMOJIS;
  }
  function saveRecentEmoji(emoji) {
    if (!emoji) return;
    let list = getRecentEmojis();
    list = [emoji, ...list.filter((e) => e !== emoji)].slice(0, 16);
    try {
      localStorage.setItem("appDirectory_recentEmojis", JSON.stringify(list));
    } catch {
    }
    renderFolderEmojiQuickRow();
  }
  function selectFolderEmoji(emoji) {
    if (!emoji) return;
    const folderIconInput2 = document.getElementById("folderIconInput");
    const folderIconDisplay2 = document.getElementById("folderIconDisplay");
    if (folderIconInput2) folderIconInput2.value = emoji;
    if (folderIconDisplay2) folderIconDisplay2.textContent = emoji;
    saveRecentEmoji(emoji);
    closeEmojiPicker();
  }
  function renderFolderEmojiQuickRow() {
    const folderEmojiQuickRow = document.getElementById("folderEmojiQuickRow");
    if (!folderEmojiQuickRow) return;
    folderEmojiQuickRow.innerHTML = "";
    const recents = getRecentEmojis().slice(0, 6);
    recents.forEach((em) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "emoji-quick-chip";
      btn.textContent = em;
      btn.title = `Select ${em}`;
      btn.addEventListener("click", () => selectFolderEmoji(em));
      folderEmojiQuickRow.appendChild(btn);
    });
    const moreBtn = document.createElement("button");
    moreBtn.type = "button";
    moreBtn.className = "emoji-more-btn";
    moreBtn.innerHTML = "<span>\u{1F600} More</span>";
    moreBtn.title = "Browse all categorized emojis";
    moreBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleEmojiPicker();
    });
    folderEmojiQuickRow.appendChild(moreBtn);
  }
  function updateActiveCategoryTab() {
    const emojiCategoryTabs = document.getElementById("emojiCategoryTabs");
    if (!emojiCategoryTabs) return;
    const tabs = emojiCategoryTabs.querySelectorAll(".emoji-category-tab");
    tabs.forEach((t) => {
      if (t.getAttribute("data-cat") === activeEmojiCategoryId) {
        t.classList.add("is-active");
      } else {
        t.classList.remove("is-active");
      }
    });
  }
  function renderEmojiCategoryTabs() {
    const emojiCategoryTabs = document.getElementById("emojiCategoryTabs");
    const emojiSearchInput2 = document.getElementById("emojiSearchInput");
    if (!emojiCategoryTabs) return;
    if (emojiCategoryTabs.children.length === 0) {
      const allTab = document.createElement("button");
      allTab.type = "button";
      allTab.className = "emoji-category-tab is-active";
      allTab.setAttribute("data-cat", "all");
      allTab.textContent = "\u{1F31F}";
      allTab.title = "All Emojis";
      allTab.addEventListener("click", (e) => {
        e.stopPropagation();
        activeEmojiCategoryId = "all";
        updateActiveCategoryTab();
        renderEmojiGrid("all", emojiSearchInput2 ? emojiSearchInput2.value : "");
      });
      emojiCategoryTabs.appendChild(allTab);
      const recentTab = document.createElement("button");
      recentTab.type = "button";
      recentTab.className = "emoji-category-tab";
      recentTab.setAttribute("data-cat", "recent");
      recentTab.textContent = "\u{1F552}";
      recentTab.title = "Recent Emojis";
      recentTab.addEventListener("click", (e) => {
        e.stopPropagation();
        activeEmojiCategoryId = "recent";
        updateActiveCategoryTab();
        renderEmojiGrid("recent", emojiSearchInput2 ? emojiSearchInput2.value : "");
      });
      emojiCategoryTabs.appendChild(recentTab);
      EMOJI_CATEGORIES.forEach((cat) => {
        const tab = document.createElement("button");
        tab.type = "button";
        tab.className = "emoji-category-tab";
        tab.setAttribute("data-cat", cat.id);
        tab.textContent = cat.icon;
        tab.title = cat.name;
        tab.addEventListener("click", (e) => {
          e.stopPropagation();
          activeEmojiCategoryId = cat.id;
          updateActiveCategoryTab();
          renderEmojiGrid(cat.id, emojiSearchInput2 ? emojiSearchInput2.value : "");
        });
        emojiCategoryTabs.appendChild(tab);
      });
    }
    updateActiveCategoryTab();
  }
  function renderEmojiGrid(categoryId = "all", searchQuery = "") {
    const emojiGridContainer = document.getElementById("emojiGridContainer");
    if (!emojiGridContainer) return;
    emojiGridContainer.innerHTML = "";
    const q = searchQuery.trim().toLowerCase();
    if (q) {
      const matches = [];
      const seen = /* @__PURE__ */ new Set();
      EMOJI_CATEGORIES.forEach((cat) => {
        cat.emojis.forEach((item) => {
          if (!seen.has(item.e) && (item.e.includes(q) || item.k.toLowerCase().includes(q))) {
            seen.add(item.e);
            matches.push(item);
          }
        });
      });
      if (matches.length === 0) {
        emojiGridContainer.innerHTML = `<div class="emoji-no-results">No emojis found matching "<strong>${escapeHtml(
          searchQuery
        )}</strong>"</div>`;
        return;
      }
      const sec = document.createElement("div");
      sec.className = "emoji-category-section";
      sec.innerHTML = `<div class="emoji-category-title">Search Results (${matches.length})</div>`;
      const grid = document.createElement("div");
      grid.className = "emoji-grid";
      matches.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "emoji-item-btn";
        btn.textContent = item.e;
        btn.title = item.k;
        btn.addEventListener("click", () => selectFolderEmoji(item.e));
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      emojiGridContainer.appendChild(sec);
      return;
    }
    if (categoryId === "recent") {
      const recents = getRecentEmojis();
      const sec = document.createElement("div");
      sec.className = "emoji-category-section";
      sec.innerHTML = `<div class="emoji-category-title">\u{1F552} Recently Used</div>`;
      const grid = document.createElement("div");
      grid.className = "emoji-grid";
      recents.forEach((em) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "emoji-item-btn";
        btn.textContent = em;
        btn.addEventListener("click", () => selectFolderEmoji(em));
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      emojiGridContainer.appendChild(sec);
      return;
    }
    const categoriesToRender = categoryId === "all" ? EMOJI_CATEGORIES : EMOJI_CATEGORIES.filter((c) => c.id === categoryId);
    if (categoryId === "all") {
      const recents = getRecentEmojis();
      if (recents.length > 0) {
        const recSec = document.createElement("div");
        recSec.className = "emoji-category-section";
        recSec.innerHTML = `<div class="emoji-category-title">\u{1F552} Recent</div>`;
        const recGrid = document.createElement("div");
        recGrid.className = "emoji-grid";
        recents.slice(0, 16).forEach((em) => {
          const btn = document.createElement("button");
          btn.type = "button";
          btn.className = "emoji-item-btn";
          btn.textContent = em;
          btn.addEventListener("click", () => selectFolderEmoji(em));
          recGrid.appendChild(btn);
        });
        recSec.appendChild(recGrid);
        emojiGridContainer.appendChild(recSec);
      }
    }
    categoriesToRender.forEach((cat) => {
      const sec = document.createElement("div");
      sec.className = "emoji-category-section";
      sec.innerHTML = `<div class="emoji-category-title">${cat.icon} ${cat.name}</div>`;
      const grid = document.createElement("div");
      grid.className = "emoji-grid";
      cat.emojis.forEach((item) => {
        const btn = document.createElement("button");
        btn.type = "button";
        btn.className = "emoji-item-btn";
        btn.textContent = item.e;
        btn.title = item.k;
        btn.addEventListener("click", () => selectFolderEmoji(item.e));
        grid.appendChild(btn);
      });
      sec.appendChild(grid);
      emojiGridContainer.appendChild(sec);
    });
  }
  function openEmojiPicker() {
    const emojiPickerPopover2 = document.getElementById("emojiPickerPopover");
    const emojiSearchInput2 = document.getElementById("emojiSearchInput");
    const emojiSearchClear2 = document.getElementById("emojiSearchClear");
    const osShortcutKey = document.getElementById("osShortcutKey");
    if (!emojiPickerPopover2) return;
    activeEmojiCategoryId = "all";
    if (emojiSearchInput2) emojiSearchInput2.value = "";
    if (emojiSearchClear2) emojiSearchClear2.style.display = "none";
    renderEmojiCategoryTabs();
    renderEmojiGrid("all", "");
    emojiPickerPopover2.style.display = "flex";
    if (osShortcutKey) {
      const isMac = typeof navigator !== "undefined" && /Mac/i.test(navigator.platform || "");
      osShortcutKey.textContent = isMac ? "Cmd + Ctrl + Space" : "Win + .";
    }
    setTimeout(() => {
      if (emojiSearchInput2) emojiSearchInput2.focus();
    }, 60);
  }
  function closeEmojiPicker() {
    const emojiPickerPopover2 = document.getElementById("emojiPickerPopover");
    if (emojiPickerPopover2) {
      emojiPickerPopover2.style.display = "none";
    }
  }
  function toggleEmojiPicker() {
    const emojiPickerPopover2 = document.getElementById("emojiPickerPopover");
    if (!emojiPickerPopover2) return;
    if (emojiPickerPopover2.style.display === "none" || !emojiPickerPopover2.style.display) {
      openEmojiPicker();
    } else {
      closeEmojiPicker();
    }
  }

  // src/modules/folders/modal.ts
  var inlineFolderCallback = null;
  function openFolderModal(folderId = null, onCreatedCallback = null) {
    state.editingFolderId = folderId;
    inlineFolderCallback = typeof onCreatedCallback === "function" ? onCreatedCallback : null;
    closeEmojiPicker();
    const folderModalTitle = document.getElementById("folderModalTitle");
    const folderNameInput = document.getElementById("folderNameInput");
    const folderIconInput2 = document.getElementById("folderIconInput");
    const folderColorInput = document.getElementById("folderColorInput");
    const folderIconDisplay2 = document.getElementById("folderIconDisplay");
    const folderModalBackdrop2 = document.getElementById("folderModalBackdrop");
    if (folderId) {
      const folder = state.folders.find((f) => f.id === folderId);
      if (folder) {
        if (folderModalTitle) folderModalTitle.textContent = "Edit Collection";
        if (folderNameInput) folderNameInput.value = folder.name || "";
        if (folderIconInput2) folderIconInput2.value = folder.icon || "\u{1F4C1}";
        if (folderColorInput) folderColorInput.value = folder.color || "#0a84ff";
        if (folderIconDisplay2) folderIconDisplay2.textContent = folder.icon || "\u{1F4C1}";
      }
    } else {
      if (folderModalTitle) folderModalTitle.textContent = "New Collection";
      if (folderNameInput) folderNameInput.value = "";
      if (folderIconInput2) folderIconInput2.value = "\u{1F4C1}";
      if (folderColorInput) folderColorInput.value = "#0a84ff";
      if (folderIconDisplay2) folderIconDisplay2.textContent = "\u{1F4C1}";
    }
    renderFolderEmojiQuickRow();
    if (folderModalBackdrop2) {
      folderModalBackdrop2.classList.add("active");
    }
    document.body.style.overflow = "hidden";
    if (folderNameInput) {
      setTimeout(() => folderNameInput.focus(), 60);
    }
  }
  function closeFolderModal() {
    closeEmojiPicker();
    const folderModalBackdrop2 = document.getElementById("folderModalBackdrop");
    if (folderModalBackdrop2) {
      folderModalBackdrop2.classList.remove("active");
    }
    const modalBackdrop2 = document.getElementById("modalBackdrop");
    const isMainModalActive = modalBackdrop2 && modalBackdrop2.classList.contains("active");
    if (!isMainModalActive) {
      document.body.style.overflow = "";
    }
    inlineFolderCallback = null;
  }
  function saveFolderForm(e, onFolderUpdated) {
    e.preventDefault();
    const folderNameInput = document.getElementById("folderNameInput");
    const folderIconInput2 = document.getElementById("folderIconInput");
    const folderColorInput = document.getElementById("folderColorInput");
    if (!folderNameInput) return;
    const name = folderNameInput.value.trim();
    if (!name) {
      folderNameInput.focus();
      return;
    }
    const icon = folderIconInput2 && folderIconInput2.value.trim() || "\u{1F4C1}";
    const color = folderColorInput && folderColorInput.value || "#0a84ff";
    let createdFolderId = null;
    if (state.editingFolderId) {
      const folder = state.folders.find((f) => f.id === state.editingFolderId);
      if (folder) {
        folder.name = name;
        folder.icon = icon;
        folder.color = color;
        folder.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        showToast(`Updated collection "${name}"`);
      }
    } else {
      const newFolder = {
        id: `f-${Date.now()}`,
        name,
        icon,
        color,
        dateAdded: (/* @__PURE__ */ new Date()).toISOString()
      };
      state.folders.push(newFolder);
      createdFolderId = newFolder.id;
      showToast(`Created collection "${name}" \u{1F4C1}`);
    }
    saveFolders();
    const cb = inlineFolderCallback;
    closeFolderModal();
    renderFoldersSidebar(onFolderUpdated);
    if (onFolderUpdated) onFolderUpdated();
    if (createdFolderId && typeof cb === "function") {
      cb(createdFolderId);
    }
  }
  var selectedBookmarksToMove = /* @__PURE__ */ new Set();
  var addBmSearchQuery = "";
  var addBmSourceFilter = "all";
  function openAddBookmarksModal(onSuccess) {
    let folder = state.folders.find((f) => f.id === state.activeFolderId);
    if (!folder) {
      if (state.folders.length > 0) {
        setActiveFolder(state.folders[0].id, onSuccess);
        folder = state.folders.find((f) => f.id === state.activeFolderId);
      } else {
        openFolderModal(null, (newFolderId) => {
          setActiveFolder(newFolderId, onSuccess);
          openAddBookmarksModal(onSuccess);
        });
        return;
      }
    }
    if (!folder) return;
    selectedBookmarksToMove.clear();
    addBmSearchQuery = "";
    addBmSourceFilter = "all";
    const addBmSearchInput2 = document.getElementById("addBmSearchInput");
    const addBmSearchClear2 = document.getElementById("addBmSearchClear");
    const addBookmarksModalIcon = document.getElementById("addBookmarksModalIcon");
    const addBookmarksModalTitle = document.getElementById("addBookmarksModalTitle");
    const addBmFilterPills2 = document.getElementById("addBmFilterPills");
    const addBookmarksModalBackdrop2 = document.getElementById("addBookmarksModalBackdrop");
    if (addBmSearchInput2) addBmSearchInput2.value = "";
    if (addBmSearchClear2) addBmSearchClear2.style.display = "none";
    if (addBookmarksModalIcon) addBookmarksModalIcon.textContent = folder.icon || "\u{1F4C1}";
    if (addBookmarksModalTitle) addBookmarksModalTitle.textContent = `Add Bookmarks to "${folder.name}"`;
    if (addBmFilterPills2) {
      addBmFilterPills2.querySelectorAll(".pill-filter-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-source") === "all");
      });
    }
    renderAddBookmarksList();
    if (addBookmarksModalBackdrop2) {
      addBookmarksModalBackdrop2.classList.add("active");
      document.body.style.overflow = "hidden";
      setTimeout(() => {
        if (addBmSearchInput2) addBmSearchInput2.focus();
      }, 60);
    }
  }
  function closeAddBookmarksModal() {
    const addBookmarksModalBackdrop2 = document.getElementById("addBookmarksModalBackdrop");
    if (addBookmarksModalBackdrop2) {
      addBookmarksModalBackdrop2.classList.remove("active");
    }
    document.body.style.overflow = "";
  }
  function renderAddBookmarksList() {
    const addBmListContainer = document.getElementById("addBmList");
    const addBmEmpty = document.getElementById("addBmEmpty");
    if (!addBmListContainer) return;
    const candidates = getFilteredBookmarksToMove().slice().sort((a, b) => a.name.localeCompare(b.name));
    addBmListContainer.innerHTML = "";
    if (candidates.length === 0) {
      if (addBmEmpty) addBmEmpty.style.display = "block";
      updateAddBmSubmitBtn(0);
      return;
    }
    if (addBmEmpty) addBmEmpty.style.display = "none";
    const folderMap = /* @__PURE__ */ new Map();
    state.folders.forEach((f) => folderMap.set(f.id, f));
    candidates.forEach((entry) => {
      const isSelected = selectedBookmarksToMove.has(entry.id);
      const item = document.createElement("div");
      item.className = `add-bm-item-row ${isSelected ? "is-selected" : ""}`;
      item.setAttribute("data-id", entry.id);
      const iconUrl = entry.iconUrl || entry.icon || getFaviconUrl(entry.url);
      const existingFolders = getEntryFolderIds(entry).map((fid) => folderMap.get(fid)).filter((f) => Boolean(f));
      const folderBadgesHtml = existingFolders.length > 0 ? existingFolders.slice(0, 2).map((f) => `<span class="add-bm-folder-badge">${escapeHtml(f.icon || "\u{1F4C1}")} ${escapeHtml(f.name)}</span>`).join("") + (existingFolders.length > 2 ? `<span class="add-bm-folder-badge">+${existingFolders.length - 2}</span>` : "") : `<span class="add-bm-folder-badge unorg">Unorganized</span>`;
      const hiddenBadgeHtml = entry.hiddenFromMain ? `<span class="add-bm-folder-badge is-hidden-badge">\u{1F648} Hidden</span>` : "";
      item.innerHTML = `
      <div class="add-bm-item-left">
        <input type="checkbox" class="add-bm-checkbox" ${isSelected ? "checked" : ""}>
        <div class="add-bm-item-icon">
          <img src="${escapeHtml(iconUrl)}" alt="" onerror="this.src='https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(entry.url)}&size=64'">
        </div>
        <div class="add-bm-item-info">
          <div class="add-bm-item-name">${escapeHtml(entry.name)}</div>
          <div class="add-bm-item-url">${escapeHtml(entry.url)}</div>
        </div>
      </div>
      <div class="add-bm-item-badges">
        ${hiddenBadgeHtml}
        ${folderBadgesHtml}
      </div>
    `;
      item.addEventListener("click", (e) => {
        const cb = item.querySelector(".add-bm-checkbox");
        if (e.target !== cb && cb) {
          cb.checked = !cb.checked;
        }
        if (cb && cb.checked) {
          selectedBookmarksToMove.add(entry.id);
          item.classList.add("is-selected");
        } else {
          selectedBookmarksToMove.delete(entry.id);
          item.classList.remove("is-selected");
        }
        updateAddBmSubmitBtn();
      });
      addBmListContainer.appendChild(item);
    });
    updateAddBmSubmitBtn(candidates.length);
  }
  function updateAddBmSubmitBtn(totalAvailable = -1) {
    const addBmSubmitBtn = document.getElementById("confirmAddBmBtn");
    const addBmSelectedCount = document.getElementById("addBmSelectedCount");
    const addBmTotalCount = document.getElementById("addBmTotalCount");
    const count = selectedBookmarksToMove.size;
    if (addBmSelectedCount) addBmSelectedCount.textContent = String(count);
    if (addBmTotalCount && totalAvailable >= 0) addBmTotalCount.textContent = String(totalAvailable);
    if (!addBmSubmitBtn) return;
    addBmSubmitBtn.disabled = count === 0;
    addBmSubmitBtn.textContent = `Add Selected (${count}) to Collection`;
  }
  function commitAddBookmarksToFolder(onSuccess) {
    const folder = state.folders.find((f) => f.id === state.activeFolderId);
    if (!folder) return;
    const count = selectedBookmarksToMove.size;
    if (count === 0) return;
    const diskList = getLatestStoredEntries();
    diskList.forEach((entry) => {
      if (selectedBookmarksToMove.has(entry.id)) {
        const currentIds = getEntryFolderIds(entry);
        if (!currentIds.includes(folder.id)) {
          syncLegacyFolderFields(entry, [...currentIds, folder.id], entry.hiddenFromMain);
        }
        entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
      }
    });
    saveEntries(diskList);
    closeAddBookmarksModal();
    renderFoldersSidebar(onSuccess);
    if (onSuccess) onSuccess();
    showToast(`Added ${count} bookmark${count !== 1 ? "s" : ""} to "${folder.name}" \u{1F4C1}`);
  }
  var confirmMoveBookmarksToFolder = commitAddBookmarksToFolder;
  function setAddBmSearchQuery(q) {
    addBmSearchQuery = q;
  }
  function setAddBmSourceFilter(source) {
    addBmSourceFilter = source;
  }
  function getFilteredBookmarksToMove() {
    const currentFolder = state.folders.find((f) => f.id === state.activeFolderId);
    if (!currentFolder) return [];
    let candidates = state.entries.filter((e) => !entryBelongsToCollection(e, currentFolder.id));
    if (addBmSourceFilter === "unorganized") {
      candidates = candidates.filter((e) => getEntryFolderIds(e).length === 0);
    } else if (addBmSourceFilter === "folders" || addBmSourceFilter === "other") {
      candidates = candidates.filter((e) => getEntryFolderIds(e).length > 0);
    }
    const q = addBmSearchQuery.trim().toLowerCase();
    if (q) {
      candidates = candidates.filter(
        (e) => e.name.toLowerCase().includes(q) || e.url.toLowerCase().includes(q) || e.description && e.description.toLowerCase().includes(q)
      );
    }
    return candidates;
  }
  function selectAllBookmarksToMove() {
    const available = getFilteredBookmarksToMove();
    available.forEach((e) => selectedBookmarksToMove.add(e.id));
    renderAddBookmarksList();
  }
  function deselectAllBookmarksToMove() {
    selectedBookmarksToMove.clear();
    renderAddBookmarksList();
  }

  // src/modules/folders/sidebar.ts
  function initSidebar() {
    const foldersSidebar = document.getElementById("foldersSidebar");
    const backdrop = document.getElementById("mobileSidebarBackdrop");
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    const isCollapsed = isMobile ? true : localStorage.getItem(SIDEBAR_STATE_KEY) === "true";
    if (foldersSidebar) {
      foldersSidebar.classList.toggle("collapsed", isCollapsed);
    }
    if (backdrop) {
      backdrop.classList.remove("active");
    }
  }
  function openMobileFoldersDrawer() {
    const foldersSidebar = document.getElementById("foldersSidebar");
    const backdrop = document.getElementById("mobileSidebarBackdrop");
    const navTabFolders2 = document.getElementById("navTabFolders");
    if (!foldersSidebar) return;
    foldersSidebar.classList.remove("collapsed");
    if (backdrop) backdrop.classList.add("active");
    if (navTabFolders2) navTabFolders2.classList.add("is-active");
  }
  function closeMobileFoldersDrawer() {
    const foldersSidebar = document.getElementById("foldersSidebar");
    const backdrop = document.getElementById("mobileSidebarBackdrop");
    const navTabFolders2 = document.getElementById("navTabFolders");
    if (!foldersSidebar) return;
    foldersSidebar.classList.add("collapsed");
    if (backdrop) backdrop.classList.remove("active");
    if (navTabFolders2 && !isUserCollectionId(state.activeFolderId)) {
      navTabFolders2.classList.remove("is-active");
    }
  }
  function toggleSidebar() {
    const foldersSidebar = document.getElementById("foldersSidebar");
    const backdrop = document.getElementById("mobileSidebarBackdrop");
    if (!foldersSidebar) return;
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    if (isMobile) {
      if (foldersSidebar.classList.contains("collapsed")) {
        openMobileFoldersDrawer();
      } else {
        closeMobileFoldersDrawer();
      }
      return;
    }
    foldersSidebar.classList.toggle("collapsed");
    const isCollapsed = foldersSidebar.classList.contains("collapsed");
    localStorage.setItem(SIDEBAR_STATE_KEY, String(isCollapsed));
    if (backdrop) backdrop.classList.toggle("active", !isCollapsed && isMobile);
  }
  function setActiveFolder(folderId, onFolderChanged) {
    state.activeFolderId = folderId;
    if (typeof window !== "undefined" && window.innerWidth <= 768) {
      closeMobileFoldersDrawer();
    }
    if (onFolderChanged) {
      onFolderChanged();
    } else {
      renderFoldersSidebar();
    }
  }
  function updateActiveFolderBanner(onFolderChanged) {
    const activeFolderBanner = document.getElementById("activeFolderBanner");
    const folderBannerIcon = document.getElementById("folderBannerIcon");
    const folderBannerTitle = document.getElementById("folderBannerTitle");
    const folderBannerCount = document.getElementById("folderBannerCount");
    const bannerActions = document.getElementById("folderBannerActions");
    const bulkVisWrap = document.getElementById("folderBulkVisibility");
    if (!activeFolderBanner) return;
    if (activeFolderBanner.style && typeof activeFolderBanner.style.removeProperty === "function") {
      activeFolderBanner.style.removeProperty("--folder-color");
    }
    if (isUserCollectionId(state.activeFolderId)) {
      const folder = state.folders.find((f) => f.id === state.activeFolderId);
      if (folder) {
        const members = state.entries.filter((e) => entryBelongsToCollection(e, folder.id));
        const folderCount = members.length;
        const hiddenCount = members.filter((e) => e.hiddenFromMain).length;
        const visibleCount = folderCount - hiddenCount;
        if (activeFolderBanner.style && typeof activeFolderBanner.style.setProperty === "function") {
          activeFolderBanner.style.setProperty("--folder-color", folder.color || "#0a84ff");
        }
        if (folderBannerIcon) folderBannerIcon.textContent = folder.icon || "\u{1F4C1}";
        if (folderBannerTitle) folderBannerTitle.textContent = folder.name;
        if (folderBannerCount) {
          if (hiddenCount === 0) {
            folderBannerCount.textContent = `${folderCount} site${folderCount !== 1 ? "s" : ""}`;
          } else if (hiddenCount === folderCount && folderCount > 0) {
            folderBannerCount.textContent = `${folderCount} site${folderCount !== 1 ? "s" : ""} \xB7 All hidden from Main`;
          } else {
            folderBannerCount.textContent = `${folderCount} site${folderCount !== 1 ? "s" : ""} \xB7 ${hiddenCount} hidden from Main`;
          }
        }
        if (bulkVisWrap) {
          if (folderCount === 0) {
            bulkVisWrap.style.display = "none";
            bulkVisWrap.innerHTML = "";
          } else if (hiddenCount === 0) {
            bulkVisWrap.style.display = "inline-flex";
            bulkVisWrap.innerHTML = `<button type="button" class="btn btn-secondary btn-sm folder-bulk-vis-btn" data-bulk-visibility="hide" title="Hide all webpages in this collection from the Main view">\u{1F648} Hide All from Main</button>`;
          } else if (hiddenCount === folderCount) {
            bulkVisWrap.style.display = "inline-flex";
            bulkVisWrap.innerHTML = `<button type="button" class="btn btn-secondary btn-sm folder-bulk-vis-btn is-active" data-bulk-visibility="show" title="Show all webpages in this collection in the Main view">\u{1F441}\uFE0F Show All in Main</button>`;
          } else {
            bulkVisWrap.style.display = "inline-flex";
            bulkVisWrap.innerHTML = `
            <button type="button" class="btn btn-secondary btn-sm folder-bulk-vis-btn" data-bulk-visibility="hide" title="Hide remaining ${visibleCount} visible webpage${visibleCount !== 1 ? "s" : ""} from Main view">\u{1F648} Hide All (${visibleCount})</button>
            <button type="button" class="btn btn-secondary btn-sm folder-bulk-vis-btn is-active" data-bulk-visibility="show" title="Show ${hiddenCount} hidden webpage${hiddenCount !== 1 ? "s" : ""} in Main view">\u{1F441}\uFE0F Show All (${hiddenCount})</button>
          `;
          }
        }
        if (bannerActions) bannerActions.style.display = "flex";
        activeFolderBanner.style.display = "flex";
        return;
      }
    } else if (state.activeFolderId === "favorites") {
      const favCount = state.entries.filter((e) => e.isFavorite).length;
      if (folderBannerIcon) folderBannerIcon.textContent = "\u2B50";
      if (folderBannerTitle) folderBannerTitle.textContent = "Favorites";
      if (folderBannerCount) folderBannerCount.textContent = `${favCount} site${favCount !== 1 ? "s" : ""}`;
      if (bulkVisWrap) {
        bulkVisWrap.style.display = "none";
        bulkVisWrap.innerHTML = "";
      }
      if (bannerActions) bannerActions.style.display = "none";
      activeFolderBanner.style.display = "flex";
      return;
    } else if (state.activeFolderId === "unorganized") {
      const unorgCount = state.entries.filter((e) => getEntryFolderIds(e).length === 0).length;
      if (folderBannerIcon) folderBannerIcon.textContent = "\u{1F4C2}";
      if (folderBannerTitle) folderBannerTitle.textContent = "Unorganized";
      if (folderBannerCount) folderBannerCount.textContent = `${unorgCount} site${unorgCount !== 1 ? "s" : ""}`;
      if (bulkVisWrap) {
        bulkVisWrap.style.display = "none";
        bulkVisWrap.innerHTML = "";
      }
      if (bannerActions) bannerActions.style.display = "none";
      activeFolderBanner.style.display = "flex";
      return;
    } else if (state.activeFolderId === "broken") {
      const brokenCount = state.entries.filter((e) => e.health && e.health.status === "broken").length;
      if (folderBannerIcon) folderBannerIcon.textContent = "\u26A0\uFE0F";
      if (folderBannerTitle) folderBannerTitle.textContent = "Broken / Offline Links";
      if (folderBannerCount) folderBannerCount.textContent = `${brokenCount} site${brokenCount !== 1 ? "s" : ""}`;
      if (bulkVisWrap) {
        bulkVisWrap.style.display = "none";
        bulkVisWrap.innerHTML = "";
      }
      if (bannerActions) bannerActions.style.display = "none";
      activeFolderBanner.style.display = "flex";
      return;
    }
    if (bulkVisWrap) {
      bulkVisWrap.style.display = "none";
      bulkVisWrap.innerHTML = "";
    }
    activeFolderBanner.style.display = "none";
  }
  function setCollectionMembersVisibility(folderId, hide, onUpdate) {
    const folder = state.folders.find((f) => f.id === folderId);
    if (!folder) return;
    const diskList = getLatestStoredEntries();
    let updatedCount = 0;
    const now = (/* @__PURE__ */ new Date()).toISOString();
    diskList.forEach((entry) => {
      if (entryBelongsToCollection(entry, folderId)) {
        const currentHidden = Boolean(entry.hiddenFromMain);
        if (currentHidden !== hide) {
          syncLegacyFolderFields(entry, getEntryFolderIds(entry), hide);
          entry.dateModified = now;
          updatedCount++;
        }
      }
    });
    if (updatedCount === 0) return;
    saveEntries(diskList);
    if (onUpdate) onUpdate();
    showToast(
      hide ? `Hidden ${updatedCount} website${updatedCount !== 1 ? "s" : ""} from Main view` : `Shown ${updatedCount} website${updatedCount !== 1 ? "s" : ""} in Main view`
    );
  }
  function setupFolderDropTarget(element, targetFolderId, onDropSuccess) {
    if (element.getAttribute("data-drop-bound") === "true") return;
    element.setAttribute("data-drop-bound", "true");
    element.addEventListener("dragover", (e) => {
      e.preventDefault();
      if (e.dataTransfer) {
        e.dataTransfer.dropEffect = targetFolderId === "unorganized" ? "move" : "copy";
      }
      element.classList.add("drag-over");
    });
    element.addEventListener("dragleave", () => {
      element.classList.remove("drag-over");
    });
    element.addEventListener("drop", (e) => {
      e.preventDefault();
      element.classList.remove("drag-over");
      if (!e.dataTransfer) return;
      const entryId = e.dataTransfer.getData("text/plain");
      if (!entryId) return;
      const diskList = getLatestStoredEntries();
      const entry = diskList.find((item) => item.id === entryId);
      if (!entry) return;
      if (targetFolderId === "favorites") {
        entry.isFavorite = true;
        entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        saveEntries(diskList);
        if (onDropSuccess) onDropSuccess();
        showToast(`Pinned "${entry.name}" to Favorites \u2B50`);
      } else if (targetFolderId === "unorganized") {
        const wasHidden = Boolean(entry.hiddenFromMain);
        syncLegacyFolderFields(entry, [], false);
        entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        saveEntries(diskList);
        if (onDropSuccess) onDropSuccess();
        showToast(
          wasHidden ? `Removed "${entry.name}" from collections \u2014 now visible in Main` : `Moved "${entry.name}" to Unorganized`
        );
      } else if (targetFolderId === "all" || targetFolderId === "broken") {
      } else {
        const folder = state.folders.find((f) => f.id === targetFolderId);
        const currentIds = getEntryFolderIds(entry);
        if (currentIds.includes(targetFolderId)) {
          showToast(`"${entry.name}" is already in ${folder ? folder.name : "collection"}`);
          return;
        }
        syncLegacyFolderFields(entry, [...currentIds, targetFolderId], entry.hiddenFromMain);
        entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        saveEntries(diskList);
        if (onDropSuccess) onDropSuccess();
        showToast(`Added "${entry.name}" to ${folder ? folder.name : "collection"} \u{1F4C1}`);
      }
    });
  }
  function deleteFolder(folderId, onFolderDeleted) {
    const folder = state.folders.find((f) => f.id === folderId);
    if (!folder) return;
    if (!confirm(`Delete collection "${folder.name}"? Websites inside will remain in your library (any site with no other collections will become unorganized and visible in Main).`)) return;
    state.folders = state.folders.filter((f) => f.id !== folderId);
    saveFolders(state.folders);
    try {
      if (typeof window.__APP_SYNC_MANAGER__ !== "undefined") {
        window.__APP_SYNC_MANAGER__.recordDeletion(folderId, "folder");
      }
    } catch (_) {
    }
    const diskList = getLatestStoredEntries();
    diskList.forEach((e) => {
      const currentIds = getEntryFolderIds(e);
      if (currentIds.includes(folderId)) {
        const nextIds = currentIds.filter((id) => id !== folderId);
        syncLegacyFolderFields(e, nextIds, e.hiddenFromMain);
        e.dateModified = (/* @__PURE__ */ new Date()).toISOString();
      }
    });
    saveEntries(diskList);
    if (state.activeFolderId === folderId) {
      state.activeFolderId = "all";
    }
    if (onFolderDeleted) {
      onFolderDeleted();
    } else {
      renderFoldersSidebar();
    }
    showToast(`Deleted collection "${folder.name}"`);
  }
  function renderFoldersSidebar(onFolderChanged, onEditFolder) {
    const sidebarFoldersList = document.getElementById("sidebarFoldersList");
    const sidebarQuickViews2 = document.getElementById("sidebarQuickViews");
    const countAll = document.getElementById("countAll");
    const countFavorites = document.getElementById("countFavorites");
    const countUnorganized = document.getElementById("countUnorganized");
    const countBroken = document.getElementById("countBroken");
    const sidebarBrokenView = document.getElementById("sidebarBrokenView");
    if (!sidebarFoldersList) return;
    const diskList = state.entries;
    let allVisibleTotal = 0;
    let favTotal = 0;
    let unorgTotal = 0;
    let brokenTotal = 0;
    const folderCounts = /* @__PURE__ */ new Map();
    for (let i = 0; i < diskList.length; i++) {
      const e = diskList[i];
      if (!e.hiddenFromMain) allVisibleTotal++;
      if (e.isFavorite) favTotal++;
      const fids = getEntryFolderIds(e);
      if (fids.length === 0) unorgTotal++;
      else {
        for (const fid of fids) {
          folderCounts.set(fid, (folderCounts.get(fid) || 0) + 1);
        }
      }
      if (e.health && e.health.status === "broken") brokenTotal++;
    }
    if (countAll) countAll.textContent = String(allVisibleTotal);
    if (countFavorites) countFavorites.textContent = String(favTotal);
    if (countUnorganized) countUnorganized.textContent = String(unorgTotal);
    if (countBroken) countBroken.textContent = String(brokenTotal);
    if (sidebarBrokenView) {
      sidebarBrokenView.style.display = brokenTotal > 0 ? "flex" : "none";
    }
    if (sidebarQuickViews2) {
      sidebarQuickViews2.querySelectorAll(".sidebar-nav-item").forEach((item) => {
        const el = item;
        const fid = el.getAttribute("data-folder-id") || "all";
        el.classList.toggle("active", fid === state.activeFolderId);
        setupFolderDropTarget(el, fid, onFolderChanged);
      });
    }
    sidebarFoldersList.innerHTML = "";
    const frag = document.createDocumentFragment();
    state.folders.forEach((folder) => {
      const folderCount = folderCounts.get(folder.id) || 0;
      const item = document.createElement("button");
      item.type = "button";
      item.className = `sidebar-nav-item ${state.activeFolderId === folder.id ? "active" : ""}`;
      item.setAttribute("data-folder-id", folder.id);
      if (folder.color && item.style && typeof item.style.setProperty === "function") {
        item.style.setProperty("--folder-color", folder.color);
      }
      item.innerHTML = `
      <span class="sidebar-item-icon">${escapeHtml(folder.icon || "\u{1F4C1}")}</span>
      <span class="sidebar-item-name">${escapeHtml(folder.name)}</span>
      <span class="sidebar-item-count">${folderCount}</span>
      <div class="sidebar-item-actions">
        <button type="button" class="sidebar-action-btn edit-folder-action" title="Edit collection">\u270F\uFE0F</button>
        <button type="button" class="sidebar-action-btn delete-folder-action" title="Delete collection">\u{1F5D1}\uFE0F</button>
      </div>
    `;
      item.addEventListener("click", (e) => {
        const target = e.target;
        if (target.closest(".edit-folder-action")) {
          e.stopPropagation();
          if (onEditFolder) onEditFolder(folder.id);
          else openFolderModal(folder.id);
          return;
        }
        if (target.closest(".delete-folder-action")) {
          e.stopPropagation();
          deleteFolder(folder.id, onFolderChanged);
          return;
        }
        setActiveFolder(folder.id, onFolderChanged);
      });
      setupFolderDropTarget(item, folder.id, onFolderChanged);
      frag.appendChild(item);
    });
    sidebarFoldersList.appendChild(frag);
    updateActiveFolderBanner(onFolderChanged);
  }
  function updateHiddenFromMainVisibility() {
    const hiddenGroup = document.getElementById("entryHiddenGroup");
    const hiddenCheckbox = document.getElementById("entryHiddenFromMain");
    const hasCollections = state.selectedModalFolderIds.length > 0;
    if (hiddenGroup) {
      hiddenGroup.style.display = hasCollections ? "block" : "none";
    }
    if (!hasCollections && hiddenCheckbox) {
      hiddenCheckbox.checked = false;
    }
  }
  function renderModalCollectionPicker() {
    const picker = document.getElementById("entryCollectionsPicker");
    if (!picker) return;
    const validIds = new Set(state.folders.map((f) => f.id));
    state.selectedModalFolderIds = state.selectedModalFolderIds.filter((id) => validIds.has(id));
    picker.innerHTML = "";
    if (state.folders.length === 0) {
      picker.innerHTML = '<span class="collection-picker-empty">No collections yet \u2014 create one to organize sites.</span>';
      updateHiddenFromMainVisibility();
      return;
    }
    const selectedSet = new Set(state.selectedModalFolderIds);
    state.folders.forEach((folder) => {
      const isSelected = selectedSet.has(folder.id);
      const pill = document.createElement("button");
      pill.type = "button";
      pill.className = `collection-pill-btn ${isSelected ? "is-selected" : ""}`;
      pill.setAttribute("data-folder-id", folder.id);
      pill.setAttribute("aria-pressed", String(isSelected));
      if (folder.color) {
        pill.style.setProperty("--folder-color", folder.color);
      }
      pill.innerHTML = `
      <span class="collection-pill-icon">${escapeHtml(folder.icon || "\u{1F4C1}")}</span>
      <span class="collection-pill-name">${escapeHtml(folder.name)}</span>
      <span class="collection-pill-check">${isSelected ? "\u2713" : "+"}</span>
    `;
      pill.addEventListener("click", () => {
        const idx = state.selectedModalFolderIds.indexOf(folder.id);
        if (idx >= 0) {
          state.selectedModalFolderIds.splice(idx, 1);
        } else {
          state.selectedModalFolderIds.push(folder.id);
        }
        renderModalCollectionPicker();
        updateHiddenFromMainVisibility();
      });
      picker.appendChild(pill);
    });
    updateHiddenFromMainVisibility();
  }
  function populateFolderSelect(selected) {
    if (Array.isArray(selected)) {
      state.selectedModalFolderIds = [...selected];
    } else if (typeof selected === "string") {
      state.selectedModalFolderIds = selected ? [selected] : [];
    }
    renderModalCollectionPicker();
  }

  // src/extension/decisions.ts
  var GEMINI_DECISION_MODEL = "gemini-decision-2";
  var DEFAULT_GENERATIVE_MODEL = "gemini-3.5-flash-lite";
  var DEFAULT_FALLBACK_MODELS = ["gemini-3.8-flash"];
  var DEPRECATED_MODEL_IDS = /* @__PURE__ */ new Set(["gemini-2.5-flash"]);
  function migrateDeprecatedModelId(model) {
    const trimmed = typeof model === "string" ? model.trim() : "";
    if (!trimmed) return DEFAULT_GENERATIVE_MODEL;
    const clean = trimmed.replace(/^models\//, "");
    if (DEPRECATED_MODEL_IDS.has(clean)) {
      return DEFAULT_GENERATIVE_MODEL;
    }
    return trimmed;
  }
  function migrateDeprecatedFallbackModels(models, primaryModel) {
    if (!Array.isArray(models)) {
      return [...DEFAULT_FALLBACK_MODELS];
    }
    const normalizedPrimary = primaryModel ? migrateDeprecatedModelId(primaryModel).replace(/^models\//, "") : "";
    const result = [];
    for (const item of models) {
      if (typeof item !== "string" || !item.trim()) continue;
      const migrated = migrateDeprecatedModelId(item);
      const cleanMigrated = migrated.replace(/^models\//, "");
      if (normalizedPrimary && cleanMigrated === normalizedPrimary) continue;
      if (!result.includes(migrated)) {
        result.push(migrated);
      }
    }
    return result;
  }
  var DECISIONS_API_ENDPOINT = "https://generativelanguage.googleapis.com/v1beta/decisions";
  var MAX_DECISION_QUESTIONS = 1e3;
  var MAX_RECOMMENDED_TAGS = 5;
  var DEFAULT_CONFIDENCE_THRESHOLD = 0.75;
  var NEW_TAG_ROUTE_THRESHOLD = 0.5;
  function buildDecisionInputText(context, searchSnippets) {
    const lines = [
      `URL: ${context.url}`,
      `Title: ${context.title}`
    ];
    if (context.description) {
      lines.push(`Meta Description: ${context.description}`);
    }
    if (context.headings.length > 0) {
      lines.push(`Main Headings: ${context.headings.slice(0, 6).join(" | ")}`);
    }
    if (context.schemaTypes.length > 0) {
      lines.push(`Schema.org Types: ${context.schemaTypes.join(", ")}`);
    }
    if (context.heroText) {
      lines.push(`Hero Text: ${context.heroText}`);
    }
    if (context.bodySummary) {
      lines.push(`Page Content Snippet: ${context.bodySummary.slice(0, 1800)}`);
    }
    if (searchSnippets && searchSnippets.length > 0) {
      lines.push("External Web Search Context:");
      searchSnippets.forEach((snippet, idx) => {
        lines.push(`[Result ${idx + 1}] ${snippet}`);
      });
    }
    return lines.join("\n");
  }
  function readNoulProbability(answer) {
    if (!answer || typeof answer !== "object") return 0;
    if (typeof answer.noul === "number") return answer.noul;
    if (typeof answer.value === "number") return answer.value;
    return 0;
  }
  async function classifyWithDecisionsApi(geminiApiKey, context, availableCategories, searchSnippets = [], confidenceThreshold = DEFAULT_CONFIDENCE_THRESHOLD, onProgress, auditChain) {
    if (!availableCategories || availableCategories.length === 0) {
      return {
        matchedTags: [],
        needsNewTag: true,
        needsNewTagScore: 1,
        tagScores: {},
        shouldRouteToGenerative: true,
        latencyMs: 0
      };
    }
    onProgress?.({
      stage: "ATTEMPTING",
      model: GEMINI_DECISION_MODEL,
      message: `Scoring ${availableCategories.length} existing tags via ${GEMINI_DECISION_MODEL}...`
    });
    const categoriesToCheck = availableCategories.slice(0, MAX_DECISION_QUESTIONS - 1);
    const questions = {};
    const keyToCategory = /* @__PURE__ */ new Map();
    categoriesToCheck.forEach((category, idx) => {
      const key = `tag_${idx}`;
      keyToCategory.set(key, category);
      questions[key] = {
        type: "noul",
        instructions: `Does this website's core product or primary purpose belong in the "${category}" category? Answer yes only if "${category}" is a substantial, first-class capability of the site rather than a minor feature.`
      };
    });
    questions["needs_new_tag"] = {
      type: "noul",
      instructions: `Is this website's primary product or category missing from all of the existing categories (${categoriesToCheck.join(", ")}), such that a brand-new reusable taxonomy tag is genuinely needed?`
    };
    const input = buildDecisionInputText(context, searchSnippets);
    const startTime = Date.now();
    let response = null;
    let fetchError = null;
    try {
      response = await fetch(DECISIONS_API_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey
        },
        body: JSON.stringify({
          model: GEMINI_DECISION_MODEL,
          input,
          questions
        })
      });
    } catch (err) {
      fetchError = err;
    }
    const latencyMs = Date.now() - startTime;
    if (fetchError || !response || !response.ok) {
      const status = response ? response.status : 0;
      let errorReason = "NETWORK_ERROR";
      if (status === 429) {
        errorReason = "RATE_LIMIT_EXCEEDED";
      } else if (status === 503) {
        errorReason = "SERVICE_OVERLOADED_503";
      } else if (status === 400 || status === 403) {
        errorReason = "INVALID_API_KEY";
      } else if (status > 0) {
        errorReason = `HTTP_${status}`;
      }
      auditChain?.push({
        model: GEMINI_DECISION_MODEL,
        status: "FAILED",
        error: errorReason,
        latencyMs
      });
      return {
        matchedTags: [],
        needsNewTag: true,
        needsNewTagScore: 1,
        tagScores: {},
        shouldRouteToGenerative: true,
        latencyMs,
        error: errorReason
      };
    }
    try {
      const data = await response.json();
      const answers = data?.answers || {};
      const tagScores = {};
      const scoredMatches = [];
      for (const [key, category] of keyToCategory.entries()) {
        const score = readNoulProbability(answers[key]);
        tagScores[category] = score;
        if (score >= confidenceThreshold) {
          scoredMatches.push({ category, score });
        }
      }
      scoredMatches.sort((a, b) => b.score - a.score);
      const matchedTags = scoredMatches.slice(0, MAX_RECOMMENDED_TAGS).map((item) => item.category);
      const needsNewTagScore = readNoulProbability(answers["needs_new_tag"]);
      const needsNewTag = needsNewTagScore >= NEW_TAG_ROUTE_THRESHOLD;
      const shouldRouteToGenerative = matchedTags.length === 0 || needsNewTag;
      auditChain?.push({
        model: GEMINI_DECISION_MODEL,
        status: "SUCCESS",
        latencyMs
      });
      if (!shouldRouteToGenerative) {
        onProgress?.({
          stage: "SUCCESS",
          model: GEMINI_DECISION_MODEL,
          message: `Matched ${matchedTags.length} tag(s) via ${GEMINI_DECISION_MODEL} (${latencyMs}ms)`
        });
      } else {
        const reasonText = matchedTags.length === 0 ? "No existing tag cleared threshold" : "New tag may be needed";
        onProgress?.({
          stage: "FALLBACK_SWITCH",
          model: GEMINI_DECISION_MODEL,
          message: `${GEMINI_DECISION_MODEL} (${latencyMs}ms): ${reasonText} \u2192 Routing to generative model...`
        });
      }
      return {
        matchedTags,
        needsNewTag,
        needsNewTagScore,
        tagScores,
        shouldRouteToGenerative,
        latencyMs
      };
    } catch {
      auditChain?.push({
        model: GEMINI_DECISION_MODEL,
        status: "FAILED",
        error: "PARSE_ERROR",
        latencyMs
      });
      return {
        matchedTags: [],
        needsNewTag: true,
        needsNewTagScore: 1,
        tagScores: {},
        shouldRouteToGenerative: true,
        latencyMs,
        error: "PARSE_ERROR"
      };
    }
  }

  // src/modules/settings/types.ts
  var DEFAULT_KNOWN_MODELS = [
    { name: "gemini-3.5-flash-lite", displayName: "Gemini 3.5 Flash-Lite", family: "flash-lite", description: "Fast, cost-effective default fallback model" },
    { name: "gemini-3.8-flash", displayName: "Gemini 3.8 Flash", family: "flash", description: "Latest full Flash multimodal model" },
    { name: "gemini-3.6-flash", displayName: "Gemini 3.6 Flash", family: "flash", description: "High-quality standard Flash model" },
    { name: "gemini-2.5-flash-lite", displayName: "Gemini 2.5 Flash-Lite", family: "flash-lite", description: "Legacy lightweight model (existing 2.5 keys)" }
  ];
  var DEFAULT_GLOBAL_SETTINGS = {
    geminiApiKey: "",
    geminiModel: DEFAULT_GENERATIVE_MODEL,
    geminiFallbackModels: [...DEFAULT_FALLBACK_MODELS],
    discoveredModels: [...DEFAULT_KNOWN_MODELS],
    braveApiKey: "",
    autoClassify: true,
    useDecisionFastPath: true,
    decisionConfidenceThreshold: 0.75,
    openInNewTab: true,
    defaultSort: "dateAdded-desc"
  };

  // src/modules/settings/discovery.ts
  function getCleanModelName(rawName) {
    if (!rawName) return "";
    return rawName.startsWith("models/") ? rawName.slice("models/".length) : rawName;
  }
  function categorizeModelFamily(cleanName) {
    const lower = cleanName.toLowerCase();
    if (lower.includes("flash-lite") || lower.includes("-8b")) {
      return "flash-lite";
    }
    if (lower.includes("preview") || lower.includes("exp")) {
      return "preview";
    }
    if (lower.includes("flash")) {
      return "flash";
    }
    if (lower.includes("pro")) {
      return "pro";
    }
    return "other";
  }
  function formatModelDisplayName(cleanName, officialDisplayName) {
    if (officialDisplayName && officialDisplayName.trim()) {
      return officialDisplayName.trim();
    }
    return cleanName.replace(/^gemini-/i, "Gemini ").replace(/-/g, " ").replace(/\b\w/g, (l) => l.toUpperCase());
  }
  async function fetchAvailableModels(apiKey) {
    const key = apiKey.trim();
    if (!key) {
      return {
        success: false,
        models: [...DEFAULT_KNOWN_MODELS],
        error: "Please enter a Gemini API key first."
      };
    }
    const endpoint = "https://generativelanguage.googleapis.com/v1beta/models";
    try {
      const res = await fetch(endpoint, {
        method: "GET",
        headers: {
          "Accept": "application/json",
          "x-goog-api-key": key
        }
      });
      if (!res.ok) {
        if (res.status === 400 || res.status === 403) {
          return {
            success: false,
            models: [...DEFAULT_KNOWN_MODELS],
            error: `Invalid API key (HTTP ${res.status}). Check your Google AI Studio key.`
          };
        }
        return {
          success: false,
          models: [...DEFAULT_KNOWN_MODELS],
          error: `Failed to fetch models (HTTP ${res.status}).`
        };
      }
      const data = await res.json();
      const rawList = Array.isArray(data.models) ? data.models : [];
      const discovered = [];
      for (const m of rawList) {
        if (!m || !m.name) continue;
        const methods = Array.isArray(m.supportedGenerationMethods) ? m.supportedGenerationMethods : [];
        if (!methods.includes("generateContent")) continue;
        const cleanName = getCleanModelName(m.name);
        if (!cleanName.toLowerCase().startsWith("gemini")) continue;
        discovered.push({
          name: cleanName,
          displayName: formatModelDisplayName(cleanName, m.displayName),
          description: m.description || "",
          inputTokenLimit: typeof m.inputTokenLimit === "number" ? m.inputTokenLimit : void 0,
          outputTokenLimit: typeof m.outputTokenLimit === "number" ? m.outputTokenLimit : void 0,
          family: categorizeModelFamily(cleanName)
        });
      }
      const familyWeight = {
        "flash": 1,
        "flash-lite": 2,
        "preview": 3,
        "pro": 4,
        "other": 5
      };
      discovered.sort((a, b) => {
        const wA = familyWeight[a.family || "other"];
        const wB = familyWeight[b.family || "other"];
        if (wA !== wB) return wA - wB;
        return a.displayName.localeCompare(b.displayName);
      });
      if (discovered.length === 0) {
        return {
          success: true,
          models: [...DEFAULT_KNOWN_MODELS]
        };
      }
      return {
        success: true,
        models: discovered
      };
    } catch (err) {
      return {
        success: false,
        models: [...DEFAULT_KNOWN_MODELS],
        error: err?.message || "Network error fetching models from Gemini API."
      };
    }
  }

  // src/extension/pageUtils.ts
  var CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
  var EXPLICIT_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;
  function sanitizeHttpUrl(url) {
    if (typeof url !== "string") return null;
    const trimmed = url.trim();
    if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return null;
    if (EXPLICIT_SCHEME_REGEX.test(trimmed)) {
      try {
        const parsed = new URL(trimmed);
        if (parsed.protocol === "http:" || parsed.protocol === "https:") {
          return parsed.href;
        }
        return null;
      } catch {
        return null;
      }
    }
    try {
      const parsed = new URL("https://" + trimmed);
      if (parsed.protocol === "http:" || parsed.protocol === "https:") {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  }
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

  // src/modules/settings/manager.ts
  var SETTINGS_STORAGE_KEY = "appDirectory_global_settings";
  var currentSettings = loadStoredSettings();
  function loadStoredSettings() {
    try {
      const raw = localStorage.getItem(SETTINGS_STORAGE_KEY);
      if (!raw) return { ...DEFAULT_GLOBAL_SETTINGS };
      const parsed = JSON.parse(raw);
      const migratedModel = migrateDeprecatedModelId(parsed.geminiModel);
      const migratedFallbacks = migrateDeprecatedFallbackModels(parsed.geminiFallbackModels, migratedModel);
      const hasStaleDefaults = Array.isArray(parsed.discoveredModels) && parsed.discoveredModels.some((m) => m?.name === "gemini-2.5-flash") && !parsed.discoveredModels.some((m) => m?.name === "gemini-3.5-flash-lite");
      return {
        ...DEFAULT_GLOBAL_SETTINGS,
        ...parsed,
        geminiModel: migratedModel,
        geminiFallbackModels: migratedFallbacks,
        discoveredModels: Array.isArray(parsed.discoveredModels) && parsed.discoveredModels.length > 0 && !hasStaleDefaults ? parsed.discoveredModels : [...DEFAULT_KNOWN_MODELS]
      };
    } catch (err) {
      console.warn("[Settings] Failed to parse stored settings:", err);
      return { ...DEFAULT_GLOBAL_SETTINGS };
    }
  }
  function getSettings() {
    return { ...currentSettings };
  }
  function updateSettings(partial) {
    currentSettings = {
      ...currentSettings,
      ...partial
    };
    try {
      localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(currentSettings));
    } catch (err) {
      console.error("[Settings] Failed to save settings to localStorage:", err);
    }
    broadcastSettingsToExtension(currentSettings);
    return { ...currentSettings };
  }
  function broadcastSettingsToExtension(settings) {
    postSameWindowMessage({
      type: "APP_DIRECTORY_SAVE_SETTINGS",
      settings: {
        geminiApiKey: settings.geminiApiKey,
        geminiModel: settings.geminiModel,
        geminiFallbackModels: settings.geminiFallbackModels,
        discoveredModels: settings.discoveredModels,
        braveApiKey: settings.braveApiKey,
        autoClassify: settings.autoClassify,
        useDecisionFastPath: settings.useDecisionFastPath,
        decisionConfidenceThreshold: settings.decisionConfidenceThreshold
      }
    });
  }
  function requestExtensionSettings() {
    postSameWindowMessage({
      type: "APP_DIRECTORY_REQUEST_SETTINGS"
    });
  }
  function syncSettingsFromExtension(extSettings) {
    if (!extSettings || typeof extSettings !== "object") return;
    let changed = false;
    const next = {};
    if (extSettings.geminiApiKey !== void 0 && extSettings.geminiApiKey !== currentSettings.geminiApiKey) {
      next.geminiApiKey = extSettings.geminiApiKey;
      changed = true;
    }
    if (extSettings.geminiModel) {
      const migratedExtModel = migrateDeprecatedModelId(extSettings.geminiModel);
      if (migratedExtModel !== currentSettings.geminiModel) {
        next.geminiModel = migratedExtModel;
        changed = true;
      }
    }
    if (Array.isArray(extSettings.geminiFallbackModels)) {
      const activePrimary = next.geminiModel || currentSettings.geminiModel;
      next.geminiFallbackModels = migrateDeprecatedFallbackModels(extSettings.geminiFallbackModels, activePrimary);
      changed = true;
    }
    if (Array.isArray(extSettings.discoveredModels) && extSettings.discoveredModels.length > 0) {
      next.discoveredModels = extSettings.discoveredModels;
      changed = true;
    }
    if (extSettings.braveApiKey !== void 0 && extSettings.braveApiKey !== currentSettings.braveApiKey) {
      next.braveApiKey = extSettings.braveApiKey;
      changed = true;
    }
    if (extSettings.autoClassify !== void 0 && extSettings.autoClassify !== currentSettings.autoClassify) {
      next.autoClassify = extSettings.autoClassify;
      changed = true;
    }
    if (extSettings.useDecisionFastPath !== void 0 && extSettings.useDecisionFastPath !== currentSettings.useDecisionFastPath) {
      next.useDecisionFastPath = extSettings.useDecisionFastPath;
      changed = true;
    }
    if (typeof extSettings.decisionConfidenceThreshold === "number" && extSettings.decisionConfidenceThreshold !== currentSettings.decisionConfidenceThreshold) {
      next.decisionConfidenceThreshold = extSettings.decisionConfidenceThreshold;
      changed = true;
    }
    if (changed) {
      currentSettings = { ...currentSettings, ...next };
      try {
        localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(currentSettings));
      } catch (_) {
      }
      populateSettingsForm();
    }
  }
  async function testGeminiConnection(apiKey, model, checkDecisionsApi = false) {
    const key = apiKey.trim();
    if (!key) {
      return { success: false, message: "Please enter a Gemini API key first." };
    }
    const targetModel = migrateDeprecatedModelId(model);
    const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(targetModel)}:generateContent`;
    const pingGenerative = async () => {
      try {
        const res = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify({
            contents: [{ parts: [{ text: "Ping test. Reply with OK." }] }]
          })
        });
        return { ok: res.ok, status: res.status };
      } catch (err) {
        return { ok: false, status: 0, err: err?.message || "Network error" };
      }
    };
    const pingDecisions = async () => {
      try {
        const res = await fetch("https://generativelanguage.googleapis.com/v1beta/decisions", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": key
          },
          body: JSON.stringify({
            model: GEMINI_DECISION_MODEL,
            input: "Ping test.",
            questions: {
              ping: {
                type: "noul",
                instructions: "Is this a ping test?"
              }
            }
          })
        });
        return { ok: res.ok, status: res.status };
      } catch (err) {
        return { ok: false, status: 0, err: err?.message || "Network error" };
      }
    };
    const formatFailure = (label, status, err) => {
      if (status === 400 || status === 403) return `${label}: Invalid API key (HTTP ${status})`;
      if (status === 429) return `${label}: Rate limit reached (HTTP 429)`;
      if (status === 503) return `${label}: Temporarily overloaded (HTTP 503)`;
      if (status > 0) return `${label}: HTTP ${status}`;
      return `${label}: ${err || "Network error"}`;
    };
    const [genRes, decRes] = await Promise.all([
      pingGenerative(),
      checkDecisionsApi ? pingDecisions() : Promise.resolve(null)
    ]);
    if (!genRes.ok) {
      if (genRes.status === 400 || genRes.status === 403) {
        return { success: false, message: `Invalid API key (HTTP ${genRes.status}). Check your Google AI Studio key.` };
      }
      if (genRes.status === 429) {
        return { success: false, message: "Rate limit reached (HTTP 429). Please wait a moment." };
      }
      if (genRes.status === 503) {
        const altModel = targetModel === DEFAULT_GENERATIVE_MODEL ? "gemini-3.8-flash" : DEFAULT_GENERATIVE_MODEL;
        return { success: false, message: `${targetModel} is temporarily overloaded (HTTP 503). You can switch to ${altModel}.` };
      }
      if (genRes.status > 0) {
        return { success: false, message: `API Error (HTTP ${genRes.status}).` };
      }
      return { success: false, message: genRes.err || "Network error connecting to Gemini API." };
    }
    if (decRes) {
      if (decRes.ok) {
        return { success: true, message: `Connected to ${targetModel} and ${GEMINI_DECISION_MODEL} successfully!` };
      }
      return {
        success: false,
        message: `Connected to ${targetModel}, but ${formatFailure(GEMINI_DECISION_MODEL, decRes.status, decRes.err)}.`
      };
    }
    return { success: true, message: `Connected to ${targetModel} successfully!` };
  }
  function openSettingsModal(defaultTab = "ai") {
    const backdrop = document.getElementById("settingsModalBackdrop");
    if (!backdrop) return;
    populateSettingsForm();
    switchSettingsTab(defaultTab);
    backdrop.classList.add("active");
    backdrop.style.display = "flex";
    document.body.style.overflow = "hidden";
    const testStatus = document.getElementById("settingsTestAiStatus");
    if (testStatus) {
      testStatus.style.display = "none";
      testStatus.textContent = "";
    }
  }
  function closeSettingsModal() {
    const backdrop = document.getElementById("settingsModalBackdrop");
    if (!backdrop) return;
    backdrop.classList.remove("active");
    backdrop.style.display = "";
    document.body.style.overflow = "";
  }
  function switchSettingsTab(tabName) {
    const tabsNav = document.getElementById("settingsTabsNav");
    if (!tabsNav) return;
    const buttons = tabsNav.querySelectorAll(".settings-tab-btn");
    buttons.forEach((btn) => {
      const target = btn.getAttribute("data-tab");
      btn.classList.toggle("active", target === tabName);
    });
    const panes = document.querySelectorAll(".settings-tab-pane");
    panes.forEach((pane) => {
      const id = pane.id;
      pane.classList.toggle("active", id === `settingsTabPane_${tabName}` || id === `${tabName}Tab`);
    });
  }
  function getAvailableModelsList() {
    if (Array.isArray(currentSettings.discoveredModels) && currentSettings.discoveredModels.length > 0) {
      return currentSettings.discoveredModels;
    }
    return [...DEFAULT_KNOWN_MODELS];
  }
  function renderModelSelectOptions(selectEl, selectedValue) {
    const models = getAvailableModelsList();
    selectEl.innerHTML = "";
    const groups = {
      "flash": [],
      "flash-lite": [],
      "preview": [],
      "pro": [],
      "other": []
    };
    for (const m of models) {
      const fam = m.family || "other";
      if (groups[fam]) groups[fam].push(m);
      else groups.other.push(m);
    }
    const groupLabels = {
      "flash": "\u26A1 Flash Models (Fast, High Quality)",
      "flash-lite": "\u{1FAB6} Flash-Lite Models (Ultra Fast, High Quota)",
      "preview": "\u{1F9EA} Preview & Experimental Models",
      "pro": "\u{1F9E0} Pro Models (Deep Reasoning)",
      "other": "\u{1F4E6} Other Gemini Models"
    };
    for (const [key, list] of Object.entries(groups)) {
      if (list.length === 0) continue;
      const optGroup = document.createElement("optgroup");
      optGroup.label = groupLabels[key] || key;
      for (const m of list) {
        const opt = document.createElement("option");
        opt.value = m.name;
        opt.textContent = `${m.displayName} (${m.name})`;
        if (m.name === selectedValue) {
          opt.selected = true;
        }
        optGroup.appendChild(opt);
      }
      selectEl.appendChild(optGroup);
    }
    if (selectedValue && !models.some((m) => m.name === selectedValue)) {
      const customOpt = document.createElement("option");
      customOpt.value = selectedValue;
      customOpt.textContent = `${selectedValue} (Custom)`;
      customOpt.selected = true;
      selectEl.appendChild(customOpt);
    }
  }
  function renderFallbackChainList() {
    const container = document.getElementById("settingsFallbackChainList");
    if (!container) return;
    container.innerHTML = "";
    const fallbackList = Array.isArray(currentSettings.geminiFallbackModels) ? currentSettings.geminiFallbackModels : [];
    if (fallbackList.length === 0) {
      const emptyMsg = document.createElement("div");
      emptyMsg.className = "fallback-empty-hint";
      emptyMsg.textContent = "No fallback models configured. Add one below to automatically recover if primary hits 429/503.";
      container.appendChild(emptyMsg);
      return;
    }
    fallbackList.forEach((fbModel, idx) => {
      const row = document.createElement("div");
      row.className = "settings-fallback-row";
      row.dataset.index = String(idx);
      const badge = document.createElement("span");
      badge.className = "fallback-badge-pill";
      badge.textContent = `Fallback ${idx + 1}`;
      const select = document.createElement("select");
      select.className = "form-select settings-fallback-item-select";
      renderModelSelectOptions(select, fbModel);
      select.addEventListener("change", () => {
        fallbackList[idx] = select.value;
        currentSettings.geminiFallbackModels = [...fallbackList];
      });
      const removeBtn = document.createElement("button");
      removeBtn.type = "button";
      removeBtn.className = "btn btn-ghost btn-xs remove-fallback-btn";
      removeBtn.title = "Remove this fallback model";
      removeBtn.innerHTML = "\u2715";
      removeBtn.addEventListener("click", () => {
        fallbackList.splice(idx, 1);
        currentSettings.geminiFallbackModels = [...fallbackList];
        renderFallbackChainList();
      });
      row.appendChild(badge);
      row.appendChild(select);
      row.appendChild(removeBtn);
      container.appendChild(row);
    });
  }
  function populateSettingsForm() {
    const geminiKeyInput = document.getElementById("settingsGeminiKey");
    const geminiModelSelect = document.getElementById("settingsGeminiModel");
    const braveKeyInput = document.getElementById("settingsBraveKey");
    const autoClassifyCheckbox = document.getElementById("settingsAutoClassify");
    const useDecisionFastPathCheckbox = document.getElementById("settingsUseDecisionFastPath");
    const openInNewTabCheckbox = document.getElementById("settingsOpenInNewTab");
    const defaultSortSelect = document.getElementById("settingsDefaultSort");
    if (geminiKeyInput) geminiKeyInput.value = currentSettings.geminiApiKey || "";
    if (geminiModelSelect) {
      renderModelSelectOptions(geminiModelSelect, currentSettings.geminiModel || DEFAULT_GENERATIVE_MODEL);
    }
    renderFallbackChainList();
    if (braveKeyInput) braveKeyInput.value = currentSettings.braveApiKey || "";
    if (autoClassifyCheckbox) autoClassifyCheckbox.checked = currentSettings.autoClassify !== false;
    if (useDecisionFastPathCheckbox) useDecisionFastPathCheckbox.checked = currentSettings.useDecisionFastPath !== false;
    if (openInNewTabCheckbox) openInNewTabCheckbox.checked = currentSettings.openInNewTab !== false;
    if (defaultSortSelect) defaultSortSelect.value = currentSettings.defaultSort || "dateAdded-desc";
  }
  function readFormSettings() {
    const geminiKeyInput = document.getElementById("settingsGeminiKey");
    const geminiModelSelect = document.getElementById("settingsGeminiModel");
    const braveKeyInput = document.getElementById("settingsBraveKey");
    const autoClassifyCheckbox = document.getElementById("settingsAutoClassify");
    const useDecisionFastPathCheckbox = document.getElementById("settingsUseDecisionFastPath");
    const openInNewTabCheckbox = document.getElementById("settingsOpenInNewTab");
    const defaultSortSelect = document.getElementById("settingsDefaultSort");
    const fallbackSelects = document.querySelectorAll(".settings-fallback-item-select");
    const fallbackModels = [];
    fallbackSelects.forEach((sel) => {
      const val = sel.value.trim();
      if (val && !fallbackModels.includes(val)) {
        fallbackModels.push(val);
      }
    });
    return {
      geminiApiKey: geminiKeyInput ? geminiKeyInput.value.trim() : currentSettings.geminiApiKey,
      geminiModel: geminiModelSelect ? geminiModelSelect.value : currentSettings.geminiModel,
      geminiFallbackModels: fallbackModels.length > 0 ? fallbackModels : currentSettings.geminiFallbackModels,
      discoveredModels: currentSettings.discoveredModels || [...DEFAULT_KNOWN_MODELS],
      braveApiKey: braveKeyInput ? braveKeyInput.value.trim() : currentSettings.braveApiKey,
      autoClassify: autoClassifyCheckbox ? autoClassifyCheckbox.checked : currentSettings.autoClassify,
      useDecisionFastPath: useDecisionFastPathCheckbox ? useDecisionFastPathCheckbox.checked : currentSettings.useDecisionFastPath,
      decisionConfidenceThreshold: currentSettings.decisionConfidenceThreshold ?? DEFAULT_GLOBAL_SETTINGS.decisionConfidenceThreshold,
      openInNewTab: openInNewTabCheckbox ? openInNewTabCheckbox.checked : currentSettings.openInNewTab,
      defaultSort: defaultSortSelect ? defaultSortSelect.value : currentSettings.defaultSort
    };
  }
  var isSettingsModalInitialized = false;
  function initSettingsModal() {
    if (isSettingsModalInitialized) return;
    isSettingsModalInitialized = true;
    const settingsBtn2 = document.getElementById("settingsBtn");
    const backdrop = document.getElementById("settingsModalBackdrop");
    const closeBtn = document.getElementById("settingsModalCloseBtn");
    const cancelBtn2 = document.getElementById("settingsModalCancelBtn");
    const saveBtn = document.getElementById("saveSettingsBtn");
    const resetBtn = document.getElementById("resetSettingsBtn");
    const testAiBtn = document.getElementById("settingsTestAiBtn");
    const testStatus = document.getElementById("settingsTestAiStatus");
    const discoverBtn = document.getElementById("settingsDiscoverModelsBtn");
    const discoverStatus = document.getElementById("settingsDiscoverStatus");
    const addFallbackBtn = document.getElementById("settingsAddFallbackBtn");
    const geminiToggle = document.getElementById("settingsGeminiKeyToggle");
    const braveToggle = document.getElementById("settingsBraveKeyToggle");
    const geminiKeyInput = document.getElementById("settingsGeminiKey");
    const braveKeyInput = document.getElementById("settingsBraveKey");
    if (settingsBtn2) {
      settingsBtn2.addEventListener("click", () => openSettingsModal("ai"));
    }
    if (closeBtn) closeBtn.addEventListener("click", closeSettingsModal);
    if (cancelBtn2) cancelBtn2.addEventListener("click", closeSettingsModal);
    if (backdrop) {
      backdrop.addEventListener("click", (e) => {
        if (e.target === backdrop) closeSettingsModal();
      });
    }
    const tabsNav = document.getElementById("settingsTabsNav");
    if (tabsNav) {
      tabsNav.addEventListener("click", (e) => {
        const btn = e.target.closest(".settings-tab-btn");
        if (btn) {
          const tab = btn.getAttribute("data-tab");
          if (tab) switchSettingsTab(tab);
        }
      });
    }
    if (geminiToggle && geminiKeyInput) {
      geminiToggle.addEventListener("click", () => {
        const isPassword = geminiKeyInput.type === "password";
        geminiKeyInput.type = isPassword ? "text" : "password";
        geminiToggle.textContent = isPassword ? "\u{1F648}" : "\u{1F441}\uFE0F";
      });
    }
    if (braveToggle && braveKeyInput) {
      braveToggle.addEventListener("click", () => {
        const isPassword = braveKeyInput.type === "password";
        braveKeyInput.type = isPassword ? "text" : "password";
        braveToggle.textContent = isPassword ? "\u{1F648}" : "\u{1F441}\uFE0F";
      });
    }
    if (discoverBtn) {
      discoverBtn.addEventListener("click", async () => {
        const key = geminiKeyInput ? geminiKeyInput.value.trim() : currentSettings.geminiApiKey;
        if (!key) {
          if (discoverStatus) {
            discoverStatus.style.display = "inline-flex";
            discoverStatus.className = "settings-status-badge error";
            discoverStatus.textContent = "Please enter a Gemini API key first.";
          }
          return;
        }
        if (discoverStatus) {
          discoverStatus.style.display = "inline-flex";
          discoverStatus.className = "settings-status-badge loading";
          discoverStatus.textContent = "Fetching models from Gemini API\u2026";
        }
        discoverBtn.setAttribute("disabled", "true");
        const result = await fetchAvailableModels(key);
        discoverBtn.removeAttribute("disabled");
        if (result.success && result.models.length > 0) {
          currentSettings.discoveredModels = result.models;
          updateSettings({ discoveredModels: result.models });
          const modelSelect = document.getElementById("settingsGeminiModel");
          if (modelSelect) {
            renderModelSelectOptions(modelSelect, currentSettings.geminiModel);
          }
          renderFallbackChainList();
          if (discoverStatus) {
            discoverStatus.style.display = "inline-flex";
            discoverStatus.className = "settings-status-badge success";
            discoverStatus.textContent = `\u2713 Discovered ${result.models.length} models for your key`;
          }
        } else {
          if (discoverStatus) {
            discoverStatus.style.display = "inline-flex";
            discoverStatus.className = "settings-status-badge error";
            discoverStatus.textContent = result.error || "Failed to fetch models.";
          }
        }
      });
    }
    if (addFallbackBtn) {
      addFallbackBtn.addEventListener("click", () => {
        const available = getAvailableModelsList();
        const currentList = Array.isArray(currentSettings.geminiFallbackModels) ? [...currentSettings.geminiFallbackModels] : [];
        const primary = currentSettings.geminiModel || DEFAULT_GENERATIVE_MODEL;
        const nextCandidate = available.find((m) => m.name !== primary && !currentList.includes(m.name));
        const chosen = nextCandidate ? nextCandidate.name : "gemini-3.8-flash";
        currentList.push(chosen);
        currentSettings.geminiFallbackModels = currentList;
        renderFallbackChainList();
      });
    }
    if (testAiBtn) {
      testAiBtn.addEventListener("click", async () => {
        const geminiKey = geminiKeyInput ? geminiKeyInput.value.trim() : "";
        const geminiModelSelect = document.getElementById("settingsGeminiModel");
        const model = geminiModelSelect ? geminiModelSelect.value : DEFAULT_GENERATIVE_MODEL;
        const decisionFastPathCheckbox = document.getElementById("settingsUseDecisionFastPath");
        const checkDecisionsApi = decisionFastPathCheckbox ? decisionFastPathCheckbox.checked : currentSettings.useDecisionFastPath !== false;
        if (!geminiKey) {
          if (testStatus) {
            testStatus.style.display = "inline-flex";
            testStatus.className = "settings-status-badge error";
            testStatus.textContent = "Please enter a Gemini API key.";
          }
          return;
        }
        if (testStatus) {
          testStatus.style.display = "inline-flex";
          testStatus.className = "settings-status-badge loading";
          testStatus.textContent = "Testing connection\u2026";
        }
        testAiBtn.setAttribute("disabled", "true");
        const result = await testGeminiConnection(geminiKey, model, checkDecisionsApi);
        testAiBtn.removeAttribute("disabled");
        if (testStatus) {
          testStatus.style.display = "inline-flex";
          testStatus.className = `settings-status-badge ${result.success ? "success" : "error"}`;
          testStatus.textContent = result.message;
        }
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener("click", () => {
        const updated = readFormSettings();
        updateSettings(updated);
        closeSettingsModal();
        showToast("Settings saved successfully");
      });
    }
    if (resetBtn) {
      resetBtn.addEventListener("click", () => {
        if (confirm("Reset all settings to default values?")) {
          updateSettings(DEFAULT_GLOBAL_SETTINGS);
          populateSettingsForm();
          showToast("Settings reset to defaults");
        }
      });
    }
    setTimeout(requestExtensionSettings, 300);
  }

  // src/extension/taxonomy.ts
  var TAXONOMY_SYSTEM_PROMPT = `# AI Website Taxonomy Classifier

You are an expert taxonomy classification engine for "App Directory", a directory of web applications, AI tools, developer tools, and digital platforms.

## Core Purpose
Classify websites and products into a consistent taxonomy. A site can and should have multiple tags when each tag adds distinct, meaningful value.

## Fundamental Principles
1. PREFER EXISTING DIRECTORY TAGS: Always prioritize the user's existing taxonomy categories provided in the prompt.
2. SUBSTANTIAL CAPABILITY ONLY: A feature must be a core, first-class capability to warrant a tag. Do not tag broad business or creative platforms with every minor embedded AI feature.
3. SPECIFICITY OVER GENERALITY: Prefer the most specific category (e.g. \`Coding Agents\`) over broad generic labels (e.g. generic \`Developer Tools\` or redundant \`AI Coding\`).
4. NEW-TAG DISCIPLINE: Only propose a new tag if:
   - No existing directory tag accurately captures the product's primary category.
   - It represents a distinct, reusable category (not a one-off feature or trademark).
   - It is not a synonym or minor rephrasing of an existing tag.
   - If a new tag is proposed, limit to at most 1 high-confidence new tag.

## Critical Category Distinctions
- **Agents vs Multi-Agent Systems**:
  - \`Agents\`: Autonomous systems that take actions or use tools rather than just conversational chat.
  - \`Multi-Agent Systems\`: Systems where multiple agents actively collaborate or orchestrate as a core product feature (e.g., CrewAI, AutoGen). Do NOT tag just because an app has multiple different assistant bots.
- **AI Models Aggregator vs Coding Agents Aggregator**:
  - \`AI Models Aggregator\`: Discovery, routing, access, or benchmarking across multiple LLM models/providers (e.g., OpenRouter, Artificial Analysis, Poe).
  - \`Coding Agents Aggregator\`: Platforms that specifically aggregate/provide multiple coding-agent experiences (e.g., T3 Code, Kilo, Cline).
- **AI Agent Development vs Agents**:
  - \`AI Agent Development\`: Frameworks/SDKs/platforms for building and deploying agents (e.g., LangChain, LiveKit).
- **Voice AI vs AI Voice**:
  - \`Voice AI\`: Conversational, real-time voice agents and voice-to-voice interaction (e.g., Retell AI, Vapi).
  - \`AI Voice\`: Voice generation, voice cloning, or voiceover speech synthesis (e.g., ElevenLabs).
- **Local AI**:
  - Requires meaningful, first-class on-device or local model inference (e.g., Ollama, LM Studio, Jan, LocalAI), not merely an open-source codebase.
- **AI Computer Use**:
  - Agents that operate a computer GUI, browser, or desktop applications (click, type, navigate).
- **AI Code Review**:
  - AI specifically analyzing PRs/code for security, bugs, or standards (e.g., Greptile, CodeRabbit). Distinct from autonomous coding agents.
- **AI App Builder vs AI Website Builder**:
  - \`AI App Builder\`: Prompt-to-full-stack-application builders (e.g., Bolt.new, Lovable, v0).
  - \`AI Website Builder\`: Website generation platforms (e.g., Framer AI, Relume).
- **CI/CD**:
  - First-class continuous integration and delivery pipelines (e.g., GitHub Actions, Blacksmith, CircleCI). Do not tag merely because a platform has a deploy button.
- **Containerization**:
  - Container runtimes, images, and tooling (e.g., Docker). Not primarily CI/CD.
- **AI Model Evaluation**:
  - Benchmarks, leaderboards, model comparison, human eval (e.g., LMSYS Chatbot Arena, Artificial Analysis, BenchmarkList).
- **AI Tracking vs AI Timeline vs AI News**:
  - \`AI Tracking\`: Ongoing industry/model release monitoring.
  - \`AI Timeline\`: Chronological history/reference.
  - \`AI News\`: News publication / articles.
- **AI Tools Directory**:
  - Directories specifically for finding AI tools and software (e.g., There's An AI For That).
- **AI Workflow Automation**:
  - Node/pipeline based automation (e.g., n8n, Make, Flowise, Dify).

## Output Format
You MUST output strictly a valid JSON object matching this schema with no markdown code blocks outside:
{
  "recommendedTags": ["Tag 1", "Tag 2"],
  "newTags": ["Any tag from recommendedTags that is not in the Available Categories list"],
  "reasoning": "Brief 1-2 sentence explanation of why these tags apply."
}
`;
  function buildTaxonomyUserPrompt(context, availableCategories, searchSnippets, decisionHintTags) {
    const existingList = availableCategories.length > 0 ? availableCategories.join(", ") : "None yet";
    let prompt = `Classify this website based on the taxonomy guidelines.

`;
    prompt += `### Target Website Information:
`;
    prompt += `- URL: ${context.url}
`;
    prompt += `- Title: ${context.title}
`;
    if (context.description) {
      prompt += `- Meta Description: ${context.description}
`;
    }
    if (context.headings.length > 0) {
      prompt += `- Main Headings: ${context.headings.slice(0, 6).join(" | ")}
`;
    }
    if (context.schemaTypes.length > 0) {
      prompt += `- Schema.org Types: ${context.schemaTypes.join(", ")}
`;
    }
    if (context.heroText) {
      prompt += `- Hero Tagline/Text: ${context.heroText}
`;
    }
    if (context.bodySummary) {
      prompt += `- Page Content Snippet: ${context.bodySummary.slice(0, 1800)}
`;
    }
    if (searchSnippets && searchSnippets.length > 0) {
      prompt += `
### External Web Search Context (Brave Search Grounding):
`;
      searchSnippets.forEach((s, idx) => {
        prompt += `[Result ${idx + 1}] ${s}
`;
      });
    }
    prompt += `
### Available Categories in User's App Directory:
`;
    prompt += `[ ${existingList} ]

`;
    if (decisionHintTags && decisionHintTags.length > 0) {
      prompt += `### Pre-matched Existing Tags (from fast classifier):
`;
      prompt += `[ ${decisionHintTags.join(", ")} ]
`;
      prompt += `Keep any of these that fit, and focus on whether a genuinely distinct new tag is needed.

`;
    }
    prompt += `### Instructions:
1. Select 1 to 5 of the most fitting tags. Prioritize the Available Categories list above whenever they fit.
2. If none of the available categories fit well, or if a crucial distinct category is missing, you MUST suggest 1-2 new appropriate tags (e.g., "Internet History", "Digital Archive", "AI History", etc.).
3. Put ALL recommended tags (both existing and newly created) inside "recommendedTags" so they are applied to the bookmark.
4. If any tags in "recommendedTags" are NOT in the Available Categories list, list them in "newTags".
5. In "reasoning", provide a concise 1-2 sentence rationale explaining your choices.
6. Respond ONLY with the requested JSON object.`;
    return prompt;
  }

  // src/modules/settings/classifier.ts
  async function classifyBookmarkWithAI(url, title, description = "", availableCategories, forceSearch = false, onProgress) {
    const settings = getSettings();
    const geminiApiKey = settings.geminiApiKey?.trim();
    const braveApiKey = settings.braveApiKey?.trim();
    if (!geminiApiKey) {
      return {
        success: false,
        error: "NO_API_KEY",
        recommendedTags: []
      };
    }
    let hostname = "";
    try {
      hostname = new URL(url).hostname;
    } catch {
      hostname = url;
    }
    const isSparse = !description || description.trim().length < 30;
    const pageContext = {
      url,
      hostname,
      title: title || hostname,
      description: description || "",
      keywords: [],
      headings: [],
      bodySummary: description || "",
      schemaTypes: [],
      isSparse
    };
    let searchSnippets = [];
    let method = "DOM_DIRECT";
    if ((isSparse || forceSearch) && braveApiKey) {
      onProgress?.({
        stage: "BRAVE_SEARCH",
        message: "Grounding with Brave Search results..."
      });
      try {
        const query = `${title || hostname} ${hostname} what is it product summary`;
        const braveUrl = `https://api.search.brave.com/res/v1/web/search?q=${encodeURIComponent(query)}&count=4`;
        const braveResp = await fetch(braveUrl, {
          headers: {
            "Accept": "application/json",
            "X-Subscription-Token": braveApiKey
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
            method = "BRAVE_GROUNDED";
          }
        }
      } catch (bErr) {
        console.warn("[Classifier] Brave Search failed, continuing with direct prompt:", bErr);
      }
    }
    const auditChain = [];
    let decisionHintTags;
    if (settings.useDecisionFastPath !== false && availableCategories.length > 0) {
      const decisionResult = await classifyWithDecisionsApi(
        geminiApiKey,
        pageContext,
        availableCategories,
        searchSnippets,
        settings.decisionConfidenceThreshold ?? 0.75,
        onProgress,
        auditChain
      );
      if (decisionResult.error === "INVALID_API_KEY") {
        onProgress?.({
          stage: "ERROR",
          model: GEMINI_DECISION_MODEL,
          errorReason: "INVALID_API_KEY",
          message: "Invalid Gemini API Key."
        });
        return {
          success: false,
          error: "INVALID_API_KEY",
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
    const userPrompt = buildTaxonomyUserPrompt(
      pageContext,
      availableCategories,
      searchSnippets,
      decisionHintTags
    );
    const modelsToTry = [];
    if (settings.geminiModel && settings.geminiModel.trim()) {
      modelsToTry.push(migrateDeprecatedModelId(settings.geminiModel));
    }
    if (Array.isArray(settings.geminiFallbackModels)) {
      for (const fm of settings.geminiFallbackModels) {
        const trimmed = (fm || "").trim();
        if (!trimmed) continue;
        const migrated = migrateDeprecatedModelId(trimmed);
        if (!modelsToTry.includes(migrated)) {
          modelsToTry.push(migrated);
        }
      }
    }
    if (modelsToTry.length === 0) {
      modelsToTry.push(DEFAULT_GENERATIVE_MODEL);
    }
    let lastError = "UNKNOWN_ERROR";
    for (let idx = 0; idx < modelsToTry.length; idx++) {
      const currentModel = modelsToTry[idx];
      const isPrimary = idx === 0;
      onProgress?.({
        stage: "ATTEMPTING",
        model: currentModel,
        attemptIndex: idx + 1,
        totalModels: modelsToTry.length,
        message: isPrimary ? `Querying primary model (${currentModel})...` : `Querying fallback model (${currentModel})...`
      });
      const startTime = Date.now();
      let response = null;
      let fetchError = null;
      try {
        const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${encodeURIComponent(currentModel)}:generateContent`;
        response = await fetch(endpoint, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "x-goog-api-key": geminiApiKey
          },
          body: JSON.stringify({
            system_instruction: {
              parts: [{ text: TAXONOMY_SYSTEM_PROMPT }]
            },
            contents: [
              {
                role: "user",
                parts: [{ text: userPrompt }]
              }
            ],
            generationConfig: {
              response_mime_type: "application/json",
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
        let errorReason = "NETWORK_ERROR";
        if (status === 429) {
          errorReason = "RATE_LIMIT_EXCEEDED";
        } else if (status === 503) {
          errorReason = "SERVICE_OVERLOADED_503";
        } else if (status === 400 || status === 403) {
          errorReason = "INVALID_API_KEY";
        } else if (status > 0) {
          errorReason = `HTTP_${status}`;
        }
        auditChain.push({
          model: currentModel,
          status: "FAILED",
          error: errorReason,
          latencyMs
        });
        lastError = errorReason;
        if (errorReason === "INVALID_API_KEY") {
          onProgress?.({
            stage: "ERROR",
            model: currentModel,
            errorReason,
            message: "Invalid Gemini API Key."
          });
          return {
            success: false,
            error: "INVALID_API_KEY",
            recommendedTags: [],
            auditChain
          };
        }
        const hasNext = idx + 1 < modelsToTry.length;
        if (hasNext) {
          const nextModel = modelsToTry[idx + 1];
          const friendlyReason = status === 429 ? "Rate limited (429)" : status === 503 ? "Server overloaded (503)" : `Unavailable (${errorReason})`;
          onProgress?.({
            stage: "FALLBACK_SWITCH",
            model: currentModel,
            targetModel: nextModel,
            errorReason,
            attemptIndex: idx + 1,
            totalModels: modelsToTry.length,
            message: `\u26A0\uFE0F ${currentModel} ${friendlyReason} \u2192 Trying ${nextModel}...`
          });
          continue;
        } else {
          onProgress?.({
            stage: "ERROR",
            model: currentModel,
            errorReason,
            message: `All configured models failed. Last error: ${errorReason}`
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
            status: "FAILED",
            error: "NO_RESPONSE_TEXT",
            latencyMs
          });
          continue;
        }
        const parsed = JSON.parse(rawText);
        const recommendedTags = Array.isArray(parsed.recommendedTags) ? parsed.recommendedTags.map((t) => String(t).trim()).filter(Boolean) : [];
        const newTags = [];
        if (Array.isArray(parsed.newTags)) {
          for (const nt of parsed.newTags) {
            const trimmed = String(nt).trim();
            if (trimmed && !newTags.includes(trimmed)) newTags.push(trimmed);
          }
        }
        if (parsed.suggestedNewTag) {
          const snt = String(parsed.suggestedNewTag).trim();
          if (snt && snt.toLowerCase() !== "null" && snt.toLowerCase() !== "none" && !newTags.includes(snt)) {
            newTags.push(snt);
          }
        }
        for (const nt of newTags) {
          if (!recommendedTags.includes(nt)) {
            recommendedTags.push(nt);
          }
        }
        const reasoning = typeof parsed.reasoning === "string" ? parsed.reasoning.trim() : "";
        auditChain.push({
          model: currentModel,
          status: "SUCCESS",
          latencyMs
        });
        onProgress?.({
          stage: "SUCCESS",
          model: currentModel,
          message: `Classified via ${currentModel} (${latencyMs}ms)`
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
      } catch (parseErr) {
        console.warn(`[Classifier] Parse error from ${currentModel}:`, parseErr);
        auditChain.push({
          model: currentModel,
          status: "FAILED",
          error: "PARSE_ERROR",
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

  // src/modules/bookmarks/crud.ts
  var lastAutoDetectedUrl = "";
  var isAutoDetecting = false;
  async function autoFillUrlMetadata(force = false, overwriteTitle = false) {
    const entryUrl2 = document.getElementById("entryUrl");
    const entryName2 = document.getElementById("entryName");
    const entryIcon2 = document.getElementById("entryIcon");
    const entryDescription2 = document.getElementById("entryDescription");
    const entryIconPreview2 = document.getElementById("entryIconPreview");
    const iconCandidatesWrapper = document.getElementById("iconCandidatesWrapper");
    const urlAutofillStatus = document.getElementById("urlAutofillStatus");
    const autoDetectBtn2 = document.getElementById("autoDetectBtn");
    if (!entryUrl2) return;
    const rawUrl = entryUrl2.value.trim();
    if (!rawUrl || !rawUrl.includes(".") && !rawUrl.startsWith("localhost")) {
      if (iconCandidatesWrapper) iconCandidatesWrapper.style.display = "none";
      return;
    }
    renderIconCandidates(rawUrl, "", "google");
    if (!force && rawUrl === lastAutoDetectedUrl) {
      return;
    }
    if (isAutoDetecting) return;
    isAutoDetecting = true;
    lastAutoDetectedUrl = rawUrl;
    if (urlAutofillStatus) {
      urlAutofillStatus.className = "url-autofill-status loading";
      urlAutofillStatus.textContent = "\u{1FA84} Detecting info\u2026";
      urlAutofillStatus.style.display = "inline-flex";
    }
    if (autoDetectBtn2) autoDetectBtn2.disabled = true;
    try {
      const meta = await fetchWebsiteMetadata(rawUrl);
      if (meta) {
        const currentName = entryName2 ? entryName2.value.trim() : "";
        if (meta.title && (overwriteTitle || !currentName)) {
          if (entryName2) entryName2.value = meta.title;
        }
        const currentDesc = entryDescription2 ? entryDescription2.value.trim() : "";
        if (meta.description && !currentDesc) {
          if (entryDescription2) entryDescription2.value = meta.description;
        }
        renderIconCandidates(rawUrl, meta.iconUrl, "google");
        const currentIcon = entryIcon2 ? entryIcon2.value.trim() : "";
        if (force || !currentIcon) {
          const googleCand = getCandidateSources(rawUrl, meta.iconUrl).find((c) => c.id === "google");
          const defaultSrc = googleCand ? googleCand.iconSrc : meta.iconUrl;
          if (entryIcon2) entryIcon2.value = defaultSrc;
          if (entryIconPreview2) {
            entryIconPreview2.innerHTML = `<img src="${escapeHtml(defaultSrc)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">`;
          }
        }
        const settings = getSettings();
        if (!state.editingId && settings.autoClassify && settings.geminiApiKey && state.selectedCategories.length === 0) {
          suggestCategoriesWithAI();
        }
        if (urlAutofillStatus) {
          urlAutofillStatus.className = "url-autofill-status success";
          urlAutofillStatus.textContent = `\u2713 ${meta.title ? meta.title.slice(0, 24) + (meta.title.length > 24 ? "\u2026" : "") : "Detected"}`;
          setTimeout(() => {
            if (urlAutofillStatus.className.includes("success")) {
              urlAutofillStatus.style.display = "none";
            }
          }, 3500);
        }
      }
    } catch {
      if (urlAutofillStatus) {
        urlAutofillStatus.style.display = "none";
      }
    } finally {
      isAutoDetecting = false;
      if (autoDetectBtn2) autoDetectBtn2.disabled = false;
    }
  }
  async function suggestCategoriesWithAI(forceSearch = false) {
    const entryUrl2 = document.getElementById("entryUrl");
    const entryName2 = document.getElementById("entryName");
    const entryDescription2 = document.getElementById("entryDescription");
    const categoryAiStatus = document.getElementById("categoryAiStatus");
    const aiSuggestCategoriesBtn2 = document.getElementById("aiSuggestCategoriesBtn");
    const url = entryUrl2?.value.trim() || "";
    if (!url || !url.includes(".") && !url.startsWith("localhost")) {
      if (categoryAiStatus) {
        categoryAiStatus.className = "url-autofill-status error";
        categoryAiStatus.textContent = "Enter URL first";
        categoryAiStatus.style.display = "inline-flex";
        setTimeout(() => {
          categoryAiStatus.style.display = "none";
        }, 3e3);
      }
      return;
    }
    const settings = getSettings();
    if (!settings.geminiApiKey) {
      if (categoryAiStatus) {
        categoryAiStatus.className = "url-autofill-status error";
        categoryAiStatus.textContent = "Set Gemini key in \u2699\uFE0F Settings";
        categoryAiStatus.style.display = "inline-flex";
        setTimeout(() => {
          categoryAiStatus.style.display = "none";
        }, 4e3);
      }
      return;
    }
    if (categoryAiStatus) {
      categoryAiStatus.className = "url-autofill-status loading";
      categoryAiStatus.textContent = "\u2728 Classifying\u2026";
      categoryAiStatus.style.display = "inline-flex";
    }
    if (aiSuggestCategoriesBtn2) aiSuggestCategoriesBtn2.disabled = true;
    try {
      const title = entryName2?.value.trim() || "";
      const desc = entryDescription2?.value.trim() || "";
      const availableCategories = getAllCategories();
      const result = await classifyBookmarkWithAI(
        url,
        title,
        desc,
        availableCategories,
        forceSearch,
        (event) => {
          if (categoryAiStatus) {
            categoryAiStatus.className = "url-autofill-status loading";
            categoryAiStatus.textContent = event.message;
          }
        }
      );
      const modalBackdrop2 = document.getElementById("modalBackdrop");
      const isModalStillOpen = modalBackdrop2 && modalBackdrop2.classList.contains("active");
      if (!isModalStillOpen) {
        return;
      }
      if (result.success && result.recommendedTags.length > 0) {
        let addedAny = false;
        for (const tag of result.recommendedTags) {
          if (!state.selectedCategories.includes(tag)) {
            state.selectedCategories.push(tag);
            addedAny = true;
          }
        }
        renderCategoryChips();
        if (categoryAiStatus) {
          categoryAiStatus.className = "url-autofill-status success";
          const cleanModel = (result.modelUsed || "").replace(/^models\//, "");
          const methodTag = result.method === "BRAVE_GROUNDED" ? " [Brave]" : "";
          const fallbackNotice = result.auditChain && result.auditChain.some((a) => a.status === "FAILED") ? ` [${cleanModel} (Fallback)]` : cleanModel ? ` [${cleanModel}]` : "";
          const newTagNotice = result.newTags && result.newTags.length > 0 ? ` (+${result.newTags.length} new)` : "";
          categoryAiStatus.textContent = `\u2713 ${result.recommendedTags.length} tags${methodTag}${fallbackNotice}${newTagNotice}`;
          if (result.reasoning) {
            categoryAiStatus.title = `Reasoning: ${result.reasoning}`;
          }
          setTimeout(() => {
            if (categoryAiStatus.className.includes("success")) {
              categoryAiStatus.style.display = "none";
            }
          }, 5e3);
        }
        if (result.newTags && result.newTags.length > 0) {
          showToast(`\u2726 AI suggested new category: "${result.newTags.join(", ")}"`);
        }
      } else if (!result.success) {
        if (categoryAiStatus) {
          categoryAiStatus.className = "url-autofill-status error";
          if (result.error === "SERVICE_OVERLOADED_503") {
            categoryAiStatus.textContent = "Gemini 503 overloaded";
          } else if (result.error === "RATE_LIMIT_EXCEEDED") {
            categoryAiStatus.textContent = "Rate limit reached";
          } else if (result.error === "INVALID_API_KEY") {
            categoryAiStatus.textContent = "Invalid API key";
          } else {
            categoryAiStatus.textContent = "Classification failed";
          }
          setTimeout(() => {
            categoryAiStatus.style.display = "none";
          }, 3500);
        }
      }
    } catch (err) {
      if (categoryAiStatus) {
        categoryAiStatus.className = "url-autofill-status error";
        categoryAiStatus.textContent = "AI error";
        setTimeout(() => {
          categoryAiStatus.style.display = "none";
        }, 3e3);
      }
    } finally {
      if (aiSuggestCategoriesBtn2) aiSuggestCategoriesBtn2.disabled = false;
    }
  }
  function updateModalIconPreview() {
    const entryIconPreview2 = document.getElementById("entryIconPreview");
    const entryIcon2 = document.getElementById("entryIcon");
    const entryUrl2 = document.getElementById("entryUrl");
    if (!entryIconPreview2) return;
    const custom = entryIcon2?.value.trim() || "";
    const url = entryUrl2?.value.trim() || "";
    const resolved = custom || (url ? getFaviconUrl(url) : "");
    if (resolved) {
      entryIconPreview2.innerHTML = `<img src="${escapeHtml(resolved)}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">`;
    } else {
      entryIconPreview2.innerHTML = '<span class="icon-fallback">\u{1F310}</span>';
    }
  }
  function openModal(id = null, initialData) {
    state.editingId = id;
    lastAutoDetectedUrl = "";
    const urlAutofillStatus = document.getElementById("urlAutofillStatus");
    const modalTitle = document.getElementById("modalTitle");
    const saveBtn = document.getElementById("saveBtn");
    const entryName2 = document.getElementById("entryName");
    const entryUrl2 = document.getElementById("entryUrl");
    const entryIcon2 = document.getElementById("entryIcon");
    const entryDescription2 = document.getElementById("entryDescription");
    const entryFavorite2 = document.getElementById("entryFavorite");
    const entryHiddenFromMain2 = document.getElementById("entryHiddenFromMain");
    const entryForm2 = document.getElementById("entryForm");
    const iconCandidatesWrapper = document.getElementById("iconCandidatesWrapper");
    const entryCategory2 = document.getElementById("entryCategory");
    const modalBackdrop2 = document.getElementById("modalBackdrop");
    const categoryAiStatus = document.getElementById("categoryAiStatus");
    if (urlAutofillStatus) urlAutofillStatus.style.display = "none";
    if (categoryAiStatus) categoryAiStatus.style.display = "none";
    if (id) {
      const entry = state.entries.find((e) => e.id === id);
      if (!entry) return;
      if (modalTitle) modalTitle.textContent = "Edit Website";
      if (saveBtn) saveBtn.textContent = "Update";
      if (entryName2) entryName2.value = entry.name || "";
      if (entryUrl2) entryUrl2.value = entry.url || "";
      state.selectedModalFolderIds = [...getEntryFolderIds(entry)];
      renderModalCollectionPicker();
      state.selectedCategories = [...entry.categories || []];
      const icon = entry.icon || entry.iconUrl || "";
      if (entryIcon2) entryIcon2.value = icon;
      if (entryDescription2) entryDescription2.value = entry.description || "";
      if (entryFavorite2) entryFavorite2.checked = entry.isFavorite || false;
      if (entryHiddenFromMain2) {
        entryHiddenFromMain2.checked = Boolean(entry.hiddenFromMain) && state.selectedModalFolderIds.length > 0;
      }
      updateHiddenFromMainVisibility();
      renderIconCandidates(entry.url, icon, "google");
    } else {
      if (modalTitle) modalTitle.textContent = "Add Website";
      if (saveBtn) saveBtn.textContent = "Save";
      if (entryForm2) entryForm2.reset();
      state.selectedModalFolderIds = initialData?.folderIds?.length ? [...initialData.folderIds] : initialData?.folderId ? [initialData.folderId] : isUserCollectionId(state.activeFolderId) ? [state.activeFolderId] : [];
      renderModalCollectionPicker();
      if (entryHiddenFromMain2) {
        entryHiddenFromMain2.checked = Boolean(initialData?.hiddenFromMain) && state.selectedModalFolderIds.length > 0;
      }
      updateHiddenFromMainVisibility();
      state.selectedCategories = initialData?.categories ? [...initialData.categories] : [];
      if (iconCandidatesWrapper) iconCandidatesWrapper.style.display = "none";
      if (initialData) {
        if (entryName2 && initialData.name) entryName2.value = initialData.name;
        if (entryDescription2 && initialData.description) entryDescription2.value = initialData.description;
        if (entryUrl2 && initialData.url) {
          entryUrl2.value = initialData.url;
          autoFillUrlMetadata(true, false);
        }
      }
    }
    if (entryCategory2) entryCategory2.value = "";
    hideCategorySuggestions();
    renderCategoryChips();
    updateModalIconPreview();
    if (entryForm2) {
      entryForm2.querySelectorAll(".error").forEach((el) => el.classList.remove("error"));
    }
    if (modalBackdrop2) modalBackdrop2.classList.add("active");
    document.body.style.overflow = "hidden";
    setTimeout(() => {
      if (entryUrl2) {
        entryUrl2.focus();
        if (entryUrl2.select) entryUrl2.select();
      }
    }, 100);
  }
  function closeModal() {
    hideCategorySuggestions();
    const modalBackdrop2 = document.getElementById("modalBackdrop");
    if (modalBackdrop2) modalBackdrop2.classList.remove("active");
    document.body.style.overflow = "";
    state.editingId = null;
  }
  async function addEntry(data, onUpdate) {
    const now = (/* @__PURE__ */ new Date()).toISOString();
    const rawIcon = data.icon || data.iconUrl || getFaviconUrl(data.url);
    const initialFolderIds = data.folderIds !== void 0 ? data.folderIds : data.folderId ? [data.folderId] : [];
    const entry = syncLegacyFolderFields(
      {
        id: generateId(),
        name: data.name,
        url: ensureProtocol(data.url),
        description: data.description || "",
        iconUrl: rawIcon,
        folderIds: [],
        folderId: null,
        hiddenFromMain: false,
        categories: data.categories || [],
        dateAdded: now,
        dateModified: now,
        visitCount: 0,
        lastVisited: null,
        isFavorite: data.isFavorite || false
      },
      initialFolderIds,
      Boolean(data.hiddenFromMain)
    );
    const diskList = getLatestStoredEntries();
    diskList.push(entry);
    state.entries = diskList;
    saveEntries(diskList);
    if (onUpdate) onUpdate();
    showToast(`"${entry.name}" added!`);
    const targetIcon = entry.iconUrl || entry.icon;
    if (targetIcon && !targetIcon.startsWith("data:")) {
      const permanentDataUrl = await urlToDataUrl(targetIcon);
      if (permanentDataUrl && permanentDataUrl.startsWith("data:")) {
        const latest = getLatestStoredEntries();
        const target = latest.find((e) => e.id === entry.id);
        if (target) {
          target.iconUrl = permanentDataUrl;
          delete target.icon;
          saveEntries(latest);
          const grid = document.getElementById("grid");
          const card = grid ? grid.querySelector(`.card[data-id="${entry.id}"]`) : null;
          if (card) {
            const iconDiv = card.querySelector(".card-icon:not(.new-icon-preview)");
            if (iconDiv) {
              iconDiv.innerHTML = `<img src="${escapeHtml(permanentDataUrl)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">`;
            }
          }
        }
      }
    }
  }
  async function updateEntry(id, data, onUpdate) {
    const diskList = getLatestStoredEntries();
    const rawIcon = data.icon || data.iconUrl || getFaviconUrl(data.url);
    let target = diskList.find((e) => e.id === id);
    if (!target) {
      const nextFolderIds = data.folderIds !== void 0 ? data.folderIds : data.folderId ? [data.folderId] : [];
      target = syncLegacyFolderFields(
        {
          id,
          name: data.name,
          url: ensureProtocol(data.url),
          description: data.description || "",
          iconUrl: rawIcon,
          folderIds: [],
          folderId: null,
          hiddenFromMain: false,
          categories: data.categories || [],
          dateAdded: (/* @__PURE__ */ new Date()).toISOString(),
          dateModified: (/* @__PURE__ */ new Date()).toISOString(),
          visitCount: 0,
          lastVisited: null,
          isFavorite: data.isFavorite || false
        },
        nextFolderIds,
        Boolean(data.hiddenFromMain)
      );
      diskList.push(target);
    } else {
      target.name = data.name;
      target.url = ensureProtocol(data.url);
      target.description = data.description || "";
      target.iconUrl = rawIcon;
      delete target.icon;
      const nextFolderIds = data.folderIds !== void 0 ? data.folderIds : data.folderId !== void 0 ? data.folderId ? [data.folderId] : [] : getEntryFolderIds(target);
      const nextHidden = data.hiddenFromMain !== void 0 ? data.hiddenFromMain : target.hiddenFromMain;
      syncLegacyFolderFields(target, nextFolderIds, Boolean(nextHidden));
      target.categories = data.categories || [];
      target.isFavorite = data.isFavorite || false;
      target.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    }
    const finalTarget = target;
    state.entries = diskList;
    saveEntries(diskList);
    if (onUpdate) onUpdate();
    showToast(`"${finalTarget.name}" updated!`);
    if (state.pendingIcons.has(id)) {
      state.pendingIcons.delete(id);
      updatePendingIconsUI();
    }
    const targetIcon = finalTarget.iconUrl || finalTarget.icon;
    if (targetIcon && !targetIcon.startsWith("data:")) {
      const permanentDataUrl = await urlToDataUrl(targetIcon);
      if (permanentDataUrl && permanentDataUrl.startsWith("data:")) {
        const latest = getLatestStoredEntries();
        const item = latest.find((e) => e.id === id);
        if (item) {
          item.iconUrl = permanentDataUrl;
          delete item.icon;
          saveEntries(latest);
          const grid = document.getElementById("grid");
          const card = grid ? grid.querySelector(`.card[data-id="${id}"]`) : null;
          if (card) {
            const iconDiv = card.querySelector(".card-icon:not(.new-icon-preview)");
            if (iconDiv) {
              iconDiv.innerHTML = `<img src="${escapeHtml(permanentDataUrl)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">`;
            }
          }
        }
      }
    }
  }
  function deleteEntry(id, onUpdate) {
    const entry = state.entries.find((e) => e.id === id);
    if (!entry) return;
    if (!confirm(`Delete "${entry.name}"?`)) return;
    if (state.pendingIcons.has(id)) {
      state.pendingIcons.delete(id);
      updatePendingIconsUI();
    }
    const diskList = getLatestStoredEntries();
    const filtered = diskList.filter((e) => e.id !== id);
    saveEntries(filtered);
    try {
      if (typeof window.__APP_SYNC_MANAGER__ !== "undefined") {
        window.__APP_SYNC_MANAGER__.recordDeletion(id, "entry");
      }
    } catch (_) {
    }
    showToast(`"${entry.name}" deleted.`);
    if (onUpdate) onUpdate();
  }
  function toggleFavorite(id, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === id);
    if (!entry) return;
    entry.isFavorite = !entry.isFavorite;
    entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    saveEntries(diskList);
    if (onUpdate) onUpdate();
  }
  function toggleHiddenFromMain(id, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === id);
    if (!entry) return;
    const folderIds = getEntryFolderIds(entry);
    if (!entry.hiddenFromMain && folderIds.length === 0) {
      entry.hiddenFromMain = false;
      showToast(`Add "${entry.name}" to a collection first to hide it from Main`);
      return;
    }
    const nextHidden = !entry.hiddenFromMain;
    syncLegacyFolderFields(entry, folderIds, nextHidden);
    entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    saveEntries(diskList);
    if (onUpdate) onUpdate();
    showToast(
      nextHidden ? `Hidden "${entry.name}" from Main view` : `Shown "${entry.name}" in Main view`
    );
  }
  function removeEntryFromCollection(entryId, folderId, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === entryId);
    if (!entry) return;
    const currentIds = getEntryFolderIds(entry);
    if (!currentIds.includes(folderId)) return;
    const remainingIds = currentIds.filter((id) => id !== folderId);
    const wasHidden = Boolean(entry.hiddenFromMain);
    syncLegacyFolderFields(entry, remainingIds, wasHidden);
    entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    saveEntries(diskList);
    if (onUpdate) onUpdate();
    const folder = state.folders.find((f) => f.id === folderId);
    const folderName = folder ? folder.name : "collection";
    if (wasHidden && remainingIds.length === 0) {
      showToast(`Removed "${entry.name}" from ${folderName} \u2014 now visible in Main view`);
    } else {
      showToast(`Removed "${entry.name}" from ${folderName}`);
    }
  }
  function visitEntry(id, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === id);
    if (!entry) return;
    entry.visitCount = (entry.visitCount || 0) + 1;
    entry.lastVisited = (/* @__PURE__ */ new Date()).toISOString();
    entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    saveEntries(diskList);
    window.open(entry.url, "_blank", "noopener,noreferrer");
    if (onUpdate) onUpdate();
  }

  // src/modules/bookmarks/filter-sort.ts
  var tsCache = /* @__PURE__ */ new Map();
  function getTimestamp(iso) {
    if (!iso) return 0;
    const cached = tsCache.get(iso);
    if (cached !== void 0) return cached;
    const parsed = Date.parse(iso);
    const val = Number.isNaN(parsed) ? 0 : parsed;
    tsCache.set(iso, val);
    return val;
  }
  function applySearchAndCategoryFilters(entries, query) {
    let filtered = entries;
    if (query) {
      filtered = filtered.filter(
        (e) => (e.name || "").toLowerCase().includes(query) || (e.url || "").toLowerCase().includes(query) || (e.description || "").toLowerCase().includes(query)
      );
    }
    const allCats = getAllCategories();
    if (state.selectedFilterCategories.size > 0) {
      if (state.catFilterMode === "intersect") {
        const required = Array.from(state.selectedFilterCategories);
        filtered = filtered.filter((e) => {
          const entryCats = e.categories || [];
          return required.every((reqCat) => entryCats.includes(reqCat));
        });
      } else {
        if (state.selectedFilterCategories.size < allCats.length) {
          filtered = filtered.filter(
            (e) => (e.categories || []).some((cat) => state.selectedFilterCategories.has(cat))
          );
        }
      }
    }
    return filtered;
  }
  function countHiddenSearchMatches() {
    if (state.activeFolderId !== "all" || state.includeHiddenInSearch) return 0;
    const searchInput2 = document.getElementById("searchInput");
    const query = (searchInput2?.value || "").toLowerCase().trim();
    const hiddenEntries = state.entries.filter((e) => e.hiddenFromMain);
    if (hiddenEntries.length === 0) return 0;
    return applySearchAndCategoryFilters(hiddenEntries, query).length;
  }
  function getFilteredEntries() {
    const searchInput2 = document.getElementById("searchInput");
    const sortSelect2 = document.getElementById("sortSelect");
    const query = (searchInput2?.value || "").toLowerCase().trim();
    const sortVal = sortSelect2?.value || "dateAdded-desc";
    const [sortField, sortDir] = sortVal.split("-");
    let filtered = applySearchAndCategoryFilters([...state.entries], query);
    if (state.activeFolderId === "favorites") {
      filtered = filtered.filter((e) => e.isFavorite);
    } else if (state.activeFolderId === "unorganized") {
      filtered = filtered.filter((e) => getEntryFolderIds(e).length === 0);
    } else if (state.activeFolderId === "broken") {
      filtered = filtered.filter((e) => e.health && e.health.status === "broken");
    } else if (isUserCollectionId(state.activeFolderId)) {
      filtered = filtered.filter((e) => entryBelongsToCollection(e, state.activeFolderId));
    } else if (!state.includeHiddenInSearch) {
      filtered = filtered.filter((e) => !e.hiddenFromMain);
    }
    filtered.sort((a, b) => {
      if (state.pinFavorites) {
        if (a.isFavorite && !b.isFavorite) return -1;
        if (!a.isFavorite && b.isFavorite) return 1;
      }
      let valA, valB;
      if (sortField === "name") {
        valA = (a.name || "").toLowerCase();
        valB = (b.name || "").toLowerCase();
        const cmp = valA.localeCompare(valB);
        return sortDir === "asc" ? cmp : -cmp;
      }
      if (sortField === "visitCount") {
        valA = a.visitCount || 0;
        valB = b.visitCount || 0;
        return sortDir === "desc" ? valB - valA : valA - valB;
      }
      if (sortField === "lastVisited") {
        valA = getTimestamp(a.lastVisited);
        valB = getTimestamp(b.lastVisited);
        return sortDir === "desc" ? valB - valA : valA - valB;
      }
      valA = getTimestamp(a.dateAdded);
      valB = getTimestamp(b.dateAdded);
      return sortDir === "desc" ? valB - valA : valA - valB;
    });
    return filtered;
  }
  function updatePinFavoritesButtonState() {
    const pinFavoritesBtn2 = document.getElementById("pinFavoritesBtn");
    if (!pinFavoritesBtn2) return;
    pinFavoritesBtn2.classList.toggle("active", state.pinFavorites);
    pinFavoritesBtn2.setAttribute("aria-pressed", String(state.pinFavorites));
    pinFavoritesBtn2.title = state.pinFavorites ? "Favorites pinned to top (Click to restore natural sort)" : "Pin favorites to the top of the list";
  }

  // src/modules/insights/dashboard.ts
  var savedOnVisit = null;
  var savedOnDelete = null;
  var savedOnFilterChanged = null;
  function toggleInsightsDrawer(openState, onVisit, onDelete, onFilterChanged) {
    if (typeof onVisit === "function") savedOnVisit = onVisit;
    if (typeof onDelete === "function") savedOnDelete = onDelete;
    if (typeof onFilterChanged === "function") savedOnFilterChanged = onFilterChanged;
    const insightsToggleBtn2 = document.getElementById("insightsToggleBtn");
    const insightsDrawer = document.getElementById("insightsDrawer");
    if (typeof openState === "boolean") {
      state.isInsightsOpen = openState;
    } else {
      state.isInsightsOpen = !state.isInsightsOpen;
    }
    localStorage.setItem(INSIGHTS_STATE_KEY, String(state.isInsightsOpen));
    if (insightsToggleBtn2) {
      insightsToggleBtn2.classList.toggle("active", state.isInsightsOpen);
      insightsToggleBtn2.setAttribute("aria-expanded", String(state.isInsightsOpen));
    }
    if (insightsDrawer) {
      insightsDrawer.style.display = state.isInsightsOpen ? "block" : "none";
    }
    if (state.isInsightsOpen) {
      renderInsightsDashboard(savedOnVisit || void 0, savedOnDelete || void 0, savedOnFilterChanged || void 0);
    }
  }
  function renderInsightsDashboard(onVisit, onDelete, onFilterChanged) {
    if (typeof onVisit === "function") savedOnVisit = onVisit;
    if (typeof onDelete === "function") savedOnDelete = onDelete;
    if (typeof onFilterChanged === "function") savedOnFilterChanged = onFilterChanged;
    const effectiveOnVisit = onVisit || savedOnVisit;
    const effectiveOnDelete = onDelete || savedOnDelete;
    const effectiveOnFilterChanged = onFilterChanged || savedOnFilterChanged;
    const insightsDrawer = document.getElementById("insightsDrawer");
    const insightsHeaderStats = document.getElementById("insightsHeaderStats");
    const insightsBody = document.getElementById("insightsBody");
    const catFilterList2 = document.getElementById("catFilterList");
    const grid = document.getElementById("grid");
    const activeCatFilterBanner = document.getElementById("activeCatFilterBanner");
    if (!insightsDrawer || !state.isInsightsOpen) return;
    const visibleEntries = state.entries.filter((e) => !e.hiddenFromMain);
    const totalSites = visibleEntries.length;
    let totalLaunches = 0;
    visibleEntries.forEach((e) => {
      totalLaunches += e.visitCount || 0;
    });
    const allCats = getAllCategories();
    const totalFolders = state.folders.length;
    if (insightsHeaderStats) {
      insightsHeaderStats.innerHTML = `
      <div class="insights-stat-pill" title="Total visible bookmarks">
        <span>Sites:</span>
        <span class="insights-stat-num">${totalSites}</span>
      </div>
      <div class="insights-stat-pill" title="Total launches / clicks">
        <span>Launches:</span>
        <span class="insights-stat-num">${totalLaunches}</span>
      </div>
      <div class="insights-stat-pill" title="Unique categories">
        <span>Categories:</span>
        <span class="insights-stat-num">${allCats.length}</span>
      </div>
      <div class="insights-stat-pill" title="Collections created">
        <span>Collections:</span>
        <span class="insights-stat-num">${totalFolders}</span>
      </div>
    `;
    }
    if (!insightsBody) return;
    const visitedSites = [...visibleEntries].filter((e) => (e.visitCount || 0) > 0).sort((a, b) => (b.visitCount || 0) - (a.visitCount || 0)).slice(0, 6);
    const recentlyAdded = [...visibleEntries].sort((a, b) => new Date(b.dateAdded || 0).getTime() - new Date(a.dateAdded || 0).getTime()).slice(0, 5);
    const catCounts = {};
    let totalCatAssignments = 0;
    visibleEntries.forEach((e) => {
      (e.categories || []).forEach((c) => {
        catCounts[c] = (catCounts[c] || 0) + 1;
        totalCatAssignments++;
      });
    });
    const sortedCats = Object.keys(catCounts).sort((a, b) => catCounts[b] - catCounts[a]);
    const now = Date.now();
    const NINETY_DAYS_MS = 90 * 24 * 60 * 60 * 1e3;
    const dormantEntries = visibleEntries.filter((e) => {
      if (e.lastVisited) {
        return now - new Date(e.lastVisited).getTime() > NINETY_DAYS_MS;
      }
      if (e.dateAdded) {
        return now - new Date(e.dateAdded).getTime() > NINETY_DAYS_MS && (!e.visitCount || e.visitCount === 0);
      }
      return false;
    }).slice(0, 5);
    let html = `<div class="insights-grid">`;
    html += `
    <div class="insight-widget">
      <div class="insight-widget-header">
        <div class="insight-widget-title">
          <span>\u26A1</span>
          <span>Speed Dial (Top Visited)</span>
        </div>
        <span class="insight-widget-badge">${visitedSites.length} site${visitedSites.length !== 1 ? "s" : ""}</span>
      </div>
      <div class="speed-dial-grid">
  `;
    if (visitedSites.length === 0) {
      html += `
      <div style="grid-column: 1/-1; padding: 16px 8px; text-align: center; color: var(--text-tertiary); font-size: 0.8rem;">
        No visits recorded yet. Launch websites from your directory to populate your Speed Dial!
      </div>
    `;
    } else {
      visitedSites.forEach((site) => {
        const siteIcon = site.iconUrl || site.icon;
        html += `
        <div class="speed-dial-card" data-id="${escapeHtml(site.id)}" title="Launch ${escapeHtml(
          site.name
        )} (${site.visitCount} visits)">
          <div class="speed-dial-icon">
            ${siteIcon ? `<img src="${escapeHtml(siteIcon)}" alt="" onerror="this.parentElement.innerHTML='\u{1F310}'">` : "\u{1F310}"}
          </div>
          <div class="speed-dial-info">
            <span class="speed-dial-name">${escapeHtml(site.name)}</span>
            <span class="speed-dial-visits">\u{1F680} ${site.visitCount} visit${site.visitCount !== 1 ? "s" : ""}</span>
          </div>
        </div>
      `;
      });
    }
    html += `
      </div>
    </div>
  `;
    html += `
    <div class="insight-widget">
      <div class="insight-widget-header">
        <div class="insight-widget-title">
          <span>\u{1F552}</span>
          <span>Recently Added</span>
        </div>
        <span class="insight-widget-badge">Latest ${recentlyAdded.length}</span>
      </div>
      <div class="recent-list">
  `;
    if (recentlyAdded.length === 0) {
      html += `
      <div style="padding: 16px 8px; text-align: center; color: var(--text-tertiary); font-size: 0.8rem;">
        No websites saved yet.
      </div>
    `;
    } else {
      recentlyAdded.forEach((site) => {
        const domain = getDomain(site.url);
        const siteIcon = site.iconUrl || site.icon;
        html += `
        <div class="recent-item" data-id="${escapeHtml(site.id)}" title="Open ${escapeHtml(site.name)}">
          <div class="recent-left">
            <div class="recent-icon">
              ${siteIcon ? `<img src="${escapeHtml(siteIcon)}" alt="" onerror="this.parentElement.innerHTML='\u{1F310}'">` : "\u{1F310}"}
            </div>
            <div>
              <div class="recent-name">${escapeHtml(site.name)}</div>
              <div class="recent-domain">${escapeHtml(domain)}</div>
            </div>
          </div>
          <span class="recent-date">${timeAgo(site.dateAdded)}</span>
        </div>
      `;
      });
    }
    html += `
      </div>
    </div>
  `;
    const hasCategoryFilter = state.selectedFilterCategories.size > 0 && state.selectedFilterCategories.size < allCats.length;
    html += `
    <div class="insight-widget">
      <div class="insight-widget-header">
        <div class="insight-widget-title">
          <span>\u{1F3F7}\uFE0F</span>
          <span>Category Distribution</span>
          ${hasCategoryFilter ? `<button type="button" class="category-dist-clear-btn" id="catDistClearBtn" title="Reset filter to show all categories">\u2715 Clear</button>` : ""}
        </div>
        <span class="insight-widget-badge">${sortedCats.length} active</span>
      </div>
      <div>
  `;
    if (sortedCats.length === 0) {
      html += `
      <div style="padding: 16px 8px; text-align: center; color: var(--text-tertiary); font-size: 0.8rem;">
        No categories assigned to bookmarks yet.
      </div>
    `;
    } else {
      html += `<div class="category-dist-bar" title="Category distribution share">`;
      sortedCats.forEach((cat) => {
        const count = catCounts[cat];
        const pct = totalCatAssignments > 0 ? (count / totalCatAssignments * 100).toFixed(1) : "0";
        const color = state.categoryColors && state.categoryColors[cat.toLowerCase()] || "var(--accent)";
        const isSelected = state.selectedFilterCategories.has(cat);
        const segmentClasses = ["category-dist-segment"];
        if (hasCategoryFilter) {
          if (isSelected) segmentClasses.push("is-active");
          else segmentClasses.push("is-dimmed");
        }
        html += `
        <div class="${segmentClasses.join(" ")}" data-cat="${escapeHtml(cat)}" style="width: ${pct}%; background-color: ${escapeHtml(
          color
        )};" title="${escapeHtml(cat)}: ${count} (${pct}%) ${isSelected ? "\u2022 Currently filtered (Click to clear)" : "\u2022 Click to filter"}"></div>
      `;
      });
      html += `</div>`;
      html += `<div class="category-chips-list">`;
      sortedCats.forEach((cat) => {
        const count = catCounts[cat];
        const pct = totalCatAssignments > 0 ? Math.round(count / totalCatAssignments * 100) : 0;
        const color = state.categoryColors && state.categoryColors[cat.toLowerCase()] || "var(--accent)";
        const isSelected = state.selectedFilterCategories.has(cat);
        const chipClasses = ["category-chip-item"];
        if (hasCategoryFilter) {
          if (isSelected) chipClasses.push("is-active");
          else chipClasses.push("is-dimmed");
        }
        html += `
        <div class="${chipClasses.join(" ")}" data-cat="${escapeHtml(cat)}" style="--cat-accent: ${escapeHtml(
          color
        )};" title="${isSelected ? "Active filter (Click to reset)" : "Filter by " + escapeHtml(cat)}">
          <span class="category-chip-dot" style="background-color: ${escapeHtml(color)};"></span>
          ${isSelected ? '<span class="category-chip-check">\u2713</span>' : ""}
          <span class="category-chip-name">${escapeHtml(cat)}</span>
          <span class="category-chip-count">(${count})</span>
          <span class="category-chip-pct">${pct}%</span>
        </div>
      `;
      });
      html += `</div>`;
    }
    html += `
      </div>
    </div>
  `;
    html += `
    <div class="insight-widget">
      <div class="insight-widget-header">
        <div class="insight-widget-title">
          <span>\u{1F4A4}</span>
          <span>Dormant Links (90+ Days)</span>
        </div>
        <span class="insight-widget-badge">${dormantEntries.length} found</span>
      </div>
      <div class="dormant-list">
  `;
    if (dormantEntries.length === 0) {
      html += `
      <div class="dormant-empty-badge">
        <span>\u2728</span>
        <span>All clear! No dormant bookmarks unvisited for 90+ days.</span>
      </div>
    `;
    } else {
      dormantEntries.forEach((entry) => {
        const days = entry.lastVisited ? Math.floor((now - new Date(entry.lastVisited).getTime()) / (24 * 60 * 60 * 1e3)) : Math.floor((now - new Date(entry.dateAdded).getTime()) / (24 * 60 * 60 * 1e3));
        const reason = entry.lastVisited ? `Not visited in ${days}d` : `Never visited (${days}d old)`;
        html += `
        <div class="dormant-item" data-id="${escapeHtml(entry.id)}">
          <div class="dormant-left">
            <span style="font-size: 1rem;">\u{1F4A4}</span>
            <div>
              <div class="dormant-name" title="${escapeHtml(entry.name)}">${escapeHtml(entry.name)}</div>
              <div class="dormant-reason">${escapeHtml(reason)}</div>
            </div>
          </div>
          <div class="dormant-actions">
            <button type="button" class="btn btn-secondary dormant-action-btn dormant-visit-btn" data-id="${escapeHtml(
          entry.id
        )}" title="Launch website">Visit</button>
            <button type="button" class="btn btn-danger dormant-action-btn dormant-delete-btn" data-id="${escapeHtml(
          entry.id
        )}" title="Delete bookmark">Delete</button>
          </div>
        </div>
      `;
      });
    }
    html += `
      </div>
    </div>
  `;
    html += `</div>`;
    insightsBody.innerHTML = html;
    insightsBody.querySelectorAll(".speed-dial-card").forEach((card) => {
      card.addEventListener("click", () => {
        const id = card.getAttribute("data-id");
        if (id && effectiveOnVisit) effectiveOnVisit(id);
      });
    });
    insightsBody.querySelectorAll(".recent-item").forEach((item) => {
      item.addEventListener("click", () => {
        const id = item.getAttribute("data-id");
        if (id && effectiveOnVisit) effectiveOnVisit(id);
      });
    });
    const handleCatFilterClick = (cat) => {
      if (!cat) return;
      if (state.selectedFilterCategories.has(cat) && state.selectedFilterCategories.size === 1) {
        state.selectedFilterCategories.clear();
        if (catFilterList2) {
          catFilterList2.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = false);
        }
        updateCatFilterLabel();
        if (effectiveOnFilterChanged) effectiveOnFilterChanged();
        renderInsightsDashboard(effectiveOnVisit || void 0, effectiveOnDelete || void 0, effectiveOnFilterChanged || void 0);
        showToast("Cleared category filter");
        return;
      }
      state.selectedFilterCategories.clear();
      state.selectedFilterCategories.add(cat);
      if (catFilterList2) {
        catFilterList2.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
          const input = cb;
          input.checked = input.value === cat;
        });
      }
      updateCatFilterLabel();
      if (effectiveOnFilterChanged) effectiveOnFilterChanged();
      renderInsightsDashboard(effectiveOnVisit || void 0, effectiveOnDelete || void 0, effectiveOnFilterChanged || void 0);
      showToast(`Filtered by category: ${cat}`);
      setTimeout(() => {
        const firstItem = grid ? grid.querySelector(".card, .table-row, .icon-card") : null;
        if (firstItem) {
          firstItem.scrollIntoView({ behavior: "smooth", block: "center" });
        } else if (activeCatFilterBanner) {
          activeCatFilterBanner.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (grid) {
          grid.scrollIntoView({ behavior: "smooth", block: "start" });
        }
      }, 50);
    };
    insightsBody.querySelectorAll(".category-dist-segment").forEach((seg) => {
      seg.addEventListener("click", () => {
        handleCatFilterClick(seg.getAttribute("data-cat"));
      });
    });
    insightsBody.querySelectorAll(".category-chip-item").forEach((chip) => {
      chip.addEventListener("click", () => {
        handleCatFilterClick(chip.getAttribute("data-cat"));
      });
    });
    const catDistClearBtn = insightsBody.querySelector("#catDistClearBtn");
    if (catDistClearBtn) {
      catDistClearBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        state.selectedFilterCategories.clear();
        if (catFilterList2) {
          catFilterList2.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = false);
        }
        updateCatFilterLabel();
        if (effectiveOnFilterChanged) effectiveOnFilterChanged();
        renderInsightsDashboard(effectiveOnVisit || void 0, effectiveOnDelete || void 0, effectiveOnFilterChanged || void 0);
        showToast("Cleared category filter");
      });
    }
    insightsBody.querySelectorAll(".dormant-visit-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.getAttribute("data-id");
        if (id && effectiveOnVisit) effectiveOnVisit(id);
      });
    });
    insightsBody.querySelectorAll(".dormant-delete-btn").forEach((btn) => {
      btn.addEventListener("click", (e) => {
        e.stopPropagation();
        const id = btn.getAttribute("data-id");
        if (id && effectiveOnDelete) effectiveOnDelete(id);
      });
    });
  }

  // src/modules/bookmarks/render.ts
  var pendingRenderRafId = null;
  var currentRenderToken = 0;
  function setViewMode(mode) {
    if (!["cards", "table", "icons"].includes(mode)) mode = "cards";
    if (state.currentViewMode === mode) {
      const grid = document.getElementById("grid");
      if (grid && grid.children.length > 0) return;
    }
    state.currentViewMode = mode;
    localStorage.setItem(VIEW_LAYOUT_KEY, mode);
    const viewCardsBtn2 = document.getElementById("viewCardsBtn");
    const viewTableBtn2 = document.getElementById("viewTableBtn");
    const viewIconsBtn2 = document.getElementById("viewIconsBtn");
    if (viewCardsBtn2) viewCardsBtn2.classList.toggle("is-active", mode === "cards");
    if (viewTableBtn2) viewTableBtn2.classList.toggle("is-active", mode === "table");
    if (viewIconsBtn2) viewIconsBtn2.classList.toggle("is-active", mode === "icons");
    renderCardsOnly();
  }
  function resolveEntryFolders(entry, folderMap) {
    const ids = getEntryFolderIds(entry);
    const resolved = [];
    for (const fid of ids) {
      const folder = folderMap ? folderMap.get(fid) : state.folders.find((f) => f.id === fid);
      if (folder) resolved.push(folder);
    }
    return resolved;
  }
  function renderCollectionChipsHtml(folders, showHiddenBadge) {
    const folderTags = folders.map(
      (folder) => `<span class="tag folder-tag" data-folder-id="${escapeHtml(folder.id)}" style="--folder-color: ${escapeHtml(folder.color || "#0a84ff")}; background: color-mix(in srgb, var(--folder-color) 14%, transparent); color: var(--folder-color); border: 1px solid color-mix(in srgb, var(--folder-color) 32%, transparent);" title="Collection: ${escapeHtml(folder.name)} (Click to view collection)"><span>${escapeHtml(folder.icon || "\u{1F4C1}")}</span> ${escapeHtml(folder.name)}</span>`
    ).join("");
    const hiddenBadge = showHiddenBadge ? `<span class="tag hidden-main-tag" title="Hidden from Main view">\u{1F648} Hidden</span>` : "";
    return `${hiddenBadge}${folderTags}`;
  }
  function renderCard(entry, folderMap) {
    const card = document.createElement("div");
    const inUserCollection = isUserCollectionId(state.activeFolderId);
    card.className = `card${entry.hiddenFromMain ? " is-hidden-from-main" : ""}${inUserCollection ? " in-collection-view" : ""}`;
    card.setAttribute("data-id", entry.id);
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    if (!isMobile) {
      card.setAttribute("draggable", "true");
      card.addEventListener("dragstart", (e) => {
        if (e.dataTransfer) {
          e.dataTransfer.setData("text/plain", entry.id);
          e.dataTransfer.effectAllowed = "copyMove";
        }
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
      });
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
        card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
      });
    }
    const pendingIcon = state.pendingIcons.get(entry.id);
    if (pendingIcon) {
      card.classList.add("has-pending-icon");
    }
    const domain = getDomain(entry.url);
    const entryFolders = resolveEntryFolders(entry, folderMap);
    const activeCollection = inUserCollection ? (folderMap ? folderMap.get(state.activeFolderId) : state.folders.find((f) => f.id === state.activeFolderId)) || null : null;
    const iconSrc = entry.icon || entry.iconUrl || "";
    card.innerHTML = `
    <button class="card-favorite ${entry.isFavorite ? "active" : ""}" title="${entry.isFavorite ? "Unpin from favorites" : "Pin to favorites"}">
      ${entry.isFavorite ? "\u2605" : "\u2606"}
    </button>
    <div class="card-top">
      <div class="card-icon" title="Current icon">
        ${iconSrc ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">` : '<span class="icon-fallback">\u{1F310}</span>'}
      </div>
      <div class="card-info">
        <div class="card-name" title="${escapeHtml(entry.name)}">
          <span class="card-title-text">${escapeHtml(entry.name)}</span>
          <span class="card-status-dot ${entry.health && entry.health.status === "broken" ? "is-broken" : "is-online"}" title="${entry.health && entry.health.status === "broken" ? "Website unreachable or broken" : "Website online"}"></span>
        </div>
        <div class="card-url" title="${escapeHtml(entry.url)}">
          <span>${escapeHtml(domain)}</span>
          <svg class="card-url-arrow" width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </div>
      </div>
      ${pendingIcon ? `
        <div class="card-pending-icon-box" title="New icon proposed">
          <span class="pending-badge">New Icon</span>
          <div class="pending-preview-row">
            <div class="card-icon new-icon-preview" title="New icon preview">
              <img src="${escapeHtml(pendingIcon)}" alt="" decoding="async" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">
            </div>
            <button type="button" class="btn-accept accept-icon-btn" title="Accept new icon">\u2713 Accept</button>
            <button type="button" class="btn btn-ghost dismiss-icon-btn" title="Dismiss new icon">\u2715</button>
          </div>
        </div>
      ` : ""}
    </div>
    ${entry.description ? `<div class="card-description">${escapeHtml(entry.description)}</div>` : ""}
    ${entry.health && entry.health.status === "broken" ? `
      <div class="card-health-pill broken" title="${escapeHtml(entry.health.error || "Website unreachable or dead link")}">
        \u26A0\uFE0F Offline / Dead
      </div>
    ` : ""}
    <div class="card-meta">
      <div class="card-tags-row">
        ${renderCollectionChipsHtml(entryFolders, Boolean(entry.hiddenFromMain) && !inUserCollection)}
        ${(entry.categories || []).map((cat) => `<span class="tag" ${getCategoryTagStyle(cat)}>${escapeHtml(cat)}</span>`).join("")}
      </div>
      <div class="card-footer-row">
        <div class="card-footer-left">
          <span class="meta-item meta-added-date" title="Added: ${formatDateFull(entry.dateAdded)}">Added ${timeAgo(entry.dateAdded)}</span>
          ${(entry.visitCount || 0) > 0 ? `
            <span class="meta-dot"></span>
            <span class="meta-item">${entry.visitCount} visit${entry.visitCount !== 1 ? "s" : ""}</span>
          ` : ""}
        </div>
        <div class="card-footer-right">
          <button type="button" class="card-open-btn" title="Open ${escapeHtml(entry.name)} in new tab">
            <span>Open</span>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/><polyline points="15 3 21 3 21 9"/><line x1="10" y1="14" x2="21" y2="3"/></svg>
          </button>
          <div class="card-actions">
            <button class="btn btn-ghost refresh-btn" title="Check for updated icon">\u{1F504}</button>
            <button class="btn btn-ghost edit-btn" title="Edit">\u270F\uFE0F</button>
            <button class="btn btn-danger delete-btn" title="Delete">\u{1F5D1}\uFE0F</button>
          </div>
        </div>
      </div>
      ${inUserCollection ? `
        <div class="card-collection-bar">
          <button type="button" class="card-visibility-switch ${entry.hiddenFromMain ? "is-hidden" : ""}" role="switch" aria-checked="${!entry.hiddenFromMain}" title="${entry.hiddenFromMain ? "Hidden from Main view \u2014 click to show in Main" : "Visible in Main view \u2014 click to hide from Main"}">
            <span class="vis-switch-track"><span class="vis-switch-thumb"></span></span>
            <span class="vis-switch-label">${entry.hiddenFromMain ? "Hidden from Main" : "In Main"}</span>
          </button>
          <button type="button" class="card-remove-collection-btn" title="Remove from ${escapeHtml(activeCollection?.name || "collection")} (keeps bookmark in library)">\u2715 Remove</button>
        </div>
      ` : ""}
    </div>
  `;
    card.addEventListener("click", (e) => {
      const target = e.target;
      if (!target) return;
      const folderTag = target.closest(".folder-tag");
      if (folderTag) {
        e.stopPropagation();
        const fid = folderTag.getAttribute("data-folder-id");
        if (fid) setActiveFolder(fid, render);
        return;
      }
      if (target.closest(".card-visibility-switch")) {
        e.stopPropagation();
        toggleHiddenFromMain(entry.id, render);
        return;
      }
      if (target.closest(".card-remove-collection-btn")) {
        e.stopPropagation();
        removeEntryFromCollection(entry.id, state.activeFolderId, render);
        return;
      }
      if (target.closest(".card-favorite")) {
        e.stopPropagation();
        toggleFavorite(entry.id, render);
        return;
      }
      const refreshBtn = target.closest(".refresh-btn");
      if (refreshBtn) {
        e.stopPropagation();
        refreshEntryIcon(entry.id, refreshBtn, render);
        return;
      }
      if (target.closest(".edit-btn")) {
        e.stopPropagation();
        openModal(entry.id);
        return;
      }
      if (target.closest(".delete-btn")) {
        e.stopPropagation();
        deleteEntry(entry.id, render);
        return;
      }
      if (target.closest(".card-open-btn")) {
        e.stopPropagation();
        visitEntry(entry.id, render);
        return;
      }
      if (pendingIcon) {
        if (target.closest(".accept-icon-btn")) {
          e.stopPropagation();
          acceptPendingIcon(entry.id, render);
          return;
        }
        if (target.closest(".dismiss-icon-btn")) {
          e.stopPropagation();
          dismissPendingIcon(entry.id, render);
          return;
        }
        if (target.closest(".card-pending-icon-box")) return;
      }
      visitEntry(entry.id, render);
    });
    return card;
  }
  function renderTableRow(entry, folderMap) {
    const row = document.createElement("div");
    const inUserCollection = isUserCollectionId(state.activeFolderId);
    row.className = `table-row${entry.hiddenFromMain ? " is-hidden-from-main" : ""}${inUserCollection ? " in-collection-view" : ""}`;
    row.setAttribute("data-id", entry.id);
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    if (!isMobile) {
      row.setAttribute("draggable", "true");
      row.addEventListener("dragstart", (e) => {
        if (e.dataTransfer) {
          e.dataTransfer.setData("text/plain", entry.id);
          e.dataTransfer.effectAllowed = "copyMove";
        }
        row.classList.add("is-dragging");
      });
      row.addEventListener("dragend", () => {
        row.classList.remove("is-dragging");
      });
    }
    const domain = getDomain(entry.url);
    const entryFolders = resolveEntryFolders(entry, folderMap);
    const activeCollection = inUserCollection ? (folderMap ? folderMap.get(state.activeFolderId) : state.folders.find((f) => f.id === state.activeFolderId)) || null : null;
    const iconSrc = entry.icon || entry.iconUrl || "";
    const pendingIcon = state.pendingIcons.get(entry.id);
    if (pendingIcon) {
      row.classList.add("has-pending-icon");
    }
    row.innerHTML = `
    <div class="table-cell-fav">
      <button class="table-fav-btn ${entry.isFavorite ? "active" : ""}" title="${entry.isFavorite ? "Unpin from favorites" : "Pin to favorites"}">
        ${entry.isFavorite ? "\u2605" : "\u2606"}
      </button>
    </div>
    <div class="table-cell-icon">
      <div class="table-icon-frame" title="${escapeHtml(entry.name)}">
        ${iconSrc ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML='<span style=\\'font-size:12px;\\'>\u{1F310}</span>'">` : '<span style="font-size:12px;">\u{1F310}</span>'}
      </div>
    </div>
    <div class="table-cell-main">
      <div class="table-main-content">
        <div class="table-title-row">
          <span class="table-name" title="${escapeHtml(entry.name)}">${escapeHtml(entry.name)}</span>
          ${entry.health && entry.health.status === "broken" ? '<span class="table-broken-badge">\u26A0\uFE0F Offline</span>' : ""}
        </div>
        <span class="table-domain" title="${escapeHtml(entry.url)}">
          ${escapeHtml(domain)}
          <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><line x1="7" y1="17" x2="17" y2="7"/><polyline points="7 7 17 7 17 17"/></svg>
        </span>
      </div>
      ${pendingIcon ? `
        <div class="table-pending-pill" title="New icon proposed">
          <span class="pending-badge">New Icon</span>
          <div class="table-new-icon-preview" title="New icon preview">
            <img src="${escapeHtml(pendingIcon)}" alt="" decoding="async" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">
          </div>
          <button type="button" class="btn-accept accept-icon-btn table-accept-btn" title="Accept new icon">\u2713 Accept</button>
          <button type="button" class="btn btn-ghost dismiss-icon-btn table-dismiss-btn" title="Dismiss new icon">\u2715</button>
        </div>
      ` : ""}
    </div>
    <div class="table-cell-tags">
      ${renderCollectionChipsHtml(entryFolders, Boolean(entry.hiddenFromMain) && !inUserCollection)}
      ${(entry.categories || []).map((cat) => `<span class="tag" ${getCategoryTagStyle(cat)}>${escapeHtml(cat)}</span>`).join("")}
    </div>
    <div class="table-cell-visits">
      ${(entry.visitCount || 0) > 0 ? `${entry.visitCount} visit${entry.visitCount !== 1 ? "s" : ""}` : "\u2014"}
    </div>
    <div class="table-cell-date" title="Added: ${formatDateFull(entry.dateAdded)}">
      ${timeAgo(entry.dateAdded)}
    </div>
    <div class="table-cell-actions">
      ${inUserCollection ? `
        <button class="table-action-btn toggle-hidden-btn ${entry.hiddenFromMain ? "is-hidden" : ""}" title="${entry.hiddenFromMain ? "Hidden from Main \u2014 click to show in Main" : "Visible in Main \u2014 click to hide from Main"}">${entry.hiddenFromMain ? "\u{1F648}" : "\u{1F441}\uFE0F"}</button>
        <button class="table-action-btn remove-collection-btn" title="Remove from ${escapeHtml(activeCollection?.name || "collection")}">\u2715</button>
      ` : ""}
      <button class="table-action-btn refresh-btn" title="Refresh icon">\u{1F504}</button>
      <button class="table-action-btn edit-btn" title="Edit">\u270F\uFE0F</button>
      <button class="table-action-btn delete-btn" title="Delete">\u{1F5D1}\uFE0F</button>
    </div>
  `;
    row.addEventListener("click", (e) => {
      const target = e.target;
      if (!target) return;
      const folderTag = target.closest(".folder-tag");
      if (folderTag) {
        e.stopPropagation();
        const fid = folderTag.getAttribute("data-folder-id");
        if (fid) setActiveFolder(fid, render);
        return;
      }
      if (target.closest(".toggle-hidden-btn")) {
        e.stopPropagation();
        toggleHiddenFromMain(entry.id, render);
        return;
      }
      if (target.closest(".remove-collection-btn")) {
        e.stopPropagation();
        removeEntryFromCollection(entry.id, state.activeFolderId, render);
        return;
      }
      if (target.closest(".table-fav-btn")) {
        e.stopPropagation();
        toggleFavorite(entry.id, render);
        return;
      }
      const refreshBtn = target.closest(".refresh-btn");
      if (refreshBtn) {
        e.stopPropagation();
        refreshEntryIcon(entry.id, refreshBtn, render);
        return;
      }
      if (target.closest(".edit-btn")) {
        e.stopPropagation();
        openModal(entry.id);
        return;
      }
      if (target.closest(".delete-btn")) {
        e.stopPropagation();
        deleteEntry(entry.id, render);
        return;
      }
      if (pendingIcon) {
        if (target.closest(".accept-icon-btn")) {
          e.stopPropagation();
          acceptPendingIcon(entry.id, render);
          return;
        }
        if (target.closest(".dismiss-icon-btn")) {
          e.stopPropagation();
          dismissPendingIcon(entry.id, render);
          return;
        }
        if (target.closest(".table-pending-pill")) return;
      }
      visitEntry(entry.id, render);
    });
    return row;
  }
  function renderIconCard(entry, folderMap) {
    const card = document.createElement("div");
    const inUserCollection = isUserCollectionId(state.activeFolderId);
    card.className = `icon-card${entry.hiddenFromMain ? " is-hidden-from-main" : ""}${inUserCollection ? " in-collection-view" : ""}`;
    card.setAttribute("data-id", entry.id);
    const isMobile = typeof window !== "undefined" && window.innerWidth <= 768;
    if (!isMobile) {
      card.setAttribute("draggable", "true");
      card.addEventListener("dragstart", (e) => {
        if (e.dataTransfer) {
          e.dataTransfer.setData("text/plain", entry.id);
          e.dataTransfer.effectAllowed = "copyMove";
        }
        card.classList.add("is-dragging");
      });
      card.addEventListener("dragend", () => {
        card.classList.remove("is-dragging");
      });
      card.addEventListener("mousemove", (e) => {
        const rect = card.getBoundingClientRect();
        card.style.setProperty("--mouse-x", `${e.clientX - rect.left}px`);
        card.style.setProperty("--mouse-y", `${e.clientY - rect.top}px`);
      });
    }
    const entryFolders = resolveEntryFolders(entry, folderMap);
    const activeCollection = inUserCollection ? (folderMap ? folderMap.get(state.activeFolderId) : state.folders.find((f) => f.id === state.activeFolderId)) || null : null;
    const iconSrc = entry.icon || entry.iconUrl || "";
    const folderDotsHtml = entryFolders.slice(0, 3).map(
      (f) => `<span class="icon-card-folder-dot" style="background: ${escapeHtml(f.color || "var(--accent)")};" title="Collection: ${escapeHtml(f.name)}"></span>`
    ).join("");
    card.innerHTML = `
    <div class="icon-card-header">
      <div class="icon-card-actions">
        ${inUserCollection ? `
          <button class="icon-card-action-btn toggle-hidden-btn ${entry.hiddenFromMain ? "is-hidden" : ""}" title="${entry.hiddenFromMain ? "Hidden from Main \u2014 click to show in Main" : "Visible in Main \u2014 click to hide from Main"}">${entry.hiddenFromMain ? "\u{1F648}" : "\u{1F441}\uFE0F"}</button>
          <button class="icon-card-action-btn remove-collection-btn" title="Remove from ${escapeHtml(activeCollection?.name || "collection")}">\u2715</button>
        ` : ""}
        <button class="icon-card-action-btn edit-btn" title="Edit">\u270F\uFE0F</button>
        <button class="icon-card-action-btn delete-btn" title="Delete">\u{1F5D1}\uFE0F</button>
      </div>
      <button class="icon-card-fav ${entry.isFavorite ? "active" : ""}" title="${entry.isFavorite ? "Unpin from favorites" : "Pin to favorites"}">
        ${entry.isFavorite ? "\u2605" : "\u2606"}
      </button>
    </div>
    <div class="icon-card-frame">
      ${iconSrc ? `<img src="${escapeHtml(iconSrc)}" alt="" loading="lazy" decoding="async" onerror="this.parentElement.innerHTML='<span style=\\'font-size:20px;\\'>\u{1F310}</span>'">` : '<span style="font-size:20px;">\u{1F310}</span>'}
    </div>
    <div class="icon-card-name" title="${escapeHtml(entry.name)}${entry.hiddenFromMain ? " (Hidden from Main)" : ""}">
      ${folderDotsHtml}
      <span>${escapeHtml(entry.name)}</span>
    </div>
  `;
    card.addEventListener("click", (e) => {
      const target = e.target;
      if (!target) return;
      if (target.closest(".toggle-hidden-btn")) {
        e.stopPropagation();
        toggleHiddenFromMain(entry.id, render);
        return;
      }
      if (target.closest(".remove-collection-btn")) {
        e.stopPropagation();
        removeEntryFromCollection(entry.id, state.activeFolderId, render);
        return;
      }
      if (target.closest(".icon-card-fav")) {
        e.stopPropagation();
        toggleFavorite(entry.id, render);
        return;
      }
      if (target.closest(".edit-btn")) {
        e.stopPropagation();
        openModal(entry.id);
        return;
      }
      if (target.closest(".delete-btn")) {
        e.stopPropagation();
        deleteEntry(entry.id, render);
        return;
      }
      visitEntry(entry.id, render);
    });
    return card;
  }
  function renderCardsOnly() {
    if (pendingRenderRafId !== null && typeof window !== "undefined" && typeof window.cancelAnimationFrame === "function") {
      window.cancelAnimationFrame(pendingRenderRafId);
      pendingRenderRafId = null;
    }
    const renderToken = ++currentRenderToken;
    const filtered = getFilteredEntries();
    const statsText = document.getElementById("statsText");
    const activeCatFilterBanner = document.getElementById("activeCatFilterBanner");
    const activeCatFilterBannerLeft = document.getElementById("activeCatFilterBannerLeft");
    const grid = document.getElementById("grid");
    const emptyState = document.getElementById("emptyState");
    const visibleMainTotal = state.entries.filter((e) => !e.hiddenFromMain).length;
    let viewTotal = visibleMainTotal;
    if (state.activeFolderId === "all") {
      viewTotal = state.includeHiddenInSearch ? state.entries.length : visibleMainTotal;
    } else if (state.activeFolderId === "favorites") {
      viewTotal = state.entries.filter((e) => e.isFavorite).length;
    } else if (state.activeFolderId === "unorganized") {
      viewTotal = state.entries.filter((e) => getEntryFolderIds(e).length === 0).length;
    } else if (state.activeFolderId === "broken") {
      viewTotal = state.entries.filter((e) => e.health && e.health.status === "broken").length;
    } else if (isUserCollectionId(state.activeFolderId)) {
      viewTotal = state.entries.filter((e) => entryBelongsToCollection(e, state.activeFolderId)).length;
    }
    const showing = filtered.length;
    const activeCats = Array.from(state.selectedFilterCategories);
    const hiddenSuffix = state.activeFolderId === "all" && state.includeHiddenInSearch ? " \xB7 incl. hidden" : "";
    if (statsText) {
      if (viewTotal === 0) {
        statsText.textContent = `0 sites${hiddenSuffix}`;
      } else if (showing === viewTotal) {
        statsText.textContent = `${viewTotal} site${viewTotal !== 1 ? "s" : ""}${hiddenSuffix}`;
      } else {
        statsText.textContent = `Showing ${showing} of ${viewTotal} site${viewTotal !== 1 ? "s" : ""}${hiddenSuffix}`;
      }
    }
    const headerCountBadge = document.getElementById("headerCountBadge");
    if (headerCountBadge) {
      headerCountBadge.textContent = String(visibleMainTotal);
    }
    const searchInput2 = document.getElementById("searchInput");
    if (searchInput2 && !searchInput2.value) {
      searchInput2.placeholder = `Search ${visibleMainTotal} bookmarks\u2026`;
    }
    if (activeCatFilterBanner) {
      if (activeCats.length > 0 && activeCats.length < getAllCategories().length) {
        activeCatFilterBanner.style.display = "flex";
        if (activeCatFilterBannerLeft) {
          activeCatFilterBannerLeft.innerHTML = `
          <span>Filtering by category:</span>
          ${activeCats.map((cat) => {
            const color = state.categoryColors && state.categoryColors[cat.toLowerCase()] || "var(--accent)";
            return `<span class="active-cat-filter-tag" style="background: color-mix(in srgb, ${color} 18%, transparent); color: ${color}; border: 1px solid color-mix(in srgb, ${color} 40%, transparent);">${escapeHtml(cat)}</span>`;
          }).join(" ")}
          <span style="color: var(--text-secondary); font-size: 0.78rem;">(${showing} website${showing !== 1 ? "s" : ""})</span>
        `;
        }
      } else {
        activeCatFilterBanner.style.display = "none";
      }
    }
    if (!grid || !emptyState) return;
    if (state.entries.length === 0) {
      grid.style.display = "none";
      emptyState.style.display = "block";
      return;
    }
    const mode = state.currentViewMode;
    grid.style.display = mode === "table" ? "flex" : "grid";
    grid.className = "grid view-" + mode;
    emptyState.style.display = "none";
    grid.innerHTML = "";
    if (filtered.length === 0) {
      const hiddenMatches = countHiddenSearchMatches();
      const emptyMsg = document.createElement("div");
      emptyMsg.className = "grid-empty-message";
      if (state.activeFolderId === "all" && hiddenMatches > 0) {
        emptyMsg.innerHTML = `
        <div class="grid-empty-icon">\u{1F648}</div>
        <p>No visible bookmarks matched. <strong>${hiddenMatches}</strong> hidden bookmark${hiddenMatches !== 1 ? "s" : ""} matched your filters.</p>
        <button type="button" class="btn btn-secondary btn-sm" id="showHiddenMatchesBtn">\u{1F441}\uFE0F Show ${hiddenMatches} hidden match${hiddenMatches !== 1 ? "es" : ""}</button>
      `;
        emptyMsg.querySelector("#showHiddenMatchesBtn")?.addEventListener("click", () => {
          state.includeHiddenInSearch = true;
          const toggleBtn = document.getElementById("searchIncludeHiddenBtn");
          if (toggleBtn) {
            toggleBtn.classList.add("active");
            toggleBtn.setAttribute("aria-pressed", "true");
            toggleBtn.title = "Including hidden collection webpages in search (click to hide)";
            const iconSpan = toggleBtn.querySelector(".search-hidden-icon");
            if (iconSpan) iconSpan.textContent = "\u{1F441}\uFE0F";
          }
          renderCardsOnly();
        });
      } else if (isUserCollectionId(state.activeFolderId)) {
        emptyMsg.innerHTML = `
        <div class="grid-empty-icon">\u{1F4C2}</div>
        <p>No websites in this collection yet (or none match your filters).</p>
      `;
      } else {
        emptyMsg.innerHTML = `
        <div class="grid-empty-icon">\u{1F50D}</div>
        <p>No matching websites found.</p>
      `;
      }
      grid.appendChild(emptyMsg);
      return;
    }
    const folderMap = /* @__PURE__ */ new Map();
    for (const f of state.folders) {
      folderMap.set(f.id, f);
    }
    const renderItem = (entry) => {
      if (mode === "table") return renderTableRow(entry, folderMap);
      if (mode === "icons") return renderIconCard(entry, folderMap);
      return renderCard(entry, folderMap);
    };
    const firstFragment = document.createDocumentFragment();
    if (mode === "table") {
      const headerRow = document.createElement("div");
      headerRow.className = "table-header-row";
      headerRow.innerHTML = `
      <span class="th-fav"></span>
      <span class="th-icon"></span>
      <span class="th-name">Website</span>
      <span class="th-tags">Collections & Categories</span>
      <span class="th-visits">Visits</span>
      <span class="th-date">Added</span>
      <span class="th-actions" style="text-align: right;">Actions</span>
    `;
      firstFragment.appendChild(headerRow);
    }
    const INITIAL_BATCH = mode === "icons" ? 36 : 18;
    const CHUNK_SIZE = mode === "icons" ? 60 : 32;
    const initialEnd = Math.min(filtered.length, INITIAL_BATCH);
    for (let i = 0; i < initialEnd; i++) {
      firstFragment.appendChild(renderItem(filtered[i]));
    }
    grid.appendChild(firstFragment);
    if (initialEnd < filtered.length) {
      let cursor = initialEnd;
      const renderNextChunk = () => {
        if (renderToken !== currentRenderToken) return;
        const frag = document.createDocumentFragment();
        const end = Math.min(filtered.length, cursor + CHUNK_SIZE);
        for (let i = cursor; i < end; i++) {
          frag.appendChild(renderItem(filtered[i]));
        }
        grid.appendChild(frag);
        cursor = end;
        if (cursor < filtered.length && typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
          pendingRenderRafId = window.requestAnimationFrame(renderNextChunk);
        } else {
          pendingRenderRafId = null;
        }
      };
      if (typeof window !== "undefined" && typeof window.requestAnimationFrame === "function") {
        pendingRenderRafId = window.requestAnimationFrame(renderNextChunk);
      } else {
        renderNextChunk();
      }
    }
  }
  function render() {
    renderFoldersSidebar(render);
    populateCategories(renderCardsOnly);
    renderCardsOnly();
    if (state.isInsightsOpen) {
      renderInsightsDashboard(void 0, void 0, render);
    }
  }

  // src/modules/categories/modal.ts
  var catModalUpdateCallback = null;
  function openCatModal(onUpdate) {
    if (typeof onUpdate === "function") {
      catModalUpdateCallback = onUpdate;
    }
    const catModalBackdrop2 = document.getElementById("catModalBackdrop");
    const catModalSearchInput2 = document.getElementById("catModalSearchInput");
    const catModalSearchClearBtn2 = document.getElementById("catModalSearchClearBtn");
    if (catModalSearchInput2) {
      catModalSearchInput2.value = "";
    }
    if (catModalSearchClearBtn2) {
      catModalSearchClearBtn2.style.display = "none";
    }
    renderCatList("", catModalUpdateCallback || void 0);
    if (catModalBackdrop2) {
      catModalBackdrop2.classList.add("active");
    }
    document.body.style.overflow = "hidden";
    if (catModalSearchInput2) {
      setTimeout(() => catModalSearchInput2.focus(), 60);
    }
  }
  function closeCatModal() {
    const catModalBackdrop2 = document.getElementById("catModalBackdrop");
    if (catModalBackdrop2) {
      catModalBackdrop2.classList.remove("active");
    }
    document.body.style.overflow = "";
  }
  function renameCategory(oldName, newName, onUpdate) {
    newName = newName.trim();
    if (!newName || newName === oldName) return;
    const diskList = getLatestStoredEntries();
    let updated = 0;
    diskList.forEach((entry) => {
      const idx = (entry.categories || []).indexOf(oldName);
      if (idx !== -1) {
        if (entry.categories.includes(newName)) {
          entry.categories.splice(idx, 1);
        } else {
          entry.categories[idx] = newName;
        }
        entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        updated++;
      }
    });
    if (updated > 0) {
      if (state.selectedFilterCategories.has(oldName)) {
        state.selectedFilterCategories.delete(oldName);
        state.selectedFilterCategories.add(newName);
      }
      if (state.categoryColors[oldName.toLowerCase()]) {
        state.categoryColors[newName.toLowerCase()] = state.categoryColors[oldName.toLowerCase()];
        delete state.categoryColors[oldName.toLowerCase()];
        localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
      }
      saveEntries(diskList);
      const cb = onUpdate || catModalUpdateCallback;
      if (cb) cb();
      showToast(`Renamed "${oldName}" \u2192 "${newName}" (${updated} site${updated !== 1 ? "s" : ""} updated)`);
    }
  }
  function deleteCategory(catName, onUpdate) {
    const diskList = getLatestStoredEntries();
    const count = diskList.filter((e) => (e.categories || []).includes(catName)).length;
    if (!confirm(`Remove "${catName}" from ${count} site${count !== 1 ? "s" : ""}?`)) return;
    diskList.forEach((entry) => {
      entry.categories = (entry.categories || []).filter((c) => c !== catName);
      entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    });
    if (state.categoryColors[catName.toLowerCase()]) {
      delete state.categoryColors[catName.toLowerCase()];
      localStorage.setItem(CAT_COLORS_KEY, JSON.stringify(state.categoryColors));
    }
    state.selectedFilterCategories.delete(catName);
    saveEntries(diskList);
    const cb = onUpdate || catModalUpdateCallback;
    if (cb) cb();
    showToast(`Deleted category "${catName}"`);
    const catModalSearchInput2 = document.getElementById("catModalSearchInput");
    const q = catModalSearchInput2 ? catModalSearchInput2.value : "";
    renderCatList(q, cb || void 0);
  }
  function renderCatList(query = "", onUpdate) {
    if (typeof onUpdate === "function") {
      catModalUpdateCallback = onUpdate;
    }
    const effectiveCallback = onUpdate || catModalUpdateCallback;
    const catList = document.getElementById("catList");
    const catEmptyMsg = document.getElementById("catEmptyMsg");
    const catModalSearchInput2 = document.getElementById("catModalSearchInput");
    const catModalSearchClearBtn2 = document.getElementById("catModalSearchClearBtn");
    if (!catList) return;
    const allUsed = getUsedCategories();
    const cleanQuery = (typeof query === "string" ? query : "").toLowerCase().trim();
    if (catModalSearchClearBtn2) {
      catModalSearchClearBtn2.style.display = cleanQuery ? "inline-flex" : "none";
    }
    const filtered = cleanQuery ? allUsed.filter(([name]) => name.toLowerCase().includes(cleanQuery)) : allUsed;
    catList.innerHTML = "";
    if (allUsed.length === 0) {
      if (catEmptyMsg) {
        catEmptyMsg.textContent = "No categories in use yet.";
        catEmptyMsg.style.display = "block";
      }
      return;
    }
    if (filtered.length === 0) {
      if (catEmptyMsg) {
        catEmptyMsg.textContent = `No categories match "${cleanQuery}".`;
        catEmptyMsg.style.display = "block";
      }
      return;
    }
    if (catEmptyMsg) catEmptyMsg.style.display = "none";
    filtered.forEach(([cat, count]) => {
      const row = document.createElement("div");
      row.className = "cat-row";
      row.innerHTML = `
      <span class="cat-row-name" ${getCategoryTagStyle(cat)} style="display:inline-block;padding:2px 8px;border-radius:4px;font-weight:600;">${escapeHtml(cat)}</span>
      <span class="cat-row-count">${count} site${count !== 1 ? "s" : ""}</span>
      <div class="cat-row-actions">
        <button class="btn btn-ghost rename-btn" title="Rename">\u270F\uFE0F</button>
        <button class="btn btn-danger delete-btn" title="Delete">\u{1F5D1}\uFE0F</button>
      </div>
    `;
      const renameBtn = row.querySelector(".rename-btn");
      if (renameBtn) {
        renameBtn.addEventListener("click", () => {
          const nameEl = row.querySelector(".cat-row-name");
          const actionsEl = row.querySelector(".cat-row-actions");
          if (!nameEl || !actionsEl) return;
          const input = document.createElement("input");
          input.type = "text";
          input.className = "cat-row-input";
          input.value = cat;
          nameEl.replaceWith(input);
          input.focus();
          input.select();
          actionsEl.innerHTML = `
          <button class="btn btn-primary btn-sm save-rename-btn">Save</button>
          <button class="btn btn-ghost btn-sm cancel-rename-btn">Cancel</button>
        `;
          const doSave = () => {
            const newVal = input.value.trim();
            if (newVal && newVal !== cat) {
              renameCategory(cat, newVal, effectiveCallback || void 0);
            }
            const q = catModalSearchInput2 ? catModalSearchInput2.value : "";
            renderCatList(q, effectiveCallback || void 0);
          };
          const doCancel = () => {
            const q = catModalSearchInput2 ? catModalSearchInput2.value : "";
            renderCatList(q, effectiveCallback || void 0);
          };
          const saveBtn = actionsEl.querySelector(".save-rename-btn");
          const cancelBtn2 = actionsEl.querySelector(".cancel-rename-btn");
          if (saveBtn) saveBtn.addEventListener("click", doSave);
          if (cancelBtn2) cancelBtn2.addEventListener("click", doCancel);
          input.addEventListener("keydown", (e) => {
            if (e.key === "Enter") {
              e.preventDefault();
              doSave();
            }
            if (e.key === "Escape") {
              e.preventDefault();
              doCancel();
            }
          });
        });
      }
      const deleteBtn = row.querySelector(".delete-btn");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", () => {
          deleteCategory(cat, effectiveCallback || void 0);
        });
      }
      catList.appendChild(row);
    });
  }

  // src/modules/health/checker.ts
  var isHealthScanning = false;
  var healthAbortRequested = false;
  var healthFilter = "all";
  var healthSearchQuery = "";
  var currentlyCheckingIds = /* @__PURE__ */ new Set();
  async function checkUrlHealth(url) {
    if (!url) {
      return {
        status: "broken",
        error: "Empty URL",
        code: null,
        lastChecked: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
    let targetUrl = url.trim();
    if (!targetUrl.startsWith("http://") && !targetUrl.startsWith("https://")) {
      targetUrl = "https://" + targetUrl;
    }
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 6e3);
    try {
      await fetch(targetUrl, {
        method: "GET",
        mode: "no-cors",
        signal: controller.signal,
        cache: "no-cache"
      });
      clearTimeout(timeoutId);
      return {
        status: "healthy",
        code: 200,
        error: null,
        lastChecked: (/* @__PURE__ */ new Date()).toISOString()
      };
    } catch (err) {
      clearTimeout(timeoutId);
      try {
        const domain = getDomain(targetUrl);
        if (domain) {
          const imgAlive = await new Promise((resolve) => {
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
              status: "healthy",
              code: 200,
              error: null,
              lastChecked: (/* @__PURE__ */ new Date()).toISOString()
            };
          }
        }
      } catch {
      }
      const isAborted = err.name === "AbortError";
      return {
        status: "broken",
        code: isAborted ? 408 : 0,
        error: isAborted ? "Connection timed out (6s)" : "DNS error or host unreachable",
        lastChecked: (/* @__PURE__ */ new Date()).toISOString()
      };
    }
  }
  var savedHealthEditCallback = null;
  var savedHealthDeleteCallback = null;
  var savedHealthUpdateCallback = null;
  function openHealthModal(onEditRequested, onDeleteRequested, onUpdate) {
    if (typeof onEditRequested === "function") savedHealthEditCallback = onEditRequested;
    if (typeof onDeleteRequested === "function") savedHealthDeleteCallback = onDeleteRequested;
    if (typeof onUpdate === "function") savedHealthUpdateCallback = onUpdate;
    healthSearchQuery = "";
    healthFilter = "all";
    const healthSearchInput2 = document.getElementById("healthSearchInput");
    const healthSearchClear2 = document.getElementById("healthSearchClear");
    const healthFilterPills2 = document.getElementById("healthFilterPills");
    const healthModalBackdrop2 = document.getElementById("healthModalBackdrop");
    if (healthSearchInput2) healthSearchInput2.value = "";
    if (healthSearchClear2) healthSearchClear2.style.display = "none";
    if (healthFilterPills2) {
      healthFilterPills2.querySelectorAll(".pill-filter-btn").forEach((btn) => {
        btn.classList.toggle("active", btn.getAttribute("data-health") === "all");
      });
    }
    updateHealthSummaryCards();
    renderHealthModalList(savedHealthEditCallback || void 0, savedHealthDeleteCallback || void 0, savedHealthUpdateCallback || void 0);
    if (healthModalBackdrop2) {
      healthModalBackdrop2.classList.add("active");
      document.body.style.overflow = "hidden";
    }
  }
  function closeHealthModal() {
    if (isHealthScanning) {
      stopHealthScan();
    }
    const healthModalBackdrop2 = document.getElementById("healthModalBackdrop");
    if (healthModalBackdrop2) {
      healthModalBackdrop2.classList.remove("active");
    }
    document.body.style.overflow = "";
  }
  function updateHealthSummaryCards() {
    const list = getLatestStoredEntries();
    const total = list.length;
    const healthy = list.filter((e) => e.health && e.health.status === "healthy").length;
    const broken = list.filter((e) => e.health && e.health.status === "broken").length;
    const untested = list.filter((e) => !e.health || e.health.status === "untested").length;
    const healthStatTotal = document.getElementById("healthStatTotal");
    const healthStatHealthy = document.getElementById("healthStatHealthy");
    const healthStatBroken = document.getElementById("healthStatBroken");
    const healthStatUntested = document.getElementById("healthStatUntested");
    if (healthStatTotal) healthStatTotal.textContent = String(total);
    if (healthStatHealthy) healthStatHealthy.textContent = String(healthy);
    if (healthStatBroken) healthStatBroken.textContent = String(broken);
    if (healthStatUntested) healthStatUntested.textContent = String(untested);
  }
  function getFilteredHealthEntries() {
    const list = getLatestStoredEntries();
    let res = [...list];
    if (healthFilter === "broken") {
      res = res.filter((e) => e.health && e.health.status === "broken");
    } else if (healthFilter === "healthy") {
      res = res.filter((e) => e.health && e.health.status === "healthy");
    } else if (healthFilter === "untested") {
      res = res.filter((e) => !e.health || e.health.status === "untested");
    }
    if (healthSearchQuery) {
      const q = healthSearchQuery.toLowerCase();
      res = res.filter(
        (e) => (e.name || "").toLowerCase().includes(q) || (e.url || "").toLowerCase().includes(q)
      );
    }
    return res;
  }
  function renderHealthModalList(onEditRequested, onDeleteRequested, onUpdate) {
    if (typeof onEditRequested === "function") savedHealthEditCallback = onEditRequested;
    if (typeof onDeleteRequested === "function") savedHealthDeleteCallback = onDeleteRequested;
    if (typeof onUpdate === "function") savedHealthUpdateCallback = onUpdate;
    const effectiveOnEdit = onEditRequested || savedHealthEditCallback;
    const effectiveOnDelete = onDeleteRequested || savedHealthDeleteCallback;
    const effectiveOnUpdate = onUpdate || savedHealthUpdateCallback;
    const healthList = document.getElementById("healthList");
    const healthEmpty = document.getElementById("healthEmpty");
    if (!healthList) return;
    const filtered = getFilteredHealthEntries();
    updateHealthSummaryCards();
    if (filtered.length === 0) {
      healthList.innerHTML = "";
      if (healthEmpty) healthEmpty.style.display = "block";
      return;
    }
    if (healthEmpty) healthEmpty.style.display = "none";
    healthList.innerHTML = "";
    filtered.forEach((entry) => {
      const row = document.createElement("div");
      const isChecking = currentlyCheckingIds.has(entry.id);
      const isBroken = !isChecking && entry.health && entry.health.status === "broken";
      const isHealthy = !isChecking && entry.health && entry.health.status === "healthy";
      row.className = `health-item-row ${isBroken ? "is-broken" : ""}`;
      let statusBadgeHtml = '<span class="health-status-badge untested">\u26AA Untested</span>';
      if (isChecking) {
        statusBadgeHtml = '<span class="health-status-badge checking">\u26A1 Testing\u2026</span>';
      } else if (isHealthy) {
        statusBadgeHtml = `<span class="health-status-badge healthy" title="Tested ${entry.health?.lastChecked ? timeAgo(entry.health.lastChecked) : ""}">\u{1F7E2} Healthy</span>`;
      } else if (isBroken) {
        statusBadgeHtml = `<span class="health-status-badge broken" title="${escapeHtml(
          entry.health?.error || "Dead link"
        )}">\u26A0\uFE0F ${escapeHtml(entry.health?.error || "Broken")}</span>`;
      }
      const domain = getDomain(entry.url);
      const iconSrc = entry.iconUrl || entry.icon || "";
      const iconHtml = iconSrc ? `<img src="${escapeHtml(
        iconSrc
      )}" alt="" onerror="this.parentElement.innerHTML='<span class=\\'icon-fallback\\'>\u{1F310}</span>'">` : '<span class="icon-fallback">\u{1F310}</span>';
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
        ${statusBadgeHtml}
        <div class="health-actions-cell">
          <button type="button" class="health-action-btn health-retest-btn" title="Re-test this link">\u{1F504}</button>
          <button type="button" class="health-action-btn health-edit-btn" title="Edit website URL">\u270F\uFE0F</button>
          <button type="button" class="health-action-btn health-visit-btn" title="Open website in new tab">\u2197\uFE0F</button>
          <button type="button" class="health-action-btn btn-delete health-delete-btn" title="Delete bookmark">\u{1F5D1}\uFE0F</button>
        </div>
      </div>
    `;
      const retestBtn = row.querySelector(".health-retest-btn");
      if (retestBtn) {
        retestBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          testSingleBookmarkHealth(entry.id, effectiveOnUpdate || void 0);
        });
      }
      const editBtn = row.querySelector(".health-edit-btn");
      if (editBtn) {
        editBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          closeHealthModal();
          if (effectiveOnEdit) effectiveOnEdit(entry.id);
        });
      }
      const visitBtn = row.querySelector(".health-visit-btn");
      if (visitBtn) {
        visitBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          window.open(entry.url, "_blank", "noopener,noreferrer");
        });
      }
      const deleteBtn = row.querySelector(".health-delete-btn");
      if (deleteBtn) {
        deleteBtn.addEventListener("click", (e) => {
          e.stopPropagation();
          if (confirm(`Delete bookmark "${entry.name}"?`)) {
            if (effectiveOnDelete) effectiveOnDelete(entry.id);
            renderHealthModalList(effectiveOnEdit || void 0, effectiveOnDelete || void 0, effectiveOnUpdate || void 0);
          }
        });
      }
      healthList.appendChild(row);
    });
  }
  async function testSingleBookmarkHealth(entryId, onUpdate) {
    const diskList = getLatestStoredEntries();
    const entry = diskList.find((e) => e.id === entryId);
    if (!entry) return;
    currentlyCheckingIds.add(entryId);
    renderHealthModalList();
    const result = await checkUrlHealth(entry.url);
    entry.health = result;
    entry.dateModified = (/* @__PURE__ */ new Date()).toISOString();
    currentlyCheckingIds.delete(entryId);
    saveEntries(diskList);
    renderHealthModalList(savedHealthEditCallback || void 0, savedHealthDeleteCallback || void 0, onUpdate || savedHealthUpdateCallback || void 0);
    const cb = onUpdate || savedHealthUpdateCallback;
    if (cb) cb();
    showToast(`"${entry.name}": ${result.status === "healthy" ? "\u{1F7E2} Healthy" : "\u26A0\uFE0F " + result.error}`);
  }
  async function startHealthScan(onlyBroken = false, onUpdate) {
    if (isHealthScanning) return;
    const diskList = getLatestStoredEntries();
    let targets = diskList;
    if (onlyBroken) {
      targets = diskList.filter((e) => e.health && e.health.status === "broken");
    }
    if (targets.length === 0) {
      showToast("No links match the scan criteria.");
      return;
    }
    isHealthScanning = true;
    healthAbortRequested = false;
    const healthProgressWrap = document.getElementById("healthProgressWrap");
    const healthStopBtn2 = document.getElementById("healthStopBtn");
    const healthScanAllBtn2 = document.getElementById("healthScanAllBtn");
    const healthScanBrokenBtn2 = document.getElementById("healthScanBrokenBtn");
    const healthProgressFill = document.getElementById("healthProgressFill");
    const healthProgressPercent = document.getElementById("healthProgressPercent");
    const healthProgressStatusText = document.getElementById("healthProgressStatusText");
    if (healthProgressWrap) healthProgressWrap.style.display = "flex";
    if (healthStopBtn2) healthStopBtn2.style.display = "inline-flex";
    if (healthScanAllBtn2) healthScanAllBtn2.disabled = true;
    if (healthScanBrokenBtn2) healthScanBrokenBtn2.disabled = true;
    const total = targets.length;
    let completed = 0;
    const queue = [...targets];
    const workerCount = Math.min(4, queue.length);
    const circuitBreaker = new DomainCircuitBreaker(2);
    async function worker() {
      while (queue.length > 0 && !healthAbortRequested) {
        const item = queue.shift();
        if (!item) break;
        const domain = getDomain(item.url);
        currentlyCheckingIds.add(item.id);
        renderHealthModalList();
        let healthRes;
        if (domain && circuitBreaker.isTripped(domain)) {
          healthRes = {
            status: "broken",
            code: 0,
            error: "Host circuit breaker tripped (consecutive failures)",
            lastChecked: (/* @__PURE__ */ new Date()).toISOString()
          };
        } else {
          healthRes = await checkUrlHealth(item.url);
          if (healthRes.status === "healthy" && domain) {
            circuitBreaker.recordSuccess(domain);
          } else if (healthRes.status === "broken" && domain) {
            circuitBreaker.recordFailure(domain);
          }
        }
        item.health = healthRes;
        item.dateModified = (/* @__PURE__ */ new Date()).toISOString();
        currentlyCheckingIds.delete(item.id);
        completed++;
        const pct = Math.round(completed / total * 100);
        if (healthProgressFill) healthProgressFill.style.width = `${pct}%`;
        if (healthProgressPercent) healthProgressPercent.textContent = `${pct}%`;
        if (healthProgressStatusText) {
          healthProgressStatusText.textContent = `Testing (${completed}/${total}): ${item.name}\u2026`;
        }
        renderHealthModalList();
      }
    }
    const workers = Array.from({ length: workerCount }, () => worker());
    await Promise.all(workers);
    saveEntries(diskList);
    isHealthScanning = false;
    if (healthProgressWrap) healthProgressWrap.style.display = "none";
    if (healthStopBtn2) healthStopBtn2.style.display = "none";
    if (healthScanAllBtn2) healthScanAllBtn2.disabled = false;
    if (healthScanBrokenBtn2) healthScanBrokenBtn2.disabled = false;
    currentlyCheckingIds.clear();
    renderHealthModalList(savedHealthEditCallback || void 0, savedHealthDeleteCallback || void 0, onUpdate || savedHealthUpdateCallback || void 0);
    const finishCb = onUpdate || savedHealthUpdateCallback;
    if (finishCb) finishCb();
    const brokenCount = diskList.filter((e) => e.health && e.health.status === "broken").length;
    if (healthAbortRequested) {
      showToast(`Health scan cancelled. Tested ${completed}/${total} links.`);
    } else {
      showToast(`Health check complete! ${brokenCount} broken link${brokenCount !== 1 ? "s" : ""} identified.`);
    }
  }
  function stopHealthScan() {
    healthAbortRequested = true;
  }
  function setHealthSearchQuery(q) {
    healthSearchQuery = q;
  }
  function setHealthFilter(filter) {
    healthFilter = filter;
  }

  // src/modules/command-palette/palette.ts
  var isCommandPaletteOpen = false;
  var paletteSelectedIndex = 0;
  var paletteFlatItems = [];
  var paletteIncludeHidden = false;
  function updatePaletteHiddenToggleUI() {
    const btn = document.getElementById("commandPaletteHiddenToggle");
    if (!btn) return;
    btn.classList.toggle("is-active", paletteIncludeHidden);
    btn.setAttribute("aria-pressed", String(paletteIncludeHidden));
    btn.title = paletteIncludeHidden ? "Showing hidden webpages in search (click to hide)" : "Hidden webpages excluded from search (click to include)";
    const iconSpan = btn.querySelector(".palette-hidden-icon");
    if (iconSpan) iconSpan.textContent = paletteIncludeHidden ? "\u{1F441}\uFE0F" : "\u{1F648}";
  }
  function openCommandPalette(callbacks) {
    const commandPaletteBackdrop = document.getElementById("commandPaletteBackdrop");
    const commandPaletteInput = document.getElementById("commandPaletteInput");
    const commandPaletteClearBtn = document.getElementById("commandPaletteClearBtn");
    if (!commandPaletteBackdrop || !commandPaletteInput) return;
    isCommandPaletteOpen = true;
    paletteIncludeHidden = false;
    updatePaletteHiddenToggleUI();
    commandPaletteBackdrop.style.display = "flex";
    commandPaletteInput.value = "";
    if (commandPaletteClearBtn) commandPaletteClearBtn.style.display = "none";
    paletteSelectedIndex = 0;
    renderCommandPaletteResults("", callbacks);
    setTimeout(() => {
      commandPaletteInput.focus();
    }, 40);
  }
  function closeCommandPalette() {
    const commandPaletteBackdrop = document.getElementById("commandPaletteBackdrop");
    if (!commandPaletteBackdrop) return;
    isCommandPaletteOpen = false;
    commandPaletteBackdrop.style.display = "none";
  }
  function toggleCommandPalette(callbacks) {
    if (isCommandPaletteOpen) {
      closeCommandPalette();
    } else {
      openCommandPalette(callbacks);
    }
  }
  function updatePaletteSelection() {
    const commandPaletteResults = document.getElementById("commandPaletteResults");
    if (!commandPaletteResults) return;
    const items = commandPaletteResults.querySelectorAll(".palette-item");
    items.forEach((el, idx) => {
      const isSelected = idx === paletteSelectedIndex;
      el.classList.toggle("is-selected", isSelected);
      if (isSelected) {
        el.scrollIntoView({ block: "nearest" });
      }
    });
  }
  function getCommandPaletteActions(callbacks) {
    const isDark = document.documentElement.getAttribute("data-theme") !== "light";
    const actions = [
      {
        id: "action-add",
        type: "action",
        title: "Add Website",
        subtitle: "Save a new bookmark with title, URL, tags & icon",
        icon: "\u2795",
        badge: "Action",
        keywords: ["add", "new", "create", "bookmark", "website", "url"],
        run: () => callbacks.openAddModal()
      },
      {
        id: "action-theme-toggle",
        type: "action",
        title: isDark ? "Switch to Light Mode" : "Switch to Dark Mode",
        subtitle: isDark ? "Toggle light appearance" : "Toggle dark appearance",
        icon: isDark ? "\u2600\uFE0F" : "\u{1F319}",
        badge: "Theme",
        keywords: ["theme", "dark", "light", "mode", "color", "appearance"],
        run: () => callbacks.toggleTheme()
      },
      {
        id: "action-theme-customizer",
        type: "action",
        title: "Customize Theme & Colors",
        subtitle: "Edit palettes, accent colors, modal surfaces & tag styles",
        icon: "\u{1F3A8}",
        badge: "Theme",
        keywords: ["theme", "customizer", "palette", "colors", "accent", "personalize"],
        run: () => callbacks.openThemeModal()
      },
      {
        id: "action-refresh-icons",
        type: "action",
        title: "Refresh All Icons",
        subtitle: "Batch update website favicons using multi-source HD resolver",
        icon: "\u{1F504}",
        badge: "Action",
        keywords: ["refresh", "icon", "favicon", "logo", "update"],
        run: () => callbacks.refreshAllIcons()
      },
      {
        id: "action-health-check",
        type: "action",
        title: "Check Website Health & Broken Links",
        subtitle: "Probe all saved bookmarks for 404s, timeouts, or dead links",
        icon: "\u{1F3E5}",
        badge: "Health",
        keywords: ["health", "broken", "dead", "links", "check", "status", "404"],
        run: () => callbacks.openHealthModal()
      },
      {
        id: "action-export-backup",
        type: "action",
        title: "Export JSON Backup",
        subtitle: "Save directory backup directly to your exports folder",
        icon: "\u{1F4BE}",
        badge: "Backup",
        keywords: ["export", "backup", "save", "json", "download"],
        run: () => callbacks.exportData()
      },
      {
        id: "action-import-backup",
        type: "action",
        title: "Import Bookmarks",
        subtitle: "Import from JSON backup or browser bookmarks.html (Chrome, Firefox, Safari, Edge)",
        icon: "\u{1F4E5}",
        badge: "Import",
        keywords: ["import", "restore", "load", "json", "html", "browser", "chrome", "firefox", "safari", "edge", "bookmarks"],
        run: () => callbacks.triggerImport()
      },
      {
        id: "action-manage-categories",
        type: "action",
        title: "Manage Categories & Colors",
        subtitle: "Rename, recolor, delete, or organize your categories",
        icon: "\u{1F3F7}\uFE0F",
        badge: "Categories",
        keywords: ["category", "categories", "tags", "colors", "manage"],
        run: () => callbacks.openCatModal()
      },
      {
        id: "action-pin-favorites",
        type: "action",
        title: state.pinFavorites ? "Unpin Favorites from Top" : "Pin Favorites to Top",
        subtitle: state.pinFavorites ? "Restore natural chronological order" : "Bring all starred favorites to the top",
        icon: "\u2B50",
        badge: "Sort",
        keywords: ["favorite", "favorites", "pin", "star", "top", "sort"],
        run: () => {
          state.pinFavorites = !state.pinFavorites;
          localStorage.setItem(PIN_FAVORITES_KEY, String(state.pinFavorites));
          callbacks.updateCardsOnly();
          showToast(state.pinFavorites ? "Favorites pinned to top \u2B50" : "Natural sort order restored");
        }
      },
      {
        id: "action-lock-app",
        type: "action",
        title: "Lock App Directory",
        subtitle: "Lock with Master Passcode immediately",
        icon: "\u{1F512}",
        badge: "Security",
        keywords: ["lock", "passcode", "password", "security", "protect"],
        run: () => {
          if (callbacks.lockApp) callbacks.lockApp();
        }
      },
      {
        id: "action-security-settings",
        type: "action",
        title: "Master Passcode Security Settings",
        subtitle: "Configure, change, or remove your app master passcode",
        icon: "\u{1F6E1}\uFE0F",
        badge: "Security",
        keywords: ["security", "passcode", "password", "pin", "lock", "settings"],
        run: () => {
          if (callbacks.openSecurityModal) callbacks.openSecurityModal();
        }
      },
      {
        id: "action-open-settings",
        type: "action",
        title: "Settings",
        subtitle: "Global preferences, Google Gemini AI & companion extension configuration",
        icon: "\u2699\uFE0F",
        badge: "Settings",
        keywords: ["settings", "preferences", "global", "config", "options", "ai", "gemini"],
        run: () => {
          if (callbacks.openSettingsModal) callbacks.openSettingsModal("ai");
        }
      },
      {
        id: "action-ai-settings",
        type: "action",
        title: "AI & Companion Settings",
        subtitle: "Configure Google Gemini API key, model selection, Brave search & auto-classification",
        icon: "\u{1F916}",
        badge: "AI",
        keywords: ["ai", "gemini", "companion", "model", "brave", "api key", "classifier", "tags"],
        run: () => {
          if (callbacks.openSettingsModal) callbacks.openSettingsModal("ai");
        }
      },
      {
        id: "action-view-cards",
        type: "action",
        title: "Switch to Bento Cards View",
        subtitle: "Rich cards with descriptions, tags, and spotlight hover glow",
        icon: "\u{1F3B4}",
        badge: "Layout",
        keywords: ["view", "layout", "cards", "bento", "grid"],
        run: () => callbacks.setViewMode("cards")
      },
      {
        id: "action-view-table",
        type: "action",
        title: "Switch to Compact Table View",
        subtitle: "High-density tabular rows for fast scanning and power users",
        icon: "\u{1F4CB}",
        badge: "Layout",
        keywords: ["view", "layout", "table", "list", "compact", "rows"],
        run: () => callbacks.setViewMode("table")
      },
      {
        id: "action-view-icons",
        type: "action",
        title: "Switch to Minimal Icon Grid",
        subtitle: "Speed Dial / app launcher style with large squircle icons",
        icon: "\u{1F4F1}",
        badge: "Layout",
        keywords: ["view", "layout", "icons", "speed dial", "minimal", "launcher"],
        run: () => callbacks.setViewMode("icons")
      },
      {
        id: "action-toggle-insights",
        type: "action",
        title: state.isInsightsOpen ? "Collapse Insights Dashboard" : "Open Insights & Usage Dashboard",
        subtitle: "Speed Dial, site launch analytics, category distribution & dormant links",
        icon: "\u{1F4CA}",
        badge: "Dashboard",
        keywords: ["insights", "analytics", "speed dial", "stats", "dashboard", "usage", "dormant", "visits"],
        run: () => callbacks.toggleInsightsDrawer()
      }
    ];
    if (callbacks.openSyncModal) {
      actions.push({
        id: "action-cloud-sync",
        type: "action",
        title: "Cloud Sync & Devices (E2EE)",
        subtitle: "Pair mobile devices via QR code and sync bookmarks end-to-end encrypted",
        icon: "\u2601\uFE0F",
        badge: "Sync",
        keywords: ["sync", "cloud", "e2ee", "devices", "mobile", "qr", "pair", "vault"],
        run: callbacks.openSyncModal
      });
    }
    return actions;
  }
  function getCommandPaletteFolders(callbacks) {
    const visibleMainCount = state.entries.filter((e) => !e.hiddenFromMain).length;
    const unorganizedCount = state.entries.filter((e) => getEntryFolderIds(e).length === 0).length;
    const list = [
      {
        id: "folder-all",
        type: "folder",
        title: "All Bookmarks",
        subtitle: `View all ${visibleMainCount} visible bookmarks`,
        icon: "\u{1F4C1}",
        badge: "View",
        keywords: ["all", "bookmarks", "library"],
        run: () => callbacks.setActiveFolder("all")
      },
      {
        id: "folder-favorites",
        type: "folder",
        title: "Favorites",
        subtitle: `View your starred favorites (${state.entries.filter((e) => e.isFavorite).length})`,
        icon: "\u2B50",
        badge: "View",
        keywords: ["favorite", "favorites", "starred"],
        run: () => callbacks.setActiveFolder("favorites")
      },
      {
        id: "folder-unorganized",
        type: "folder",
        title: "Unorganized",
        subtitle: `Bookmarks not in any collection (${unorganizedCount})`,
        icon: "\u{1F4C2}",
        badge: "View",
        keywords: ["unorganized", "inbox", "unsorted"],
        run: () => callbacks.setActiveFolder("unorganized")
      }
    ];
    const brokenCount = state.entries.filter((e) => e.health && e.health.status === "broken").length;
    if (brokenCount > 0) {
      list.push({
        id: "folder-broken",
        type: "folder",
        title: "Broken Links",
        subtitle: `${brokenCount} unreachable or dead links found`,
        icon: "\u26A0\uFE0F",
        badge: "Health",
        keywords: ["broken", "dead", "offline", "error"],
        run: () => callbacks.setActiveFolder("broken")
      });
    }
    state.folders.forEach((f) => {
      const count = state.entries.filter((e) => entryBelongsToCollection(e, f.id)).length;
      list.push({
        id: `folder-${f.id}`,
        type: "folder",
        title: f.name,
        subtitle: `Collection \u2022 ${count} site${count !== 1 ? "s" : ""}`,
        icon: f.icon || "\u{1F4C1}",
        badge: "Collection",
        color: f.color,
        keywords: ["folder", "collection", f.name.toLowerCase()],
        run: () => callbacks.setActiveFolder(f.id)
      });
    });
    return list;
  }
  function getCommandPaletteBookmarks(query, callbacks) {
    const searchable = paletteIncludeHidden ? state.entries : state.entries.filter((e) => !e.hiddenFromMain);
    if (!query) {
      return searchable.slice().sort((a, b) => (b.visitCount || 0) - (a.visitCount || 0) || new Date(b.dateAdded).getTime() - new Date(a.dateAdded).getTime()).slice(0, 6).map((entry) => createBookmarkPaletteItem(entry, "Frequent", callbacks));
    }
    const q = query.toLowerCase().trim();
    const matched = [];
    for (const entry of searchable) {
      const nameMatch = entry.name.toLowerCase().includes(q);
      const urlMatch = entry.url.toLowerCase().includes(q);
      const descMatch = (entry.description || "").toLowerCase().includes(q);
      const catMatch = (entry.categories || []).some((c) => c.toLowerCase().includes(q));
      const folderMatch = getEntryFolderIds(entry).some((fid) => {
        const f = state.folders.find((col) => col.id === fid);
        return f ? f.name.toLowerCase().includes(q) : false;
      });
      if (nameMatch || urlMatch || descMatch || catMatch || folderMatch) {
        matched.push(createBookmarkPaletteItem(entry, "Bookmark", callbacks));
      }
    }
    return matched;
  }
  function createBookmarkPaletteItem(entry, badgeLabel, callbacks) {
    const domain = getDomain(entry.url);
    const entryFolders = getEntryFolderIds(entry).map((fid) => state.folders.find((f) => f.id === fid)).filter((f) => Boolean(f));
    const primaryFolder = entryFolders[0] || null;
    let badge = badgeLabel;
    if (primaryFolder) {
      badge = entryFolders.length > 1 ? `${primaryFolder.name} +${entryFolders.length - 1}` : primaryFolder.name;
    }
    if (entry.hiddenFromMain) {
      badge = `${badge} \xB7 Hidden`;
    }
    return {
      id: `bookmark-${entry.id}`,
      type: "bookmark",
      title: entry.name,
      subtitle: `${domain}${entry.description ? ` \u2022 ${entry.description}` : ""}`,
      iconUrl: entry.iconUrl || entry.icon,
      badge,
      color: primaryFolder ? primaryFolder.color : null,
      run: () => callbacks.visitEntry(entry.id)
    };
  }
  function renderCommandPaletteResults(rawQuery, callbacks) {
    const commandPaletteResults = document.getElementById("commandPaletteResults");
    const paletteMatchCount = document.getElementById("paletteMatchCount");
    if (!commandPaletteResults) return;
    const query = (rawQuery || "").trim().toLowerCase();
    paletteFlatItems = [];
    const allActions = getCommandPaletteActions(callbacks);
    const allFolders = getCommandPaletteFolders(callbacks);
    const bookmarks = getCommandPaletteBookmarks(query, callbacks);
    let filteredActions = [];
    let filteredFolders = [];
    if (!query) {
      filteredActions = allActions;
      filteredFolders = allFolders;
    } else {
      filteredActions = allActions.filter(
        (a) => a.title.toLowerCase().includes(query) || a.subtitle.toLowerCase().includes(query) || a.keywords && a.keywords.some((k) => k.includes(query))
      );
      filteredFolders = allFolders.filter(
        (f) => f.title.toLowerCase().includes(query) || f.subtitle.toLowerCase().includes(query) || f.keywords && f.keywords.some((k) => k.includes(query))
      );
    }
    commandPaletteResults.innerHTML = "";
    const sections = [];
    if (filteredActions.length > 0) {
      sections.push({ title: "Quick Actions", items: filteredActions });
    }
    if (filteredFolders.length > 0) {
      sections.push({ title: "Collections & Views", items: filteredFolders });
    }
    if (bookmarks.length > 0) {
      sections.push({ title: query ? "Bookmarks" : "Frequently Visited", items: bookmarks });
    }
    if (sections.length === 0) {
      commandPaletteResults.innerHTML = `
      <div class="palette-empty">
        No matches found for "<strong>${escapeHtml(rawQuery)}</strong>"
      </div>
    `;
      if (paletteMatchCount) paletteMatchCount.textContent = "0 items";
      return;
    }
    let totalItems = 0;
    sections.forEach((sec) => {
      const secEl = document.createElement("div");
      secEl.className = "palette-section";
      const titleEl = document.createElement("div");
      titleEl.className = "palette-section-title";
      titleEl.textContent = sec.title;
      secEl.appendChild(titleEl);
      sec.items.forEach((item) => {
        const itemIdx = paletteFlatItems.length;
        paletteFlatItems.push(item);
        totalItems++;
        const row = document.createElement("div");
        row.className = `palette-item ${itemIdx === paletteSelectedIndex ? "is-selected" : ""}`;
        row.setAttribute("data-index", String(itemIdx));
        const iconHtml = item.iconUrl ? `<div class="palette-item-icon"><img src="${escapeHtml(item.iconUrl)}" alt="" onerror="this.parentElement.textContent='\u{1F310}'"></div>` : `<div class="palette-item-icon" ${item.color ? `style="border-color: ${escapeHtml(item.color)};"` : ""}>${escapeHtml(
          item.icon || "\u26A1"
        )}</div>`;
        const badgeHtml = item.badge ? `<span class="palette-item-badge" ${item.color ? `style="background: ${escapeHtml(item.color)}18; color: ${escapeHtml(item.color)};"` : ""}>${escapeHtml(
          item.badge
        )}</span>` : "";
        row.innerHTML = `
        ${iconHtml}
        <div class="palette-item-info">
          <div class="palette-item-title">${escapeHtml(item.title)}</div>
          <div class="palette-item-subtitle">${escapeHtml(item.subtitle)}</div>
        </div>
        ${badgeHtml}
      `;
        row.addEventListener("click", () => {
          closeCommandPalette();
          item.run();
        });
        row.addEventListener("mouseenter", () => {
          paletteSelectedIndex = itemIdx;
          updatePaletteSelection();
        });
        secEl.appendChild(row);
      });
      commandPaletteResults.appendChild(secEl);
    });
    if (paletteMatchCount) {
      paletteMatchCount.textContent = `${totalItems} item${totalItems !== 1 ? "s" : ""}`;
    }
    if (paletteSelectedIndex >= totalItems) {
      paletteSelectedIndex = 0;
    }
    updatePaletteSelection();
  }
  function initCommandPalette(callbacks) {
    const cmdPaletteTrigger2 = document.getElementById("cmdPaletteTrigger");
    const commandPaletteBackdrop = document.getElementById("commandPaletteBackdrop");
    const commandPaletteInput = document.getElementById("commandPaletteInput");
    const commandPaletteClearBtn = document.getElementById("commandPaletteClearBtn");
    const commandPaletteEscBadge = document.getElementById("commandPaletteEscBadge");
    const commandPaletteHiddenToggle = document.getElementById("commandPaletteHiddenToggle");
    const cmdPaletteKbdLabel = document.getElementById("cmdPaletteKbdLabel");
    if (commandPaletteHiddenToggle) {
      commandPaletteHiddenToggle.addEventListener("click", () => {
        paletteIncludeHidden = !paletteIncludeHidden;
        updatePaletteHiddenToggleUI();
        paletteSelectedIndex = 0;
        renderCommandPaletteResults(commandPaletteInput?.value || "", callbacks);
        commandPaletteInput?.focus();
      });
    }
    if (cmdPaletteKbdLabel) {
      const isMac = typeof navigator !== "undefined" && /Mac|iPod|iPhone|iPad/.test(navigator.platform || navigator.userAgent);
      cmdPaletteKbdLabel.textContent = isMac ? "\u2318K" : "Ctrl+K";
    }
    if (cmdPaletteTrigger2) {
      cmdPaletteTrigger2.addEventListener("click", () => {
        openCommandPalette(callbacks);
      });
    }
    if (commandPaletteBackdrop) {
      commandPaletteBackdrop.addEventListener("click", (e) => {
        if (e.target === commandPaletteBackdrop) {
          closeCommandPalette();
        }
      });
    }
    if (commandPaletteEscBadge) {
      commandPaletteEscBadge.addEventListener("click", () => {
        closeCommandPalette();
      });
    }
    if (commandPaletteInput) {
      commandPaletteInput.addEventListener("input", () => {
        const q = commandPaletteInput.value;
        if (commandPaletteClearBtn) {
          commandPaletteClearBtn.style.display = q ? "inline-flex" : "none";
        }
        paletteSelectedIndex = 0;
        renderCommandPaletteResults(q, callbacks);
      });
      commandPaletteInput.addEventListener("keydown", (e) => {
        if (e.key === "ArrowDown") {
          e.preventDefault();
          if (paletteFlatItems.length > 0) {
            paletteSelectedIndex = (paletteSelectedIndex + 1) % paletteFlatItems.length;
            updatePaletteSelection();
          }
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          if (paletteFlatItems.length > 0) {
            paletteSelectedIndex = (paletteSelectedIndex - 1 + paletteFlatItems.length) % paletteFlatItems.length;
            updatePaletteSelection();
          }
        } else if (e.key === "Enter") {
          e.preventDefault();
          const selected = paletteFlatItems[paletteSelectedIndex];
          if (selected) {
            closeCommandPalette();
            selected.run();
          }
        } else if (e.key === "Escape") {
          e.preventDefault();
          closeCommandPalette();
        }
      });
    }
    if (commandPaletteClearBtn && commandPaletteInput) {
      commandPaletteClearBtn.addEventListener("click", () => {
        commandPaletteInput.value = "";
        commandPaletteClearBtn.style.display = "none";
        paletteSelectedIndex = 0;
        renderCommandPaletteResults("", callbacks);
        commandPaletteInput.focus();
      });
    }
    window.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        const target = e.target;
        if (target && (target.tagName === "INPUT" || target.tagName === "TEXTAREA") && target !== commandPaletteInput) {
          return;
        }
        e.preventDefault();
        toggleCommandPalette(callbacks);
        return;
      }
      if (isCommandPaletteOpen && e.key === "Escape") {
        e.preventDefault();
        closeCommandPalette();
        return;
      }
      if (e.key === "/" && !isCommandPaletteOpen) {
        const tag = document.activeElement ? document.activeElement.tagName : "";
        if (tag !== "INPUT" && tag !== "TEXTAREA" && tag !== "SELECT") {
          e.preventDefault();
          openCommandPalette(callbacks);
          return;
        }
      }
    });
  }

  // src/modules/io/export.ts
  var IDB_KEY_EXPORTS = "exports_dir_handle";
  async function getStoredExportsDirHandle() {
    return await idbGetHandle(IDB_KEY_EXPORTS);
  }
  async function saveExportsDirHandle(handle) {
    return await idbSaveHandle(IDB_KEY_EXPORTS, handle);
  }
  function getBackupTimestampString(d = /* @__PURE__ */ new Date()) {
    const pad = (n) => String(n).padStart(2, "0");
    const year = d.getFullYear();
    const month = pad(d.getMonth() + 1);
    const day = pad(d.getDate());
    const hours = pad(d.getHours());
    const mins = pad(d.getMinutes());
    const secs = pad(d.getSeconds());
    return `${year}-${month}-${day}_${hours}-${mins}-${secs}`;
  }
  function getExportJson() {
    const rawList = getLatestStoredEntries();
    if (rawList.length === 0 && state.folders.length === 0) {
      showToast("Nothing to export.");
      return null;
    }
    const cleanList = rawList.map((e) => {
      const copy = { ...e };
      const folderIds = getEntryFolderIds(copy);
      copy.folderIds = folderIds;
      copy.folderId = folderIds[0] || null;
      copy.hiddenFromMain = folderIds.length > 0 && Boolean(copy.hiddenFromMain);
      if (copy.iconUrl || copy.icon) {
        copy.iconUrl = copy.iconUrl || copy.icon;
        if (copy.icon && (copy.icon === copy.iconUrl || !copy.customIcon)) {
          delete copy.icon;
        }
      }
      return copy;
    });
    const timestamp = getBackupTimestampString();
    const exportObject = {
      version: 2,
      folders: state.folders,
      entries: cleanList
    };
    return {
      json: JSON.stringify(exportObject, null, 2),
      baseName: `app-directory-backup-${timestamp}`,
      filename: `app-directory-backup-${timestamp}.json`
    };
  }
  async function getUniqueFileHandleInDir(dirHandle, baseName, ext = ".json") {
    let candidateName = `${baseName}${ext}`;
    let counter = 1;
    while (true) {
      try {
        await dirHandle.getFileHandle(candidateName, { create: false });
        candidateName = `${baseName} (${counter})${ext}`;
        counter++;
      } catch {
        return await dirHandle.getFileHandle(candidateName, { create: true });
      }
    }
  }
  async function exportToFolderDirect(changeFolder = false) {
    const data = getExportJson();
    if (!data) return;
    if ("showDirectoryPicker" in window) {
      try {
        let dirHandle = changeFolder ? null : await getStoredExportsDirHandle();
        if (dirHandle) {
          let perm = await dirHandle.queryPermission({ mode: "readwrite" });
          if (perm !== "granted") {
            perm = await dirHandle.requestPermission({ mode: "readwrite" });
          }
          if (perm !== "granted") {
            dirHandle = null;
          }
        }
        if (!dirHandle) {
          showToast('Select your "exports" folder to save directly.');
          dirHandle = await window.showDirectoryPicker({
            id: "app-directory-exports",
            mode: "readwrite"
          });
          if (dirHandle) {
            await saveExportsDirHandle(dirHandle);
          }
        }
        if (dirHandle) {
          const fileHandle = await getUniqueFileHandleInDir(dirHandle, data.baseName, ".json");
          const writable = await fileHandle.createWritable();
          await writable.write(data.json);
          await writable.close();
          showToast(`Saved directly to ${dirHandle.name}/${fileHandle.name}!`);
          return;
        }
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }
    exportSaveAs();
  }
  function exportQuickDownload() {
    const data = getExportJson();
    if (!data) return;
    const blob = new Blob([data.json], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = data.filename;
    a.click();
    URL.revokeObjectURL(url);
    showToast("Exported backup to Downloads!");
  }
  async function exportSaveAs() {
    const data = getExportJson();
    if (!data) return;
    if ("showSaveFilePicker" in window) {
      try {
        const handle = await window.showSaveFilePicker({
          suggestedName: data.filename,
          types: [
            {
              description: "JSON Backup File",
              accept: { "application/json": [".json"] }
            }
          ]
        });
        const writable = await handle.createWritable();
        await writable.write(data.json);
        await writable.close();
        showToast("Saved backup successfully!");
        return;
      } catch (err) {
        if (err.name === "AbortError") return;
      }
    }
    exportQuickDownload();
  }
  async function exportToClipboard() {
    const data = getExportJson();
    if (!data) return;
    try {
      await navigator.clipboard.writeText(data.json);
      showToast("Directory JSON copied to clipboard!");
    } catch {
      showToast("Failed to copy to clipboard.");
    }
  }
  function exportData() {
    exportToFolderDirect(false);
  }

  // src/modules/extension/sync.ts
  var isExtensionSyncInitialized = false;
  var currentOnDataChanged = null;
  var recentlyProcessedBookmarks = /* @__PURE__ */ new Map();
  var MAX_EXTENSION_CACHED_DATA_URI_LENGTH = 8192;
  function sanitizeIconUrlForExtensionCache(iconUrl, entryUrl2) {
    if (!iconUrl) return null;
    if (iconUrl.startsWith("data:") && iconUrl.length > MAX_EXTENSION_CACHED_DATA_URI_LENGTH) {
      try {
        const origin = new URL(entryUrl2).origin;
        return `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(origin)}&size=64`;
      } catch {
        return null;
      }
    }
    return iconUrl;
  }
  function isDuplicateBookmark(key) {
    const now = Date.now();
    const lastTime = recentlyProcessedBookmarks.get(key);
    if (lastTime && now - lastTime < 1500) {
      return true;
    }
    recentlyProcessedBookmarks.set(key, now);
    if (recentlyProcessedBookmarks.size > 100) {
      for (const [k, time] of recentlyProcessedBookmarks) {
        if (now - time > 5e3) {
          recentlyProcessedBookmarks.delete(k);
        }
      }
    }
    return false;
  }
  function initExtensionSync(onDataChanged) {
    currentOnDataChanged = onDataChanged;
    if (isExtensionSyncInitialized) {
      return;
    }
    isExtensionSyncInitialized = true;
    const broadcastState = () => {
      if (typeof window === "undefined") return;
      try {
        postSameWindowMessage({
          type: "APP_DIRECTORY_SYNC_RESPONSE",
          folders: (state.folders || []).map((f) => ({
            id: f.id,
            name: f.name,
            icon: f.icon || "\u{1F4C1}",
            color: f.color || "#0a84ff"
          })),
          categories: getAllCategories(),
          entries: (state.entries || []).map((e) => {
            const folderIds = getEntryFolderIds(e);
            return {
              id: e.id,
              name: e.name,
              url: e.url,
              icon: e.icon || null,
              iconUrl: sanitizeIconUrlForExtensionCache(e.iconUrl, e.url),
              categories: e.categories || [],
              folderIds,
              folderId: folderIds[0] || null,
              hiddenFromMain: Boolean(e.hiddenFromMain),
              dateAdded: e.dateAdded,
              description: e.description || "",
              visitCount: typeof e.visitCount === "number" && Number.isFinite(e.visitCount) ? Math.max(0, Math.floor(e.visitCount)) : 0,
              isFavorite: !!e.isFavorite
            };
          })
        });
      } catch (_) {
      }
    };
    const handleSyncPayload = async (data) => {
      if (!data || typeof data !== "object") return;
      const { type, entry, entries } = data;
      if (type === "APP_DIRECTORY_PING" || type === "APP_DIRECTORY_GET_STATE") {
        broadcastState();
      } else if (type === "APP_DIRECTORY_EXTENSION_SETTINGS" && data.settings) {
        syncSettingsFromExtension(data.settings);
      } else if (type === "APP_DIRECTORY_NEW_BOOKMARK" && entry) {
        const safeUrl = sanitizeHttpUrl(entry.url);
        if (!safeUrl) return;
        const migrated = migrateEntry({ ...entry, url: safeUrl });
        if (!migrated) return;
        const dedupeKey = migrated.id || migrated.url;
        if (dedupeKey && isDuplicateBookmark(dedupeKey)) {
          postSameWindowMessage({
            type: "APP_DIRECTORY_SAVE_SUCCESS",
            id: migrated.id
          });
          return;
        }
        const existingIdx = state.entries.findIndex((e) => e.id === migrated.id || e.url === migrated.url);
        if (existingIdx !== -1) {
          state.entries[existingIdx] = migrated;
        } else {
          state.entries.unshift(migrated);
        }
        await saveEntries(state.entries);
        if (currentOnDataChanged) {
          currentOnDataChanged();
        }
        showToast(`Added "${migrated.name}" from extension!`);
        postSameWindowMessage({
          type: "APP_DIRECTORY_SAVE_SUCCESS",
          id: migrated.id
        });
      } else if (type === "APP_DIRECTORY_INGEST_PENDING" && Array.isArray(entries) && entries.length > 0) {
        let addedCount = 0;
        let updatedCount = 0;
        let lastAddedName = "";
        let lastUpdatedName = "";
        for (const raw of entries) {
          if (!raw || typeof raw !== "object") continue;
          const op = raw.__pendingOp === "update" ? "update" : "create";
          const cleanRaw = { ...raw };
          delete cleanRaw.__pendingOp;
          if (op === "update") {
            if (!cleanRaw.id || !cleanRaw.url) continue;
            const nextUrl = sanitizeHttpUrl(String(cleanRaw.url).trim());
            if (!nextUrl) continue;
            const dedupeKey2 = `update:${cleanRaw.id}:${cleanRaw.dateModified || nextUrl}`;
            if (isDuplicateBookmark(dedupeKey2)) {
              continue;
            }
            const match = state.entries.find((e) => e.id === cleanRaw.id);
            if (match) {
              match.url = nextUrl;
              if (typeof cleanRaw.name === "string" && cleanRaw.name.trim()) {
                match.name = cleanRaw.name.trim();
              }
              if (typeof cleanRaw.description === "string") {
                match.description = cleanRaw.description;
              }
              if ("iconUrl" in cleanRaw && cleanRaw.iconUrl) {
                match.iconUrl = cleanRaw.iconUrl;
                delete match.icon;
                match.customIcon = false;
              }
              match.dateModified = cleanRaw.dateModified || (/* @__PURE__ */ new Date()).toISOString();
              delete match.health;
              updatedCount++;
              lastUpdatedName = match.name;
            }
            continue;
          }
          const safeUrl = sanitizeHttpUrl(cleanRaw.url);
          if (!safeUrl) continue;
          const item = migrateEntry({ ...cleanRaw, url: safeUrl });
          if (!item) continue;
          const dedupeKey = item.id || item.url;
          if (dedupeKey && isDuplicateBookmark(`create:${dedupeKey}`)) {
            continue;
          }
          const exists = state.entries.some((e) => e.id === item.id || e.url === item.url);
          if (!exists) {
            state.entries.unshift(item);
            addedCount++;
            lastAddedName = item.name;
          }
        }
        if (addedCount > 0 || updatedCount > 0) {
          await saveEntries(state.entries);
          if (currentOnDataChanged) {
            currentOnDataChanged();
          }
          if (addedCount > 0 && updatedCount > 0) {
            showToast(`Synced ${addedCount} new & ${updatedCount} updated bookmark${updatedCount !== 1 ? "s" : ""} from extension!`);
          } else if (updatedCount === 1 && lastUpdatedName) {
            showToast(`Updated "${lastUpdatedName}" link from extension!`);
          } else if (updatedCount > 1) {
            showToast(`Updated ${updatedCount} bookmarks from extension!`);
          } else if (addedCount === 1 && lastAddedName) {
            showToast(`Added "${lastAddedName}" from extension!`);
          } else {
            showToast(`Imported ${addedCount} bookmarks from extension!`);
          }
        }
        postSameWindowMessage({
          type: "APP_DIRECTORY_INGEST_SUCCESS",
          entryIds: entries.map((e) => e.id).filter(Boolean)
        });
      } else if (type === "APP_DIRECTORY_RECORD_VISIT" && (data.id || data.url)) {
        const match = state.entries.find((e) => data.id && e.id === data.id || data.url && e.url === data.url);
        if (match) {
          const currentVisits = typeof match.visitCount === "number" && Number.isFinite(match.visitCount) ? Math.max(0, Math.floor(match.visitCount)) : 0;
          match.visitCount = currentVisits + 1;
          match.lastVisited = (/* @__PURE__ */ new Date()).toISOString();
          await saveEntries(state.entries);
          if (currentOnDataChanged) {
            currentOnDataChanged();
          }
        }
      }
    };
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("message", (event) => {
        if (event.source !== window) return;
        if (window.location.protocol === "file:") return;
        if (!window.location.origin || window.location.origin === "null") return;
        if (event.origin !== window.location.origin) return;
        void handleSyncPayload(event.data);
      });
      if (window.location.protocol === "file:") {
        window.addEventListener("app-directory-bridge-message", (event) => {
          void handleSyncPayload(event.detail);
        });
      }
    }
    setTimeout(broadcastState, 200);
    if (typeof document !== "undefined" && typeof document.addEventListener === "function") {
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible") {
          broadcastState();
        }
      });
    }
    if (typeof window !== "undefined" && typeof window.addEventListener === "function") {
      window.addEventListener("focus", () => {
        broadcastState();
      });
    }
  }

  // src/modules/io/browser-importer.ts
  function decodeHtmlEntities(str) {
    if (!str || typeof str !== "string") return "";
    return str.replace(/&amp;/g, "&").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&#x27;/g, "'").replace(/&#([0-9]+);/g, (_, code) => String.fromCharCode(parseInt(code, 10))).replace(/&#x([0-9a-fA-F]+);/g, (_, hex) => String.fromCharCode(parseInt(hex, 16)));
  }
  function normalizeUrlForDuplicateCheck(rawUrl) {
    if (!rawUrl || typeof rawUrl !== "string") return "";
    const clean = ensureProtocol(rawUrl.trim());
    try {
      const parsed = new URL(clean);
      let path = parsed.pathname;
      if (path.length > 1 && path.endsWith("/")) {
        path = path.slice(0, -1);
      }
      return `${parsed.protocol}//${parsed.host.toLowerCase()}${path}${parsed.search}${parsed.hash}`;
    } catch {
      return clean.toLowerCase().replace(/\/+$/, "");
    }
  }
  function parseNetscapeBookmarks(htmlContent, existingFolders = []) {
    const importedEntries = [];
    const newFolders = [];
    const folderStack = [];
    let pendingFolderName = null;
    const systemFolders = /* @__PURE__ */ new Set([
      "bookmarks bar",
      "bookmarksbar",
      "bookmarks toolbar",
      "bookmarkstoolbar",
      "bookmarks menu",
      "bookmarksmenu",
      "favorites bar",
      "favoritesbar",
      "other bookmarks",
      "otherbookmarks",
      "other favorites",
      "otherfavorites",
      "mobile bookmarks",
      "mobilebookmarks",
      "imported",
      "bookmarks"
    ]);
    const tagRegex = /<(\/?(?:H3|A|DL|DD))([^>]*)>([^<]*)/gi;
    let match;
    let lastEntry = null;
    while ((match = tagRegex.exec(htmlContent)) !== null) {
      const rawTag = match[1].toUpperCase();
      const attrs = match[2];
      const text = decodeHtmlEntities(match[3].trim());
      if (rawTag === "H3") {
        pendingFolderName = text || "Untitled Folder";
        if (pendingFolderName && !systemFolders.has(pendingFolderName.toLowerCase())) {
          const existsInApp = existingFolders.some((f) => f.name.toLowerCase() === pendingFolderName.toLowerCase());
          const existsInNew = newFolders.some((f) => f.name.toLowerCase() === pendingFolderName.toLowerCase());
          if (!existsInApp && !existsInNew) {
            newFolders.push({
              id: generateId(),
              name: pendingFolderName,
              icon: "\u{1F4C1}",
              color: "#0a84ff",
              dateAdded: (/* @__PURE__ */ new Date()).toISOString()
            });
          }
        }
        lastEntry = null;
      } else if (rawTag === "DL") {
        if (pendingFolderName) {
          folderStack.push(pendingFolderName);
          pendingFolderName = null;
        } else {
          folderStack.push(null);
        }
        lastEntry = null;
      } else if (rawTag === "/DL") {
        if (folderStack.length > 0) {
          folderStack.pop();
        }
        lastEntry = null;
      } else if (rawTag === "A") {
        const hrefMatch = attrs.match(/HREF=["']([^"']+)["']/i);
        if (!hrefMatch) continue;
        const rawUrl = decodeHtmlEntities(hrefMatch[1].trim());
        if (!rawUrl || rawUrl.toLowerCase().startsWith("javascript:") || rawUrl.toLowerCase().startsWith("place:")) continue;
        const title = text || rawUrl;
        const iconMatch = attrs.match(/ICON(?:_URI)?=["']([^"']+)["']/i);
        let iconUrl = null;
        if (iconMatch) {
          iconUrl = iconMatch[1].trim();
        }
        const dateMatch = attrs.match(/ADD_DATE=["']([0-9]+)["']/i);
        let dateAdded = (/* @__PURE__ */ new Date()).toISOString();
        if (dateMatch) {
          const sec = parseInt(dateMatch[1], 10);
          if (!isNaN(sec) && sec > 0) {
            dateAdded = new Date(sec * 1e3).toISOString();
          }
        }
        const activeFolderNames = folderStack.filter((f) => !!f && !systemFolders.has(f.toLowerCase()));
        const categories = [...activeFolderNames];
        const tagsMatch = attrs.match(/TAGS=["']([^"']+)["']/i);
        if (tagsMatch) {
          const ffTags = decodeHtmlEntities(tagsMatch[1]).split(",").map((t) => t.trim()).filter(Boolean);
          ffTags.forEach((tag) => {
            if (!categories.some((c) => c.toLowerCase() === tag.toLowerCase())) {
              categories.push(tag);
            }
          });
        }
        const immediateFolderName = [...activeFolderNames].reverse()[0] || null;
        let matchedFolderId = null;
        if (immediateFolderName) {
          const inApp = existingFolders.find((f) => f.name.toLowerCase() === immediateFolderName.toLowerCase());
          if (inApp) {
            matchedFolderId = inApp.id;
          } else {
            const inNew = newFolders.find((f) => f.name.toLowerCase() === immediateFolderName.toLowerCase());
            if (inNew) matchedFolderId = inNew.id;
          }
        }
        const folderIds = matchedFolderId ? [matchedFolderId] : [];
        const resolvedIcon = iconUrl || getFaviconUrl(rawUrl);
        const entry = {
          id: generateId(),
          name: title,
          url: ensureProtocol(rawUrl),
          description: "",
          icon: resolvedIcon,
          iconUrl: resolvedIcon,
          folderIds,
          folderId: matchedFolderId,
          hiddenFromMain: false,
          categories,
          dateAdded,
          visitCount: 0,
          lastVisited: null,
          isFavorite: false
        };
        importedEntries.push(entry);
        lastEntry = entry;
      } else if (rawTag === "DD" && lastEntry) {
        lastEntry.description = text;
      }
    }
    return { importedEntries, newFolders };
  }

  // src/modules/io/import.ts
  function importData(file, onImportSuccess) {
    const reader = new FileReader();
    reader.onerror = (err) => {
      console.error("[Import] FileReader error:", err);
      showToast("Error: Failed to read file from disk.");
    };
    reader.onload = (e) => {
      const content = e.target?.result;
      if (!content) return;
      const trimmed = content.trim();
      const isExplicitJson = file.name && file.name.toLowerCase().endsWith(".json");
      const looksLikeJson = trimmed.startsWith("{") || trimmed.startsWith("[");
      const isExplicitHtml = file.name && (file.name.toLowerCase().endsWith(".html") || file.name.toLowerCase().endsWith(".htm"));
      const looksLikeHtml = /<!doctype\s+netscape|<title>bookmarks|<h1[^>]*>bookmarks|<dl/i.test(content);
      const isHtml = isExplicitHtml || !isExplicitJson && !looksLikeJson && looksLikeHtml;
      if (isHtml) {
        try {
          const { importedEntries, newFolders } = parseNetscapeBookmarks(content, state.folders);
          if (importedEntries.length === 0 && newFolders.length === 0) {
            showToast("No valid bookmarks found in browser export.");
            return;
          }
          let addedFoldersCount = 0;
          if (newFolders.length > 0) {
            newFolders.forEach((nf) => {
              if (!state.folders.some((existing) => existing.name.toLowerCase() === nf.name.toLowerCase())) {
                state.folders.push(nf);
                addedFoldersCount++;
              }
            });
            if (addedFoldersCount > 0) {
              saveFolders(state.folders, false);
            }
          }
          const diskList = getLatestStoredEntries();
          const existingNormalizedUrls = new Set(diskList.map((item) => normalizeUrlForDuplicateCheck(item.url)));
          let importedCount = 0;
          importedEntries.forEach((item) => {
            const norm = normalizeUrlForDuplicateCheck(item.url);
            if (!existingNormalizedUrls.has(norm)) {
              diskList.push(item);
              existingNormalizedUrls.add(norm);
              importedCount++;
            }
          });
          saveEntries(diskList);
          if (onImportSuccess) onImportSuccess();
          const skippedCount = importedEntries.length - importedCount;
          const folderPart = addedFoldersCount > 0 ? ` and ${addedFoldersCount} collection${addedFoldersCount !== 1 ? "s" : ""}` : "";
          showToast(
            `Imported ${importedCount} site${importedCount !== 1 ? "s" : ""}${folderPart} from browser bookmarks (${skippedCount} duplicate${skippedCount !== 1 ? "s" : ""} skipped).`
          );
        } catch (err) {
          console.error("[Import] HTML Parse Error:", err);
          showToast(`Error: ${err?.message || "Failed to parse browser bookmarks file."}`);
        }
        return;
      }
      try {
        const parsed = JSON.parse(content);
        let importedEntries = [];
        let importedFolders = [];
        if (Array.isArray(parsed)) {
          importedEntries = parsed;
        } else if (parsed && typeof parsed === "object") {
          importedEntries = Array.isArray(parsed.entries) ? parsed.entries : [];
          importedFolders = Array.isArray(parsed.folders) ? parsed.folders : [];
        } else {
          throw new Error("Invalid format: File does not contain bookmark entries or folders.");
        }
        const valid = importedEntries.filter((item) => item && item.name && item.url);
        if (valid.length === 0 && importedFolders.length === 0) {
          showToast("No valid entries or folders found in file.");
          return;
        }
        if (importedFolders.length > 0) {
          importedFolders.forEach((f) => {
            if (f && f.id && f.name) {
              if (!state.folders.some((existing) => existing.id === f.id)) {
                state.folders.push(f);
              }
            }
          });
          saveFolders(state.folders, false);
        }
        const diskList = getLatestStoredEntries();
        const existingNormalizedUrls = new Set(diskList.map((item) => normalizeUrlForDuplicateCheck(item.url)));
        let imported = 0;
        valid.forEach((item) => {
          const norm = normalizeUrlForDuplicateCheck(item.url);
          if (!existingNormalizedUrls.has(norm)) {
            let cats = item.categories || [];
            if (!Array.isArray(cats) || cats.length === 0) {
              if (item.category && typeof item.category === "string") {
                cats = [item.category.trim()];
              } else {
                cats = [];
              }
            }
            const resolvedIcon = item.iconUrl || item.icon || getFaviconUrl(item.url);
            const folderIds = getEntryFolderIds(item);
            const hiddenFromMain = folderIds.length > 0 ? Boolean(item.hiddenFromMain) : false;
            diskList.push({
              id: item.id || generateId(),
              name: item.name,
              url: ensureProtocol(item.url),
              description: item.description || "",
              iconUrl: resolvedIcon,
              folderIds,
              folderId: folderIds[0] || null,
              hiddenFromMain,
              categories: cats,
              dateAdded: item.dateAdded || (/* @__PURE__ */ new Date()).toISOString(),
              dateModified: item.dateModified || item.dateAdded || (/* @__PURE__ */ new Date()).toISOString(),
              visitCount: item.visitCount || 0,
              lastVisited: item.lastVisited || null,
              isFavorite: item.isFavorite || false,
              health: item.health
            });
            existingNormalizedUrls.add(norm);
            imported++;
          }
        });
        saveEntries(diskList);
        if (onImportSuccess) onImportSuccess();
        showToast(
          `Imported ${imported} new site${imported !== 1 ? "s" : ""} (${valid.length - imported} duplicate${valid.length - imported !== 1 ? "s" : ""} skipped).`
        );
      } catch (err) {
        console.error("[Import] Error parsing or saving backup file:", err);
        if (err && (err.name === "QuotaExceededError" || typeof err.message === "string" && err.message.toLowerCase().includes("quota"))) {
          showToast("Error: Browser storage limit reached. Backup is too large.");
        } else {
          showToast(`Error: ${err?.message || "Invalid JSON or bookmarks file."}`);
        }
      }
    };
    reader.readAsText(file);
  }

  // src/modules/security/passcode.ts
  var SECURITY_STORAGE_KEY = "appDirectory_security";
  var SESSION_UNLOCKED_KEY = "appDirectory_session_unlocked";
  var REMEMBER_TOKEN_KEY = "appDirectory_remember_token";
  function bufToHex(buf) {
    return Array.from(new Uint8Array(buf)).map((b) => b.toString(16).padStart(2, "0")).join("");
  }
  function generateRandomHex(bytes = 16) {
    const arr = new Uint8Array(bytes);
    if (typeof window !== "undefined" && window.crypto) {
      window.crypto.getRandomValues(arr);
    } else {
      for (let i = 0; i < bytes; i++) arr[i] = Math.floor(Math.random() * 256);
    }
    return bufToHex(arr.buffer);
  }
  async function hashPasscode(passcode, salt) {
    const enc = new TextEncoder();
    const data = enc.encode(passcode + ":" + salt);
    if (typeof crypto !== "undefined" && crypto.subtle) {
      const hashBuf = await crypto.subtle.digest("SHA-256", data);
      return bufToHex(hashBuf);
    }
    let hash = 0;
    const str = passcode + ":" + salt;
    for (let i = 0; i < str.length; i++) {
      hash = (hash << 5) - hash + str.charCodeAt(i);
      hash |= 0;
    }
    return Math.abs(hash).toString(16).padStart(32, "0");
  }
  function getSecurityConfig() {
    try {
      const raw = localStorage.getItem(SECURITY_STORAGE_KEY);
      if (!raw) return null;
      return JSON.parse(raw);
    } catch (_) {
      return null;
    }
  }
  function isPasscodeEnabled() {
    const cfg = getSecurityConfig();
    return !!(cfg && cfg.enabled && cfg.hash && cfg.salt);
  }
  function isAppUnlocked() {
    if (!isPasscodeEnabled()) return true;
    try {
      if (sessionStorage.getItem(SESSION_UNLOCKED_KEY) === "true") {
        return true;
      }
    } catch (_) {
    }
    try {
      const cfg = getSecurityConfig();
      const token = localStorage.getItem(REMEMBER_TOKEN_KEY);
      if (cfg && cfg.rememberToken && token && cfg.rememberToken === token) {
        return true;
      }
    } catch (_) {
    }
    return false;
  }
  async function setupPasscode(passcode, rememberDevice = true) {
    const salt = generateRandomHex(16);
    const hash = await hashPasscode(passcode, salt);
    const rememberToken = rememberDevice ? generateRandomHex(24) : void 0;
    const cfg = {
      enabled: true,
      salt,
      hash,
      rememberToken
    };
    localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(cfg));
    sessionStorage.setItem(SESSION_UNLOCKED_KEY, "true");
    if (rememberToken) {
      localStorage.setItem(REMEMBER_TOKEN_KEY, rememberToken);
    } else {
      localStorage.removeItem(REMEMBER_TOKEN_KEY);
    }
  }
  async function verifyPasscode(passcode) {
    const cfg = getSecurityConfig();
    if (!cfg || !cfg.enabled) return true;
    const testHash = await hashPasscode(passcode, cfg.salt);
    return testHash === cfg.hash;
  }
  async function unlockWithPasscode(passcode, rememberDevice = false) {
    const isValid = await verifyPasscode(passcode);
    if (!isValid) return false;
    const cfg = getSecurityConfig();
    if (cfg) {
      sessionStorage.setItem(SESSION_UNLOCKED_KEY, "true");
      if (rememberDevice) {
        const token = cfg.rememberToken || generateRandomHex(24);
        cfg.rememberToken = token;
        localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(cfg));
        localStorage.setItem(REMEMBER_TOKEN_KEY, token);
      }
    }
    return true;
  }
  function lockApp() {
    try {
      sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
      localStorage.removeItem(REMEMBER_TOKEN_KEY);
    } catch (_) {
    }
  }
  function disablePasscode() {
    try {
      localStorage.removeItem(SECURITY_STORAGE_KEY);
      localStorage.removeItem(REMEMBER_TOKEN_KEY);
      sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
    } catch (_) {
    }
  }
  var unlockedCallback = null;
  var lockedCallback = null;
  function showLockScreen() {
    const overlay = document.getElementById("appLockOverlay");
    const input = document.getElementById("lockPasscodeInput");
    const errorMsg = document.getElementById("lockErrorMsg");
    if (overlay) {
      overlay.style.display = "flex";
      document.body.classList.add("app-is-locked");
    }
    if (errorMsg) {
      errorMsg.style.display = "none";
      errorMsg.textContent = "";
    }
    if (input) {
      input.value = "";
      setTimeout(() => input.focus(), 100);
    }
    if (lockedCallback) {
      lockedCallback();
    }
  }
  function hideLockScreen() {
    const overlay = document.getElementById("appLockOverlay");
    if (overlay) {
      overlay.style.display = "none";
      document.body.classList.remove("app-is-locked");
    }
    if (unlockedCallback) {
      unlockedCallback();
    }
  }
  function openSecurityModal() {
    const modal = document.getElementById("securityModalBackdrop");
    const statusBox = document.getElementById("securityCurrentStatus");
    const currentGroup = document.getElementById("currentPasscodeGroup");
    const currentInput = document.getElementById("currentPasscodeInput");
    const newInput = document.getElementById("newPasscodeInput");
    const confirmInput = document.getElementById("confirmPasscodeInput");
    const disableBtn = document.getElementById("disablePasscodeBtn");
    const errorEl = document.getElementById("securityModalError");
    if (!modal) return;
    const enabled = isPasscodeEnabled();
    if (statusBox) {
      if (enabled) {
        statusBox.innerHTML = '<span class="status-badge active">\u{1F512} Master Passcode Active</span><p class="status-desc">Your app is protected. You can change or remove your passcode below.</p>';
      } else {
        statusBox.innerHTML = '<span class="status-badge inactive">\u{1F513} No Passcode Configured</span><p class="status-desc">Anyone who accesses this URL can view your bookmarks. Set a master passcode to restrict access.</p>';
      }
    }
    if (currentGroup) {
      currentGroup.style.display = enabled ? "flex" : "none";
    }
    if (disableBtn) {
      disableBtn.style.display = enabled ? "inline-block" : "none";
    }
    if (currentInput) currentInput.value = "";
    if (newInput) newInput.value = "";
    if (confirmInput) confirmInput.value = "";
    if (errorEl) {
      errorEl.style.display = "none";
      errorEl.textContent = "";
    }
    modal.classList.add("active");
    document.body.style.overflow = "hidden";
    if (enabled && currentInput) {
      setTimeout(() => currentInput.focus(), 100);
    } else if (newInput) {
      setTimeout(() => newInput.focus(), 100);
    }
  }
  function closeSecurityModal() {
    const modal = document.getElementById("securityModalBackdrop");
    if (modal) {
      modal.classList.remove("active");
      document.body.style.overflow = "";
    }
  }
  async function syncServerSecurityConfig() {
    if (typeof window === "undefined") return;
    if (window.location.protocol === "file:") return;
    try {
      const res = await fetch("./security-config.json?v=" + Date.now());
      if (res.ok) {
        const serverCfg = await res.json();
        if (serverCfg && serverCfg.enabled && serverCfg.salt && serverCfg.hash) {
          const localCfg = getSecurityConfig();
          if (!localCfg || localCfg.hash !== serverCfg.hash || localCfg.salt !== serverCfg.salt || !localCfg.enabled) {
            const updated = {
              enabled: true,
              salt: serverCfg.salt,
              hash: serverCfg.hash,
              rememberToken: localCfg && localCfg.hash === serverCfg.hash ? localCfg.rememberToken : void 0
            };
            localStorage.setItem(SECURITY_STORAGE_KEY, JSON.stringify(updated));
            if (!updated.rememberToken) {
              localStorage.removeItem(REMEMBER_TOKEN_KEY);
              sessionStorage.removeItem(SESSION_UNLOCKED_KEY);
            }
          }
        }
      }
    } catch (_) {
    }
  }
  async function initPasscodeProtection(options) {
    unlockedCallback = options.onUnlocked;
    lockedCallback = options.onLocked;
    await syncServerSecurityConfig();
    const securityBtn = document.getElementById("securityLockBtn");
    if (securityBtn) {
      securityBtn.addEventListener("click", () => {
        if (isPasscodeEnabled()) {
          openSecurityModal();
        } else {
          openSecurityModal();
        }
      });
    }
    const form = document.getElementById("lockPasscodeForm");
    const passInput = document.getElementById("lockPasscodeInput");
    const rememberCheckbox = document.getElementById("lockRememberDeviceCheckbox");
    const errorMsg = document.getElementById("lockErrorMsg");
    const toggleVisibilityBtn = document.getElementById("lockToggleVisibilityBtn");
    if (toggleVisibilityBtn && passInput) {
      toggleVisibilityBtn.addEventListener("click", () => {
        const isPassword = passInput.type === "password";
        passInput.type = isPassword ? "text" : "password";
        toggleVisibilityBtn.textContent = isPassword ? "\u{1F648}" : "\u{1F441}\uFE0F";
      });
    }
    if (form && passInput) {
      form.addEventListener("submit", async (e) => {
        e.preventDefault();
        const val = passInput.value.trim();
        if (!val) return;
        const remember = rememberCheckbox ? rememberCheckbox.checked : true;
        const success = await unlockWithPasscode(val, remember);
        if (success) {
          hideLockScreen();
          showToast("App Directory unlocked");
        } else {
          if (errorMsg) {
            errorMsg.textContent = "Incorrect passcode. Please try again.";
            errorMsg.style.display = "block";
          }
          const card = document.querySelector(".lock-card");
          if (card) {
            card.classList.remove("shake");
            void card.offsetWidth;
            card.classList.add("shake");
          }
          passInput.select();
        }
      });
    }
    const modalCloseBtn = document.getElementById("securityModalCloseBtn");
    const modalCancelBtn = document.getElementById("securityModalCancelBtn");
    const saveBtn = document.getElementById("savePasscodeBtn");
    const disableBtn = document.getElementById("disablePasscodeBtn");
    const modalBackdrop2 = document.getElementById("securityModalBackdrop");
    const modalLockNowBtn = document.getElementById("modalLockNowBtn");
    if (modalLockNowBtn) {
      modalLockNowBtn.addEventListener("click", () => {
        closeSecurityModal();
        lockApp();
        showLockScreen();
        showToast("App Directory locked");
      });
    }
    if (modalCloseBtn) modalCloseBtn.addEventListener("click", closeSecurityModal);
    if (modalCancelBtn) modalCancelBtn.addEventListener("click", closeSecurityModal);
    if (modalBackdrop2) {
      modalBackdrop2.addEventListener("click", (e) => {
        if (e.target === modalBackdrop2) closeSecurityModal();
      });
    }
    if (saveBtn) {
      saveBtn.addEventListener("click", async () => {
        const currentInput = document.getElementById("currentPasscodeInput");
        const newInput = document.getElementById("newPasscodeInput");
        const confirmInput = document.getElementById("confirmPasscodeInput");
        const errorEl = document.getElementById("securityModalError");
        const showError = (msg) => {
          if (errorEl) {
            errorEl.textContent = msg;
            errorEl.style.display = "block";
          }
        };
        if (isPasscodeEnabled() && currentInput) {
          const isValid = await verifyPasscode(currentInput.value);
          if (!isValid) {
            showError("Current passcode is incorrect.");
            currentInput.focus();
            return;
          }
        }
        const newPass = newInput ? newInput.value : "";
        const confirmPass = confirmInput ? confirmInput.value : "";
        if (!newPass || newPass.length < 4) {
          showError("Passcode must be at least 4 characters.");
          if (newInput) newInput.focus();
          return;
        }
        if (newPass !== confirmPass) {
          showError("New passcodes do not match.");
          if (confirmInput) confirmInput.focus();
          return;
        }
        await setupPasscode(newPass, true);
        closeSecurityModal();
        showToast("Master Passcode successfully updated");
      });
    }
    if (disableBtn) {
      disableBtn.addEventListener("click", async () => {
        const currentInput = document.getElementById("currentPasscodeInput");
        const errorEl = document.getElementById("securityModalError");
        if (currentInput) {
          const isValid = await verifyPasscode(currentInput.value);
          if (!isValid) {
            if (errorEl) {
              errorEl.textContent = "Enter your current passcode to remove protection.";
              errorEl.style.display = "block";
            }
            currentInput.focus();
            return;
          }
        }
        if (confirm("Are you sure you want to disable passcode protection? Anyone with the link will be able to access the app.")) {
          disablePasscode();
          closeSecurityModal();
          showToast("Passcode protection removed");
        }
      });
    }
    if (isPasscodeEnabled() && !isAppUnlocked()) {
      showLockScreen();
    } else {
      hideLockScreen();
    }
  }

  // src/modules/sync/crypto.ts
  function bytesToBase64(bytes) {
    let binary = "";
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
      binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
  }
  function base64ToBytes(base64) {
    const binary = atob(base64);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i++) {
      bytes[i] = binary.charCodeAt(i);
    }
    return bytes;
  }
  function bytesToBase64Url(bytes) {
    return bytesToBase64(bytes).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
  }
  function base64UrlToBytes(base64url) {
    let str = base64url.replace(/-/g, "+").replace(/_/g, "/");
    while (str.length % 4) {
      str += "=";
    }
    return base64ToBytes(str);
  }
  async function generateSecretKey() {
    const rawKey = new Uint8Array(32);
    crypto.getRandomValues(rawKey);
    return bytesToBase64Url(rawKey);
  }
  function generateVaultId() {
    if (typeof crypto !== "undefined" && crypto.randomUUID) {
      return crypto.randomUUID().replace(/-/g, "");
    }
    const bytes = new Uint8Array(16);
    crypto.getRandomValues(bytes);
    return Array.from(bytes, (b) => b.toString(16).padStart(2, "0")).join("");
  }
  async function importAesKey(secretKeyBase64Url) {
    const rawBytes = base64UrlToBytes(secretKeyBase64Url);
    return await crypto.subtle.importKey(
      "raw",
      rawBytes,
      { name: "AES-GCM" },
      false,
      ["encrypt", "decrypt"]
    );
  }
  async function encryptPayload(payload, secretKeyBase64Url, deviceId) {
    const key = await importAesKey(secretKeyBase64Url);
    const iv = crypto.getRandomValues(new Uint8Array(12));
    const encoder = new TextEncoder();
    const plaintextBytes = encoder.encode(JSON.stringify(payload));
    const ciphertextBuffer = await crypto.subtle.encrypt(
      {
        name: "AES-GCM",
        iv,
        tagLength: 128
      },
      key,
      plaintextBytes
    );
    return {
      v: 1,
      iv: bytesToBase64(iv),
      ciphertext: bytesToBase64(new Uint8Array(ciphertextBuffer)),
      updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
      deviceId
    };
  }
  async function decryptPayload(envelope, secretKeyBase64Url) {
    if (envelope.v !== 1) {
      throw new Error(`Unsupported envelope version: ${envelope.v}`);
    }
    const key = await importAesKey(secretKeyBase64Url);
    const iv = base64ToBytes(envelope.iv);
    const ciphertextBytes = base64ToBytes(envelope.ciphertext);
    const decryptedBuffer = await crypto.subtle.decrypt(
      {
        name: "AES-GCM",
        iv,
        tagLength: 128
      },
      key,
      ciphertextBytes
    );
    const decoder = new TextDecoder();
    const jsonStr = decoder.decode(decryptedBuffer);
    return JSON.parse(jsonStr);
  }

  // src/modules/sync/merger.ts
  var TOMBSTONE_MAX_AGE_MS = 30 * 24 * 60 * 60 * 1e3;
  function pruneTombstones(tombstones) {
    const cutoff = Date.now() - TOMBSTONE_MAX_AGE_MS;
    return tombstones.filter((t) => {
      const time = new Date(t.deletedAt).getTime();
      return !isNaN(time) && time > cutoff;
    });
  }
  function mergeSyncPayload(localEntries, localFolders, localTombstones, remotePayload) {
    const tombstoneMap = /* @__PURE__ */ new Map();
    for (const t of [...localTombstones, ...remotePayload.tombstones || []]) {
      if (!t || !t.id) continue;
      const existing = tombstoneMap.get(t.id);
      if (!existing) {
        tombstoneMap.set(t.id, t);
      } else {
        const existingTime = new Date(existing.deletedAt).getTime();
        const newTime = new Date(t.deletedAt).getTime();
        if (newTime > existingTime) {
          tombstoneMap.set(t.id, t);
        }
      }
    }
    const mergedTombstones = pruneTombstones(Array.from(tombstoneMap.values()));
    const activeTombstoneLookup = /* @__PURE__ */ new Map();
    for (const t of mergedTombstones) {
      activeTombstoneLookup.set(t.id, new Date(t.deletedAt).getTime());
    }
    const entryMap = /* @__PURE__ */ new Map();
    const processEntry = (entry) => {
      if (!entry || !entry.id) return;
      const normalized = syncLegacyFolderFields(
        { ...entry },
        getEntryFolderIds(entry),
        Boolean(entry.hiddenFromMain)
      );
      const entryTime = new Date(normalized.dateModified || normalized.dateAdded || 0).getTime();
      const deletedTime = activeTombstoneLookup.get(normalized.id);
      if (deletedTime && deletedTime >= entryTime) {
        return;
      }
      if (!entryMap.has(normalized.id)) {
        entryMap.set(normalized.id, normalized);
      } else {
        const current = entryMap.get(normalized.id);
        const currentTime = new Date(current.dateModified || current.dateAdded || 0).getTime();
        if (entryTime >= currentTime) {
          entryMap.set(normalized.id, normalized);
        }
      }
    };
    for (const item of localEntries) processEntry(item);
    for (const item of remotePayload.entries || []) processEntry(item);
    const mergedEntries = Array.from(entryMap.values());
    const folderMap = /* @__PURE__ */ new Map();
    const processFolder = (folder) => {
      if (!folder || !folder.id) return;
      const deletedTime = activeTombstoneLookup.get(folder.id);
      if (deletedTime && !SPECIAL_FOLDER_IDS.has(folder.id)) {
        return;
      }
      if (!folderMap.has(folder.id)) {
        folderMap.set(folder.id, folder);
      } else {
        const current = folderMap.get(folder.id);
        folderMap.set(folder.id, {
          ...current,
          ...folder
        });
      }
    };
    for (const f of localFolders) processFolder(f);
    for (const f of remotePayload.folders || []) processFolder(f);
    const mergedFolders = Array.from(folderMap.values());
    const hasEntriesChanged = mergedEntries.length !== localEntries.length || mergedEntries.some((e, i) => {
      const loc = localEntries[i];
      if (!loc) return true;
      return loc.id !== e.id || loc.name !== e.name || loc.url !== e.url || JSON.stringify(getEntryFolderIds(loc)) !== JSON.stringify(getEntryFolderIds(e)) || Boolean(loc.hiddenFromMain) !== Boolean(e.hiddenFromMain) || loc.isFavorite !== e.isFavorite || loc.description !== e.description || loc.dateModified !== e.dateModified || JSON.stringify(loc.categories || []) !== JSON.stringify(e.categories || []);
    });
    const hasFoldersChanged = mergedFolders.length !== localFolders.length || mergedFolders.some((f, i) => {
      const loc = localFolders[i];
      if (!loc) return true;
      return loc.id !== f.id || loc.name !== f.name || loc.icon !== f.icon || loc.color !== f.color || loc.dateModified !== f.dateModified;
    });
    const hasTombstonesChanged = mergedTombstones.length !== localTombstones.length;
    return {
      mergedEntries,
      mergedFolders,
      mergedTombstones,
      hasChanges: hasEntriesChanged || hasFoldersChanged || hasTombstonesChanged
    };
  }

  // src/modules/sync/backend.ts
  var CustomWorkerLocker = class {
    constructor(endpoint, authHeader) {
      __publicField(this, "endpoint");
      __publicField(this, "authHeader");
      this.endpoint = (endpoint || "").trim().replace(/\/+$/, "");
      this.authHeader = authHeader;
    }
    assertEndpoint() {
      if (!this.endpoint) {
        throw new Error(
          "Sync server endpoint is not configured. Open Cloud Sync settings and enter your Cloudflare Worker URL."
        );
      }
      return this.endpoint;
    }
    getHeaders() {
      const headers = {
        "Content-Type": "application/json",
        "X-App-Client": "AppDirectory-E2EE-v1"
      };
      if (this.authHeader) {
        headers["Authorization"] = this.authHeader.startsWith("Bearer ") ? this.authHeader : `Bearer ${this.authHeader}`;
      }
      return headers;
    }
    async get(vaultId) {
      const base = this.assertEndpoint();
      const url = `${base}/api/vault/${encodeURIComponent(vaultId)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1e4);
      try {
        const res = await fetch(url, {
          method: "GET",
          headers: this.getHeaders(),
          signal: controller.signal
        });
        if (res.status === 404) {
          return null;
        }
        if (!res.ok) {
          throw new Error(`Cloud locker returned HTTP ${res.status}: ${res.statusText}`);
        }
        const data = await res.json();
        return data;
      } catch (err) {
        if (err.name === "AbortError") {
          throw new Error("Cloud sync request timed out (10s)");
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }
    async put(vaultId, envelope) {
      const base = this.assertEndpoint();
      const url = `${base}/api/vault/${encodeURIComponent(vaultId)}`;
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), 1e4);
      try {
        const res = await fetch(url, {
          method: "PUT",
          headers: this.getHeaders(),
          body: JSON.stringify(envelope),
          signal: controller.signal
        });
        if (!res.ok) {
          throw new Error(`Cloud locker update failed (HTTP ${res.status}): ${res.statusText}`);
        }
        return true;
      } catch (err) {
        if (err.name === "AbortError") {
          throw new Error("Cloud sync upload timed out (10s)");
        }
        throw err;
      } finally {
        clearTimeout(timer);
      }
    }
  };
  var SupabaseLocker = class {
    constructor(supabaseUrl, anonKey) {
      __publicField(this, "url");
      __publicField(this, "anonKey");
      this.url = supabaseUrl.replace(/\/+$/, "");
      this.anonKey = anonKey;
    }
    getHeaders() {
      return {
        "Content-Type": "application/json",
        apikey: this.anonKey,
        Authorization: `Bearer ${this.anonKey}`,
        Prefer: "return=representation"
      };
    }
    async get(vaultId) {
      const endpoint = `${this.url}/rest/v1/sync_vaults?vault_id=eq.${encodeURIComponent(vaultId)}&select=envelope`;
      const res = await fetch(endpoint, {
        method: "GET",
        headers: this.getHeaders()
      });
      if (!res.ok) {
        throw new Error(`Supabase query failed: HTTP ${res.status}`);
      }
      const rows = await res.json();
      if (Array.isArray(rows) && rows.length > 0 && rows[0].envelope) {
        return rows[0].envelope;
      }
      return null;
    }
    async put(vaultId, envelope) {
      const endpoint = `${this.url}/rest/v1/sync_vaults`;
      const headers = {
        ...this.getHeaders(),
        Prefer: "resolution=merge-duplicates"
      };
      const res = await fetch(endpoint, {
        method: "POST",
        headers,
        body: JSON.stringify({
          vault_id: vaultId,
          envelope,
          updated_at: (/* @__PURE__ */ new Date()).toISOString()
        })
      });
      if (!res.ok) {
        throw new Error(`Supabase upsert failed: HTTP ${res.status}`);
      }
      return true;
    }
  };
  var DEFAULT_CLOUDFLARE_WORKER_URL = (true ? "https://app-directory-sync.ashleychrisanthus.workers.dev" : "").trim().replace(/\/+$/, "");
  function createLockerAdapter(config) {
    if (config.provider === "supabase" && config.supabaseUrl && config.supabaseAnonKey) {
      return new SupabaseLocker(config.supabaseUrl, config.supabaseAnonKey);
    }
    const endpoint = (config.customEndpoint || DEFAULT_CLOUDFLARE_WORKER_URL || "").trim();
    return new CustomWorkerLocker(endpoint, config.customAuthHeader);
  }

  // src/modules/sync/qr.ts
  var GF256_EXP = new Uint8Array(512);
  var GF256_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF256_EXP[i] = x;
      GF256_LOG[x] = i;
      x <<= 1;
      if (x & 256) x ^= 285;
    }
    for (let i = 255; i < 512; i++) {
      GF256_EXP[i] = GF256_EXP[i - 255];
    }
  })();
  function gfMul(x, y) {
    if (x === 0 || y === 0) return 0;
    return GF256_EXP[GF256_LOG[x] + GF256_LOG[y]];
  }
  function rsCompute(data, ecCount) {
    let gen = new Uint8Array([1]);
    for (let i = 0; i < ecCount; i++) {
      const nextGen = new Uint8Array(gen.length + 1);
      for (let j = 0; j < gen.length; j++) {
        nextGen[j] ^= gfMul(gen[j], GF256_EXP[i]);
        nextGen[j + 1] ^= gen[j];
      }
      gen = nextGen;
    }
    const res = new Uint8Array(ecCount);
    for (let i = 0; i < data.length; i++) {
      const coef = data[i] ^ res[0];
      for (let j = 0; j < ecCount - 1; j++) {
        res[j] = res[j + 1] ^ gfMul(gen[j], coef);
      }
      res[ecCount - 1] = gfMul(gen[ecCount - 1], coef);
    }
    return res;
  }
  var VERSION_SPECS = {
    1: [21, 16, 10, 1],
    2: [25, 28, 16, 1],
    3: [29, 44, 26, 1],
    4: [33, 64, 18, 2],
    5: [37, 86, 24, 2],
    6: [41, 108, 16, 4],
    7: [45, 124, 18, 4],
    8: [49, 154, 22, 4],
    9: [53, 182, 22, 5],
    10: [57, 216, 26, 5],
    11: [61, 252, 28, 5],
    12: [65, 282, 26, 8],
    13: [69, 331, 24, 9],
    14: [73, 365, 20, 13]
  };
  var ALIGNMENT_PATTERN_POS = {
    2: [6, 18],
    3: [6, 22],
    4: [6, 26],
    5: [6, 30],
    6: [6, 34],
    7: [6, 22, 38],
    8: [6, 24, 42],
    9: [6, 26, 46],
    10: [6, 28, 50],
    11: [6, 30, 54],
    12: [6, 32, 58],
    13: [6, 34, 62],
    14: [6, 26, 46, 66]
  };
  function generateQrMatrix(text) {
    const encoder = new TextEncoder();
    const rawBytes = encoder.encode(text);
    let chosenVersion = 1;
    while (chosenVersion <= 14) {
      const spec = VERSION_SPECS[chosenVersion];
      const maxDataBytes = spec[1];
      const countBits2 = chosenVersion <= 9 ? 8 : 16;
      const requiredBits = 4 + countBits2 + rawBytes.length * 8;
      if (requiredBits <= maxDataBytes * 8) {
        break;
      }
      chosenVersion++;
    }
    if (chosenVersion > 14) {
      throw new Error("QR payload exceeds supported version 14 capacity");
    }
    const [dim, totalDataBytes, ecBytesPerBlock, numBlocks] = VERSION_SPECS[chosenVersion];
    const countBits = chosenVersion <= 9 ? 8 : 16;
    const bits = [];
    function pushBits(val, len) {
      for (let i = len - 1; i >= 0; i--) {
        bits.push(val >> i & 1);
      }
    }
    pushBits(4, 4);
    pushBits(rawBytes.length, countBits);
    for (let i = 0; i < rawBytes.length; i++) {
      pushBits(rawBytes[i], 8);
    }
    const maxBits = totalDataBytes * 8;
    const termLen = Math.min(4, maxBits - bits.length);
    pushBits(0, termLen);
    while (bits.length % 8 !== 0) {
      bits.push(0);
    }
    const padBytes = [236, 17];
    let padIdx = 0;
    while (bits.length < maxBits) {
      pushBits(padBytes[padIdx % 2], 8);
      padIdx++;
    }
    const dataBytes = new Uint8Array(totalDataBytes);
    for (let i = 0; i < totalDataBytes; i++) {
      let byteVal = 0;
      for (let b = 0; b < 8; b++) {
        byteVal = byteVal << 1 | bits[i * 8 + b];
      }
      dataBytes[i] = byteVal;
    }
    const dataBytesPerBlock = Math.floor(totalDataBytes / numBlocks);
    const blocksData = [];
    const blocksEc = [];
    let offset = 0;
    for (let b = 0; b < numBlocks; b++) {
      const isLong = b >= numBlocks - totalDataBytes % numBlocks;
      const bLen = dataBytesPerBlock + (isLong ? 1 : 0);
      const slice = dataBytes.slice(offset, offset + bLen);
      offset += bLen;
      blocksData.push(slice);
      blocksEc.push(rsCompute(slice, ecBytesPerBlock));
    }
    const finalCodewords = [];
    const maxBDataLen = dataBytesPerBlock + (totalDataBytes % numBlocks ? 1 : 0);
    for (let i = 0; i < maxBDataLen; i++) {
      for (let b = 0; b < numBlocks; b++) {
        if (i < blocksData[b].length) {
          finalCodewords.push(blocksData[b][i]);
        }
      }
    }
    for (let i = 0; i < ecBytesPerBlock; i++) {
      for (let b = 0; b < numBlocks; b++) {
        finalCodewords.push(blocksEc[b][i]);
      }
    }
    const matrix = Array.from(
      { length: dim },
      () => Array.from({ length: dim }, () => null)
    );
    const isFunction = Array.from(
      { length: dim },
      () => Array.from({ length: dim }, () => false)
    );
    function setModule(r, c, val) {
      matrix[r][c] = val;
      isFunction[r][c] = true;
    }
    function placeFinder(top, left) {
      for (let r = 0; r < 7; r++) {
        for (let c = 0; c < 7; c++) {
          const isBorder = r === 0 || r === 6 || c === 0 || c === 6;
          const isCenter = r >= 2 && r <= 4 && c >= 2 && c <= 4;
          setModule(top + r, left + c, isBorder || isCenter);
        }
      }
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          if (r === -1 || r === 7 || c === -1 || c === 7) {
            const rr = top + r;
            const cc = left + c;
            if (rr >= 0 && rr < dim && cc >= 0 && cc < dim) {
              setModule(rr, cc, false);
            }
          }
        }
      }
    }
    placeFinder(0, 0);
    placeFinder(0, dim - 7);
    placeFinder(dim - 7, 0);
    for (let i = 8; i < dim - 8; i++) {
      if (matrix[6][i] === null) setModule(6, i, i % 2 === 0);
      if (matrix[i][6] === null) setModule(i, 6, i % 2 === 0);
    }
    setModule(4 * chosenVersion + 9, 8, true);
    if (chosenVersion >= 2) {
      const posList = ALIGNMENT_PATTERN_POS[chosenVersion];
      for (const r of posList) {
        for (const c of posList) {
          if (isFunction[r][c]) continue;
          for (let dr = -2; dr <= 2; dr++) {
            for (let dc = -2; dc <= 2; dc++) {
              const isBorder = Math.abs(dr) === 2 || Math.abs(dc) === 2;
              const isCenter = dr === 0 && dc === 0;
              setModule(r + dr, c + dc, isBorder || isCenter);
            }
          }
        }
      }
    }
    const markFunc = (r, c) => {
      isFunction[r][c] = true;
    };
    for (let i = 0; i < 9; i++) {
      markFunc(8, i);
      markFunc(i, 8);
    }
    for (let i = 0; i < 8; i++) {
      markFunc(8, dim - 1 - i);
      markFunc(dim - 1 - i, 8);
    }
    let bitIdx = 0;
    const totalBitLen = finalCodewords.length * 8;
    let upwards = true;
    for (let right = dim - 1; right > 0; right -= 2) {
      if (right === 6) right--;
      const rows = upwards ? Array.from({ length: dim }, (_, i) => dim - 1 - i) : Array.from({ length: dim }, (_, i) => i);
      for (const r of rows) {
        for (const col of [right, right - 1]) {
          if (!isFunction[r][col]) {
            let bit = false;
            if (bitIdx < totalBitLen) {
              const byte = finalCodewords[Math.floor(bitIdx / 8)];
              const bShift = 7 - bitIdx % 8;
              bit = (byte >> bShift & 1) === 1;
              bitIdx++;
            }
            matrix[r][col] = bit;
          }
        }
      }
      upwards = !upwards;
    }
    const formatBits = [1, 0, 1, 0, 1, 0, 0, 0, 0, 0, 1, 0, 0, 1, 0];
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        if (!isFunction[r][c]) {
          const mask = (r + c) % 2 === 0;
          matrix[r][c] = matrix[r][c] !== mask;
        }
      }
    }
    for (let i = 0; i < 6; i++) matrix[8][i] = formatBits[i] === 1;
    matrix[8][7] = formatBits[6] === 1;
    matrix[8][8] = formatBits[7] === 1;
    matrix[7][8] = formatBits[8] === 1;
    for (let i = 9; i < 15; i++) matrix[14 - i][8] = formatBits[i] === 1;
    for (let i = 0; i < 8; i++) matrix[dim - 1 - i][8] = formatBits[i] === 1;
    for (let i = 8; i < 15; i++) matrix[8][dim - 15 + i] = formatBits[i] === 1;
    return matrix.map((row) => row.map((cell) => cell === true));
  }
  function generateQrSvg(text, options = {}) {
    const matrix = generateQrMatrix(text);
    const dim = matrix.length;
    const padding = options.padding !== void 0 ? options.padding : 3;
    const totalDim = dim + padding * 2;
    const color = options.color || "#ffffff";
    const bg = options.background || "#0f172a";
    let pathData = "";
    for (let r = 0; r < dim; r++) {
      for (let c = 0; c < dim; c++) {
        if (matrix[r][c]) {
          const x = c + padding;
          const y = r + padding;
          pathData += `M${x},${y}h1v1h-1z `;
        }
      }
    }
    return `
    <svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${totalDim} ${totalDim}" width="100%" height="100%" shape-rendering="crispEdges">
      <rect width="${totalDim}" height="${totalDim}" fill="${bg}" rx="6" />
      <path d="${pathData.trim()}" fill="${color}" />
    </svg>
  `.trim();
  }

  // src/modules/sync/scanner.ts
  var QrCameraScanner = class {
    constructor() {
      __publicField(this, "videoEl", null);
      __publicField(this, "stream", null);
      __publicField(this, "isScanning", false);
      __publicField(this, "animFrameId", null);
      __publicField(this, "detector", null);
    }
    static isSupported() {
      return typeof navigator !== "undefined" && !!navigator.mediaDevices && typeof window.BarcodeDetector !== "undefined";
    }
    async start(videoElement, callbacks) {
      this.stop();
      this.videoEl = videoElement;
      if (typeof window.BarcodeDetector !== "undefined") {
        try {
          this.detector = new window.BarcodeDetector({ formats: ["qr_code"] });
        } catch (_) {
          this.detector = null;
        }
      }
      try {
        this.stream = await navigator.mediaDevices.getUserMedia({
          video: {
            facingMode: "environment",
            width: { ideal: 1280 },
            height: { ideal: 720 }
          },
          audio: false
        });
        this.videoEl.srcObject = this.stream;
        await this.videoEl.play();
        this.isScanning = true;
        this.scanLoop(callbacks);
        return true;
      } catch (err) {
        this.stop();
        callbacks.onError(err.name === "NotAllowedError" ? "Camera access denied" : err.message || "Could not open camera");
        return false;
      }
    }
    scanLoop(callbacks) {
      if (!this.isScanning || !this.videoEl || !this.detector) return;
      if (this.videoEl.readyState >= HTMLMediaElement.HAVE_CURRENT_DATA) {
        this.detector.detect(this.videoEl).then((barcodes) => {
          if (!this.isScanning) return;
          if (barcodes && barcodes.length > 0) {
            const rawValue = barcodes[0].rawValue;
            if (rawValue) {
              this.stop();
              callbacks.onDetected(rawValue);
              return;
            }
          }
          this.animFrameId = requestAnimationFrame(() => this.scanLoop(callbacks));
        }).catch(() => {
          if (this.isScanning) {
            this.animFrameId = requestAnimationFrame(() => this.scanLoop(callbacks));
          }
        });
      } else {
        this.animFrameId = requestAnimationFrame(() => this.scanLoop(callbacks));
      }
    }
    stop() {
      this.isScanning = false;
      if (this.animFrameId !== null) {
        cancelAnimationFrame(this.animFrameId);
        this.animFrameId = null;
      }
      if (this.stream) {
        this.stream.getTracks().forEach((track) => track.stop());
        this.stream = null;
      }
      if (this.videoEl) {
        this.videoEl.srcObject = null;
        this.videoEl = null;
      }
    }
  };

  // src/modules/sync/sync-manager.ts
  var CONFIG_STORAGE_KEY = "appDirectory_sync_config_v1";
  var TOMBSTONES_STORAGE_KEY = "appDirectory_sync_tombstones_v1";
  var DEVICE_ID_KEY = "appDirectory_device_id";
  var SyncManager = class {
    constructor() {
      __publicField(this, "config", null);
      __publicField(this, "status", {
        state: "disconnected",
        lastSyncedAt: null
      });
      __publicField(this, "statusListeners", []);
      __publicField(this, "debounceTimer", null);
      __publicField(this, "isSyncing", false);
      this.loadConfig();
      this.setupLifecycleListeners();
    }
    // ── Device ID ──────────────────────────────────────────────
    getDeviceId() {
      let id = localStorage.getItem(DEVICE_ID_KEY);
      if (!id) {
        id = "dev_" + Date.now().toString(36) + "_" + Math.random().toString(36).slice(2, 7);
        localStorage.setItem(DEVICE_ID_KEY, id);
      }
      return id;
    }
    // ── Config Persistence ─────────────────────────────────────
    loadConfig() {
      try {
        const raw = localStorage.getItem(CONFIG_STORAGE_KEY);
        if (raw) {
          this.config = JSON.parse(raw);
          if (this.config) {
            if (this.config.provider === "relay" || !this.config.customEndpoint && DEFAULT_CLOUDFLARE_WORKER_URL) {
              this.config.provider = "custom";
              if (!this.config.customEndpoint && DEFAULT_CLOUDFLARE_WORKER_URL) {
                this.config.customEndpoint = DEFAULT_CLOUDFLARE_WORKER_URL;
              }
              this.saveConfig(this.config);
            }
            if (this.config.enabled) {
              this.setStatus("synced", this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
            } else {
              this.setStatus("disconnected", null);
            }
            return this.config;
          }
        }
      } catch (_) {
      }
      this.config = null;
      this.setStatus("disconnected", null);
      return null;
    }
    saveConfig(newConfig) {
      this.config = newConfig;
      if (newConfig) {
        localStorage.setItem(CONFIG_STORAGE_KEY, JSON.stringify(newConfig));
        this.setStatus("synced", newConfig.lastSyncedAt ? new Date(newConfig.lastSyncedAt) : null);
      } else {
        localStorage.removeItem(CONFIG_STORAGE_KEY);
        this.setStatus("disconnected", null);
      }
    }
    getConfig() {
      return this.config;
    }
    isConfigured() {
      return !!(this.config && this.config.enabled && this.config.vaultId && this.config.secretKey);
    }
    // ── Status Management ──────────────────────────────────────
    getStatus() {
      return { ...this.status };
    }
    onStatusChange(fn) {
      this.statusListeners.push(fn);
      fn(this.getStatus());
      return () => {
        this.statusListeners = this.statusListeners.filter((l) => l !== fn);
      };
    }
    setStatus(state2, lastSyncedAt, errorMessage) {
      this.status = {
        state: state2,
        lastSyncedAt,
        errorMessage,
        itemCount: state2 === "synced" ? this.config ? this.getLocalEntries().length : void 0 : void 0
      };
      for (const listener of this.statusListeners) {
        try {
          listener(this.getStatus());
        } catch (_) {
        }
      }
    }
    // ── Tombstone Management ───────────────────────────────────
    getLocalTombstones() {
      try {
        const raw = localStorage.getItem(TOMBSTONES_STORAGE_KEY);
        if (raw) {
          const list = JSON.parse(raw);
          if (Array.isArray(list)) {
            return pruneTombstones(list);
          }
        }
      } catch (_) {
      }
      return [];
    }
    saveLocalTombstones(tombstones) {
      try {
        localStorage.setItem(TOMBSTONES_STORAGE_KEY, JSON.stringify(pruneTombstones(tombstones)));
      } catch (_) {
      }
    }
    recordDeletion(id, type) {
      const tombstones = this.getLocalTombstones();
      tombstones.push({
        id,
        type,
        deletedAt: (/* @__PURE__ */ new Date()).toISOString()
      });
      this.saveLocalTombstones(tombstones);
      if (this.isConfigured()) {
        this.schedulePush();
      }
    }
    // ── Helpers for Local State ────────────────────────────────
    getLocalEntries() {
      return state.entries || loadEntries() || [];
    }
    getLocalFolders() {
      return state.folders || loadFolders() || [];
    }
    getEffectiveEndpoint() {
      return (this.config?.customEndpoint || DEFAULT_CLOUDFLARE_WORKER_URL || "").trim().replace(/\/+$/, "");
    }
    updateEndpoint(endpoint) {
      const clean = (endpoint || "").trim().replace(/\/+$/, "");
      if (this.config) {
        this.config.provider = "custom";
        this.config.customEndpoint = clean || void 0;
        this.saveConfig(this.config);
      }
    }
    // ── Vault Setup & Pairing ──────────────────────────────────
    async createNewVault(customEndpoint) {
      const endpoint = (customEndpoint ?? DEFAULT_CLOUDFLARE_WORKER_URL).trim().replace(/\/+$/, "");
      if (!endpoint) {
        throw new Error("Please enter your Sync Server Worker URL before creating a vault.");
      }
      const secretKey = await generateSecretKey();
      const deviceId = this.getDeviceId();
      let vaultId = generateVaultId();
      const localEntries = this.getLocalEntries();
      const localFolders = this.getLocalFolders();
      const localTombstones = this.getLocalTombstones();
      const initialPayload = {
        version: 1,
        updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
        deviceId,
        entries: localEntries,
        folders: localFolders,
        tombstones: localTombstones
      };
      const initialEnvelope = await encryptPayload(initialPayload, secretKey, deviceId);
      const newConfig = {
        enabled: true,
        vaultId,
        secretKey,
        provider: "custom",
        customEndpoint: endpoint,
        autoSync: true,
        deviceId,
        lastSyncedAt: (/* @__PURE__ */ new Date()).toISOString()
      };
      this.saveConfig(newConfig);
      try {
        const adapter = createLockerAdapter(newConfig);
        await adapter.put(vaultId, initialEnvelope);
      } catch (err) {
        console.warn("[Sync] Initial vault push to Cloudflare KV failed:", err);
      }
      this.setStatus("synced", /* @__PURE__ */ new Date());
      return newConfig;
    }
    joinVault(vaultId, secretKey, provider = "custom", customEndpoint = DEFAULT_CLOUDFLARE_WORKER_URL) {
      const cleanVaultId = vaultId.trim();
      const cleanSecretKey = secretKey.trim();
      const cleanEndpoint = (customEndpoint || DEFAULT_CLOUDFLARE_WORKER_URL || "").trim().replace(/\/+$/, "");
      if (!cleanVaultId || !cleanSecretKey) {
        throw new Error("Vault ID and Secret Key are required to pair.");
      }
      if (provider === "custom" && !cleanEndpoint) {
        throw new Error("Sync server endpoint is required. Paste a full pairing link or enter your Worker URL.");
      }
      const newConfig = {
        enabled: true,
        vaultId: cleanVaultId,
        secretKey: cleanSecretKey,
        provider,
        customEndpoint: provider === "custom" ? cleanEndpoint : void 0,
        autoSync: true,
        deviceId: this.getDeviceId()
      };
      this.saveConfig(newConfig);
      return newConfig;
    }
    disconnectVault() {
      this.saveConfig(null);
      localStorage.removeItem(TOMBSTONES_STORAGE_KEY);
      showToast("Cloud Sync disconnected");
    }
    getPairingUrl() {
      if (!this.config) return "";
      const isLocal = typeof window !== "undefined" && (window.location.protocol === "file:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1");
      const base = isLocal ? "https://smooth-harbor-jsy6.here.now/" : window.location.origin + window.location.pathname;
      const endpoint = this.getEffectiveEndpoint();
      const isDefaultWorker = Boolean(DEFAULT_CLOUDFLARE_WORKER_URL) && (!endpoint || endpoint === DEFAULT_CLOUDFLARE_WORKER_URL);
      const hash = isDefaultWorker ? `sync=v1:${this.config.vaultId}:${this.config.secretKey}` : `sync=v1:${this.config.vaultId}:${this.config.secretKey}:${this.config.provider}:${encodeURIComponent(endpoint)}`;
      return `${base}#${hash}`;
    }
    /**
     * Checks if current page was opened with pairing hash `#sync=v1:vaultId:secretKey:...`
     * Cleans URL hash immediately for privacy.
     */
    checkUrlHashForPairing() {
      try {
        const hash = window.location.hash;
        if (!hash || !hash.includes("sync=v1:")) return false;
        const match = hash.match(/sync=v1:([^:]+):([^:]+)(?::([^:]+))?(?::(.+))?/);
        if (match) {
          const vaultId = match[1];
          const secretKey = match[2];
          const provider = match[3] || "custom";
          const customEndpoint = match[4] ? decodeURIComponent(match[4]) : DEFAULT_CLOUDFLARE_WORKER_URL;
          history.replaceState(null, "", window.location.pathname + window.location.search);
          this.joinVault(vaultId, secretKey, provider, customEndpoint);
          showToast("Paired with Cloudflare Sync Vault! Synchronizing\u2026");
          this.syncNow().then(() => {
            showToast("Bookmarks successfully synchronized!");
          }).catch((err) => {
            showToast(`Initial sync error: ${err.message}`, 4e3);
          });
          return true;
        }
      } catch (_) {
      }
      return false;
    }
    // ── Sync Engine (Bi-Directional E2EE) ───────────────────────
    async syncNow() {
      if (!this.isConfigured() || !this.config) return;
      if (this.isSyncing) return;
      if (!navigator.onLine) {
        this.setStatus("offline", this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
        return;
      }
      this.isSyncing = true;
      this.setStatus("syncing", this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
      try {
        const adapter = createLockerAdapter(this.config);
        const remoteEnvelope = await adapter.get(this.config.vaultId);
        let remotePayload = null;
        if (remoteEnvelope) {
          try {
            remotePayload = await decryptPayload(remoteEnvelope, this.config.secretKey);
          } catch (decryptErr) {
            throw new Error(`Decryption failed: Incorrect secret key or corrupted data. (${decryptErr.message})`);
          }
        }
        const localEntries = this.getLocalEntries();
        const localFolders = this.getLocalFolders();
        const localTombstones = this.getLocalTombstones();
        let mergedEntries = localEntries;
        let mergedFolders = localFolders;
        let mergedTombstones = localTombstones;
        if (remotePayload) {
          const mergeResult = mergeSyncPayload(
            localEntries,
            localFolders,
            localTombstones,
            remotePayload
          );
          mergedEntries = mergeResult.mergedEntries;
          mergedFolders = mergeResult.mergedFolders;
          mergedTombstones = mergeResult.mergedTombstones;
          if (mergeResult.hasChanges) {
            await saveEntries(mergedEntries);
            await saveFolders(mergedFolders);
            this.saveLocalTombstones(mergedTombstones);
            if (typeof window.refreshAppDirectoryViews === "function") {
              window.refreshAppDirectoryViews();
            }
          }
        }
        const newPayload = {
          version: 1,
          updatedAt: (/* @__PURE__ */ new Date()).toISOString(),
          deviceId: this.config.deviceId,
          entries: mergedEntries,
          folders: mergedFolders,
          tombstones: mergedTombstones
        };
        const encryptedEnvelope = await encryptPayload(
          newPayload,
          this.config.secretKey,
          this.config.deviceId
        );
        await adapter.put(this.config.vaultId, encryptedEnvelope);
        const now = /* @__PURE__ */ new Date();
        this.config.lastSyncedAt = now.toISOString();
        this.saveConfig(this.config);
        this.setStatus("synced", now);
      } catch (err) {
        console.warn("[Sync] Sync failed:", err);
        this.setStatus(
          "error",
          this.config.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null,
          err.message || "Sync error"
        );
        throw err;
      } finally {
        this.isSyncing = false;
      }
    }
    schedulePush() {
      if (!this.isConfigured()) return;
      if (this.debounceTimer) clearTimeout(this.debounceTimer);
      this.debounceTimer = setTimeout(() => {
        this.syncNow().catch((err) => {
          console.warn("[Sync] Scheduled push failed:", err);
        });
      }, 1500);
    }
    setupLifecycleListeners() {
      window.addEventListener("online", () => {
        if (this.isConfigured()) {
          this.syncNow().catch(() => {
          });
        }
      });
      window.addEventListener("offline", () => {
        if (this.isConfigured()) {
          this.setStatus("offline", this.config?.lastSyncedAt ? new Date(this.config.lastSyncedAt) : null);
        }
      });
      document.addEventListener("visibilitychange", () => {
        if (document.visibilityState === "visible" && this.isConfigured()) {
          this.syncNow().catch(() => {
          });
        }
      });
    }
  };
  var syncManager = new SyncManager();

  // src/modules/sync/modal.ts
  var scanner = null;
  function openSyncModal() {
    const backdrop = document.getElementById("syncModalBackdrop");
    if (!backdrop) return;
    renderSyncModalContent();
    backdrop.classList.add("active");
    const onKeyDown = (e) => {
      if (e.key === "Escape") closeSyncModal();
    };
    window.addEventListener("keydown", onKeyDown);
    const unsubscribe = syncManager.onStatusChange(() => {
      if (backdrop.classList.contains("active")) {
        renderSyncModalContent();
      }
    });
    backdrop.__cleanup = () => {
      window.removeEventListener("keydown", onKeyDown);
      unsubscribe();
      if (scanner) {
        scanner.stop();
        scanner = null;
      }
    };
  }
  function closeSyncModal() {
    const backdrop = document.getElementById("syncModalBackdrop");
    if (!backdrop) return;
    if (backdrop.__cleanup) {
      backdrop.__cleanup();
    }
    backdrop.classList.remove("active");
  }
  function renderSyncModalContent() {
    const bodyEl = document.getElementById("syncModalBody");
    if (!bodyEl) return;
    const isConfigured = syncManager.isConfigured();
    const config = syncManager.getConfig();
    const status = syncManager.getStatus();
    let bodyHtml = "";
    if (!isConfigured) {
      bodyHtml = `
      <div class="sync-intro-banner">
        <div class="sync-intro-icon">
          <svg width="32" height="32" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">
            <path d="M17.5 19H9a7 7 0 1 1 6.71-9h1.79a4.5 4.5 0 1 1 0 9Z"/>
            <path d="m9 13 2 2 4-4"/>
          </svg>
        </div>
        <div class="sync-intro-text">
          <h3>Zero-Knowledge Cloud Sync</h3>
          <p>Seamlessly synchronize bookmarks, folders, and tags between your desktop and mobile devices. All data is encrypted client-side with <strong>AES-GCM (256-bit)</strong> before leaving your browser.</p>
        </div>
      </div>

      <div class="sync-form-group" style="margin-bottom: 14px;">
        <label class="sync-label" for="syncSetupEndpointInput">Sync Server Endpoint (Cloudflare Worker URL)</label>
        <input
          type="url"
          id="syncSetupEndpointInput"
          class="sync-input"
          placeholder="https://your-sync-worker.workers.dev"
          value="${escapeHtml(DEFAULT_CLOUDFLARE_WORKER_URL)}"
        />
        <div style="font-size: 11px; color: var(--text-muted); margin-top: 2px;">
          Deploy <code>server/cloudflare-sync-worker.js</code> and paste your Worker URL here. (Optional if joining with a full QR pairing link.)
        </div>
      </div>

      <div class="sync-actions-grid" id="syncSetupChoices">
        <div class="sync-choice-card" id="btnCreateNewVault">
          <div class="sync-choice-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><circle cx="12" cy="12" r="10"/><line x1="12" y1="8" x2="12" y2="16"/><line x1="8" y1="12" x2="16" y2="12"/></svg>
          </div>
          <h4>Create New Vault</h4>
          <p>Generate a new private encryption vault and get a QR code to pair your phone in 1 second.</p>
          <button type="button" class="btn btn-primary" style="margin-top: 10px; width: 100%;">Create Vault</button>
        </div>

        <div class="sync-choice-card" id="btnJoinExistingVault">
          <div class="sync-choice-icon">
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="3" y="3" width="7" height="7"/><rect x="14" y="3" width="7" height="7"/><rect x="14" y="14" width="7" height="7"/><rect x="3" y="14" width="7" height="7"/></svg>
          </div>
          <h4>Join Existing Vault</h4>
          <p>Already created a vault on your other device? Scan a QR code or paste your secret key.</p>
          <button type="button" class="btn btn-secondary" style="margin-top: 10px; width: 100%;">Pair Device</button>
        </div>
      </div>

      <div class="sync-join-form" id="syncJoinForm" style="display: none;">
        <div style="display: flex; align-items: center; justify-content: space-between; margin-bottom: 12px;">
          <h4 style="margin: 0; font-size: 15px;">Enter Vault Credentials</h4>
          <button type="button" class="btn btn-ghost btn-sm" id="btnBackToChoices">\u2190 Back</button>
        </div>

        <div class="sync-form-group">
          <label class="sync-label">Pairing Link or Key</label>
          <textarea id="syncPairingInput" class="sync-input" rows="2" placeholder="Paste pairing link or secret key..."></textarea>
        </div>

        <div id="syncScannerContainer" style="display: none; margin-bottom: 12px;">
          <video id="syncCameraVideo" style="width: 100%; border-radius: 8px; background: #000; max-height: 220px;"></video>
          <div style="font-size: 11px; text-align: center; color: var(--text-muted); margin-top: 4px;">Point camera at the QR code on your desktop</div>
        </div>

        <div style="display: flex; gap: 8px; margin-top: 12px;">
          <button type="button" class="btn btn-secondary" id="btnStartCamera" style="flex: 1;">
            <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><path d="M23 19a2 2 0 0 1-2 2H3a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h4l2-3h6l2 3h4a2 2 0 0 1 2 2z"/><circle cx="12" cy="13" r="4"/></svg>
            Scan QR
          </button>
          <button type="button" class="btn btn-primary" id="btnSubmitJoin" style="flex: 1.5;">Join Vault</button>
        </div>
      </div>
    `;
    } else {
      const pairingUrl = syncManager.getPairingUrl();
      let qrSvg = "";
      try {
        qrSvg = generateQrSvg(pairingUrl, { padding: 2 });
      } catch (err) {
        console.warn("[Sync] Failed generating QR SVG:", err);
        qrSvg = `<div style="padding: 24px; text-align: center; color: var(--text-muted); font-size: 13px;">Copy the pairing link below to connect your device.</div>`;
      }
      const lastSyncStr = status.lastSyncedAt ? status.lastSyncedAt.toLocaleTimeString([], { hour: "2-digit", minute: "2-digit" }) : "Never";
      let statusPill = `<span class="sync-badge sync-badge-synced">\u25CF Synced</span>`;
      if (status.state === "syncing") {
        statusPill = `<span class="sync-badge sync-badge-syncing">\u21BB Syncing\u2026</span>`;
      } else if (status.state === "offline") {
        statusPill = `<span class="sync-badge sync-badge-offline">\u25CB Offline</span>`;
      } else if (status.state === "error") {
        statusPill = `<span class="sync-badge sync-badge-error" title="${status.errorMessage || ""}">\u26A0 Error</span>`;
      }
      bodyHtml = `
      <div class="sync-status-card">
        <div class="sync-status-header">
          <div>
            <div style="display: flex; align-items: center; gap: 8px;">
              <h4 style="margin: 0; font-size: 15px;">Encrypted Sync Active</h4>
              ${statusPill}
            </div>
            <div style="font-size: 12px; color: var(--text-muted); margin-top: 4px;">
              Last synced: ${lastSyncStr} &bull; Provider: Cloudflare Worker
            </div>

          </div>
          <button type="button" class="btn btn-primary btn-sm" id="btnManualSync" ${status.state === "syncing" ? "disabled" : ""}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" class="${status.state === "syncing" ? "spin" : ""}"><path d="M21.5 2v6h-6M21.34 15.57a10 10 0 1 1-.57-8.38l5.67-5.67"/></svg>
            Sync Now
          </button>
        </div>
      </div>

      <div class="sync-pair-section">
        <h5 style="margin: 0 0 6px 0; font-size: 13px; text-transform: uppercase; letter-spacing: 0.5px; color: var(--text-muted);">Pair Mobile Device</h5>
        <p style="font-size: 12px; color: var(--text-secondary); margin: 0 0 12px 0;">Open your phone's camera and scan this code to link devices instantly:</p>

        <div class="sync-qr-wrapper">
          <div class="sync-qr-code">${qrSvg}</div>
        </div>

        <div class="sync-form-group" style="margin-top: 14px;">
          <label class="sync-label">Pairing URL (Fragment contains secret key):</label>
          <div style="display: flex; gap: 6px;">
            <input type="text" class="sync-input" id="syncPairingUrlInput" value="${pairingUrl}" readonly />
            <button type="button" class="btn btn-secondary btn-sm" id="btnCopyPairingUrl" title="Copy pairing URL">Copy</button>
          </div>
        </div>

        <div class="sync-form-group" style="margin-top: 10px;">
          <label class="sync-label">Vault ID:</label>
          <input type="text" class="sync-input" value="${config?.vaultId || ""}" readonly style="font-family: monospace; font-size: 11px;" />
        </div>

        <div class="sync-form-group" style="margin-top: 10px;">
          <label class="sync-label" for="syncActiveEndpointInput">Sync Server Endpoint:</label>
          <div style="display: flex; gap: 6px;">
            <input
              type="url"
              class="sync-input"
              id="syncActiveEndpointInput"
              placeholder="https://your-sync-worker.workers.dev"
              value="${escapeHtml(syncManager.getEffectiveEndpoint())}"
            />
            <button type="button" class="btn btn-secondary btn-sm" id="btnSaveSyncEndpoint">Save</button>
          </div>
        </div>
      </div>

      <div class="sync-danger-section" style="margin-top: 20px; border-top: 1px solid var(--border-color); padding-top: 14px; display: flex; justify-content: space-between; align-items: center;">
        <div>
          <div style="font-size: 12px; font-weight: 600; color: var(--text-primary);">Disconnect Sync</div>
          <div style="font-size: 11px; color: var(--text-muted);">Stop syncing on this device (local bookmarks remain intact).</div>
        </div>
        <button type="button" class="btn btn-ghost btn-sm" id="btnDisconnectVault" style="color: #ef4444;">Disconnect</button>
      </div>
    `;
    }
    bodyEl.innerHTML = bodyHtml;
    attachSyncModalEvents();
  }
  function attachSyncModalEvents() {
    const backdrop = document.getElementById("syncModalBackdrop");
    if (!backdrop) return;
    const closeBtn = document.getElementById("syncModalCloseBtn");
    if (closeBtn) {
      closeBtn.onclick = () => closeSyncModal();
    }
    backdrop.onclick = (e) => {
      if (e.target === backdrop) closeSyncModal();
    };
    const setupEndpointInput = backdrop.querySelector("#syncSetupEndpointInput");
    const btnCreate = backdrop.querySelector("#btnCreateNewVault");
    if (btnCreate) {
      btnCreate.addEventListener("click", async () => {
        const endpoint = (setupEndpointInput?.value || DEFAULT_CLOUDFLARE_WORKER_URL).trim();
        if (!endpoint || !/^https?:\/\//i.test(endpoint)) {
          showToast("Please enter a valid Sync Server URL (https://...)");
          setupEndpointInput?.focus();
          return;
        }
        try {
          btnCreate.classList.add("loading");
          await syncManager.createNewVault(endpoint);
          showToast("Sync vault created and paired!");
          renderSyncModalContent();
        } catch (err) {
          btnCreate.classList.remove("loading");
          showToast(`Error creating vault: ${err.message}`, 4e3);
        }
      });
    }
    const btnJoinChoice = backdrop.querySelector("#btnJoinExistingVault");
    const setupChoices = backdrop.querySelector("#syncSetupChoices");
    const joinForm = backdrop.querySelector("#syncJoinForm");
    const btnBack = backdrop.querySelector("#btnBackToChoices");
    if (btnJoinChoice && setupChoices && joinForm) {
      btnJoinChoice.addEventListener("click", () => {
        setupChoices.style.display = "none";
        joinForm.style.display = "block";
      });
    }
    if (btnBack && setupChoices && joinForm) {
      btnBack.addEventListener("click", () => {
        joinForm.style.display = "none";
        setupChoices.style.display = "grid";
        if (scanner) {
          scanner.stop();
          scanner = null;
        }
      });
    }
    const btnStartCamera = backdrop.querySelector("#btnStartCamera");
    const scannerContainer = backdrop.querySelector("#syncScannerContainer");
    const cameraVideo = backdrop.querySelector("#syncCameraVideo");
    const pairingInput = backdrop.querySelector("#syncPairingInput");
    if (btnStartCamera && cameraVideo && scannerContainer) {
      btnStartCamera.addEventListener("click", async () => {
        if (!QrCameraScanner.isSupported()) {
          showToast("Camera scanner is not supported on this browser. Please paste the pairing link.");
          return;
        }
        scannerContainer.style.display = "block";
        scanner = new QrCameraScanner();
        await scanner.start(cameraVideo, {
          onDetected: (scannedText) => {
            if (pairingInput) {
              pairingInput.value = scannedText;
            }
            scannerContainer.style.display = "none";
            showToast("QR Code scanned successfully!");
          },
          onError: (err) => {
            showToast(`Camera error: ${err}`);
            scannerContainer.style.display = "none";
          }
        });
      });
    }
    const btnSubmitJoin = backdrop.querySelector("#btnSubmitJoin");
    if (btnSubmitJoin && pairingInput) {
      btnSubmitJoin.addEventListener("click", async () => {
        const raw = pairingInput.value.trim();
        if (!raw) {
          showToast("Please enter a pairing link or secret key.");
          return;
        }
        let vaultId = "";
        let secretKey = "";
        let provider = "custom";
        let customEndpoint;
        if (raw.includes("sync=v1:")) {
          const match = raw.match(/sync=v1:([^:]+):([^:]+)(?::([^:]+))?(?::(.+))?/);
          if (match) {
            vaultId = match[1];
            secretKey = match[2];
            if (match[3]) provider = match[3];
            if (match[4]) customEndpoint = decodeURIComponent(match[4]);
          }
        } else if (raw.includes(":")) {
          const parts = raw.split(":");
          vaultId = parts[0];
          secretKey = parts[1];
        }
        if (!customEndpoint && provider === "custom") {
          customEndpoint = (setupEndpointInput?.value || DEFAULT_CLOUDFLARE_WORKER_URL).trim();
        }
        if (!vaultId || !secretKey) {
          showToast("Invalid pairing format. Expected link or vaultId:secretKey.");
          return;
        }
        if (provider === "custom" && (!customEndpoint || !/^https?:\/\//i.test(customEndpoint))) {
          showToast("Please enter a valid Sync Server URL (https://...) above or use a full pairing link.");
          setupEndpointInput?.focus();
          return;
        }
        try {
          syncManager.joinVault(vaultId, secretKey, provider, customEndpoint);
          showToast("Connected to Cloudflare Vault! Syncing\u2026");
          renderSyncModalContent();
          await syncManager.syncNow();
          showToast("Bookmarks synchronized!");
          renderSyncModalContent();
        } catch (err) {
          showToast(`Failed to pair: ${err.message}`, 4e3);
        }
      });
    }
    const btnManualSync = backdrop.querySelector("#btnManualSync");
    if (btnManualSync) {
      btnManualSync.addEventListener("click", async () => {
        try {
          await syncManager.syncNow();
          showToast("Bookmarks synchronized!");
        } catch (err) {
          showToast(`Sync failed: ${err.message}`, 4e3);
        }
      });
    }
    const btnCopyPairingUrl = backdrop.querySelector("#btnCopyPairingUrl");
    const pairingUrlInput = backdrop.querySelector("#syncPairingUrlInput");
    if (btnCopyPairingUrl && pairingUrlInput) {
      btnCopyPairingUrl.addEventListener("click", () => {
        navigator.clipboard.writeText(pairingUrlInput.value).then(() => {
          showToast("Pairing link copied to clipboard!");
        });
      });
    }
    const btnSaveSyncEndpoint = backdrop.querySelector("#btnSaveSyncEndpoint");
    const activeEndpointInput = backdrop.querySelector("#syncActiveEndpointInput");
    if (btnSaveSyncEndpoint && activeEndpointInput) {
      btnSaveSyncEndpoint.addEventListener("click", () => {
        const val = activeEndpointInput.value.trim();
        if (!val || !/^https?:\/\//i.test(val)) {
          showToast("Please enter a valid Sync Server URL (https://...)");
          activeEndpointInput.focus();
          return;
        }
        syncManager.updateEndpoint(val);
        showToast("Sync server endpoint updated!");
        renderSyncModalContent();
      });
    }
    const btnDisconnect = backdrop.querySelector("#btnDisconnectVault");
    if (btnDisconnect) {
      btnDisconnect.addEventListener("click", () => {
        if (confirm("Disconnect from Cloud Sync? Your local bookmarks will remain on this device.")) {
          syncManager.disconnectVault();
          renderSyncModalContent();
        }
      });
    }
  }

  // src/main.ts
  var addBtn = document.getElementById("addBtn");
  var modalClose = document.getElementById("modalClose");
  var cancelBtn = document.getElementById("cancelBtn");
  var modalBackdrop = document.getElementById("modalBackdrop");
  var entryForm = document.getElementById("entryForm");
  var entryName = document.getElementById("entryName");
  var entryUrl = document.getElementById("entryUrl");
  var entryHiddenFromMain = document.getElementById("entryHiddenFromMain");
  var entryIcon = document.getElementById("entryIcon");
  var entryDescription = document.getElementById("entryDescription");
  var entryFavorite = document.getElementById("entryFavorite");
  var entryCategory = document.getElementById("entryCategory");
  var addCategoryBtn = document.getElementById("addCategoryBtn");
  var tagInputWrapper = document.getElementById("tagInputWrapper");
  var categorySuggestionsPopup = document.getElementById("categorySuggestionsPopup");
  var autoDetectBtn = document.getElementById("autoDetectBtn");
  var uploadIconBtn = document.getElementById("uploadIconBtn");
  var iconFileInput = document.getElementById("iconFileInput");
  var entryIconPreview = document.getElementById("entryIconPreview");
  var catFilterBtn = document.getElementById("catFilterBtn");
  var catFilterDropdown = document.getElementById("catFilterDropdown");
  var catFilterMenu = document.getElementById("catFilterMenu");
  var catFilterSearchInput = document.getElementById("catFilterSearchInput");
  var catFilterSearchClearBtn = document.getElementById("catFilterSearchClearBtn");
  var catFilterList = document.getElementById("catFilterList");
  var selectAllCatsBtn = document.getElementById("selectAllCatsBtn");
  var clearAllCatsBtn = document.getElementById("clearAllCatsBtn");
  var modeUnionBtn = document.getElementById("modeUnionBtn");
  var modeIntersectBtn = document.getElementById("modeIntersectBtn");
  var manageCategoriesBtn = document.getElementById("manageCategoriesBtn");
  var activeCatFilterBannerClear = document.getElementById("activeCatFilterBannerClear");
  var catModalClose = document.getElementById("catModalClose");
  var catModalBackdrop = document.getElementById("catModalBackdrop");
  var catModalSearchInput = document.getElementById("catModalSearchInput");
  var catModalSearchClearBtn = document.getElementById("catModalSearchClearBtn");
  var searchInput = document.getElementById("searchInput");
  var searchClearBtn = document.getElementById("searchClearBtn");
  var searchIncludeHiddenBtn = document.getElementById("searchIncludeHiddenBtn");
  var sortSelect = document.getElementById("sortSelect");
  var pinFavoritesBtn = document.getElementById("pinFavoritesBtn");
  var viewCardsBtn = document.getElementById("viewCardsBtn");
  var viewTableBtn = document.getElementById("viewTableBtn");
  var viewIconsBtn = document.getElementById("viewIconsBtn");
  var insightsToggleBtn = document.getElementById("insightsToggleBtn");
  var insightsCloseBtn = document.getElementById("insightsCloseBtn");
  var themeToggle = document.getElementById("themeToggle");
  var themeCustomizerBtn = document.getElementById("themeCustomizerBtn");
  var themeModalClose = document.getElementById("themeModalClose");
  var saveThemeModalBtn = document.getElementById("saveThemeModalBtn");
  var themeModalBackdrop = document.getElementById("themeModalBackdrop");
  var refreshAllBtn = document.getElementById("refreshAllBtn");
  var acceptAllIconsBtn = document.getElementById("acceptAllIconsBtn");
  var dismissAllIconsBtn = document.getElementById("dismissAllIconsBtn");
  var floatingAcceptAllBtn = document.getElementById("floatingAcceptAllBtn");
  var floatingDismissAllBtn = document.getElementById("floatingDismissAllBtn");
  var exportSplitGroup = document.getElementById("exportSplitGroup");
  var exportBtn = document.getElementById("exportBtn");
  var exportMenuBtn = document.getElementById("exportMenuBtn") || document.getElementById("exportToggleBtn");
  var exportFolderBtn = document.getElementById("exportFolderBtn");
  var exportChangeFolderBtn = document.getElementById("exportChangeFolderBtn");
  var exportQuickBtn = document.getElementById("exportQuickBtn");
  var exportClipboardBtn = document.getElementById("exportClipboardBtn");
  var importBtn = document.getElementById("importBtn");
  var importFile = document.getElementById("importFile") || document.getElementById("importInput");
  var sidebarToggleBtn = document.getElementById("sidebarToggleBtn");
  var sidebarQuickViews = document.getElementById("sidebarQuickViews");
  var newFolderBtn = document.getElementById("newFolderBtn");
  var inlineNewFolderBtn = document.getElementById("inlineNewFolderBtn");
  var editFolderBtn = document.getElementById("editFolderBtn");
  var deleteFolderBtn = document.getElementById("deleteFolderBtn");
  var folderBulkVisibility = document.getElementById("folderBulkVisibility");
  var folderForm = document.getElementById("folderForm");
  var folderModalClose = document.getElementById("folderModalClose");
  var cancelFolderBtn = document.getElementById("cancelFolderBtn");
  var folderModalBackdrop = document.getElementById("folderModalBackdrop");
  var folderIconTriggerBtn = document.getElementById("folderIconTriggerBtn");
  var folderIconInput = document.getElementById("folderIconInput");
  var folderIconDisplay = document.getElementById("folderIconDisplay");
  var emojiSearchInput = document.getElementById("emojiSearchInput");
  var emojiSearchClear = document.getElementById("emojiSearchClear");
  var osKeyboardHint = document.getElementById("osKeyboardHint");
  var emojiPickerPopover = document.getElementById("emojiPickerPopover");
  var addBookmarksToFolderBtn = document.getElementById("addBookmarksToFolderBtn");
  var addBookmarksModalClose = document.getElementById("addBookmarksModalClose");
  var cancelAddBmBtn = document.getElementById("cancelAddBmBtn");
  var addBookmarksModalBackdrop = document.getElementById("addBookmarksModalBackdrop");
  var addBmSearchInput = document.getElementById("addBmSearchInput");
  var addBmSearchClear = document.getElementById("addBmSearchClear");
  var addBmFilterPills = document.getElementById("addBmFilterPills");
  var addBmSelectAllBtn = document.getElementById("addBmSelectAllBtn");
  var addBmDeselectAllBtn = document.getElementById("addBmDeselectAllBtn");
  var confirmAddBmBtn = document.getElementById("confirmAddBmBtn");
  var healthCheckBtn = document.getElementById("healthCheckBtn");
  var healthModalClose = document.getElementById("healthModalClose");
  var healthModalBackdrop = document.getElementById("healthModalBackdrop");
  var healthStopBtn = document.getElementById("healthStopBtn");
  var healthScanAllBtn = document.getElementById("healthScanAllBtn");
  var healthScanBrokenBtn = document.getElementById("healthScanBrokenBtn");
  var healthSearchInput = document.getElementById("healthSearchInput");
  var healthSearchClear = document.getElementById("healthSearchClear");
  var healthFilterPills = document.getElementById("healthFilterPills");
  var headerLogo = document.querySelector(".logo");
  var cmdPaletteTrigger = document.getElementById("cmdPaletteTrigger");
  function handleToggleInsights(openState) {
    toggleInsightsDrawer(
      openState,
      (id) => visitEntry(id, render),
      (id) => deleteEntry(id, render),
      render
    );
  }
  function handleOpenHealthModal() {
    openHealthModal(
      (id) => openModal(id),
      (id) => deleteEntry(id, render),
      render
    );
  }
  var paletteCallbacks = {
    openAddModal: () => openModal(),
    toggleTheme: () => cycleTheme(render),
    openThemeModal: () => openThemeModal(),
    refreshAllIcons: () => refreshAllIcons(render),
    openHealthModal: () => handleOpenHealthModal(),
    exportData: () => exportToFolderDirect(false),
    triggerImport: () => {
      if (importFile) importFile.click();
    },
    openCatModal: () => openCatModal(render),
    setViewMode: (mode) => setViewMode(mode),
    toggleInsightsDrawer: () => handleToggleInsights(),
    setActiveFolder: (folderId) => setActiveFolder(folderId, render),
    visitEntry: (id) => visitEntry(id, render),
    updateCardsOnly: () => renderCardsOnly(),
    lockApp: () => {
      if (isPasscodeEnabled()) {
        lockApp();
        showLockScreen();
        showToast("App Directory locked");
      } else {
        openSecurityModal();
        showToast("Set a master passcode first to lock");
      }
    },
    openSecurityModal: () => openSecurityModal(),
    openSyncModal: () => openSyncModal(),
    openSettingsModal: (tab) => openSettingsModal(tab)
  };
  function handleSubmit(e) {
    e.preventDefault();
    if (!entryForm || !entryName || !entryUrl) return;
    let valid = true;
    entryForm.querySelectorAll(".error").forEach((el) => el.classList.remove("error"));
    if (!entryName.value.trim()) {
      entryName.classList.add("error");
      valid = false;
    }
    if (!entryUrl.value.trim()) {
      entryUrl.classList.add("error");
      valid = false;
    }
    if (!valid) return;
    const pendingCat = entryCategory ? entryCategory.value.trim() : "";
    if (pendingCat && !state.selectedCategories.includes(pendingCat)) {
      state.selectedCategories.push(pendingCat);
    }
    const selectedFolderIds = [...state.selectedModalFolderIds];
    const data = {
      name: entryName.value.trim(),
      url: entryUrl.value.trim(),
      folderIds: selectedFolderIds,
      folderId: selectedFolderIds[0] || null,
      hiddenFromMain: selectedFolderIds.length > 0 && Boolean(entryHiddenFromMain?.checked),
      categories: [...state.selectedCategories],
      iconUrl: entryIcon ? entryIcon.value.trim() : "",
      description: entryDescription ? entryDescription.value.trim() : "",
      isFavorite: entryFavorite ? entryFavorite.checked : false
    };
    if (state.editingId) {
      updateEntry(state.editingId, data, render);
    } else {
      addEntry(data, render);
    }
    closeModal();
    render();
  }
  if (addBtn) addBtn.addEventListener("click", () => openModal());
  if (modalClose) modalClose.addEventListener("click", closeModal);
  if (cancelBtn) cancelBtn.addEventListener("click", closeModal);
  if (modalBackdrop) {
    modalBackdrop.addEventListener("click", (e) => {
      if (e.target === modalBackdrop) closeModal();
    });
  }
  if (entryForm) entryForm.addEventListener("submit", handleSubmit);
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape") {
      closeModal();
      closeCatModal();
      closeThemeModal();
      closeFolderModal();
      closeCommandPalette();
      closeSettingsModal();
      if (catFilterDropdown) catFilterDropdown.classList.remove("open");
      if (exportSplitGroup) exportSplitGroup.classList.remove("open");
    }
  });
  if (entryCategory) {
    entryCategory.addEventListener("input", () => renderCategorySuggestions());
    entryCategory.addEventListener("focus", () => renderCategorySuggestions());
    entryCategory.addEventListener("keydown", (e) => {
      const isVisible = categorySuggestionsPopup && categorySuggestionsPopup.style.display !== "none";
      const items = categorySuggestionsPopup ? categorySuggestionsPopup.querySelectorAll(".suggestion-item") : [];
      if (e.key === "ArrowDown") {
        if (!isVisible) {
          renderCategorySuggestions();
        } else {
          e.preventDefault();
          setSuggestionHighlight(suggestionHighlightedIndex + 1);
        }
      } else if (e.key === "ArrowUp") {
        if (isVisible) {
          e.preventDefault();
          setSuggestionHighlight(suggestionHighlightedIndex - 1);
        }
      } else if (e.key === "Enter") {
        e.preventDefault();
        if (isVisible && suggestionHighlightedIndex >= 0 && items[suggestionHighlightedIndex]) {
          const nameEl = items[suggestionHighlightedIndex].querySelector(".suggestion-name");
          if (nameEl && nameEl.textContent) addTag(nameEl.textContent);
        } else if (entryCategory.value.trim()) {
          addTag(entryCategory.value);
        }
      } else if (e.key === "Escape") {
        if (isVisible) {
          e.stopPropagation();
          hideCategorySuggestions();
        }
      }
    });
  }
  if (addCategoryBtn) {
    addCategoryBtn.addEventListener("click", () => {
      if (entryCategory && entryCategory.value.trim()) {
        addTag(entryCategory.value);
      }
    });
  }
  var aiSuggestCategoriesBtn = document.getElementById("aiSuggestCategoriesBtn");
  if (aiSuggestCategoriesBtn) {
    aiSuggestCategoriesBtn.addEventListener("click", () => {
      suggestCategoriesWithAI(true);
    });
  }
  var catFilterHighlightedIndex = -1;
  function getCatFilterNavigableItems() {
    if (!catFilterList) return [];
    return Array.from(catFilterList.querySelectorAll(".dropdown-item"));
  }
  function setCatFilterHighlight(newIndex) {
    const items = getCatFilterNavigableItems();
    items.forEach((el) => el.classList.remove("is-focused"));
    if (items.length === 0) {
      catFilterHighlightedIndex = -1;
      return;
    }
    if (newIndex < 0) {
      catFilterHighlightedIndex = items.length - 1;
    } else if (newIndex >= items.length) {
      catFilterHighlightedIndex = 0;
    } else {
      catFilterHighlightedIndex = newIndex;
    }
    const target = items[catFilterHighlightedIndex];
    if (target) {
      target.classList.add("is-focused");
      target.scrollIntoView({ block: "nearest" });
    }
  }
  if (catFilterBtn && catFilterDropdown) {
    catFilterBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      const isOpen = catFilterDropdown.classList.toggle("open");
      if (isOpen && catFilterSearchInput) {
        catFilterHighlightedIndex = -1;
        setTimeout(() => catFilterSearchInput.focus(), 60);
      }
    });
    if (catFilterMenu) {
      catFilterMenu.addEventListener("click", (e) => e.stopPropagation());
    }
    if (catFilterSearchInput) {
      catFilterSearchInput.addEventListener("input", () => {
        catFilterHighlightedIndex = -1;
        populateCategories(renderCardsOnly);
      });
      catFilterSearchInput.addEventListener("keydown", (e) => {
        const items = getCatFilterNavigableItems();
        if (e.key === "ArrowDown") {
          e.preventDefault();
          setCatFilterHighlight(catFilterHighlightedIndex + 1);
        } else if (e.key === "ArrowUp") {
          e.preventDefault();
          setCatFilterHighlight(catFilterHighlightedIndex - 1);
        } else if (e.key === "Enter") {
          e.preventDefault();
          const target = catFilterHighlightedIndex >= 0 && items[catFilterHighlightedIndex] ? items[catFilterHighlightedIndex] : items.length === 1 ? items[0] : null;
          if (target) {
            const cb = target.querySelector('input[type="checkbox"]');
            if (cb) {
              cb.checked = !cb.checked;
              cb.dispatchEvent(new Event("change"));
            }
          }
        } else if (e.key === "Escape") {
          catFilterSearchInput.value = "";
          populateCategories(renderCardsOnly);
          catFilterDropdown.classList.remove("open");
        }
      });
    }
    if (catFilterSearchClearBtn) {
      catFilterSearchClearBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        if (catFilterSearchInput) {
          catFilterSearchInput.value = "";
          catFilterSearchInput.focus();
        }
        populateCategories(renderCardsOnly);
      });
    }
    if (selectAllCatsBtn) {
      selectAllCatsBtn.addEventListener("click", () => {
        const allCats = getAllCategories();
        const query = catFilterSearchInput ? catFilterSearchInput.value.toLowerCase().trim() : "";
        const targetCats = query ? allCats.filter((cat) => cat.toLowerCase().includes(query)) : allCats;
        targetCats.forEach((cat) => state.selectedFilterCategories.add(cat));
        if (catFilterList) {
          catFilterList.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = true);
        }
        updateCatFilterLabel();
        updateMobileCategoryTrackActiveState();
        renderCardsOnly();
      });
    }
    if (clearAllCatsBtn) {
      clearAllCatsBtn.addEventListener("click", () => {
        const query = catFilterSearchInput ? catFilterSearchInput.value.toLowerCase().trim() : "";
        if (query) {
          const allCats = getAllCategories();
          const targetCats = allCats.filter((cat) => cat.toLowerCase().includes(query));
          targetCats.forEach((cat) => state.selectedFilterCategories.delete(cat));
        } else {
          state.selectedFilterCategories.clear();
        }
        if (catFilterList) {
          catFilterList.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = false);
        }
        updateCatFilterLabel();
        updateMobileCategoryTrackActiveState();
        renderCardsOnly();
      });
    }
    if (modeUnionBtn) {
      modeUnionBtn.addEventListener("click", () => {
        state.catFilterMode = "union";
        localStorage.setItem(FILTER_MODE_KEY, "union");
        updateModeToggleUI();
        updateCatFilterLabel();
        updateMobileCategoryTrackActiveState();
        renderCardsOnly();
      });
    }
    if (modeIntersectBtn) {
      modeIntersectBtn.addEventListener("click", () => {
        state.catFilterMode = "intersect";
        localStorage.setItem(FILTER_MODE_KEY, "intersect");
        updateModeToggleUI();
        updateCatFilterLabel();
        updateMobileCategoryTrackActiveState();
        renderCardsOnly();
      });
    }
    if (manageCategoriesBtn) {
      manageCategoriesBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        catFilterDropdown.classList.remove("open");
        openCatModal(render);
      });
    }
  }
  if (catModalClose) catModalClose.addEventListener("click", closeCatModal);
  if (catModalBackdrop) {
    catModalBackdrop.addEventListener("click", (e) => {
      if (e.target === catModalBackdrop) closeCatModal();
    });
  }
  if (catModalSearchInput) {
    catModalSearchInput.addEventListener("input", () => {
      renderCatList(catModalSearchInput.value, render);
    });
    catModalSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        catModalSearchInput.value = "";
        renderCatList("", render);
      }
    });
  }
  if (catModalSearchClearBtn) {
    catModalSearchClearBtn.addEventListener("click", () => {
      if (catModalSearchInput) {
        catModalSearchInput.value = "";
        catModalSearchInput.focus();
      }
      renderCatList("", render);
    });
  }
  if (activeCatFilterBannerClear) {
    activeCatFilterBannerClear.addEventListener("click", () => {
      state.selectedFilterCategories.clear();
      if (catFilterList) {
        catFilterList.querySelectorAll('input[type="checkbox"]').forEach((cb) => cb.checked = false);
      }
      updateCatFilterLabel();
      updateMobileCategoryTrackActiveState();
      renderCardsOnly();
      if (state.isInsightsOpen) renderInsightsDashboard(void 0, void 0, render);
      showToast("Cleared category filter");
    });
  }
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (catFilterDropdown && !catFilterDropdown.contains(target)) {
      catFilterDropdown.classList.remove("open");
    }
    if (tagInputWrapper && !tagInputWrapper.contains(target)) {
      hideCategorySuggestions();
    }
    if (exportSplitGroup && !exportSplitGroup.contains(target)) {
      exportSplitGroup.classList.remove("open");
    }
  });
  if (searchInput) {
    searchInput.addEventListener("input", () => {
      if (searchClearBtn) {
        searchClearBtn.style.display = searchInput.value.trim() ? "inline-flex" : "none";
      }
      renderCardsOnly();
    });
    searchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape" && searchInput.value) {
        searchInput.value = "";
        if (searchClearBtn) searchClearBtn.style.display = "none";
        renderCardsOnly();
      }
    });
  }
  if (searchClearBtn) {
    searchClearBtn.addEventListener("click", () => {
      if (searchInput) {
        searchInput.value = "";
        searchInput.focus();
      }
      searchClearBtn.style.display = "none";
      renderCardsOnly();
    });
  }
  function updateSearchHiddenToggleUI() {
    if (!searchIncludeHiddenBtn) return;
    searchIncludeHiddenBtn.classList.toggle("active", state.includeHiddenInSearch);
    searchIncludeHiddenBtn.setAttribute("aria-pressed", String(state.includeHiddenInSearch));
    searchIncludeHiddenBtn.title = state.includeHiddenInSearch ? "Including hidden collection webpages in search (click to hide)" : "Hidden collection webpages are excluded (click to include in search)";
    const iconSpan = searchIncludeHiddenBtn.querySelector(".search-hidden-icon");
    if (iconSpan) iconSpan.textContent = state.includeHiddenInSearch ? "\u{1F441}\uFE0F" : "\u{1F648}";
  }
  if (searchIncludeHiddenBtn) {
    updateSearchHiddenToggleUI();
    searchIncludeHiddenBtn.addEventListener("click", () => {
      state.includeHiddenInSearch = !state.includeHiddenInSearch;
      updateSearchHiddenToggleUI();
      renderCardsOnly();
    });
  }
  if (sortSelect) {
    sortSelect.addEventListener("change", () => renderCardsOnly());
  }
  if (pinFavoritesBtn) {
    updatePinFavoritesButtonState();
    pinFavoritesBtn.addEventListener("click", () => {
      state.pinFavorites = !state.pinFavorites;
      localStorage.setItem(PIN_FAVORITES_KEY, String(state.pinFavorites));
      updatePinFavoritesButtonState();
      renderCardsOnly();
      showToast(state.pinFavorites ? "Favorites pinned to top \u2B50" : "Natural sort order restored");
    });
  }
  if (viewCardsBtn) viewCardsBtn.addEventListener("click", () => setViewMode("cards"));
  if (viewTableBtn) viewTableBtn.addEventListener("click", () => setViewMode("table"));
  if (viewIconsBtn) viewIconsBtn.addEventListener("click", () => setViewMode("icons"));
  if (insightsToggleBtn) {
    insightsToggleBtn.addEventListener("click", () => handleToggleInsights());
  }
  if (insightsCloseBtn) {
    insightsCloseBtn.addEventListener("click", () => handleToggleInsights(false));
  }
  if (themeToggle) themeToggle.addEventListener("click", () => cycleTheme(render));
  document.querySelectorAll("#themeModeSwitcher [data-theme-mode]").forEach((btn) => {
    btn.addEventListener("click", () => {
      const mode = btn.dataset.themeMode;
      if (mode) setThemeMode(mode, render);
    });
  });
  if (themeCustomizerBtn) themeCustomizerBtn.addEventListener("click", openThemeModal);
  var settingsBtn = document.getElementById("settingsBtn");
  if (settingsBtn) settingsBtn.addEventListener("click", () => openSettingsModal("ai"));
  if (themeModalClose) themeModalClose.addEventListener("click", closeThemeModal);
  if (saveThemeModalBtn) saveThemeModalBtn.addEventListener("click", closeThemeModal);
  if (themeModalBackdrop) {
    themeModalBackdrop.addEventListener("click", (e) => {
      if (e.target === themeModalBackdrop) closeThemeModal();
    });
  }
  var resetAllThemeBtn = document.getElementById("resetAllThemeBtn");
  if (resetAllThemeBtn) resetAllThemeBtn.addEventListener("click", () => resetAllThemeToDefault(render));
  var resetCatColorsBtn = document.getElementById("resetCatColorsBtn");
  if (resetCatColorsBtn) resetCatColorsBtn.addEventListener("click", () => resetCategoryColors(render));
  var autoPaletteCatsBtn = document.getElementById("autoPaletteCatsBtn");
  if (autoPaletteCatsBtn) autoPaletteCatsBtn.addEventListener("click", () => autoColorizeCategories(render));
  var copyThemeJsonBtn = document.getElementById("copyThemeJsonBtn");
  if (copyThemeJsonBtn) copyThemeJsonBtn.addEventListener("click", exportThemeJson);
  var applyThemeJsonBtn = document.getElementById("applyThemeJsonBtn");
  if (applyThemeJsonBtn) applyThemeJsonBtn.addEventListener("click", () => importThemeJson(render));
  document.querySelectorAll(".theme-tab-btn").forEach((btn) => {
    btn.addEventListener("click", () => {
      document.querySelectorAll(".theme-tab-btn").forEach((b) => b.classList.remove("active"));
      document.querySelectorAll(".theme-tab-pane").forEach((p) => p.classList.remove("active"));
      btn.classList.add("active");
      const tabId = btn.getAttribute("data-tab");
      if (tabId) {
        const targetPane = document.getElementById(tabId);
        if (targetPane) targetPane.classList.add("active");
      }
    });
  });
  document.querySelectorAll('.color-picker-item input[type="color"]').forEach((input) => {
    input.addEventListener("input", (e) => {
      const prop = input.getAttribute("data-var");
      const hex = e.target.value;
      if (prop) {
        state.customThemeColors[prop] = hex;
        document.documentElement.style.setProperty(prop, hex);
        const hexInput = input.parentElement?.querySelector(".color-hex-input");
        if (hexInput) hexInput.value = hex;
        localStorage.setItem("appDirectory_customTheme", JSON.stringify(state.customThemeColors));
        notifyOtherTabs("SYNC_THEME");
        renderCardsOnly();
      }
    });
  });
  document.querySelectorAll(".color-hex-input").forEach((input) => {
    const handler = (e) => {
      let val = (e.target?.value || "").trim();
      if (!val.startsWith("#") && (val.length === 3 || val.length === 6)) val = "#" + val;
      const colorPicker = input.parentElement?.querySelector('input[type="color"]');
      const prop = colorPicker ? colorPicker.getAttribute("data-var") : null;
      if (prop && (val.length === 4 || val.length === 7)) {
        state.customThemeColors[prop] = val;
        if (colorPicker) colorPicker.value = val;
        document.documentElement.style.setProperty(prop, val);
        localStorage.setItem("appDirectory_customTheme", JSON.stringify(state.customThemeColors));
        notifyOtherTabs("SYNC_THEME");
        renderCardsOnly();
      }
    };
    input.addEventListener("change", handler);
    input.addEventListener("input", handler);
  });
  if (refreshAllBtn) refreshAllBtn.addEventListener("click", () => refreshAllIcons(render));
  if (acceptAllIconsBtn) acceptAllIconsBtn.addEventListener("click", () => acceptAllPendingIcons(render));
  if (dismissAllIconsBtn) dismissAllIconsBtn.addEventListener("click", () => dismissAllPendingIcons(render));
  if (floatingAcceptAllBtn) floatingAcceptAllBtn.addEventListener("click", () => acceptAllPendingIcons(render));
  if (floatingDismissAllBtn) floatingDismissAllBtn.addEventListener("click", () => dismissAllPendingIcons(render));
  if (exportBtn) {
    exportBtn.addEventListener("click", () => exportData());
  }
  if (exportMenuBtn && exportSplitGroup) {
    exportMenuBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      exportSplitGroup.classList.toggle("open");
    });
  }
  if (exportFolderBtn) {
    exportFolderBtn.addEventListener("click", () => {
      if (exportSplitGroup) exportSplitGroup.classList.remove("open");
      exportToFolderDirect(false);
    });
  }
  if (exportChangeFolderBtn) {
    exportChangeFolderBtn.addEventListener("click", () => {
      if (exportSplitGroup) exportSplitGroup.classList.remove("open");
      exportToFolderDirect(true);
    });
  }
  if (exportQuickBtn) {
    exportQuickBtn.addEventListener("click", () => {
      if (exportSplitGroup) exportSplitGroup.classList.remove("open");
      exportQuickDownload();
    });
  }
  if (exportClipboardBtn) {
    exportClipboardBtn.addEventListener("click", () => {
      if (exportSplitGroup) exportSplitGroup.classList.remove("open");
      exportToClipboard();
    });
  }
  if (importBtn && importFile) {
    importBtn.addEventListener("click", () => importFile.click());
    importFile.addEventListener("change", (e) => {
      const target = e.target;
      if (target.files && target.files[0]) {
        importData(target.files[0], render);
        target.value = "";
      }
    });
  }
  var urlAutofillDebounceTimer = null;
  if (entryUrl) {
    entryUrl.addEventListener("input", () => {
      if (entryIcon && !entryIcon.value.trim()) {
        updateModalIconPreview();
      }
      if (state.editingId) return;
      if (urlAutofillDebounceTimer) clearTimeout(urlAutofillDebounceTimer);
      urlAutofillDebounceTimer = setTimeout(() => {
        const val = entryUrl.value.trim();
        if (val.length > 5 && (val.includes(".") || val.startsWith("localhost"))) {
          autoFillUrlMetadata(false);
        }
      }, 650);
    });
    entryUrl.addEventListener("paste", () => {
      if (state.editingId) return;
      if (urlAutofillDebounceTimer) clearTimeout(urlAutofillDebounceTimer);
      setTimeout(() => autoFillUrlMetadata(false), 50);
    });
    entryUrl.addEventListener("blur", () => {
      if (state.editingId) return;
      const url = entryUrl.value.trim();
      if (url && entryIcon && !entryIcon.value.trim()) {
        updateModalIconPreview();
      }
      if (url && (entryName && !entryName.value.trim() || entryDescription && !entryDescription.value.trim())) {
        autoFillUrlMetadata(false);
      }
    });
  }
  if (autoDetectBtn) {
    autoDetectBtn.addEventListener("click", (e) => {
      e.preventDefault();
      autoFillUrlMetadata(true, true);
    });
  }
  if (entryIcon) {
    entryIcon.addEventListener("input", updateModalIconPreview);
  }
  if (uploadIconBtn && iconFileInput) {
    uploadIconBtn.addEventListener("click", () => iconFileInput.click());
    if (entryIconPreview) {
      entryIconPreview.style.cursor = "pointer";
      entryIconPreview.addEventListener("click", () => iconFileInput.click());
    }
    iconFileInput.addEventListener("change", (e) => {
      const target = e.target;
      if (target.files && target.files[0]) {
        const file = target.files[0];
        const reader = new FileReader();
        reader.onload = (evt) => {
          if (entryIcon && evt.target?.result) {
            entryIcon.value = evt.target.result;
            updateModalIconPreview();
            showToast("Custom icon loaded!");
          }
        };
        reader.readAsDataURL(file);
        target.value = "";
      }
    });
  }
  document.addEventListener("paste", (e) => {
    if (!modalBackdrop || !modalBackdrop.classList.contains("active")) return;
    const items = e.clipboardData?.items;
    if (!items) return;
    for (let i = 0; i < items.length; i++) {
      if (items[i].type && items[i].type.startsWith("image/")) {
        const blob = items[i].getAsFile();
        if (blob) {
          e.preventDefault();
          const reader = new FileReader();
          reader.onload = (evt) => {
            if (entryIcon && evt.target?.result) {
              entryIcon.value = evt.target.result;
              updateModalIconPreview();
              showToast("Pasted image set as icon!");
            }
          };
          reader.readAsDataURL(blob);
          return;
        }
      }
    }
  });
  if (entryIconPreview) {
    entryIconPreview.addEventListener("dragover", (e) => {
      e.preventDefault();
      entryIconPreview.style.borderColor = "var(--accent)";
    });
    entryIconPreview.addEventListener("dragleave", () => {
      entryIconPreview.style.borderColor = "";
    });
    entryIconPreview.addEventListener("drop", (e) => {
      e.preventDefault();
      entryIconPreview.style.borderColor = "";
      if (e.dataTransfer?.files && e.dataTransfer.files[0]) {
        const file = e.dataTransfer.files[0];
        if (file.type.startsWith("image/")) {
          const reader = new FileReader();
          reader.onload = (evt) => {
            if (entryIcon && evt.target?.result) {
              entryIcon.value = evt.target.result;
              updateModalIconPreview();
              showToast("Dropped image set as icon!");
            }
          };
          reader.readAsDataURL(file);
        }
      }
    });
  }
  if (sidebarToggleBtn) {
    sidebarToggleBtn.addEventListener("click", toggleSidebar);
  }
  if (sidebarQuickViews) {
    sidebarQuickViews.querySelectorAll(".sidebar-nav-item").forEach((item) => {
      item.addEventListener("click", () => {
        const fid = item.getAttribute("data-folder-id");
        if (fid) setActiveFolder(fid, render);
      });
    });
  }
  if (newFolderBtn) {
    newFolderBtn.addEventListener("click", () => openFolderModal());
  }
  if (inlineNewFolderBtn) {
    inlineNewFolderBtn.addEventListener("click", () => {
      openFolderModal(null, (newFolderId) => {
        if (!state.selectedModalFolderIds.includes(newFolderId)) {
          state.selectedModalFolderIds.push(newFolderId);
        }
        renderModalCollectionPicker();
        updateHiddenFromMainVisibility();
      });
    });
  }
  if (editFolderBtn) {
    editFolderBtn.addEventListener("click", () => {
      if (isUserCollectionId(state.activeFolderId)) {
        openFolderModal(state.activeFolderId);
      }
    });
  }
  if (deleteFolderBtn) {
    deleteFolderBtn.addEventListener("click", () => {
      if (isUserCollectionId(state.activeFolderId)) {
        deleteFolder(state.activeFolderId, render);
      }
    });
  }
  if (folderBulkVisibility) {
    folderBulkVisibility.addEventListener("click", (e) => {
      const btn = e.target?.closest("[data-bulk-visibility]");
      if (!btn || !isUserCollectionId(state.activeFolderId)) return;
      const action = btn.getAttribute("data-bulk-visibility");
      setCollectionMembersVisibility(state.activeFolderId, action === "hide", render);
    });
  }
  if (folderForm) {
    folderForm.addEventListener("submit", (e) => saveFolderForm(e, render));
  }
  if (folderModalClose) folderModalClose.addEventListener("click", closeFolderModal);
  if (cancelFolderBtn) cancelFolderBtn.addEventListener("click", closeFolderModal);
  if (folderModalBackdrop) {
    folderModalBackdrop.addEventListener("click", (e) => {
      if (e.target === folderModalBackdrop) closeFolderModal();
    });
  }
  if (folderIconTriggerBtn) {
    folderIconTriggerBtn.addEventListener("click", (e) => {
      e.stopPropagation();
      toggleEmojiPicker();
    });
  }
  if (folderIconInput) {
    folderIconInput.addEventListener("input", () => {
      const val = folderIconInput.value.trim();
      if (folderIconDisplay) {
        folderIconDisplay.textContent = val || "\u{1F4C1}";
      }
    });
  }
  if (emojiSearchInput) {
    emojiSearchInput.addEventListener("input", () => {
      const q = emojiSearchInput.value;
      if (emojiSearchClear) {
        emojiSearchClear.style.display = q ? "inline-flex" : "none";
      }
      renderEmojiGrid(activeEmojiCategoryId, q);
    });
    emojiSearchInput.addEventListener("keydown", (e) => {
      if (e.key === "Escape") {
        e.stopPropagation();
        closeEmojiPicker();
      }
    });
  }
  if (emojiSearchClear) {
    emojiSearchClear.addEventListener("click", () => {
      if (emojiSearchInput) emojiSearchInput.value = "";
      emojiSearchClear.style.display = "none";
      renderEmojiGrid(activeEmojiCategoryId, "");
      if (emojiSearchInput) emojiSearchInput.focus();
    });
  }
  if (osKeyboardHint) {
    osKeyboardHint.addEventListener("click", () => {
      closeEmojiPicker();
      if (folderIconInput) {
        folderIconInput.focus();
        folderIconInput.select();
      }
    });
  }
  if (emojiPickerPopover) {
    emojiPickerPopover.addEventListener("click", (e) => e.stopPropagation());
  }
  document.addEventListener("click", (e) => {
    const target = e.target;
    if (emojiPickerPopover && emojiPickerPopover.style.display !== "none") {
      if (!emojiPickerPopover.contains(target) && !folderIconTriggerBtn?.contains(target) && !target?.closest(".emoji-more-btn")) {
        closeEmojiPicker();
      }
    }
  });
  if (addBookmarksToFolderBtn) {
    addBookmarksToFolderBtn.addEventListener("click", () => openAddBookmarksModal(render));
  }
  if (addBookmarksModalClose) addBookmarksModalClose.addEventListener("click", closeAddBookmarksModal);
  if (cancelAddBmBtn) cancelAddBmBtn.addEventListener("click", closeAddBookmarksModal);
  if (addBookmarksModalBackdrop) {
    addBookmarksModalBackdrop.addEventListener("click", (e) => {
      if (e.target === addBookmarksModalBackdrop) closeAddBookmarksModal();
    });
  }
  if (addBmSearchInput) {
    addBmSearchInput.addEventListener("input", () => {
      const q = addBmSearchInput.value.trim();
      setAddBmSearchQuery(q);
      if (addBmSearchClear) addBmSearchClear.style.display = q ? "block" : "none";
      renderAddBookmarksList();
    });
  }
  if (addBmSearchClear) {
    addBmSearchClear.addEventListener("click", () => {
      if (addBmSearchInput) addBmSearchInput.value = "";
      setAddBmSearchQuery("");
      addBmSearchClear.style.display = "none";
      renderAddBookmarksList();
      if (addBmSearchInput) addBmSearchInput.focus();
    });
  }
  if (addBmFilterPills) {
    addBmFilterPills.querySelectorAll(".pill-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        addBmFilterPills.querySelectorAll(".pill-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const source = btn.getAttribute("data-source") || "all";
        setAddBmSourceFilter(source);
        renderAddBookmarksList();
      });
    });
  }
  if (addBmSelectAllBtn) {
    addBmSelectAllBtn.addEventListener("click", () => {
      selectAllBookmarksToMove();
    });
  }
  if (addBmDeselectAllBtn) {
    addBmDeselectAllBtn.addEventListener("click", () => {
      deselectAllBookmarksToMove();
    });
  }
  if (confirmAddBmBtn) {
    confirmAddBmBtn.addEventListener("click", () => confirmMoveBookmarksToFolder(render));
  }
  if (healthCheckBtn) healthCheckBtn.addEventListener("click", () => handleOpenHealthModal());
  if (healthModalClose) healthModalClose.addEventListener("click", closeHealthModal);
  if (healthModalBackdrop) {
    healthModalBackdrop.addEventListener("click", (e) => {
      if (e.target === healthModalBackdrop) closeHealthModal();
    });
  }
  if (healthStopBtn) healthStopBtn.addEventListener("click", stopHealthScan);
  if (healthScanAllBtn) healthScanAllBtn.addEventListener("click", () => startHealthScan(false, render));
  if (healthScanBrokenBtn) healthScanBrokenBtn.addEventListener("click", () => startHealthScan(true, render));
  if (healthSearchInput) {
    healthSearchInput.addEventListener("input", () => {
      const q = healthSearchInput.value.trim();
      setHealthSearchQuery(q);
      if (healthSearchClear) healthSearchClear.style.display = q ? "block" : "none";
      renderHealthModalList();
    });
  }
  if (healthSearchClear) {
    healthSearchClear.addEventListener("click", () => {
      if (healthSearchInput) healthSearchInput.value = "";
      setHealthSearchQuery("");
      healthSearchClear.style.display = "none";
      renderHealthModalList();
      if (healthSearchInput) healthSearchInput.focus();
    });
  }
  if (healthFilterPills) {
    healthFilterPills.querySelectorAll(".pill-filter-btn").forEach((btn) => {
      btn.addEventListener("click", () => {
        healthFilterPills.querySelectorAll(".pill-filter-btn").forEach((b) => b.classList.remove("active"));
        btn.classList.add("active");
        const health = btn.getAttribute("data-health") || "all";
        setHealthFilter(health);
        renderHealthModalList();
      });
    });
  }
  function resetToAllBookmarks() {
    const hadSearch = Boolean(searchInput && searchInput.value);
    const hadCats = state.selectedFilterCategories.size > 0;
    const hadFolder = state.activeFolderId !== "all";
    const hadHiddenSearch = state.includeHiddenInSearch;
    if (searchInput) searchInput.value = "";
    if (searchClearBtn) searchClearBtn.style.display = "none";
    state.includeHiddenInSearch = false;
    updateSearchHiddenToggleUI();
    state.selectedFilterCategories.clear();
    if (catFilterList) {
      catFilterList.querySelectorAll('input[type="checkbox"]').forEach((cb) => {
        cb.checked = false;
      });
    }
    const catSearch = document.getElementById("catFilterSearchInput");
    if (catSearch) catSearch.value = "";
    updateCatFilterLabel();
    updateMobileCategoryTrackActiveState();
    if (hadSearch || hadCats || hadFolder || hadHiddenSearch) {
      state.activeFolderId = "all";
      renderFoldersSidebar(render);
      renderCardsOnly();
    }
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  if (headerLogo) {
    headerLogo.addEventListener("click", (e) => {
      e.preventDefault();
      const target = e.target;
      if (window.innerWidth <= 768 && target?.closest(".logo-icon-box")) {
        const foldersSidebar = document.getElementById("foldersSidebar");
        const isCollapsed = foldersSidebar?.classList.contains("collapsed");
        if (isCollapsed) {
          openMobileFoldersDrawer();
          updateMobileBottomNavActiveTab("folders");
        } else {
          closeMobileFoldersDrawer();
          updateMobileBottomNavActiveTab(
            state.activeFolderId === "favorites" ? "favorites" : isUserCollectionId(state.activeFolderId) ? "folders" : "directory"
          );
        }
        return;
      }
      resetToAllBookmarks();
    });
  }
  var mobileSidebarCloseBtn = document.getElementById("mobileSidebarCloseBtn");
  var mobileSidebarBackdrop = document.getElementById("mobileSidebarBackdrop");
  if (mobileSidebarCloseBtn) {
    mobileSidebarCloseBtn.addEventListener("click", () => {
      closeMobileFoldersDrawer();
    });
  }
  if (mobileSidebarBackdrop) {
    mobileSidebarBackdrop.addEventListener("click", () => {
      closeMobileFoldersDrawer();
    });
  }
  var mobileAddFab = document.getElementById("mobileAddFab");
  if (mobileAddFab) {
    mobileAddFab.addEventListener("click", () => {
      openModal();
    });
  }
  var navTabDirectory = document.getElementById("navTabDirectory");
  var navTabFolders = document.getElementById("navTabFolders");
  var navTabFavorites = document.getElementById("navTabFavorites");
  var navTabInsights = document.getElementById("navTabInsights");
  var navTabSettings = document.getElementById("navTabSettings");
  function updateMobileBottomNavActiveTab(activeTab) {
    const tabs = [navTabDirectory, navTabFolders, navTabFavorites, navTabInsights, navTabSettings];
    tabs.forEach((tab) => tab?.classList.remove("is-active"));
    if (activeTab === "directory") navTabDirectory?.classList.add("is-active");
    else if (activeTab === "folders") navTabFolders?.classList.add("is-active");
    else if (activeTab === "favorites") navTabFavorites?.classList.add("is-active");
    else if (activeTab === "insights") navTabInsights?.classList.add("is-active");
    else if (activeTab === "settings") navTabSettings?.classList.add("is-active");
  }
  if (navTabDirectory) {
    navTabDirectory.addEventListener("click", () => {
      closeMobileFoldersDrawer();
      updateMobileBottomNavActiveTab("directory");
      if (state.isInsightsOpen) handleToggleInsights(false);
      resetToAllBookmarks();
    });
  }
  if (navTabFolders) {
    navTabFolders.addEventListener("click", () => {
      const foldersSidebar = document.getElementById("foldersSidebar");
      const isCollapsed = foldersSidebar?.classList.contains("collapsed");
      if (isCollapsed) {
        openMobileFoldersDrawer();
        updateMobileBottomNavActiveTab("folders");
      } else {
        closeMobileFoldersDrawer();
        updateMobileBottomNavActiveTab(
          state.activeFolderId === "favorites" ? "favorites" : isUserCollectionId(state.activeFolderId) ? "folders" : "directory"
        );
      }
    });
  }
  if (navTabFavorites) {
    navTabFavorites.addEventListener("click", () => {
      closeMobileFoldersDrawer();
      updateMobileBottomNavActiveTab("favorites");
      if (state.isInsightsOpen) handleToggleInsights(false);
      if (state.activeFolderId !== "favorites") {
        state.activeFolderId = "favorites";
        renderFoldersSidebar(render);
        renderCardsOnly();
      }
      window.scrollTo({ top: 0, behavior: "smooth" });
    });
  }
  if (navTabInsights) {
    navTabInsights.addEventListener("click", () => {
      closeMobileFoldersDrawer();
      const isNowOpen = !state.isInsightsOpen;
      handleToggleInsights(isNowOpen);
      if (isNowOpen) {
        updateMobileBottomNavActiveTab("insights");
      } else {
        updateMobileBottomNavActiveTab(state.activeFolderId === "favorites" ? "favorites" : "directory");
      }
    });
  }
  if (navTabSettings) {
    navTabSettings.addEventListener("click", () => {
      closeMobileFoldersDrawer();
      updateMobileBottomNavActiveTab("settings");
      openSettingsModal("ai");
    });
  }
  var settingsModalBackdrop = document.getElementById("settingsModalBackdrop");
  var settingsModalClose = document.getElementById("settingsModalClose");
  var settingsModalCancelBtn = document.getElementById("settingsModalCancelBtn");
  var saveSettingsBtn = document.getElementById("saveSettingsBtn");
  [settingsModalClose, settingsModalCancelBtn, saveSettingsBtn].forEach((btn) => {
    btn?.addEventListener("click", () => {
      updateMobileBottomNavActiveTab(state.activeFolderId === "favorites" ? "favorites" : "directory");
    });
  });
  if (settingsModalBackdrop) {
    settingsModalBackdrop.addEventListener("click", (e) => {
      if (e.target === settingsModalBackdrop) {
        updateMobileBottomNavActiveTab(state.activeFolderId === "favorites" ? "favorites" : "directory");
      }
    });
  }
  if (cmdPaletteTrigger) {
    cmdPaletteTrigger.addEventListener("click", () => openCommandPalette(paletteCallbacks));
  }
  function initMobileScrollControls() {
    const mobileBottomNav = document.getElementById("mobileBottomNav");
    const mobileAddFab2 = document.getElementById("mobileAddFab");
    if (!mobileBottomNav && !mobileAddFab2) return;
    let lastScrollY = window.scrollY;
    let ticking = false;
    let scrollDelta = 0;
    function onScroll() {
      const currentScrollY = Math.max(0, window.scrollY);
      const diff = currentScrollY - lastScrollY;
      if (currentScrollY <= 20) {
        mobileBottomNav?.classList.remove("nav-hidden");
        mobileAddFab2?.classList.remove("fab-hidden");
        scrollDelta = 0;
        lastScrollY = currentScrollY;
        ticking = false;
        return;
      }
      if (diff > 0 && scrollDelta < 0 || diff < 0 && scrollDelta > 0) {
        scrollDelta = diff;
      } else {
        scrollDelta += diff;
      }
      if (scrollDelta > 8) {
        mobileBottomNav?.classList.add("nav-hidden");
        mobileAddFab2?.classList.add("fab-hidden");
      } else if (scrollDelta < -8) {
        mobileBottomNav?.classList.remove("nav-hidden");
        mobileAddFab2?.classList.remove("fab-hidden");
      }
      lastScrollY = currentScrollY;
      ticking = false;
    }
    window.addEventListener("scroll", () => {
      if (!ticking) {
        window.requestAnimationFrame(onScroll);
        ticking = true;
      }
    }, { passive: true });
  }
  function initMobileSwipeFolderGesture() {
    const EDGE_BUFFER_PX = 28;
    const MAX_OPEN_START_X = 180;
    const SWIPE_OPEN_MIN_DX = 36;
    const SWIPE_CLOSE_MIN_DX = -36;
    let touchStartX = 0;
    let touchStartY = 0;
    let isTrackingSwipe = false;
    let gestureHandled = false;
    document.addEventListener("touchstart", (e) => {
      if (window.innerWidth > 768 || e.touches.length !== 1) {
        isTrackingSwipe = false;
        return;
      }
      const target = e.target;
      if (target?.closest("#mobileCategoryTrack") || target?.closest("input, textarea, select") || document.querySelector(".modal-backdrop.active, .command-palette-backdrop.active")) {
        isTrackingSwipe = false;
        return;
      }
      const touch = e.touches[0];
      const foldersSidebar = document.getElementById("foldersSidebar");
      const isDrawerOpen = foldersSidebar && !foldersSidebar.classList.contains("collapsed");
      if (!isDrawerOpen) {
        if (touch.clientX < EDGE_BUFFER_PX || touch.clientX > MAX_OPEN_START_X) {
          isTrackingSwipe = false;
          return;
        }
      }
      touchStartX = touch.clientX;
      touchStartY = touch.clientY;
      isTrackingSwipe = true;
      gestureHandled = false;
    }, { passive: true });
    document.addEventListener("touchmove", (e) => {
      if (!isTrackingSwipe || gestureHandled || e.touches.length !== 1) return;
      const touch = e.touches[0];
      const deltaX = touch.clientX - touchStartX;
      const deltaY = touch.clientY - touchStartY;
      if (Math.abs(deltaY) > Math.abs(deltaX) && Math.abs(deltaY) > 25) {
        isTrackingSwipe = false;
        return;
      }
      const foldersSidebar = document.getElementById("foldersSidebar");
      if (!foldersSidebar) return;
      const isDrawerOpen = !foldersSidebar.classList.contains("collapsed");
      if (!isDrawerOpen && deltaX >= SWIPE_OPEN_MIN_DX && Math.abs(deltaX) > Math.abs(deltaY) * 1.3) {
        gestureHandled = true;
        isTrackingSwipe = false;
        openMobileFoldersDrawer();
        updateMobileBottomNavActiveTab("folders");
      } else if (isDrawerOpen && deltaX <= SWIPE_CLOSE_MIN_DX && Math.abs(deltaX) > Math.abs(deltaY) * 1.25) {
        gestureHandled = true;
        isTrackingSwipe = false;
        closeMobileFoldersDrawer();
        updateMobileBottomNavActiveTab(
          state.activeFolderId === "favorites" ? "favorites" : isUserCollectionId(state.activeFolderId) ? "folders" : "directory"
        );
      }
    }, { passive: true });
    document.addEventListener("touchend", () => {
      isTrackingSwipe = false;
      gestureHandled = false;
    }, { passive: true });
  }
  async function init() {
    responsiveUiController.init({
      onPolarityChange: (polarity) => {
        applyResponsiveUiPalette(polarity);
        syncColorPickersFromDOM();
        renderCardsOnly();
      },
      onOpenSettings: openThemeModal
    });
    initTheme();
    initSidebar();
    updateModeToggleUI();
    setViewMode(state.currentViewMode);
    handleToggleInsights(state.isInsightsOpen);
    await initStorage();
    initTopNavReveal();
    initMobileScrollControls();
    initMobileSwipeFolderGesture();
    initCommandPalette(paletteCallbacks);
    initSettingsModal();
    registerServiceWorker();
    let hasBootstrappedUnlockedState = false;
    const bootstrapUnlockedApp = () => {
      if (hasBootstrappedUnlockedState) return;
      hasBootstrappedUnlockedState = true;
      render();
      cacheExistingIconsOffline(render);
      initExtensionSync(render);
      handleIncomingWebShare();
    };
    await initPasscodeProtection({
      onUnlocked: () => {
        bootstrapUnlockedApp();
      },
      onLocked: () => {
      }
    });
    if (isAppUnlocked()) {
      bootstrapUnlockedApp();
    }
    let isSyncingTheme = false;
    const syncThemeFromExternal = () => {
      if (isSyncingTheme) return;
      isSyncingTheme = true;
      try {
        initTheme();
        updateModeToggleUI();
        syncColorPickersFromDOM();
        renderPresetPalettes();
        renderCardsOnly();
      } finally {
        setTimeout(() => {
          isSyncingTheme = false;
        }, 100);
      }
    };
    onBroadcastMessage(async (data) => {
      if (data.type === "SYNC_DATA") {
        await reloadFromStorage();
        render();
      } else if (data.type === "SYNC_THEME") {
        syncThemeFromExternal();
      }
    });
    window.addEventListener("storage", (e) => {
      if (e.key === "appDirectory_theme" || e.key === "appDirectory_activePreset" || e.key === "appDirectory_customTheme" || e.key === "appDirectory_categoryColors" || e.key === RESPONSIVE_UI_CONFIG_KEY) {
        syncThemeFromExternal();
      }
    });
    window.__APP_SYNC_MANAGER__ = syncManager;
    window.refreshAppDirectoryViews = () => {
      render();
      initSidebar();
      populateCategories();
      populateFolderSelect();
    };
    const cloudSyncBtn = document.getElementById("cloudSyncBtn");
    const syncDotIndicator = document.getElementById("syncDotIndicator");
    if (cloudSyncBtn) {
      cloudSyncBtn.addEventListener("click", openSyncModal);
    }
    syncManager.onStatusChange((status) => {
      if (syncDotIndicator) {
        syncDotIndicator.className = `sync-dot-indicator ${status.state}`;
      }
    });
    syncManager.checkUrlHashForPairing();
    if (syncManager.isConfigured()) {
      syncManager.syncNow().catch((err) => {
        console.warn("[Sync] Launch sync failed:", err);
      });
    }
  }
  function registerServiceWorker() {
    if (typeof window !== "undefined" && "serviceWorker" in navigator && (window.location.protocol === "https:" || window.location.hostname === "localhost" || window.location.hostname === "127.0.0.1")) {
      const register = () => {
        navigator.serviceWorker.register("./sw.js").catch((err) => {
          console.warn("[PWA] Service worker registration failed:", err);
        });
      };
      if (document.readyState === "complete") {
        register();
      } else {
        window.addEventListener("load", register);
      }
    }
  }
  function handleIncomingWebShare() {
    if (typeof window === "undefined") return;
    const search = window.location.search;
    if (!search) return;
    const params = new URLSearchParams(search);
    const rawUrl = params.get("share_url") || params.get("url") || "";
    const rawTitle = params.get("share_title") || params.get("title") || "";
    const rawText = params.get("share_text") || params.get("text") || "";
    if (!rawUrl && !rawText && !rawTitle) return;
    let finalUrl = rawUrl.trim();
    let finalTitle = rawTitle.trim();
    let finalDescription = "";
    if (!finalUrl && rawText) {
      const urlMatch = rawText.match(/https?:\/\/[^\s]+/i);
      if (urlMatch) {
        finalUrl = urlMatch[0];
        const remainder = rawText.replace(finalUrl, "").trim();
        if (!finalTitle && remainder) {
          finalTitle = remainder;
        } else if (remainder) {
          finalDescription = remainder;
        }
      } else {
        finalDescription = rawText;
      }
    } else if (rawText && rawText !== finalUrl) {
      finalDescription = rawText;
    }
    try {
      const cleanUrl = window.location.pathname + window.location.hash;
      window.history.replaceState({}, "", cleanUrl || "/");
    } catch (_) {
    }
    if (finalUrl || finalTitle) {
      setTimeout(() => {
        openModal(null, {
          url: finalUrl,
          name: finalTitle,
          description: finalDescription
        });
      }, 150);
    }
  }
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", () => {
      init();
    });
  } else {
    init();
  }
})();
//# sourceMappingURL=app.js.map
