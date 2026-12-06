import { propertyLocations } from '../config/propertyLocations.js';
import { site } from '../config/site.js';
import { hotelContacts } from '../data/contacts.js';

const editorial = '/images/editorial';
const portrait = subject => [480, 640, 800].map(width => `${editorial}/${subject}-portrait-${width}.webp ${width}w`).join(', ');

export const hotelPhoto = {
  src: `${editorial}/hotel-1200.webp`,
  srcSet: `${editorial}/hotel-640.webp 640w, ${editorial}/hotel-1200.webp 1200w, ${editorial}/hotel-1800.webp 1800w`,
  mobileSrcSet: portrait('hotel'),
  fallbackSrc: '/images/hotel-room.jpg',
  width: 1800,
  height: 1200,
  alt: 'A made-up guest bed at Elparaiso Hotel',
};

export const diningPhoto = {
  src: `${editorial}/dining-1200.webp`,
  srcSet: `${editorial}/dining-640.webp 640w, ${editorial}/dining-1200.webp 1200w`,
  mobileSrcSet: portrait('dining'),
  fallbackSrc: '/images/restaurant-dining.jpg',
  width: 1200,
  height: 800,
  alt: 'A table set for a meal at Elparaiso Hotel',
};

export const properties = [
  {
    slug: 'elparaiso-hotel',
    routePrefix: '/elparaiso-hotel',
    ...propertyLocations['elparaiso-hotel'],
    contacts: { email: site.email, phone: hotelContacts.find(contact => contact.label === 'Office') },
    name: 'Elparaiso Hotel',
    shortName: 'Elparaiso',
    kind: 'Hotel',
    location: 'Rumuruti, Laikipia',
    introduction: 'Settle in after a day on the road or at work. Stay for dinner, meet in the conference hall or catch up in the bar and lounge.',
    image: hotelPhoto,
    logo: '/images/editorial/logo-320.webp',
    accent: '#253d32',
    facilityCode: 'elparaiso-hotel',
    galleryFacilityId: 1,
    currency: 'KES',
    bookingLabel: 'Book a Room',
    features: ['hotel_rooms', 'conference', 'restaurant', 'bar', 'lounge'],
    sections: [['Rooms', 'rooms'], ['Conference Hall', 'conference'], ['Restaurant', 'restaurant'], ['Bar & Lounge', 'bar-lounge'], ['Gallery', 'gallery'], ['Reviews', 'reviews'], ['Contact', 'contact'], ['Reservations', 'reservations']],
    live: true,
  },
  {
    slug: 'caanan-resort',
    routePrefix: '/caanan-resort',
    ...propertyLocations['caanan-resort'],
    contacts: { enquiry: '/caanan-resort/contact' },
    name: 'Caanan Resort',
    shortName: 'Caanan',
    location: 'Rumuruti, Laikipia',
    kind: 'Resort',
    accent: '#405741',
    currency: 'KES',
    facilityCode: 'caanan-resort',
    galleryFacilityId: 2,
    bookingLabel: 'Book a Private Stay',
    introduction: 'Take your time in the garden, bring the children out to play, or make a night of it in a private stay. The resort also welcomes diners and conference groups.',
    features: ['private_stays', 'conference', 'restaurant', 'garden', 'kids_zone'],
    sections: [['Airbnb & Private Stays', 'private-stays'], ['Garden', 'garden'], ['Kids Zone', 'kids-zone'], ['Conference', 'conference'], ['Restaurant', 'restaurant'], ['Gallery', 'gallery'], ['Reviews', 'reviews'], ['Contact', 'contact'], ['Reservations', 'reservations']],
    live: false,
  },
];

export const hotel = properties[0];
export const resort = properties[1];
export const propertyPath = (property, section = '') => `${property.routePrefix}${section ? `/${section}` : ''}`;
export const findProperty = slug => properties.find(property => property.slug === slug);

export function bookingPath(property, search = '') {
  const source = new URLSearchParams(search);
  const preserved = new URLSearchParams({ property: property.slug });
  for (const key of ['check_in', 'check_out', 'adults', 'children']) {
    if (source.has(key)) preserved.set(key, source.get(key));
  }
  return `${propertyPath(property, "reservations")}?${preserved}`;
}

export function matchingHotelFacility(facilities) {
  return facilities.find(facility =>
    ['hotel', 'mixed'].includes(facility.facility_type) &&
    ['elparaiso', 'elparaisohotel', 'elparaisohotelandrestaurant', 'elparaisohotelrestaurant'].includes(
      facility.name?.toLowerCase().replace(/[^a-z]/g, ''),
    ),
  );
}

export function currentProperty(pathname, search) {
  const section = pathname.split('/')[1];
  const scoped = findProperty(section);
  if (scoped) return scoped;
  if (['private-stays', 'airbnb'].includes(section)) return resort;
  if (['rooms', 'restaurant', 'conferences', 'business', 'experiences', 'events', 'events-groups', 'conference-meals'].includes(section)) return hotel;
  if (section === 'booking') {
    const params = new URLSearchParams(search);
    return findProperty(params.get('property')) || (params.get('service') === 'airbnb' ? resort : hotel);
  }
}

export function facilityQuery(path, property) {
  if (!property?.facilityCode) return path;
  return `${path}${path.includes('?') ? '&' : '?'}facility=${encodeURIComponent(property.facilityCode)}`;
}

export function supportsSection(property, section) {
  if (section === 'resources') return Boolean(property);
  const aliases = { stay: 'rooms', dining: 'restaurant', conferencing: 'conference', 'restaurant/menu': 'restaurant' };
  if (['events', 'facilities', 'experiences'].includes(section)) return property?.slug === 'elparaiso-hotel';
  return Boolean(property?.sections.some(([, key]) => key === (aliases[section] || section)));
}
