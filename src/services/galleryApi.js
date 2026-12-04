import { apiFetch } from '../config/api';
import { staffApi, staffRequest } from './staffApi';
export const galleryCategories = ['rooms', 'restaurant', 'garden', 'airbnb', 'experiences', 'general', 'exterior', 'conference', 'bar', 'lounge', 'kids_zone'];
export const galleryApi = {
  async list({ category = '', featured = false, facility = '', page = 1, signal } = {}) {
    const params = new URLSearchParams({ page });
    if (category) params.set('category', category);
    if (facility) params.set('facility', facility);
    if (featured) params.set('featured', 'true');
    const response = await apiFetch(`/api/gallery/images/?${params}`, { signal });
    if (!response.ok) throw new Error('We could not load the gallery. Please try again.');
    return response.json();
  },
  staffList: (page = 1) => staffRequest(`/api/gallery/staff/images/?page=${page}`),
  async upload(form) {
    await staffApi.csrf();
    return staffRequest('/api/gallery/staff/images/', { method: 'POST', body: form });
  },
  async update(id, data) {
    await staffApi.csrf();
    return staffRequest(`/api/gallery/staff/images/${id}/`, { method: 'PATCH', body: data instanceof FormData ? data : JSON.stringify(data) });
  },
  async remove(id) {
    await staffApi.csrf();
    return staffRequest(`/api/gallery/staff/images/${id}/`, { method: 'DELETE' });
  },
  async reorder(rows) {
    await staffApi.csrf();
    return staffRequest('/api/gallery/staff/images/reorder/', { method: 'POST', body: JSON.stringify(rows) });
  },
};
