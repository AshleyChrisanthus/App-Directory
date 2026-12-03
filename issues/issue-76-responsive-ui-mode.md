# Feature: Native `Responsive UI` Mode — Living Sky, Solar Polarity & Frosted Surfaces (Issue #76)

## 📌 Summary
Add **Responsive UI** as a first-class 3rd appearance mode (`dark` | `light` | `responsive-ui`) alongside Light and Dark modes, bringing a living painterly sky atmosphere, location-synced weather & solar polarity, squircle corner radii (`28px` cards, `32px` modals, capsule buttons & search), frosted translucent glass surfaces, a compact header Weather & Sky pill with forecast popover, and an optional ambient clock & weather banner.

---

## 🛠️ Key Capabilities
1. **Portable `src/responsive-ui/` Module (Vanilla TS):**
   - `types.ts` & `atmosphereService.ts`: Open-Meteo live weather & forecast, Open-Meteo geocoding city search, BigDataCloud reverse geocoding, and location-accurate solar phase computation (`dawn`, `day`, `goldenHour`, `dusk`, `night`) using real `sunrise` / `sunset` and `utc_offset_seconds`.
   - `controller.ts`: Visibility-aware 1-minute solar clock ticker + 15-minute weather refresh, dynamic `data-mode="responsive-ui"` and sky-synced `data-theme="light" | "dark"` polarity switching, header weather pill + forecast popover, optional ambient banner, and interactive settings panel inside `#themeModal`.
2. **Theme System & UI Integration:**
   - Extended `ThemeMode` to `'dark' | 'light' | 'responsive-ui'` in `src/types/theme.ts` and `src/modules/theme/theme.ts`.
   - Added 3-way Appearance Mode Switcher (`Light` | `Dark` | `Responsive UI`) and `#ruiSettingsContainer` in `index.html`.
   - Appended scoped `[data-mode="responsive-ui"]` frosted glass, squircle radii, floating header chrome, and atmospheric animation rules to `style.css`.
   - Wired `responsiveUiController` lifecycle, cross-tab `storage` sync, and `#themeModeSwitcher` events in `src/main.ts`.
