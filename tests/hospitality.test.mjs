import test from 'node:test';
import { reservationSubmission } from '../src/utils/reservationSubmission.js';
import assert from 'node:assert/strict';
import { bookingPath, currentProperty, hotel, matchingHotelFacility, resort, supportsSection, facilityQuery } from '../src/hospitality/properties.js';

test('switching properties retains travel dates and guest counts and clears room and facility selections', () => {
  const search = '?check_in=2027-03-12&check_out=2027-03-16&adults=2&children=1&rooms=2&facility=9&room_type=12&unit=50&service=airbnb';
  const path = bookingPath(resort, search);
  assert.equal(path, '/caanan-resort/reservations?property=caanan-resort&check_in=2027-03-12&check_out=2027-03-16&adults=2&children=1');
  assert.equal(currentProperty('/booking', path.split('?')[1]), resort);
  assert.equal(currentProperty('/elparaiso-hotel/stay/12', ''), hotel);
});

test('scoped Elparaiso routes never fall back to a differently named facility', () => {
  const other = { id: 9, facility_type: 'hotel', name: 'Another Hotel' };
  const verified = { id: 10, facility_type: 'mixed', name: 'Elparaiso Hotel & Restaurant' };
  assert.equal(matchingHotelFacility([other]), undefined);
  assert.equal(matchingHotelFacility([other, verified]), verified);
  assert.equal(matchingHotelFacility([{ ...verified, facility_type: 'airbnb' }]), undefined);
});

test('hotel-only features and their legacy aliases stay disabled at the resort', () => {
  for (const name of ['rooms', 'stay', 'bar-lounge']) assert.equal(supportsSection(resort, name), false);
  assert.equal(supportsSection(hotel, 'rooms'), true);
  assert.equal(supportsSection(hotel, 'private-stays'), false);
  assert.equal(supportsSection(hotel, 'garden'), false);
  assert.equal(supportsSection(hotel, 'kids-zone'), false);
  assert.equal(supportsSection(resort, 'private-stays'), true);
  assert.equal(supportsSection(resort, 'restaurant/menu'), true);
  assert.equal(supportsSection(hotel, 'stay'), true);
  assert.equal(facilityQuery('/api/customers/booking-options/', hotel), '/api/customers/booking-options/?facility=elparaiso-hotel');
});

test('reservation retry reuses a key only for an identical submitted payload', () => {
  let keys = 0;
  const createKey = () => `synthetic-key-${++keys}`;
  const original = JSON.stringify({ facility: 202, unit: 22, guests: 2 });
  const first = reservationSubmission(null, original, createKey);
  assert.equal(reservationSubmission(first, original, createKey), first);
  const revised = reservationSubmission(first, JSON.stringify({ facility: 202, unit: 22, guests: 3 }), createKey);
  assert.notEqual(revised.key, first.key);
  assert.equal(reservationSubmission(revised, revised.payload, createKey), revised);
  assert.equal(keys, 2);
});

test('room reservation handoff preserves dates and sets the correct inventory parameter', async () => {
  const { accommodationBooking } = await import('../src/hospitality/accommodationPhotos.js');
  const query = '?check_in=2027-05-12&check_out=2027-05-15&adults=3&rooms=2&room_type=9&unit=99';
  const property = new URL(accommodationBooking(resort, { id: 3, facility: 2 }, query), 'https://example.test');
  assert.equal(property.pathname, '/caanan-resort/reservations');
  assert.equal(property.searchParams.get('check_in'), '2027-05-12');
  assert.equal(property.searchParams.get('rooms'), '2');
  assert.equal(property.searchParams.get('unit'), '3');
  assert.equal(property.searchParams.has('room_type'), false);
});

test('gallery photo direction is applied only to the reviewed facility and category', async () => {
  const { editorialPhoto } = await import('../src/hospitality/cinematicScenes.js');
  const photo = { id: 16, facility: 2, category: 'airbnb', image_url: '/full', thumbnail_url: '/thumb' };
  assert.equal(editorialPhoto(photo).srcSet, '/thumb 480w, /full 1440w');
  assert.equal(editorialPhoto(photo, { thumbnail: true }).height, 640);
  assert.equal(editorialPhoto({ ...photo, facility: 1 }).srcSet, undefined);
  assert.equal(editorialPhoto({ ...photo, category: 'garden' }).srcSet, undefined);
});
