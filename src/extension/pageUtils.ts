// Shared webpage inspection, URL normalization, and DOM helpers for extension content scripts

export function isExtensionContextValid(): boolean {
  try {
    return (
      typeof chrome !== 'undefined' &&
      typeof chrome.runtime !== 'undefined' &&
      !!chrome.runtime.id
    );
  } catch {
    return false;
  }
}

export function escapeHtml(str: string): string {
  return (str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

const CONTROL_CHAR_REGEX = /[\u0000-\u001F\u007F]/;
const EXPLICIT_SCHEME_REGEX = /^[a-zA-Z][a-zA-Z0-9+.-]*:/;

export function isSafeHttpUrl(url: unknown): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return false;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

export function sanitizeHttpUrl(url: unknown): string | null {
  if (typeof url !== 'string') return null;
  const trimmed = url.trim();
  if (!trimmed || CONTROL_CHAR_REGEX.test(trimmed)) return null;
  if (EXPLICIT_SCHEME_REGEX.test(trimmed)) {
    try {
      const parsed = new URL(trimmed);
      if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
        return parsed.href;
      }
      return null;
    } catch {
      return null;
    }
  }
  try {
    const parsed = new URL('https://' + trimmed);
    if (parsed.protocol === 'http:' || parsed.protocol === 'https:') {
      return parsed.href;
    }
    return null;
  } catch {
    return null;
  }
}

export function sanitizeHexColor(value: unknown, fallback = ''): string {
  if (typeof value !== 'string') return fallback;
  const trimmed = value.trim();
  if (/^#[0-9a-fA-F]{6}$/.test(trimmed)) {
    return trimmed.toLowerCase();
  }
  const shortMatch = trimmed.match(/^#([0-9a-fA-F])([0-9a-fA-F])([0-9a-fA-F])$/);
  if (shortMatch) {
    return `#${shortMatch[1]}${shortMatch[1]}${shortMatch[2]}${shortMatch[2]}${shortMatch[3]}${shortMatch[3]}`.toLowerCase();
  }
  return fallback;
}

export function postSameWindowMessage(payload: unknown): void {
  if (typeof window === 'undefined') return;
  if (window.location.protocol === 'file:') {
    window.dispatchEvent(new CustomEvent('app-directory-bridge-message', { detail: payload }));
    return;
  }
  if (typeof window.postMessage === 'function' && window.location.origin && window.location.origin !== 'null') {
    window.postMessage(payload, window.location.origin);
  }
}

export function getDomain(rawUrl: string): string {
  try {
    const u = new URL(rawUrl);
    return u.hostname.replace(/^www\./, '');
  } catch {
    return rawUrl;
  }
}

export function normalizeUrlForExactComparison(rawUrl: string): string {
  try {
    const trimmed = (rawUrl || '').trim();
    if (!trimmed) return '';
    const parsed = new URL(trimmed);

    // Normalize host: strip leading 'www.' so 'www.site.com/page' matches 'site.com/page'
    const host = parsed.host.toLowerCase().replace(/^www\./, '');

    // Normalize pathname: collapse multiple slashes, strip trailing slash except for root '/'
    let pathname = parsed.pathname.replace(/\/+/g, '/');
    if (pathname.length > 1 && pathname.endsWith('/')) {
      pathname = pathname.slice(0, -1);
    }

    // Sort search parameters and ignore transient analytics/tracking tags (utm_*, ref, fbclid)
    const searchParams = new URLSearchParams(parsed.search);
    const trackingParams = [
      'utm_source',
      'utm_medium',
      'utm_campaign',
      'utm_term',
      'utm_content',
      'fbclid',
      'gclid',
      'ref'
    ];
    for (const p of trackingParams) {
      searchParams.delete(p);
    }
    searchParams.sort();
    const search = searchParams.toString();
    const queryPart = search ? `?${search}` : '';

    return `${parsed.protocol}//${host}${pathname}${queryPart}`.toLowerCase();
  } catch {
    return (rawUrl || '')
      .trim()
      .toLowerCase()
      .replace(/^https?:\/\/(www\.)?/, '')
      .replace(/\/+$/, '');
  }
}

export function detectFavicon(): string {
  const links = Array.from(document.querySelectorAll<HTMLLinkElement>('link[rel*="icon"]'));
  const appleIcon = links.find((l) => l.rel.includes('apple-touch-icon'));
  if (appleIcon && appleIcon.href) return appleIcon.href;

  for (const link of links) {
    if (link.href && !link.href.startsWith('data:')) {
      return link.href;
    }
  }

  return `https://t1.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=${encodeURIComponent(
    window.location.origin
  )}&size=128`;
}

export function attachFaviconFallback(img: HTMLImageElement | null, fallbackHost: string): void {
  if (!img) return;
  img.addEventListener('error', () => {
    if (!img.dataset.fallbackTried && fallbackHost) {
      img.dataset.fallbackTried = '1';
      img.src = `https://icons.duckduckgo.com/ip3/${encodeURIComponent(fallbackHost)}.ico`;
      return;
    }
    if (img.parentElement) {
      img.parentElement.textContent = '🌐';
    }
  });
}
