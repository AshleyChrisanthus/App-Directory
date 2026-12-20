<div align="center">

<img src="icons/icon-192.png" alt="App Directory Icon" width="88" height="88" />

# App Directory

**Privacy-first, local-first bookmark manager and web application launcher** with zero runtime dependencies, glassmorphic theming, two-stage AI auto-tagging, end-to-end encrypted cloud sync, and a companion Chrome extension.

![TypeScript](https://img.shields.io/badge/TypeScript-5.7-3178C6?style=flat-square&logo=typescript&logoColor=white)
![Zero Runtime Dependencies](https://img.shields.io/badge/Runtime_Dependencies-0-10b981?style=flat-square)
![PWA Ready](https://img.shields.io/badge/PWA-Offline_Ready-0a84ff?style=flat-square)
![Chrome Extension MV3](https://img.shields.io/badge/Chrome_Extension-Manifest_V3-f59e0b?style=flat-square&logo=googlechrome&logoColor=white)
![E2EE AES-GCM-256](https://img.shields.io/badge/Cloud_Sync-AES--GCM--256_E2EE-8b5cf6?style=flat-square)

[Features](#key-features) • [Getting Started](#getting-started) • [Chrome Extension](#chrome-companion-extension) • [Sync & AI Setup](#optional-setup-self-hosted-e2ee-sync--ai-tagging) • [Shortcuts](#keyboard-shortcuts) • [Architecture](#architecture--project-structure) • [Privacy](#privacy--data-storage)

</div>

---

## Key Features

### Organization & Multiple Views
- **Three Layout Modes:** Switch seamlessly between **Bento Cards** (with cursor-tracking radial spotlight glow), **Compact Table** (for sorting, audits, and dense scanning), and **Speed Dial Icons Grid**.
- **Multi-Membership Collections (Folders):** Assign any webpage to one or more custom folders with custom emojis, color accents, and drag-and-drop organization. Toggle **Hide from Main View** per bookmark to keep specialized collections tidy while optionally revealing them in search.
- **Category Tagging & Multi-Filter:** Filter across multiple tags with **Union (`ANY`)** or **Intersection (`ALL`)** matching modes, assign per-category colors or auto-colorize them, and rename/merge/clean up tags in the Category Manager.
- **Favorites Pinning, Search & Sorting:** Pin starred favorites to the top, search across titles, URLs, notes, and tags, and sort by Date Added, Name (A–Z), Visit Frequency, or Recent Activity.
- **Mobile-First Experience:** Responsive bottom navigation bar, swipeable slide-over folders drawer, and horizontally scrollable category filter chips.
- **Progressive Web App (PWA):** Installable as a standalone app with offline Service Worker caching ([`sw.js`](sw.js)) and Web Share Target support ([`manifest.webmanifest`](manifest.webmanifest)).

### Spotlight Command Palette (`Ctrl+K` / `Cmd+K`)
- Instant keyboard-driven fuzzy search across saved websites, collections, and built-in quick actions (add website, cycle theme, open theme customizer, run link health check, toggle insights, export/import, lock app, open sync or AI settings).

### Theme Engine & Native Responsive UI Mode
- **Light, Dark & Responsive UI Modes:** Toggle between Light, Dark, or **Responsive UI** directly from the header or theme customizer.
- **7 Curated Glassmorphic Presets:** *Modern Apple*, *Ocean Sapphire*, *Cyberpunk Neon*, *Emerald Forest*, *Sunset Amber*, *Rose Velvet*, and *Nordic Frost* — plus granular CSS variable color pickers and JSON theme export/import.
- **Native Responsive UI Mode:** Living sky backdrop with automatic solar polarity across **Dawn**, **Day**, **Golden Hour**, **Dusk**, and **Night** (or manual sky override), subtle ambient weather effects, a live weather pill powered by Open-Meteo, and three location modes: **Auto GPS**, **One-Time GPS**, and **Manual City Picker**.

### Two-Stage AI Taxonomy Classifier (Optional BYOK)
- **Bring Your Own Key (Google Gemini):** Configure your own Google AI Studio key locally in the browser to automatically classify saved webpages against your existing category taxonomy.
- **Stage 1 Fast Path (`gemini-decision-2`):** Evaluates all existing categories plus a `needs_new_tag` routing predicate in a single fast forward pass.
- **Stage 2 Generative Fallback:** Routes to configurable generative Gemini models (default `gemini-3.5-flash-lite` with a customizable fallback chain) only when a new category needs to be proposed.
- **Web Search Grounding & Duplicate Guard:** Optional **Brave Search API** grounding for sparse or auth-walled pages, plus exact-URL duplicate detection to avoid wasting AI quota.

### Companion Chrome Extension (Manifest V3)
- **`Alt+A` / `Alt+S` In-Page Quick-Add Modal:** Injects an isolated Shadow-DOM modal onto any webpage with auto-extracted title, URL, favicon, meta description, AI auto-tagging, and real-time sync to an open App Directory tab (or automatic offline queueing via `chrome.storage.local`).
- **`Alt+K` Global Quick Command Palette:** Search and launch your saved directory from any webpage — open in **Current Tab** (`Enter` / `1`), **New Tab** (`Ctrl+Enter` / `2`), **New Background Tab** (`Shift+Enter` / `3`), or **Update Link to Current Page** (`4`) to update an existing entry's URL in place.

### Zero-Knowledge End-to-End Encrypted Cloud Sync (Optional)
- **Client-Side AES-GCM 256-Bit Encryption:** Built on the browser's Web Crypto API with fresh random 12-byte IVs and PBKDF2-SHA256 key derivation (`100,000` iterations). The server only ever receives opaque encrypted envelopes.
- **QR Pairing & Conflict Resolution:** Link devices quickly via generated QR codes and a built-in camera QR scanner, backed by a tombstone-aware merge engine.
- **Pluggable Storage Backends:** Connect a self-hosted **Cloudflare Worker + KV** (reference script in [`server/cloudflare-sync-worker.js`](server/cloudflare-sync-worker.js)), a **Supabase** `sync_vaults` PostgREST table, or any compatible REST locker endpoint.

### Privacy, Backup & Maintenance
- **Master Passcode Lock:** Salted SHA-256 client-side lock screen with session unlock and optional "Remember Device" token.
- **Direct Folder Backups:** Uses the File System Access API with a persistent IndexedDB directory handle for one-click timestamped JSON backups into a local folder, alongside Quick Download and Clipboard export.
- **Universal Importer:** Import App Directory JSON backups or standard Netscape HTML bookmark exports (Chrome, Firefox, Edge, Safari, Brave) with URL normalization and automatic duplicate skipping.
- **Link Health Checker:** Non-blocking reachability scanner with domain circuit breaking, status filtering (*Healthy*, *Broken*, *Untested*), and inline edit/delete controls.
- **Batch Icon Refresh & Usage Insights:** Refresh favicons with a preview/accept/dismiss workflow, cache icons offline, upload custom icons, and inspect launch metrics, top apps, category distribution, and dormant links in the expandable Insights drawer.

---

## Getting Started

### Prerequisites
- [Node.js](https://nodejs.org/) 18+ and `npm`

### Build & Run Locally

```bash
git clone <repository-url>
cd App-Directory
npm install
npm run build:all
```

Once built, launch App Directory in either of two ways:
1. **Static HTTP Server (Recommended for full PWA, Service Worker, and Web Crypto support):**
   ```bash
   npx serve .
   # or
   python -m http.server 8080
   ```
   Then open `http://localhost:8080` (or the port printed by `serve`).
2. **Direct Local File:** Open `index.html` directly in your browser.

### Available Scripts

| Script | Command | Description |
| :--- | :--- | :--- |
| `build` | `npm run build` | Bundles `src/main.ts` into `app.js` with source maps via `esbuild` |
| `build:extension` | `npm run build:extension` | Bundles Chrome extension scripts (`background`, `content`, `bridge`) into `extension/dist` |
| `build:all` | `npm run build:all` | Builds both the web application and Chrome companion extension |
| `typecheck` | `npm run typecheck` | Runs TypeScript type checking (`tsc --noEmit`) |
| `watch` | `npm run watch` | Watches and rebuilds `app.js` on source changes |
| `deploy` | `npm run deploy` | Runs the static deployment helper script (`scripts/deploy_herenow.js`) |

---

## Chrome Companion Extension

Install the **App Directory Companion** extension in Chrome or Chromium-based browsers:

1. Build the extension bundle:
   ```bash
   npm run build:extension
   ```
2. Open `chrome://extensions/` and enable **Developer mode** (top-right).
3. Click **Load unpacked** and select `<path-to-repo>/extension`.
4. *(Required if using `file://` URLs)* Click **Details** on the extension card and enable **Allow access to file URLs**.

See [`extension/README.md`](extension/README.md) for full extension usage, hotkey customization, and sync details.

---

## Optional Setup: Self-Hosted E2EE Sync & AI Tagging

### 1. Self-Hosted E2EE Cloud Sync
App Directory includes a zero-knowledge reference worker in [`server/cloudflare-sync-worker.js`](server/cloudflare-sync-worker.js):
- **Cloudflare Workers + KV:** Create a KV namespace named `SYNC_VAULTS`, bind it to `SYNC_VAULTS` in your Worker settings, and deploy [`server/cloudflare-sync-worker.js`](server/cloudflare-sync-worker.js). Paste your Worker URL into App Directory's **Cloud Sync** modal (or copy [`.env.example`](.env.example) to `.env.local` and set `SYNC_WORKER_URL` to pre-fill a default endpoint in local builds).
- **Supabase:** Create a `sync_vaults` table with `vault_id text primary key`, `envelope jsonb not null`, and `updated_at timestamptz default now()`, then enter your Supabase project URL and anon key in the **Cloud Sync** modal.

### 2. AI Auto-Tagging (Google Gemini & Brave Search)
1. Open **Settings** in App Directory (or click the **⚙️** icon inside the extension modal).
2. Enter your [Google AI Studio](https://aistudio.google.com/app/apikey) API key, choose your preferred generative fallback models, and optionally toggle the `gemini-decision-2` fast-path.
3. *(Optional)* Add a [Brave Search API](https://brave.com/search/api/) key to ground classification on sparse or auth-walled webpages.

---

## Keyboard Shortcuts

### Web Application

| Shortcut | Action |
| :--- | :--- |
| `Ctrl + K` / `Cmd + K` | Open Spotlight Command Palette |
| `ArrowUp` / `ArrowDown` | Navigate command palette or category suggestions |
| `Enter` | Execute selected item or add highlighted category tag |
| `Escape` | Close active modal, dropdown, or command palette |

### Companion Chrome Extension

| Shortcut | Context | Action |
| :--- | :--- | :--- |
| `Alt + A` / `Alt + S` | Any webpage | Open In-Page **Add Website** modal |
| `Ctrl + Enter` | Add Website modal | Save bookmark to App Directory |
| `Alt + K` | Any webpage | Open **Quick Command Palette** |
| `Enter` / `1` | `Alt + K` palette | Open selected bookmark in **Current Tab** |
| `Ctrl + Enter` / `2` | `Alt + K` palette | Open selected bookmark in **New Tab** |
| `Shift + Enter` / `3` | `Alt + K` palette | Open selected bookmark in **Background Tab** |
| `4` | `Alt + K` palette | **Update Link** of selected bookmark to the active tab's URL |
| `Escape` | Extension modals | Dismiss modal or return to search |

---

## Architecture & Project Structure

App Directory is written in strict TypeScript and bundled with `esbuild` into a dependency-free browser application (`app.js`) and Manifest V3 extension (`extension/dist`). Visual tokens and UI component specs are documented in [`DESIGN.md`](DESIGN.md).

```text
App Directory/
├── index.html                  # App shell, modals, lock screen & PWA registration
├── style.css                   # Glassmorphic theme tokens, responsive layouts & views
├── sw.js                       # Service Worker for offline PWA caching
├── manifest.webmanifest        # PWA manifest & Web Share Target configuration
├── DESIGN.md                   # Design system tokens & Stitch UI specification
├── src/
│   ├── main.ts                 # Application entry point & event wiring
│   ├── core/                   # State, constants, IndexedDB wrapper, storage & queues
│   ├── modules/
│   │   ├── bookmarks/          # CRUD, filtering/sorting & Bento/Table/Icon renderers
│   │   ├── categories/         # Tag management, autocomplete & Union/Intersection filter
│   │   ├── command-palette/    # Ctrl+K Spotlight Command Palette
│   │   ├── extension/          # Bridge sync listener for the Chrome extension
│   │   ├── folders/            # Multi-membership collections sidebar & emoji picker
│   │   ├── health/             # Link health checker & circuit-broken URL scanner
│   │   ├── icons/              # Favicon picker, batch refresh & offline icon caching
│   │   ├── insights/           # Expandable usage analytics & dormant link drawer
│   │   ├── io/                 # Direct-folder JSON backups & Netscape HTML importer
│   │   ├── navigation/         # Smart-reveal floating top navigation
│   │   ├── security/           # Salted SHA-256 master passcode lock screen
│   │   ├── settings/           # AI settings modal, model discovery & classifier
│   │   ├── sync/               # AES-GCM E2EE crypto, merger, QR pairing & backends
│   │   └── theme/              # 7 theme presets, customizer & JSON theme import/export
│   ├── responsive-ui/          # Living sky, solar polarity, weather & location service
│   ├── extension/              # MV3 background worker, content modal, bridge & AI pipeline
│   ├── types/                  # Shared TypeScript interfaces
│   └── utils/                  # DOM helpers, auto-fill, collections & icon utilities
├── extension/                  # Chrome Extension manifest, icons & bundled dist/
├── server/                     # Reference Cloudflare Worker for E2EE sync vaults
├── scripts/                    # Cache-busting, PWA icon generator & deploy helpers
└── icons/                      # App & PWA icons
```

---

## Privacy & Data Storage

- **Local-First Persistence:** Bookmarks and collections are stored locally in **IndexedDB** with `localStorage` fallback and synchronized across open tabs via `BroadcastChannel`.
- **Private Local Backups:** The `exports/` directory is excluded via `.gitignore` so personal backup snapshots are never tracked by Git.
- **Zero-Knowledge Sync:** When cloud sync is enabled, payloads are encrypted in the browser with `AES-GCM-256` before leaving your device.
- **Direct BYOK Requests:** Optional AI and search API keys remain in local browser storage and are sent directly from your browser only to the configured API endpoints (Google Gemini / Brave Search).
