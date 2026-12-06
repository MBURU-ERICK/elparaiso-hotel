import { propertyLocations } from './propertyLocations.js';

// Public business identity only. Do not add unverified ratings, hours or coordinates.
export const site = {
  origin: 'https://www.elparaisohotelltd.com',
  name: 'Elparaiso Hotel',
  alternateName: 'Elparaiso Hotel & Restaurant',
  email: 'elparaisohotelltd@gmail.com',
  address: { '@type': 'PostalAddress', addressLocality: 'Rumuruti', addressRegion: 'Laikipia County', addressCountry: 'KE' },
  map: propertyLocations['elparaiso-hotel'].map,
};
export const canonicalPaths = ['/', '/resources', '/elparaiso-hotel/resources', '/caanan-resort/resources', '/reviews', '/elparaiso-hotel/reviews', '/caanan-resort/reviews', '/rooms', '/private-stays', '/restaurant', '/experiences', '/events-groups', '/conferences', '/about', '/contact', '/gallery', '/conference-meals', '/elparaiso-hotel', '/caanan-resort', '/elparaiso-hotel/conference', '/elparaiso-hotel/restaurant/menu', '/elparaiso-hotel/bar-lounge', '/caanan-resort/garden', '/caanan-resort/kids-zone', '/caanan-resort/conference', '/caanan-resort/restaurant', '/caanan-resort/restaurant/menu', '/caanan-resort/gallery', '/caanan-resort/contact'];
export const propertySectionPaths = [
  ...['stay', 'rooms', 'dining', 'restaurant', 'restaurant/menu', 'bar-lounge', 'conference', 'facilities', 'experiences', 'events', 'conferencing', 'gallery', 'contact', 'reservations'].map(section => `/elparaiso-hotel/${section}`),
  ...['private-stays', 'garden', 'kids-zone', 'conference', 'restaurant', 'restaurant/menu', 'gallery', 'reservations', 'contact'].map(section => `/caanan-resort/${section}`),
  '/properties',
];
export const routeAliases = { '/airbnb': '/private-stays', '/events': '/events-groups', '/business': '/conferences' };
export function canonicalUrl(path = '/') {
  const clean = path.split(/[?#]/)[0].replace(/\/+$/, '') || '/';
  return `${site.origin}${routeAliases[clean] || clean}`;
}
export const jsonLd = value => JSON.stringify(value).replace(/</g, '\\u003c');
