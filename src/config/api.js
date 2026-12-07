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

export async function apiFetch(path, options = {}, timeout, retryRead = false) {
  const canRetry = retryRead && ['GET', 'HEAD'].includes((options.method || 'GET').toUpperCase());
  const run = () => fetch(apiRequestUrl(path), {
    ...options,
    cache: retryRead ? 'no-store' : options.cache,
    signal: requestSignal(options.signal, timeout),
  });
  for (let attempt = 0; ; attempt += 1) {
    try {
      const response = await run();
      if (canRetry && !attempt && [502, 503, 504].includes(response.status)) continue;
      return response;
    } catch (error) {
      if (options.signal?.aborted || error.name === 'AbortError') throw error;
      if (canRetry && !attempt) continue;
      if (error.name === 'TimeoutError') {
        const timeoutError = new Error('The connection timed out. Please try again.', { cause: error });
        timeoutError.name = 'TimeoutError';
        throw timeoutError;
      }
      throw new Error('The API could not be reached. Please try again.', { cause: error });
    }
  }
}

let pendingSessionCheck;
export async function checkStaffSession(status) {
  if (typeof window === 'undefined' || ![401, 403].includes(status) || !window.location.pathname.startsWith('/staff/') ||
      window.location.pathname === '/staff/login') return;
  pendingSessionCheck ??= apiFetch('/api/staff/me/', { credentials: 'include', cache: 'no-store' }, 8000)
    .then(response => {
      if (response.status === 401) window.dispatchEvent(new Event('staff-session-expired'));
    })
    .catch(() => {})
    .finally(() => { pendingSessionCheck = undefined; });
  await pendingSessionCheck;
}

export { resolveImageUrl as apiMediaUrl } from './imageUrl.js';
