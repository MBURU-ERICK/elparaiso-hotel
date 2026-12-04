import { apiOrigin, productionApiOrigin } from './apiOrigin.js';
export { apiOrigin, productionApiOrigin, stagingApiOrigin } from './apiOrigin.js';

export function requestSignal(signal, timeout = 20000) {
  const deadline = AbortSignal.timeout(timeout);
  return signal ? AbortSignal.any([signal, deadline]) : deadline;
}

// MagnaHost's CGI gateway rejects literal hyphens in query strings.
export function apiRequestUrl(path, origin = apiOrigin) {
  const queryAt = path.indexOf('?');
  if (queryAt < 0 || origin !== productionApiOrigin) return origin + path;
  return origin + path.slice(0, queryAt) + path.slice(queryAt).replaceAll('-', '%2D');
}

export async function apiFetch(path, options = {}, timeout) {
  try {
    return await fetch(apiRequestUrl(path), {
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

export { resolveImageUrl as apiMediaUrl } from './imageUrl.js';
