import { apiOrigin, productionApiOrigin } from './apiOrigin.js';

const localAsset = /^\/(?:images|assets)\//;
const publicImageEndpoint = /^\/api\/(?:gallery\/files\/\d+\/(?:full|thumbnail)\/|rooms\/images\/|shortstays\/)/;
const retiredHost = /^(?:localhost|127(?:\.\d+){3}|\[::1\])$|\.trycloudflare\.com$/i;
const frontendHost = /^(?:www\.)?elparaisohotelltd\.com$|^elparaiso-hotel\.vercel\.app$/i;

export function resolveImageUrl(value, origin = apiOrigin) {
  if (typeof value !== 'string') return '';
  const source = value.trim();
  if (!source || /[\\\r\n\t]/.test(source) || /^[?#]/.test(source)) return '';

  try {
    const base = new URL(origin);
    const url = new URL(source, base);
    if (url.username || url.password || !['http:', 'https:'].includes(url.protocol)) return '';
    if (source.startsWith('/') && localAsset.test(url.pathname) && !source.startsWith('//')) {
      return url.pathname + url.search + url.hash;
    }

    if (publicImageEndpoint.test(url.pathname) &&
      (frontendHost.test(url.hostname) || (retiredHost.test(url.hostname) && url.origin !== base.origin))) {
      return new URL(url.pathname + url.search + url.hash, base).href;
    }

    if (url.protocol === 'http:' && url.hostname === new URL(productionApiOrigin).hostname) {
      url.protocol = 'https:';
    }
    if (url.protocol === 'https:' || (url.origin === base.origin && import.meta.env?.DEV)) return url.href;
  } catch {
    return '';
  }
  return '';
}
