export interface UrlToDataUrlOptions {
  timeoutMs?: number;
  signal?: AbortSignal;
}

const DEFAULT_ICON_TIMEOUT_MS = 4000;

async function fetchWithTimeout(
  url: string,
  timeoutMs: number,
  externalSignal?: AbortSignal
): Promise<Response> {
  const controller = new AbortController();
  let timedOut = false;

  const onExternalAbort = () => {
    controller.abort(externalSignal?.reason);
  };

  if (externalSignal) {
    if (externalSignal.aborted) {
      throw externalSignal.reason || new DOMException('Aborted', 'AbortError');
    }
    externalSignal.addEventListener('abort', onExternalAbort, { once: true });
  }

  const timer = setTimeout(() => {
    timedOut = true;
    controller.abort(new DOMException(`Icon request timed out after ${timeoutMs}ms`, 'TimeoutError'));
  }, timeoutMs);

  try {
    return await fetch(url, { mode: 'cors', signal: controller.signal });
  } catch (err) {
    if (timedOut) {
      throw new Error(`Icon fetch timed out (${timeoutMs}ms)`);
    }
    throw err;
  } finally {
    clearTimeout(timer);
    if (externalSignal) {
      externalSignal.removeEventListener('abort', onExternalAbort);
    }
  }
}

export async function urlToDataUrl(
  imageUrl?: string | null,
  options: UrlToDataUrlOptions = {}
): Promise<string> {
  if (!imageUrl || imageUrl.startsWith('data:')) {
    return imageUrl || '';
  }

  const timeoutMs = options.timeoutMs ?? DEFAULT_ICON_TIMEOUT_MS;
  const signal = options.signal;

  const blobToDataUrl = (blob: Blob): Promise<string> =>
    new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });

  // Strategy 1: Direct fetch with CORS + timeout
  try {
    if (signal?.aborted) return imageUrl;
    const resp = await fetchWithTimeout(imageUrl, timeoutMs, signal);
    if (resp.ok) {
      const blob = await resp.blob();
      if (blob && blob.size > 0) {
        const dataUrl = await blobToDataUrl(blob);
        if (dataUrl && dataUrl.startsWith('data:image')) return dataUrl;
      }
    }
  } catch (_) {}

  // Strategy 2: Open CORS image proxy (images.weserv.nl) + timeout
  try {
    if (signal?.aborted) return imageUrl;
    const cleanUrl = imageUrl.replace(/^https?:\/\//i, '');
    const proxyUrl = `https://images.weserv.nl/?url=${encodeURIComponent(cleanUrl)}&w=128&output=png`;
    const resp = await fetchWithTimeout(proxyUrl, timeoutMs, signal);
    if (resp.ok) {
      const blob = await resp.blob();
      if (blob && blob.size > 0) {
        const dataUrl = await blobToDataUrl(blob);
        if (dataUrl && dataUrl.startsWith('data:image')) return dataUrl;
      }
    }
  } catch (_) {}

  // Fallback to original URL
  return imageUrl;
}
