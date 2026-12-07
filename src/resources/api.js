import { apiRequestUrl } from '../config/api';
import { customerRequest } from '../customer/customerApi';
import { staffRequest } from '../services/staffApi';

export const staffBase = '/api/staff/resources/';
export const serviceNames = {
  general: 'Guest information', rooms: 'Hotel rooms', private_stays: 'Private stays',
  restaurant: 'Restaurant', bar: 'Bar', lounge: 'Lounge', garden: 'Garden',
  kids_zone: 'Kids zone', conference: 'Conference', hotel_rooms: 'Hotel rooms',
};

export function publicResources({ property, service, page } = {}, signal) {
  const filters = new URLSearchParams();
  if (property) filters.set('property', property);
  if (service) filters.set('service', service);
  if (page) filters.set('page', page);
  return customerRequest(`/api/resources/?${filters}`, { signal });
}

export function publicEndpoint(property, slug) {
  return `/api/resources/${encodeURIComponent(property)}/${encodeURIComponent(slug)}/`;
}

export function resourcePublicUrl(resource) {
  return new URL(resource.path, 'https://www.elparaisohotelltd.com').href;
}

export function downloadUrl(resource) {
  return apiRequestUrl(`${publicEndpoint(resource.property, resource.slug)}pdf/`);
}

export function staffResource(path = '', options = {}) {
  return staffRequest(staffBase + path, options);
}

export function downloadBlob(blob, name) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = name;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}
