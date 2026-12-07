import { apiFetch, checkStaffSession } from '../config/api';
export function safeNext(value) {
  if (typeof value !== 'string' || !value.startsWith('/') || value.startsWith('//') || /[\\\r\n]/.test(value)) return '/account';
  try {
    const target = new URL(value, 'https://portal.invalid');
    return target.origin === 'https://portal.invalid' && (/^\/(booking|airbnb|account)(\/|$)/.test(target.pathname) || /^\/(elparaiso-hotel|caanan-resort)\/reservations\/?$/.test(target.pathname)) ? target.pathname + target.search : '/account';
  } catch { return '/account'; }
}
export async function customerRequest(path, options = {}) {
  const method = (options.method || 'GET').toUpperCase();
  const headers = { ...options.headers };
  const staff = path.startsWith('/api/customers/staff/');
  if (!['GET', 'HEAD', 'OPTIONS'].includes(method)) {
    const response = await apiFetch(`/api/customers/auth/csrf/`, { credentials: 'include', signal: options.signal });
    if (!response.ok) throw new Error('Unable to prepare a secure request. Please try again.');
    const { csrfToken } = await response.json();
    if (!csrfToken) throw new Error('Unable to prepare a secure request. Please try again.');
    headers['X-CSRFToken'] = csrfToken;
    if (options.body) headers['Content-Type'] = 'application/json';
  }
  const response = await apiFetch(`${path}`, { ...options, method, headers, credentials: 'include' }, staff ? 12000 : undefined, staff);
  if (!response.ok) {
    if (staff) await checkStaffSession(response.status);
    const data = await response.json().catch(() => ({}));
    const error = new Error(typeof data.detail === 'string' ? data.detail : Object.entries(data).map(([key, value]) => `${key}: ${Array.isArray(value) ? value.join(' ') : String(value)}`).join(' · ') || `Request failed (${response.status})`);
    error.status = response.status; throw error;
  }
  return options.download ? response.blob() : response.status === 204 ? null : response.json();
}
const post = (path, data) => customerRequest(`/api/customers/${path}/`, { method: 'POST', body: JSON.stringify(data) });
export const customerApi = {
  reviewOptions: () => customerRequest('/api/customers/reviews/eligible/'),
  submitReview: data => post('reviews', data),
  completeService: id => post(`staff/requests/${id}/complete`, {}),
  favourites: () => customerRequest('/api/customers/favourite-rooms/'),
  favourite: (room, saved) => customerRequest('/api/customers/favourite-rooms/', { method: saved ? 'POST' : 'DELETE', body: JSON.stringify({ room }) }),
  catalogue: () => customerRequest('/api/customers/catalogue/'),
  packages: () => customerRequest('/api/customers/staff/packages/'),
  createPackage: data => customerRequest('/api/customers/staff/packages/', { method: 'POST', body: JSON.stringify(data) }),
  savePackage: (id, data) => customerRequest(`/api/customers/staff/packages/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  me: signal => customerRequest('/api/customers/auth/me/', { signal }),
  auth: (action, data = {}) => post(`auth/${action}`, data),
  facilities: () => customerRequest('/api/customers/facilities/'),
  list: (resource, page = 1, staff = false, signal) => customerRequest(`/api/customers/${staff ? 'staff/' : ''}${resource}/?page=${page}`, { signal }),
  detail: (resource, id, staff = false, signal) => customerRequest(`/api/customers/${staff ? 'staff/' : ''}${resource}/${id}/`, { signal }),
  create: data => post('requests', data),
  messages: (id, page = 1, staff = false) => customerRequest(`/api/customers/${staff ? 'staff/' : ''}requests/${id}/messages/?page=${page}`),
  reply: (id, body, staff = false) => post(`${staff ? 'staff/' : ''}requests/${id}/messages`, { body }),
  update: (id, data) => customerRequest(`/api/customers/staff/requests/${id}/`, { method: 'PATCH', body: JSON.stringify(data) }),
  issue: (id, data) => post(`staff/requests/${id}/issue-invoice`, data),
  review: (id, data) => post(`invoices/${id}/review`, data),
  void: id => post(`staff/invoices/${id}/void`),
  async download(id, reference, staff = false) {
    const blob = await customerRequest(`/api/customers/${staff ? 'staff/' : ''}invoices/${id}/download/`, { download: true });
    const url = URL.createObjectURL(blob); const link = document.createElement('a');
    link.href = url; link.download = `Elparaiso-invoice-${reference}.html`; link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 10000);
  },
};
