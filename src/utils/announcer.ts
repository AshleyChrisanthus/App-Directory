/**
 * Shared off-screen ARIA live region announcer (WCAG 2.2 SC 4.1.3 / ARIA19 / ARIA22).
 * Uses persistent .sr-only DOM containers in index.html so VoiceOver/NVDA never drop
 * announcements from display:none toggling, and clears via rAF so repeated identical
 * messages announce reliably.
 */

export type AnnouncementPoliteness = 'polite' | 'assertive';

const debounceTimers = new Map<string, ReturnType<typeof setTimeout>>();
const lastThrottleTime = new Map<string, number>();
const pendingThrottleTimers = new Map<string, ReturnType<typeof setTimeout>>();

function writeRegion(regionId: string, message: string): void {
  if (typeof document === 'undefined') return;
  const trimmed = message.trim();
  if (!trimmed) return;
  const region = document.getElementById(regionId);
  if (!region) return;

  region.textContent = '';
  const schedule =
    typeof window !== 'undefined' && typeof window.requestAnimationFrame === 'function'
      ? window.requestAnimationFrame.bind(window)
      : (cb: () => void) => setTimeout(cb, 16);

  schedule(() => {
    region.textContent = trimmed;
  });
}

export function announce(message: string, politeness: AnnouncementPoliteness = 'polite'): void {
  writeRegion(politeness === 'assertive' ? 'a11yLiveAssertive' : 'a11yLivePolite', message);
}

export function announcePolite(message: string): void {
  writeRegion('a11yLivePolite', message);
}

export function announceAssertive(message: string): void {
  writeRegion('a11yLiveAssertive', message);
}

/**
 * Debounces rapid announcements (e.g., search match counts while typing) so speech
 * queues stay responsive and announce once input settles.
 */
export function announceDebounced(
  key: string,
  message: string,
  delayMs = 400,
  politeness: AnnouncementPoliteness = 'polite'
): void {
  const existing = debounceTimers.get(key);
  if (existing !== undefined) {
    clearTimeout(existing);
  }
  const timer = setTimeout(() => {
    debounceTimers.delete(key);
    announce(message, politeness);
  }, delayMs);
  debounceTimers.set(key, timer);
}

/**
 * Throttles continuous worker progress updates (e.g., icon refresh, health scan)
 * while guaranteeing the final/forced message always announces.
 */
export function announceThrottled(
  key: string,
  message: string,
  intervalMs = 3000,
  force = false,
  politeness: AnnouncementPoliteness = 'polite'
): void {
  const pending = pendingThrottleTimers.get(key);
  if (pending !== undefined) {
    clearTimeout(pending);
    pendingThrottleTimers.delete(key);
  }

  const now = Date.now();
  const last = lastThrottleTime.get(key) ?? 0;

  if (force || now - last >= intervalMs) {
    lastThrottleTime.set(key, now);
    announce(message, politeness);
    return;
  }

  const remaining = intervalMs - (now - last);
  const timer = setTimeout(() => {
    pendingThrottleTimers.delete(key);
    lastThrottleTime.set(key, Date.now());
    announce(message, politeness);
  }, remaining);
  pendingThrottleTimers.set(key, timer);
}

export function clearAnnouncementTimers(): void {
  debounceTimers.forEach(t => clearTimeout(t));
  debounceTimers.clear();
  pendingThrottleTimers.forEach(t => clearTimeout(t));
  pendingThrottleTimers.clear();
  lastThrottleTime.clear();
}
