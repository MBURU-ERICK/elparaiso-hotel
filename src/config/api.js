export const productionApiOrigin = 'https://api.elparaisohotelltd.com';
export const stagingApiOrigin = 'https://staging-api.elparaisohotelltd.com';
const env = import.meta.env;
export const apiOrigin = (env?.VITE_API_URL?.trim() ||
  (env?.DEV ? 'http://127.0.0.1:8000' : env?.MODE === 'staging' ? stagingApiOrigin : productionApiOrigin)).replace(/\/+$/, '');

export function requestSignal(signal, timeout = 20000) {
  const deadline = AbortSignal.timeout(timeout);
  return signal ? AbortSignal.any([signal, deadline]) : deadline;
}

export async function apiFetch(path, options = {}, timeout) {
  try {
    return await fetch(`${apiOrigin}${path}`, {
      ...options,
      signal: requestSignal(options.signal, timeout),
    });
  } catch (error) {
    if (options.signal?.aborted || error.name === 'AbortError') throw error;
    if (error.name === 'TimeoutError') {
      const timeoutError = new Error('The connection timed out. Please try again.', { cause: error });
      timeoutError.name = 'TimeoutError';
      throw timeoutError;
    }
    throw new Error('We could not connect. Check your connection and try again.');
  }
}

// Relative API media references resolve at the API origin, never at the SPA route.
export function apiMediaUrl(value) {
  if (typeof value !== 'string' || !value.trim()) return '';
  try {
    const url = new URL(value, apiOrigin);
    if (url.username || url.password) return '';
    if (url.protocol === 'https:' || (env?.DEV && url.protocol === 'http:' && url.origin === apiOrigin)) return url.href;
  } catch { return ''; }
  return '';
}
