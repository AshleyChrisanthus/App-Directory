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
