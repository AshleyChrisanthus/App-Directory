import {
  DEFAULT_WEATHER,
  SKY_PALETTES,
  calculateSolarTimeOfDay,
  fetchLiveWeather,
  formatLocationLabel,
  getLocationLocalTimeLabel,
  getSkyPolarity,
  getTimeOfDayLabel,
  loadCachedWeather,
  loadResponsiveUiConfig,
  prefersReducedMotion,
  reverseGeocodeLocation,
  saveResponsiveUiConfig,
  searchLocations,
} from './atmosphereService';
import { renderIconButtonHtml } from '../utils/dom';
import type { ResponsiveUiConfig, SavedLocation, TimeOfDay, WeatherCondition } from './types';

function esc(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&#39;');
}

function getWeatherGlyphSvg(code: number, isDay: boolean, size = 16): string {
  if (code === 0) {
    return isDay
      ? `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#f59e0b" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/></svg>`
      : `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#c7d2fe" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3a6 6 0 0 0 9 9 9 9 0 1 1-9-9Z"/></svg>`;
  }
  if ((code >= 51 && code <= 67) || (code >= 80 && code <= 82)) {
    return `<svg width="${size}" height="${size}" viewBox="0 0 24 24" fill="none" stroke="#38bdf8" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 14.899A7 7 0 1 1 15.71 8h1.79a4.5 4.5 0 0 1 2.5 8.242"/><path d="M16 14v6M8 14v6M12 16v6"/></svg>`;
  }
  if ((code >= 71 && code <= 77) || code === 85 || code === 86) {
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

const SKY_OPTIONS: Array<{ value: 'auto' | TimeOfDay; label: string }> = [
  { value: 'auto', label: 'Auto (Solar)' },
  { value: 'dawn', label: 'Dawn' },
  { value: 'day', label: 'Day' },
  { value: 'goldenHour', label: 'Golden' },
  { value: 'dusk', label: 'Dusk' },
  { value: 'night', label: 'Night' },
];

class ResponsiveUiController {
  private isActive = false;
  private config: ResponsiveUiConfig = loadResponsiveUiConfig();
  private weather: WeatherCondition = loadCachedWeather() || DEFAULT_WEATHER;
  private isRefreshingWeather = false;
  private isDetectingLocation = false;
  private locationError: string | null = null;
  private isPopoverOpen = false;
  private clockTimer: ReturnType<typeof setInterval> | null = null;
  private weatherTimer: ReturnType<typeof setInterval> | null = null;
  private ambientClockTimer: ReturnType<typeof setInterval> | null = null;
  private onPolarityChangeCb: ((polarity: 'light' | 'dark') => void) | null = null;
  private onOpenSettingsCb: (() => void) | null = null;
  private settingsContainerId: string | null = null;
  private lastPolarity: 'light' | 'dark' | null = null;
  private listenersBound = false;

  init(opts?: {
    onPolarityChange?: (polarity: 'light' | 'dark') => void;
    onOpenSettings?: () => void;
  }): void {
    this.onPolarityChangeCb = opts?.onPolarityChange || null;
    this.onOpenSettingsCb = opts?.onOpenSettings || null;

    if (!this.listenersBound && typeof document !== 'undefined') {
      this.listenersBound = true;
      document.addEventListener('visibilitychange', () => this.handleVisibilityOrFocus());
      window.addEventListener('focus', () => this.handleVisibilityOrFocus());
      window.addEventListener('mousedown', (e) => {
        if (!this.isPopoverOpen) return;
        const host = document.getElementById('ruiWeatherPillHost');
        if (host && !host.contains(e.target as Node)) {
          this.isPopoverOpen = false;
          this.renderWeatherPill();
        }
      });
      window.addEventListener('keydown', (e) => {
        if (e.key === 'Escape' && this.isPopoverOpen) {
          this.isPopoverOpen = false;
          this.renderWeatherPill();
        }
      });
      if (typeof window !== 'undefined' && typeof window.matchMedia === 'function') {
        const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
        const onMotionChange = () => {
          if (this.isActive) {
            this.renderAtmosphere();
          }
          if (this.settingsContainerId) {
            this.renderSettingsPanel(this.settingsContainerId);
          }
        };
        if (typeof mq.addEventListener === 'function') {
          mq.addEventListener('change', onMotionChange);
        } else if (typeof (mq as MediaQueryList).addListener === 'function') {
          (mq as MediaQueryList).addListener(onMotionChange);
        }
      }
    }
  }

  getConfig(): ResponsiveUiConfig {
    return this.config;
  }

  getAutoTimeOfDay(): TimeOfDay {
    return calculateSolarTimeOfDay(this.weather, new Date());
  }

  getEffectiveTimeOfDay(): TimeOfDay {
    return this.config.skyOverride === 'auto'
      ? this.getAutoTimeOfDay()
      : this.config.skyOverride;
  }

  getEffectivePolarity(): 'light' | 'dark' {
    return getSkyPolarity(this.getEffectiveTimeOfDay());
  }

  setActive(active: boolean): void {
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

  updateConfig(patch: Partial<ResponsiveUiConfig>): void {
    this.config = { ...this.config, ...patch };
    saveResponsiveUiConfig(this.config);
    if (this.isActive) {
      this.syncPolarityAndRender();
    }
    if (this.settingsContainerId) {
      this.renderSettingsPanel(this.settingsContainerId);
    }
  }

  async selectManualLocation(loc: SavedLocation): Promise<void> {
    this.locationError = null;
    this.config = {
      ...this.config,
      locationMode: 'manual',
      manualLocation: loc,
    };
    saveResponsiveUiConfig(this.config);
    await this.refreshWeather();
    if (this.settingsContainerId) {
      this.renderSettingsPanel(this.settingsContainerId);
    }
  }

  async enableAutoLocation(): Promise<void> {
    this.locationError = null;
    this.config = {
      ...this.config,
      locationMode: 'auto',
    };
    saveResponsiveUiConfig(this.config);
    await this.refreshWeather();
    if (this.settingsContainerId) {
      this.renderSettingsPanel(this.settingsContainerId);
    }
  }

  async enableOneTimeLocation(): Promise<void> {
    this.locationError = null;
    if (this.config.detectedLocation) {
      this.config = {
        ...this.config,
        locationMode: 'once',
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

  async detectOneTimeLocation(): Promise<void> {
    if (this.isDetectingLocation) return;
    this.locationError = null;
    this.config = {
      ...this.config,
      locationMode: 'once',
    };
    saveResponsiveUiConfig(this.config);

    if (typeof navigator === 'undefined' || !navigator.geolocation) {
      this.locationError = 'Geolocation is not supported in this browser.';
      if (this.isActive) this.renderWeatherPill();
      if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);
      return;
    }

    this.isDetectingLocation = true;
    if (this.isActive) this.renderWeatherPill();
    if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);

    try {
      const pos = await new Promise<GeolocationPosition>((resolve, reject) => {
        navigator.geolocation.getCurrentPosition(resolve, reject, { timeout: 10000 });
      });
      const loc = await reverseGeocodeLocation(
        pos.coords.latitude,
        pos.coords.longitude,
        'Local'
      );
      this.config = {
        ...this.config,
        locationMode: 'once',
        detectedLocation: loc,
      };
      saveResponsiveUiConfig(this.config);
      this.locationError = null;
      await this.refreshWeather();
    } catch (err) {
      const geoErr = err as { code?: number } | null;
      switch (geoErr?.code) {
        case 1:
          this.locationError = 'Location permission denied. Allow access and try again.';
          break;
        case 2:
          this.locationError = 'Location unavailable. Please check device location settings.';
          break;
        case 3:
          this.locationError = 'Location request timed out. Please try again.';
          break;
        default:
          this.locationError = 'Unable to detect your location.';
          break;
      }
    } finally {
      this.isDetectingLocation = false;
      if (this.isActive) this.renderWeatherPill();
      if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);
    }
  }

  async refreshWeather(): Promise<void> {
    if (!this.isActive) return;
    this.isRefreshingWeather = true;
    this.renderWeatherPill();
    if (this.settingsContainerId) this.renderSettingsPanel(this.settingsContainerId);

    try {
      if (this.config.locationMode === 'manual') {
        const loc = this.config.manualLocation;
        this.weather = loc
          ? await fetchLiveWeather(loc.lat, loc.lon, loc.name)
          : await fetchLiveWeather();
      } else if (this.config.locationMode === 'once') {
        const loc = this.config.detectedLocation;
        this.weather = loc
          ? await fetchLiveWeather(loc.lat, loc.lon, loc.name)
          : await fetchLiveWeather();
      } else if (typeof navigator !== 'undefined' && navigator.geolocation) {
        this.weather = await new Promise<WeatherCondition>((resolve) => {
          navigator.geolocation.getCurrentPosition(
            async (pos) => resolve(await fetchLiveWeather(pos.coords.latitude, pos.coords.longitude)),
            async () => resolve(await fetchLiveWeather()),
            { timeout: 6000 }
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

  renderSettingsPanel(containerId: string): void {
    this.settingsContainerId = containerId;
    const container = document.getElementById(containerId);
    if (!container) return;

    if (!this.isActive) {
      container.innerHTML = '';
      container.style.display = 'none';
      return;
    }

    container.style.display = 'block';
    const timeOfDay = this.getEffectiveTimeOfDay();
    const autoPhase = this.getAutoTimeOfDay();
    const activeSavedLoc =
      this.config.locationMode === 'manual'
        ? this.config.manualLocation
        : this.config.locationMode === 'once'
          ? this.config.detectedLocation
          : null;

    container.innerHTML = `
      <div class="rui-settings-panel">
        <div class="rui-settings-head">
          <div>
            <div class="rui-settings-title">Responsive UI Atmosphere</div>
            <div class="rui-settings-sub">${esc(this.weather.city)} · ${this.weather.temperature}° ${esc(this.weather.conditionText)} · ${esc(getTimeOfDayLabel(timeOfDay))}</div>
          </div>
          <button type="button" class="btn btn-ghost btn-sm" id="ruiRefreshWeatherBtn">
            ${this.isRefreshingWeather ? 'Refreshing…' : '↻ Refresh'}
          </button>
        </div>

        <div class="rui-settings-block">
          <div class="rui-settings-label-row">
            <span class="rui-settings-label">Location Source</span>
            ${
              activeSavedLoc
                ? `<span class="rui-settings-active-loc">${esc(formatLocationLabel(activeSavedLoc))}</span>`
                : ''
            }
          </div>
          <div class="rui-segmented-three">
            <button type="button" id="ruiLocAutoBtn" class="rui-seg-btn ${this.config.locationMode === 'auto' ? 'active' : ''}">Auto GPS</button>
            <button type="button" id="ruiLocOnceBtn" class="rui-seg-btn ${this.config.locationMode === 'once' ? 'active' : ''}">One-Time GPS</button>
            <button type="button" id="ruiLocManualBtn" class="rui-seg-btn ${this.config.locationMode === 'manual' ? 'active' : ''}">Manual City</button>
          </div>
          ${
            this.config.locationMode === 'once'
              ? `
            <div class="rui-once-loc-row">
              <div class="rui-once-loc-info">
                <strong>${this.config.detectedLocation ? esc(formatLocationLabel(this.config.detectedLocation)) : 'No GPS location saved yet.'}</strong>
                <small>${this.config.detectedLocation ? 'Reused until you manually reload it' : 'Prompts device GPS once and saves your location'}</small>
              </div>
              <button type="button" id="ruiReloadOnceLocBtn" class="rui-once-loc-btn" ${this.isDetectingLocation ? 'disabled' : ''}>
                ${this.isDetectingLocation ? 'Detecting…' : this.config.detectedLocation ? '↻ Reload Location' : 'Detect Location'}
              </button>
            </div>
            ${this.locationError ? `<div class="rui-loc-error">${esc(this.locationError)}</div>` : ''}
          `
              : ''
          }
          ${
            this.config.locationMode === 'manual'
              ? `
            <div class="rui-city-search-wrap">
              <input type="text" id="ruiCitySearchInput" class="rui-city-input" placeholder="Search any city (e.g. Tokyo, London, Sydney)…" autocomplete="off" />
              <div id="ruiCityResults" class="rui-city-results" style="display: none;"></div>
            </div>
          `
              : ''
          }
        </div>

        <div class="rui-settings-block">
          <div class="rui-settings-label-row">
            <span class="rui-settings-label">Sky Phase</span>
            ${this.config.skyOverride === 'auto' ? `<span class="rui-settings-sub">Live: ${esc(getTimeOfDayLabel(autoPhase))}</span>` : ''}
          </div>
          <div class="rui-sky-grid">
            ${SKY_OPTIONS.map(
              (opt) => `
              <button type="button" class="rui-sky-btn ${this.config.skyOverride === opt.value ? 'active' : ''}" data-sky="${opt.value}">
                ${esc(opt.label)}
              </button>
            `
            ).join('')}
          </div>
        </div>

        <div class="rui-settings-block">
          <span class="rui-settings-label">Surface &amp; Effects</span>
          <div class="rui-toggle-list">
            <label class="rui-toggle-row">
              <span>Weather Particles &amp; Stars</span>
              <input type="checkbox" id="ruiToggleFx" ${this.config.weatherEffects ? 'checked' : ''} />
            </label>
            <label class="rui-toggle-row">
              <span>Header Weather &amp; Sky Pill</span>
              <input type="checkbox" id="ruiTogglePill" ${this.config.showWeatherPill ? 'checked' : ''} />
            </label>
            <label class="rui-toggle-row">
              <span>Ambient Clock &amp; Sky Banner</span>
              <input type="checkbox" id="ruiToggleBanner" ${this.config.showAmbientHeader ? 'checked' : ''} />
            </label>
          </div>
        </div>
      </div>
    `;

    document.getElementById('ruiRefreshWeatherBtn')?.addEventListener('click', () => {
      void this.refreshWeather();
    });
    document.getElementById('ruiLocAutoBtn')?.addEventListener('click', () => {
      void this.enableAutoLocation();
    });
    document.getElementById('ruiLocOnceBtn')?.addEventListener('click', () => {
      void this.enableOneTimeLocation();
    });
    document.getElementById('ruiLocManualBtn')?.addEventListener('click', () => {
      this.locationError = null;
      this.updateConfig({ locationMode: 'manual' });
      if (this.config.manualLocation) {
        void this.refreshWeather();
      }
    });
    document.getElementById('ruiReloadOnceLocBtn')?.addEventListener('click', () => {
      void this.detectOneTimeLocation();
    });

    container.querySelectorAll<HTMLButtonElement>('.rui-sky-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sky = (btn.dataset.sky || 'auto') as 'auto' | TimeOfDay;
        this.updateConfig({ skyOverride: sky });
      });
    });

    (document.getElementById('ruiToggleFx') as HTMLInputElement | null)?.addEventListener(
      'change',
      (e) => this.updateConfig({ weatherEffects: (e.target as HTMLInputElement).checked })
    );
    (document.getElementById('ruiTogglePill') as HTMLInputElement | null)?.addEventListener(
      'change',
      (e) => this.updateConfig({ showWeatherPill: (e.target as HTMLInputElement).checked })
    );
    (document.getElementById('ruiToggleBanner') as HTMLInputElement | null)?.addEventListener(
      'change',
      (e) => this.updateConfig({ showAmbientHeader: (e.target as HTMLInputElement).checked })
    );

    const searchInput = document.getElementById('ruiCitySearchInput') as HTMLInputElement | null;
    const resultsEl = document.getElementById('ruiCityResults');
    if (searchInput && resultsEl) {
      let debounceTimer: ReturnType<typeof setTimeout> | null = null;
      searchInput.addEventListener('input', () => {
        if (debounceTimer) clearTimeout(debounceTimer);
        const q = searchInput.value.trim();
        if (q.length < 2) {
          resultsEl.style.display = 'none';
          resultsEl.innerHTML = '';
          return;
        }
        resultsEl.style.display = 'block';
        resultsEl.innerHTML = '<div class="rui-city-status">Searching cities…</div>';
        debounceTimer = setTimeout(async () => {
          const matches = await searchLocations(q);
          if (matches.length === 0) {
            resultsEl.innerHTML = '<div class="rui-city-status">No matching cities found.</div>';
            return;
          }
          resultsEl.innerHTML = matches
            .map(
              (loc, idx) => `
            <button type="button" class="rui-city-option" data-idx="${idx}">
              <span>${esc(formatLocationLabel(loc))}</span>
              <small>${esc(loc.timezone || `${loc.lat.toFixed(1)}, ${loc.lon.toFixed(1)}`)}</small>
            </button>
          `
            )
            .join('');
          resultsEl.querySelectorAll<HTMLButtonElement>('.rui-city-option').forEach((optBtn) => {
            optBtn.addEventListener('click', () => {
              const loc = matches[Number(optBtn.dataset.idx)];
              if (loc) void this.selectManualLocation(loc);
            });
          });
        }, 300);
      });
    }
  }

  private syncPolarityAndRender(): void {
    const polarity = this.getEffectivePolarity();
    const polarityChanged = this.lastPolarity !== polarity;
    this.lastPolarity = polarity;

    document.documentElement.setAttribute('data-mode', 'responsive-ui');
    document.documentElement.setAttribute('data-theme', polarity);
    if (polarityChanged && this.onPolarityChangeCb) {
      this.onPolarityChangeCb(polarity);
    }

    this.renderAtmosphere();
    this.renderWeatherPill();
    this.renderAmbientBanner();
  }

  private handleVisibilityOrFocus(): void {
    if (!this.isActive) return;
    if (document.hidden) {
      this.stopClockTimers();
      return;
    }
    this.syncPolarityAndRender();
    this.startClockTimers();
  }

  private startTimers(): void {
    this.stopTimers();
    this.startClockTimers();
    this.weatherTimer = setInterval(() => {
      if (!document.hidden) void this.refreshWeather();
    }, 15 * 60_000);
  }

  private startClockTimers(): void {
    this.stopClockTimers();
    if (document.hidden) return;
    this.clockTimer = setInterval(() => this.syncPolarityAndRender(), 60_000);
    if (this.config.showAmbientHeader) {
      this.ambientClockTimer = setInterval(() => this.renderAmbientBanner(), 1000);
    }
  }

  private stopClockTimers(): void {
    if (this.clockTimer) {
      clearInterval(this.clockTimer);
      this.clockTimer = null;
    }
    if (this.ambientClockTimer) {
      clearInterval(this.ambientClockTimer);
      this.ambientClockTimer = null;
    }
  }

  private stopTimers(): void {
    this.stopClockTimers();
    if (this.weatherTimer) {
      clearInterval(this.weatherTimer);
      this.weatherTimer = null;
    }
  }

  private unmountDom(): void {
    document.getElementById('ruiAtmosphereRoot')?.remove();
    document.getElementById('ruiWeatherPillHost')?.remove();
    document.getElementById('ruiAmbientBannerHost')?.remove();
    if (this.settingsContainerId) {
      this.renderSettingsPanel(this.settingsContainerId);
    }
  }

  private renderAtmosphere(): void {
    if (!this.isActive || typeof document === 'undefined') return;
    let root = document.getElementById('ruiAtmosphereRoot');
    if (!root) {
      root = document.createElement('div');
      root.id = 'ruiAtmosphereRoot';
      root.className = 'rui-atmosphere';
      root.setAttribute('aria-hidden', 'true');
      document.body.prepend(root);
    }

    const timeOfDay = this.getEffectiveTimeOfDay();
    const palette = SKY_PALETTES[timeOfDay] || SKY_PALETTES.dusk;
    const code = this.weather.conditionCode;
    const isOvercast = code === 3 || code === 45 || code === 48;
    const isRain = (code >= 51 && code <= 67) || (code >= 80 && code <= 82) || code >= 95;
    const isSnow = (code >= 71 && code <= 77) || code === 85 || code === 86;
    const isStorm = code >= 95;
    const fx = this.config.weatherEffects && !prefersReducedMotion();

    const starsHtml =
      fx && timeOfDay === 'night' && !isRain && !isOvercast
        ? `<div class="rui-stars-layer">${Array.from({ length: 32 })
            .map(
              (_, i) =>
                `<div class="rui-star rui-animate-star" style="top:${(i * 19 + 7) % 72}%;left:${(i * 31 + 11) % 94}%;width:${(i % 2) + 1.5}px;height:${(i % 2) + 1.5}px;animation-delay:${(i % 7) * 0.6}s"></div>`
            )
            .join('')}</div>`
        : '';

    const rainHtml =
      fx && isRain
        ? `<div class="rui-rain-layer">${Array.from({ length: 24 })
            .map(
              (_, i) =>
                `<div class="rui-rain-drop rui-animate-rain" style="left:${(i * 4.3) % 100}%;animation-duration:${0.95 + (i % 4) * 0.15}s;animation-delay:${(i % 9) * 0.12}s"></div>`
            )
            .join('')}</div>`
        : '';

    const snowHtml =
      fx && isSnow
        ? `<div class="rui-snow-layer">${Array.from({ length: 20 })
            .map(
              (_, i) =>
                `<div class="rui-snow-flake rui-animate-snow" style="left:${(i * 5.2) % 100}%;width:${(i % 3) + 2.5}px;height:${(i % 3) + 2.5}px;animation-duration:${6 + (i % 4)}s;animation-delay:${(i % 6) * 0.8}s"></div>`
            )
            .join('')}</div>`
        : '';

    root.innerHTML = `
      <div class="rui-sky-layer" style="background:${palette.baseGradient}"></div>
      <div class="rui-sky-layer" style="background:${palette.horizonGlow}"></div>
      <div class="rui-sun-glow" style="top:${palette.sunPosition.top};right:${palette.sunPosition.right};background:${palette.sunGlow}"></div>
      <div class="rui-cloud rui-cloud-1 ${fx ? 'rui-animate-cloud-drift' : ''}" style="background:${palette.cloudTint}"></div>
      <div class="rui-cloud rui-cloud-2 ${fx ? 'rui-animate-cloud-drift' : ''}" style="background:${palette.cloudTint};animation-delay:-12s"></div>
      ${
        isOvercast || isRain
          ? `<div class="rui-sky-layer" style="background:${timeOfDay === 'night' ? 'rgba(2,6,23,0.30)' : 'rgba(100,116,139,0.18)'}"></div>`
          : ''
      }
      ${starsHtml}
      ${rainHtml}
      ${snowHtml}
      ${isStorm && fx ? '<div class="rui-sky-layer" style="background:rgba(30,27,75,0.22);mix-blend-mode:multiply"></div>' : ''}
      <svg class="rui-grain-svg">
        <filter id="rui-sky-grain">
          <feTurbulence type="fractalNoise" baseFrequency="0.8" numOctaves="3" stitchTiles="stitch" />
        </filter>
        <rect width="100%" height="100%" filter="url(#rui-sky-grain)" />
      </svg>
    `;
  }

  private renderWeatherPill(): void {
    const existingHost = document.getElementById('ruiWeatherPillHost');
    if (!this.isActive || !this.config.showWeatherPill) {
      existingHost?.remove();
      return;
    }

    const headerRight = document.querySelector('.header-right');
    if (!headerRight) return;

    let host = existingHost;
    if (!host) {
      host = document.createElement('div');
      host.id = 'ruiWeatherPillHost';
      host.className = 'rui-weather-pill-host';
      const cloudBtn = document.getElementById('cloudSyncBtn');
      if (cloudBtn && cloudBtn.parentElement === headerRight) {
        headerRight.insertBefore(host, cloudBtn);
      } else {
        headerRight.appendChild(host);
      }
    }

    const timeOfDay = this.getEffectiveTimeOfDay();
    const locBadgeLabel =
      this.config.locationMode === 'manual'
        ? 'Manual'
        : this.config.locationMode === 'once'
          ? 'Saved GPS'
          : 'GPS';
    host.innerHTML = `
      <button type="button" id="ruiWeatherPillBtn" class="rui-pill rui-weather-pill" title="${esc(this.weather.city)}: ${this.weather.temperature}° · ${esc(this.weather.conditionText)}">
        ${getWeatherGlyphSvg(this.weather.conditionCode, this.weather.isDay, 15)}
        <span class="rui-weather-temp">${this.weather.temperature}°</span>
        <span class="rui-weather-city">${esc(this.weather.city)}</span>
      </button>
      ${
        this.isPopoverOpen
          ? `
        <div class="rui-sheet rui-weather-popover rui-animate-fade-in">
          <div class="rui-popover-top">
            <div class="rui-popover-loc">
              <strong>${esc(this.weather.city)}</strong>
              <span class="rui-loc-badge">${locBadgeLabel}</span>
            </div>
            <div class="rui-popover-actions">
              ${
                this.config.locationMode === 'once'
                  ? renderIconButtonHtml({
                      id: 'ruiPopoverReloadLocBtn',
                      className: 'rui-popover-icon-btn',
                      ariaLabel: 'Reload device location',
                      title: 'Reload device location (One-Time GPS)',
                      disabled: this.isDetectingLocation,
                      iconHtml: '<svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/></svg>'
                    })
                  : ''
              }
              ${renderIconButtonHtml({
                id: 'ruiPopoverRefreshBtn',
                className: 'rui-popover-icon-btn',
                ariaLabel: this.isRefreshingWeather ? 'Refreshing live weather' : 'Refresh live weather',
                title: 'Refresh live weather',
                iconHtml: this.isRefreshingWeather ? '↻…' : '↻'
              })}
            </div>
          </div>
          <div class="rui-popover-hero">
            <div>
              <div class="rui-popover-big-temp">${this.weather.temperature}°</div>
              <div class="rui-popover-cond">${esc(this.weather.conditionText)}</div>
              <div class="rui-popover-hl">H: ${this.weather.high}° · L: ${this.weather.low}°</div>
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
            ${this.weather.hourly
              .map(
                (h) => `
              <div class="rui-hour-chip">
                <small>${esc(h.time)}</small>
                ${getWeatherGlyphSvg(h.code, h.isDay, 14)}
                <strong>${h.temp}°</strong>
              </div>
            `
              )
              .join('')}
          </div>
          <div class="rui-popover-sky">
            <div class="rui-popover-sky-head">
              <span>Sky (${esc(getTimeOfDayLabel(timeOfDay))})</span>
              <button type="button" id="ruiPopoverOpenSettingsBtn" class="rui-link-btn">Location &amp; FX</button>
            </div>
            <div class="rui-sky-grid">
              ${SKY_OPTIONS.map(
                (opt) => `
                <button type="button" class="rui-sky-btn ${this.config.skyOverride === opt.value ? 'active' : ''}" data-sky="${opt.value}">
                  ${esc(opt.value === 'auto' ? 'Auto' : opt.label)}
                </button>
              `
              ).join('')}
            </div>
          </div>
        </div>
      `
          : ''
      }
    `;

    document.getElementById('ruiWeatherPillBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      this.isPopoverOpen = !this.isPopoverOpen;
      this.renderWeatherPill();
    });
    document.getElementById('ruiPopoverReloadLocBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.detectOneTimeLocation();
    });
    document.getElementById('ruiPopoverRefreshBtn')?.addEventListener('click', (e) => {
      e.stopPropagation();
      void this.refreshWeather();
    });
    document.getElementById('ruiPopoverOpenSettingsBtn')?.addEventListener('click', () => {
      this.isPopoverOpen = false;
      this.renderWeatherPill();
      if (this.onOpenSettingsCb) this.onOpenSettingsCb();
    });
    host.querySelectorAll<HTMLButtonElement>('.rui-sky-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        const sky = (btn.dataset.sky || 'auto') as 'auto' | TimeOfDay;
        this.updateConfig({ skyOverride: sky });
      });
    });
  }

  private renderAmbientBanner(): void {
    const existing = document.getElementById('ruiAmbientBannerHost');
    if (!this.isActive || !this.config.showAmbientHeader) {
      existing?.remove();
      return;
    }

    const mainArea = document.querySelector('.main-content-area');
    if (!mainArea) return;

    let host = existing;
    if (!host) {
      host = document.createElement('div');
      host.id = 'ruiAmbientBannerHost';
      mainArea.prepend(host);
    }

    const clock = getLocationLocalTimeLabel(this.weather.utcOffsetSeconds, new Date());
    const phaseLabel = getTimeOfDayLabel(this.getEffectiveTimeOfDay());

    host.innerHTML = `
      <section class="rui-card rui-ambient-banner" aria-label="Ambient atmosphere summary">
        <div class="rui-ambient-clock">
          <span class="rui-ambient-day">${esc(clock.day)}</span>
          <span class="rui-ambient-time">${esc(clock.monthDay)} · ${esc(clock.time)}</span>
        </div>
        <div class="rui-ambient-weather">
          <div class="rui-ambient-meta">
            <strong>${esc(this.weather.city)} · ${esc(phaseLabel)}</strong>
            <small>${esc(this.weather.conditionText)} · H ${this.weather.high}° / L ${this.weather.low}°</small>
          </div>
          <div class="rui-ambient-temp-pill">
            ${getWeatherGlyphSvg(this.weather.conditionCode, this.weather.isDay, 20)}
            <span>${this.weather.temperature}°</span>
          </div>
        </div>
      </section>
    `;
  }
}

export const responsiveUiController = new ResponsiveUiController();
