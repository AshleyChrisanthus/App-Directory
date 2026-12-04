# Feature: Update Existing Entry Link to Current Webpage from `Alt+K` Palette (Issue #79)

## 📌 Summary
When a saved website or web app moves to a new URL/domain, visiting the new link and pressing `Alt+K` currently offers only open actions (`Current Tab`, `New Tab`, `Background Tab`). Add an in-place **Update Link to Current Page** flow directly inside the `Alt+K` Command Palette so users can select the old entry and migrate its URL without losing its categories, collections, favorite status, or visit count.

---

## 🛠️ Key Capabilities
1. **4th Action in `Alt+K` Action Chooser (`🔄 Update Link to Current Page`, Shortcut `4`):**
   - Shown alongside the 3 open actions whenever a bookmark is selected in `Alt+K`.
   - Automatically disabled with a helpful note (`Already points to this page`) if the selected entry's normalized URL already matches the active tab.
   - Warns if another saved entry in the database already uses the current tab's URL.
2. **Inline Confirmation & Diff View:**
   - Displays `Old URL → New URL` (with editable New URL field pre-filled with the current page).
   - **Title:** Pre-filled with the current page title by default, with a `Keep old name` toggle to restore the existing entry name.
   - **Description History:** Checked by default — appends `Previously: <Old Name> (<Old URL>)` to the existing description (with an editable description preview and toggle).
   - **Favicon Refresh:** Checked by default — updates `iconUrl` from the current page's detected favicon (toggleable).
3. **In-Place Sync Across Extension Cache & Open/Closed App Directory Targets (`UPDATE_BOOKMARK`):**
   - Persists `{ op: 'update', entry: updatePayload }` in `ad_pending_bookmarks` (coalescing multiple pending updates for the same `id` and preserving `op` across multi-origin `MARK_PENDING_INGESTED`).
   - Updates `ad_cached_entries` immediately so subsequent `Alt+K` / `Alt+A` checks reflect the new URL.
   - Updates the matching entry in place by `id` inside App Directory's IndexedDB (`src/modules/extension/sync.ts`), preserving `categories`, `folderIds`, `hiddenFromMain`, `isFavorite`, `visitCount`, `lastVisited`, `dateAdded`, setting `dateModified`, and clearing any stale `health` status from the old URL.
