import { apiMediaUrl, apiOrigin, productionApiOrigin } from '../config/api.js';
import { unitPhotos } from '../utils/unitPhotos.js';
import { bookingPath, propertyPath, resort } from './properties.js';

export function accommodationPhotos(room) {
  if (!room) return [];
  return [...new Set([apiMediaUrl(room.image_url), ...unitPhotos(room)].filter(Boolean))].map((src, index) => {
    const url = new URL(src, apiOrigin);
    const gallery = [apiOrigin, productionApiOrigin].includes(url.origin) &&
      /^\/api\/gallery\/files\/\d+\/full\/$/.test(url.pathname) && !url.search;
    return {
      id: src,
      title: room.name,
      alt_text: `${room.name} · photograph ${index + 1}`,
      image_url: src,
      thumbnail_url: gallery ? new URL(url.pathname.replace(/full\/$/, 'thumbnail/'), url.origin).href : undefined,
    };
  });
}

export function accommodationPath(property, accommodation) {
  const slug = accommodation.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  return propertyPath(property, `${property === resort ? 'private-stays' : 'rooms'}/${slug ? `${slug}-` : ''}${accommodation.id}`);
}

export function accommodationBooking(property, accommodation, search) {
  const params = new URLSearchParams(bookingPath(property, search).split('?')[1]);
  params.set(property === resort ? 'unit' : 'room_type', accommodation.id);
  if (accommodation.facility) params.set('facility', accommodation.facility);
  const rooms = new URLSearchParams(search).get('rooms');
  if (rooms) params.set('rooms', rooms);
  return `${propertyPath(property, 'reservations')}?${params}`;
}
