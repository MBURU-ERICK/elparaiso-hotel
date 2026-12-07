import { before, after, test } from 'node:test';
import assert from 'node:assert/strict';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { createServer } from 'vite';
import { MemoryRouter, Routes, Route, Outlet } from 'react-router-dom';
import { nextStayDate, todayInNairobi } from '../src/utils/stayDates.js';
import { hotelFacilities, defaultHotelFacility } from '../src/utils/hotelFacilities.js';
import { validateRoomPhotos } from '../src/utils/roomPhotos.js';
import { estimateBooking } from '../src/utils/bookingQuote.js';
import { privateStayMap, stayRate, unitBookingUrl, unitPhotos } from '../src/utils/privateStays.js';
import { HelmetProvider } from 'react-helmet-async';
let server;
let StayBooking, roomApi, customerRequest, GuestStoryCard, GalleryLightbox, PrivateStayCard, PageHero, ServiceCard, PlanningFAQ, HotelAmenitiesView, FacilityEditor;
let EventCarousel, EventDetailsDialog, StaffContent, PhotoPicker, ReservationCard, photoApi, GuestReview, GuestBooking, Card, Grid, Upload, Carousel, api, staffApi, CustomerContext, Gate, Auth, RequestForm, safeNext, PortalState, Navbar, CustomerNav, Booking, RoomFilters, FavouriteRoom, ProfileForm;
const photo = { id: 1, image_url: '/full', thumbnail_url: '/small', title: 'Garden', alt_text: 'A shaded garden path', category: 'garden', description: 'Relax outside' };
const render = (Component, props) => renderToStaticMarkup(React.createElement(Component, props));
before(async () => {
  server = await createServer({ server: { middlewareMode: true, hmr: false, watch: null, ws: false } });
  ({ FacilityEditor } = await server.ssrLoadModule('/src/pages/StaffFacilities.jsx'));
  ({ HotelAmenitiesView } = await server.ssrLoadModule('/src/components/HotelAmenities.jsx'));
  ({ PageHero, ServiceCard, PlanningFAQ } = await server.ssrLoadModule('/src/components/Premium.jsx'));
  ({ PrivateStayCard } = await server.ssrLoadModule('/src/pages/PrivateStays.jsx'));
  GalleryLightbox = (await server.ssrLoadModule('/src/components/GalleryLightbox.jsx')).default;
  ({ GuestStoryCard } = await server.ssrLoadModule('/src/components/PublishedReviews.jsx'));
  roomApi = await server.ssrLoadModule('/src/services/bookingApi.js');
  ({ customerRequest } = await server.ssrLoadModule('/src/customer/customerApi.js'));
  ({ RoomFilters, FavouriteRoom } = await server.ssrLoadModule('/src/components/RoomPreferences.jsx'));
  EventCarousel = (await server.ssrLoadModule('/src/components/EventCarousel.jsx')).default;
  EventDetailsDialog = (await server.ssrLoadModule('/src/components/EventDetailsDialog.jsx')).default;
  StaffContent = (await server.ssrLoadModule('/src/pages/StaffContent.jsx')).default;
  PhotoPicker = (await server.ssrLoadModule('/src/components/RoomPhotoPicker.jsx')).default;
  ReservationCard = (await server.ssrLoadModule('/src/components/StaffReservationCard.jsx')).default;
  photoApi = (await server.ssrLoadModule('/src/services/airbnbPhotos.js')).airbnbPhotos;
  GuestReview = (await server.ssrLoadModule('/src/pages/GuestReview.jsx')).default;
  StayBooking = (await server.ssrLoadModule('/src/pages/StayBooking.jsx')).default;
  GuestBooking = (await server.ssrLoadModule('/src/pages/GuestBooking.jsx')).default;
  ProfileForm = (await server.ssrLoadModule('/src/customer/CustomerProfileForm.jsx')).default;
  CustomerNav = (await server.ssrLoadModule('/src/customer/CustomerNav.jsx')).default;
  Booking = (await server.ssrLoadModule('/src/pages/Booking.jsx')).default;
  Card = (await server.ssrLoadModule('/src/components/GalleryCard.jsx')).default;
  Grid = (await server.ssrLoadModule('/src/components/GalleryGrid.jsx')).default;
  Upload = (await server.ssrLoadModule('/src/components/GalleryUploadForm.jsx')).default;
  Carousel = (await server.ssrLoadModule('/src/components/GalleryCarousel.jsx')).GalleryCarouselView;
  api = (await server.ssrLoadModule('/src/services/galleryApi.js')).galleryApi;
  staffApi = (await server.ssrLoadModule('/src/services/staffApi.js')).staffApi;
  CustomerContext = (await server.ssrLoadModule('/src/customer/context.js')).CustomerContext;
  Gate = (await server.ssrLoadModule('/src/customer/CustomerGate.jsx')).default;
  Auth = (await server.ssrLoadModule('/src/customer/CustomerAuth.jsx')).default;
  RequestForm = (await server.ssrLoadModule('/src/customer/RequestForm.jsx')).default;
  safeNext = (await server.ssrLoadModule('/src/customer/customerApi.js')).safeNext;
  PortalState = (await server.ssrLoadModule('/src/customer/PortalParts.jsx')).PortalState;
  Navbar = (await server.ssrLoadModule('/src/components/Navbar.jsx')).default;
});
after(async () => { await server?.close(); });
test('gallery cards use meaningful alt text, responsive sources and lazy loading', () => {
  const html = render(Card, { image: photo });
  assert.match(html, /alt="A shaded garden path"/);
  assert.match(html, /loading="lazy"/);
  assert.match(html, /srcSet="https:\/\/api\.elparaisohotelltd\.com\/small 640w, https:\/\/api\.elparaisohotelltd\.com\/full 1920w"/);
  assert.match(html, /Relax outside/);
});
test('gallery has distinct loading, error and empty states', () => {
  assert.match(render(Grid, { loading: true }), /role="status"/);
  assert.match(render(Grid, { error: 'Offline' }), /role="alert"/);
  assert.match(render(Grid, { error: 'Offline' }), /Try again/);
  assert.match(render(Grid, { images: [] }), /Photographs are being prepared/);
  assert.match(render(Grid, { images: [photo] }), /Garden/);
});
test('upload form labels metadata, defaults to private and limits accepted files', () => {
  const html = render(Upload, { facilities: [{ id: 1, name: 'Hotel' }] });
  assert.match(html, /Image description for accessibility/);
  assert.match(html, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(html, /name="facility"[^>]*required/);
  assert.doesNotMatch(html, /checked/);
  assert.match(html, /maxLength="300" required="" name="alt_text"/);
});
test('carousel renders accessible controls and gives first image loading priority', () => {
  const html = render(Carousel, { images: [photo, { ...photo, id: 2 }] });
  assert.match(html, /aria-roledescription="carousel"/);
  assert.match(html, /Previous photograph/);
  assert.match(html, /Next photograph/);
  assert.match(html, /Pause slideshow/);
  assert.match(html, /loading="eager" fetchPriority="high"/);
  assert.match(html, /loading="lazy" fetchPriority="low"/);
  assert.match(html, /hidden=""/);
});
test('carousel shows a branded empty state and no controls for a single image', () => {
  assert.match(render(Carousel, { images: [] }), /Welcome to Elparaiso/);
  assert.doesNotMatch(render(Carousel, { images: [photo] }), /Next photograph/);
});
test('public gallery encodes category, featured and page filters and reports errors', async () => {
  const original = globalThis.fetch;
  try {
    let requested;
    globalThis.fetch = async url => { requested = url; return { ok: true, json: async () => ({ results: [photo], count: 1 }) }; };
    const result = await api.list({ category: 'garden', featured: true, page: 2 });
    assert.match(requested, /page=2&category=garden&featured=true/);
    assert.equal(result.results[0].id, 1);
    globalThis.fetch = async () => ({ ok: false });
    await assert.rejects(api.list(), /could not load the gallery/);
  } finally { globalThis.fetch = original; }
});
test('staff multipart uploads preserve browser boundaries and send session CSRF token', async () => {
  const original = globalThis.fetch;
  try {
    const requests = [];
    globalThis.fetch = async (url, options) => { requests.push({ url, options }); return { ok: true, json: async () => ({ csrfToken: 'masked-token' }) }; };
    const form = new FormData(); form.set('title', 'Garden');
    await api.upload(form);
    const upload = requests.at(-1).options;
    assert.equal(upload.body, form);
    assert.equal(upload.credentials, 'include');
    assert.equal(upload.headers['X-CSRFToken'], 'masked-token');
    assert.equal(upload.headers['Content-Type'], undefined);
    await staffApi.logout();
  } finally { globalThis.fetch = original; }
});

function portalRender(Component, props = {}, user = { name: 'Alice', email: 'alice@example.test', company: 'Acme', verified: true }, location = '/account') {
  return renderToStaticMarkup(React.createElement(HelmetProvider, {}, React.createElement(MemoryRouter, { initialEntries: [location] }, React.createElement(CustomerContext, { value: { user, loading: false, error: '', refresh() {} } }, React.createElement(Component, props)))));
}
test('customer redirect destinations stay within portal and booking routes', () => {
  for (const value of ['https://evil.test', '//evil.test', '/account/../../outside', '/staff/dashboard', 'javascript:alert(1)', '/account\\evil']) assert.equal(safeNext(value), '/account');
  assert.equal(safeNext('/booking?room=2'), '/booking?room=2');
  assert.equal(safeNext('/account/requests/new'), '/account/requests/new');
  assert.equal(safeNext('/caanan-resort/reservations?adults=2'), '/caanan-resort/reservations?adults=2');
});
test('unverified customers cannot see protected service forms', () => {
  const html = portalRender(Gate, { children: React.createElement('div', {}, 'private booking') }, { email: 'alice@example.test', verified: false });
  assert.match(html, /Verify your email/); assert.doesNotMatch(html, /private booking/);
});
test('verified customer gate renders its protected content', () => {
  assert.match(portalRender(Gate, { children: React.createElement('div', {}, 'private booking') }), /private booking/);
});
test('customer registration form labels company and secure account fields', () => {
  const html = portalRender(Auth, { mode: 'register' });
  assert.match(html, /Company \/ organisation/); assert.match(html, /autoComplete="new-password"/); assert.match(html, /type="email"/); assert.match(html, /Create account/);
});
test('conference request form collects capacity dates facility and requirements', () => {
  const html = portalRender(RequestForm, {}, undefined, '/account/requests/new?service=conference');
  assert.match(html, /Conference \/ meeting/); assert.match(html, /Number of guests/); assert.match(html, /name="requirements"/); assert.match(html, /name="facility"[^>]*required/); assert.match(html, /does not reserve rooms/);
});
test('portal error and empty states are explicit and navigation uses the supplied logo', () => {
  assert.match(render(PortalState, { error: 'Offline' }), /role="alert"/);
  assert.match(render(PortalState, { empty: true }), /Nothing here yet/);
  const html = portalRender(Navbar);
  assert.match(html, /Logo%20elparaiso.png/); assert.match(html, /Events &amp; Groups/); assert.match(html, /Private Stays/); assert.doesNotMatch(html, /My portal|href="\/account/);
});

test('guest navigation stays available on booking and private-stay routes', () => {
  for (const path of ['/booking', '/airbnb', '/account/requests']) {
    const html = portalRender(CustomerNav, {}, undefined, path);
    for (const label of ['Overview', 'Book a room', 'Requests', 'Invoices', 'Profile', 'Sign out']) assert.ok(html.includes(label));
    assert.match(html, /aria-label="Your guest account"/);
  }
});
test('booking preserves dates and guest count selected while browsing', () => {
  const html = portalRender(Booking, {}, undefined, '/booking?check_in=2026-12-10&check_out=2026-12-12&adults=2');
  assert.match(html, /value="2026-12-10"/); assert.match(html, /value="2026-12-12"/);
  assert.match(html, /value="2" selected=""/); assert.match(html, /Explore all stays/);
});

test('booking calendar prevents past check-in and requires checkout after check-in', () => {
  const html = portalRender(Booking, {}, undefined, '/booking?check_in=2099-12-30&check_out=2099-12-31');
  const inputs = html.match(/<input[^>]*>/g);
  assert.match(inputs.find(input => input.includes('name="check_in"')), /min="[0-9]{4}-[0-9]{2}-[0-9]{2}"/);
  assert.match(inputs.find(input => input.includes('name="check_out"')), /min="2099-12-31"/);
});
test('room preferences expose classification filtering and accessible saved state', () => {
  const preferences = { classification: '', onlyFavourites: true, ids: [3], pending: null, error: '', toggle() {}, setClassification() {}, setOnlyFavourites() {} };
  const html = render(RoomFilters, { rooms: [{ id: 3, name: 'Deluxe' }, { id: 4, name: 'Standard' }], preferences });
  assert.match(html, /Room classification/); assert.match(html, /Deluxe/); assert.match(html, /Standard/); assert.match(html, /Favourites \(1\)/);
  const heart = render(FavouriteRoom, { room: { id: 3, name: 'Deluxe' }, preferences });
  assert.match(heart, /aria-pressed="true"/); assert.match(heart, /Remove Deluxe from favourites/);
});
test('profile collects an optional billing KRA PIN', () => {
  const html = portalRender(ProfileForm);
  assert.match(html, /KRA PIN \(for invoicing\)/); assert.match(html, /name="kra_pin"/); assert.match(html, /future invoices/);
});

test('public booking works without a customer provider and requests guest contact details', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ['/booking?check_in=2027-01-02&check_out=2027-01-04&adults=2'] }, React.createElement(GuestBooking)));
  for (const field of ['name', 'email', 'phone', 'guests', 'start_date', 'end_date', 'facility']) assert.ok(html.includes(`name="${field}"`));
  assert.match(html, /No account needed/);
  assert.match(html, /value="2027-01-02"/);
  assert.match(html, /value="2027-01-04"/);
  assert.doesNotMatch(html, /password|Sign in/);
});

const quoteOptions = {
  rooms: [{ id: 1, facility: 1, name: 'Deluxe', nightly_rate: '3000.00', double_occupancy_rate: '4500.00', max_occupancy: 2 }],
  packages: [{ id: 2, facility: 1, duration: 'full', price_per_guest: '2500.00' }],
  units: [{ id: 3, facility: 1, name: 'Garden suite', nightly_rate: '5000.00', max_guests: 4 }],
};
const quoteForm = { service: 'conference', facility: '1', package: '2', room_type: '1', unit: '3', guests: '10', occupancy: '1', start_date: '2027-01-02', end_date: '2027-01-02' };
test('conference estimate shows 10 full-day guests at 2500 as 25000', () => {
  const quote = estimateBooking(quoteForm, quoteOptions);
  assert.equal(quote.total, '25000.00');
  assert.equal(quote.lines[0].quantity, 10);
});
test('hotel estimates use occupancy, room counts and nights including an odd guest count', () => {
  const form = { ...quoteForm, service: 'hotel', guests: '3', occupancy: '2', end_date: '2027-01-04' };
  const quote = estimateBooking(form, quoteOptions);
  assert.equal(quote.total, '18000.00');
  assert.equal(quote.lines[0].quantity, 4);
  assert.match(quote.lines[0].basis, /2 rooms × 2 nights/);
  assert.equal(estimateBooking({ ...form, occupancy: '1' }, quoteOptions).total, '18000.00');
});
test('optional conference accommodation is itemized separately from attendee pricing', () => {
  const quote = estimateBooking({ ...quoteForm, add_accommodation: true, accommodation_guests: '4', occupancy: '2', accommodation_check_in: '2027-01-02', accommodation_check_out: '2027-01-03' }, quoteOptions);
  assert.equal(quote.total, '34000.00');
  assert.equal(quote.lines.length, 2);
  assert.equal(estimateBooking({ ...quoteForm, add_accommodation: false }, quoteOptions).lines.length, 1);
});
test('invalid capacity and unconfigured double occupancy cannot produce an estimate', () => {
  assert.equal(estimateBooking({ ...quoteForm, service: 'airbnb', guests: '5', end_date: '2027-01-04' }, quoteOptions), null);
  assert.equal(estimateBooking({ ...quoteForm, service: 'hotel', occupancy: '2', end_date: '2027-01-04' }, { ...quoteOptions, rooms: [{ ...quoteOptions.rooms[0], double_occupancy_rate: null }] }), null);
});
test('the public review page without a personal invitation does not display a review form', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ['/review'] }, React.createElement(GuestReview)));
  assert.match(html, /Reviews open after checkout/);
  assert.doesNotMatch(html, /name="comment"|name="rating"/);
});

test('room photo picker offers direct device uploads with multiple photos and accepted types', () => {
  const html = render(PhotoPicker, { files: [], onChange() {} });
  assert.match(html, /type="file"/);
  assert.match(html, /multiple=""/);
  assert.match(html, /accept="image\/jpeg,image\/png,image\/webp"/);
  assert.match(html, /Browse photos/);
  assert.doesNotMatch(render(PhotoPicker, { files: [], multiple: false, onChange() {} }), /multiple=""/);
});
test('room photo validation rejects unsupported formats, oversized files and excess photos', () => {
  const valid = { name: 'room.jpg', type: 'image/jpeg', size: 1000 };
  assert.equal(validateRoomPhotos([valid], 1), '');
  assert.match(validateRoomPhotos([{ ...valid, type: 'image/svg+xml' }]), /JPEG, PNG or WebP/);
  assert.match(validateRoomPhotos([{ ...valid, size: 9 * 1024 * 1024 }]), /8 MiB/);
  assert.match(validateRoomPhotos([valid, valid], 1), /at most 1 more/);
});
test('direct Airbnb photo requests preserve multipart boundaries and room identity', async () => {
  const original = globalThis.fetch;
  try {
    const requests = [];
    globalThis.fetch = async (url, options) => { requests.push({ url, options }); return { ok: true, json: async () => ({ csrfToken: 'photo-csrf' }) }; };
    await photoApi.upload(42, new Blob(['image bytes'], { type: 'image/jpeg' }), 'Room 42');
    const request = requests.at(-1);
    assert.match(request.url, /units\/42\/photos\/$/);
    assert.ok(request.options.body instanceof FormData);
    assert.equal(request.options.body.get('alt_text'), 'Room 42');
    assert.equal(request.options.headers['Content-Type'], undefined);
    assert.equal(request.options.headers['X-CSRFToken'], 'photo-csrf');
    assert.equal(request.options.credentials, 'include');
    await staffApi.logout();
  } finally { globalThis.fetch = original; }
});
test('reservation cards keep stay details and actions without treating unavailable amounts as zero', () => {
  const html = render(ReservationCard, { booking: { id: 7, reference: 'HOTEL-7', guest_name: 'Guest Seven', status: 'confirmed', room: '101', check_in: '2027-01-02', check_out: '2027-01-03', total_amount: null }, children: React.createElement('button', {}, 'Check in') });
  assert.match(html, /Guest Seven/); assert.match(html, /2027-01-02/); assert.match(html, /Check in/);
  assert.match(html, /Not available/); assert.doesNotMatch(html, /KES 0/);
});

test('a missing photo-upload endpoint explains recovery and preserves the 404 status', async () => {
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async url => String(url).endsWith('/csrf/')
      ? { ok: true, json: async () => ({ csrfToken: 'photo-csrf' }) }
      : { ok: false, status: 404, json: async () => ({}) };
    await assert.rejects(photoApi.upload(42, new Blob(['image'], { type: 'image/jpeg' }), 'Room 42'), error => {
      assert.equal(error.status, 404);
      assert.match(error.message, /update and restart the backend/);
      return true;
    });
  } finally { globalThis.fetch = original; }
});

test('hotel facility selection uses the Elparaiso name rather than assuming facility 1', () => {
  const facilities = [{ id: 1, name: 'Private stays', facility_type: 'airbnb' }, { id: 37, name: 'Elparaiso Hotel', facility_type: 'hotel' }, { id: 9, name: 'Other hotel', facility_type: 'hotel' }];
  assert.equal(defaultHotelFacility(facilities), '37');
  assert.deepEqual(hotelFacilities(facilities).map(f => f.name), ['Elparaiso Hotel', 'Other hotel']);
  assert.equal(defaultHotelFacility([{ id: 42, name: 'One hotel', facility_type: 'hotel' }]), '42');
  assert.equal(defaultHotelFacility([{ id: 1, name: 'Private stay', facility_type: 'airbnb' }]), '');
});

test('event form prevents past dates while keeping dates optional', () => {
  const form = React.createElement(StaffContent, { kind: 'events' });
  const app = React.createElement(MemoryRouter, null,
    React.createElement(Routes, null,
      React.createElement(Route, { element: React.createElement(Outlet, { context: { user: { is_superuser: true, facilities: [] } } }) },
        React.createElement(Route, { index: true, element: form }))));
  const html = renderToStaticMarkup(app);
  for (const name of ['start_date', 'end_date']) {
    const input = html.match(new RegExp(`<input[^>]*name="${name}"[^>]*>`))?.[0];
    assert.ok(input);
    assert.match(input, /type="date"/);
    assert.ok(input.includes(`min="${todayInNairobi()}"`));
    assert.doesNotMatch(input, /required/);
  }
});

test('event booking has a dedicated form without requiring a conference package', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ['/booking?service=event'] }, React.createElement(GuestBooking)));
  assert.match(html, /Event \/ celebration/);
  assert.match(html, /name="event_type"/);
  assert.match(html, /name="event_name"/);
  assert.match(html, /name="event"/);
  assert.match(html, /Send event booking request/);
  assert.match(html, /tailored quotation/);
  assert.doesNotMatch(html, /name="package"/);
  assert.doesNotMatch(html, /Total estimate/);
});
test('event bookings use a staff quotation rather than a zero-priced conference estimate', () => {
  assert.equal(estimateBooking({ service: 'event', guests: '20' }, {}), null);
});

const eventPoster = { id: 17, title: 'Garden celebration', type_name: 'Celebration', image: '/poster.webp', start_date: '2026-12-20', end_date: '2026-12-21', description: 'Live music and dinner.\nAll are welcome.' };
test('event carousel uses compact room-style cards, image buttons and event-specific bookings', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(EventCarousel, { events: [eventPoster, { ...eventPoster, id: 18, title: 'Team retreat' }] })));
  assert.match(html, /aria-roledescription="carousel"/);
  assert.match(html, /stay-listing event-listing/);
  assert.match(html, /View Garden celebration image and details/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /Previous events/);
  assert.match(html, /Next events/);
  assert.match(html, /service=event&amp;event=17/);
  assert.match(html, /aria-roledescription="slide"/);
});
test('a single event keeps its card and hides unnecessary carousel controls', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(EventCarousel, { events: [eventPoster] })));
  assert.match(html, /event-listing/);
  assert.doesNotMatch(html, /Previous events|Next events/);
  assert.equal(render(EventCarousel, { events: [] }), '');
});
test('event details include the full image, unabridged description and booking action', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(EventDetailsDialog, { event: eventPoster, onDismiss() {} })));
  assert.match(html, /<dialog/);
  assert.match(html, /aria-labelledby=/);
  assert.match(html, /Close event details/);
  assert.match(html, /src="\/poster.webp"/);
  assert.match(html, /All are welcome/);
  assert.match(html, /Open full image in a new tab/);
  assert.match(html, /service=event&amp;event=17/);
});

test('linked reservation cards use one traceable reference and the unified booking controls', () => {
  const booking = { id: 9, request_id: 42, booking_code: 'ELP-PVT-UNIQUE', status: 'confirmed', guest_name: 'Guest', unit_name: 'Garden suite', check_in: '2026-12-20', check_out: '2026-12-22', guests: 2, total_amount: '10000.00' };
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, null, React.createElement(ReservationCard, { booking, airbnb: true }, React.createElement('button', null, 'Cancel standalone reservation'))));
  assert.match(html, /ELP-PVT-UNIQUE/);
  assert.match(html, /staff\/guest-reservations\?request=42/);
  assert.match(html, /Reply &amp; manage guest reservation/);
  assert.doesNotMatch(html, /Cancel standalone reservation/);
});

test('embedded event request uses the existing form with an event preset and section heading', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ['/events-groups'] }, React.createElement(GuestBooking, { initialService: 'event', embedded: true })));
  assert.match(html, /<section class="section booking-page"/);
  assert.match(html, /<h2>Plan an event/);
  assert.match(html, /option value="event" selected/);
  assert.match(html, /name="event_name"/);
  assert.doesNotMatch(html, /<main/);
});
test('embedded conference enquiry starts in organisation mode without changing the booking contract', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, { initialEntries: ['/conferences'] }, React.createElement(GuestBooking, { initialService: 'conference', embedded: true, companyMode: true })));
  assert.match(html, /option value="conference" selected/);
  assert.match(html, /name="company"/);
  assert.match(html, /name="package"/);
  assert.match(html, /name="requirements"/);
});

test('stay wizard preserves search parameters and labels the request flow honestly', () => {
  const html = portalRender(StayBooking, {}, undefined, '/booking?check_in=2027-01-02&check_out=2027-01-04&adults=3&children=1&rooms=2');
  assert.match(html, /Request your stay/);
  assert.match(html, /aria-label="Booking progress"/);
  assert.match(html, /value="2027-01-02"/);
  assert.match(html, /value="2027-01-04"/);
  assert.match(html, /Child arrangements and preferred room counts are requests/);
  assert.doesNotMatch(html, /Your booking is confirmed!/);
});
test('gateway availability opens room selection only for a matching valid trip', () => {
  const arrival = nextStayDate(todayInNairobi());
  const departure = nextStayDate(arrival);
  const search = { arrival, departure, availability: [] };
  const url = `/booking?check_in=${arrival}&check_out=${departure}&adults=2`;
  const matching = portalRender(StayBooking, { initialSearch: search }, undefined, url);
  assert.match(matching, /aria-current="step"[^>]*><span>2<\/span><strong>Choose stay/);
  const stale = portalRender(StayBooking, { initialSearch: { ...search, arrival: departure } }, undefined, url);
  assert.match(stale, /When can we welcome you/);
  const unavailable = portalRender(StayBooking, { initialSearch: { arrival, departure } }, undefined, url);
  assert.match(unavailable, /Live availability could not be checked/);
});
test('conference query keeps the existing conference form instead of the stay wizard', () => {
  const html = portalRender(StayBooking, {}, undefined, '/booking?service=conference');
  assert.match(html, /name="package"/);
  assert.doesNotMatch(html, /aria-label="Booking progress"/);
});

test('room catalogue accepts list and paginated API responses and rejects malformed data', async () => {
  const original = globalThis.fetch;
  const rows = [{ id: 1, name: 'API room', nightly_rate: '1500.00' }];
  try {
    for (const payload of [rows, { results: rows }]) {
      globalThis.fetch = async (_url, options) => {
        assert.ok(options.signal instanceof AbortSignal, 'room retrieval must have a deadline');
        return Response.json(payload);
      };
      assert.deepEqual(await roomApi.getRoomTypes(), rows);
    }
    globalThis.fetch = async () => Response.json({ detail: 'Unexpected response' });
    await assert.rejects(roomApi.getRoomTypes(), /Unexpected accommodation response/);
    globalThis.fetch = async () => Response.json({ detail: 'Unavailable' }, { status: 503 });
    await assert.rejects(roomApi.getRoomTypes(), /Unavailable/);
  } finally { globalThis.fetch = original; }
});
test('guest requests retain CSRF and credentials and bound both network stages', async () => {
  const original = globalThis.fetch;
  const calls = [];
  try {
    globalThis.fetch = async (url, options) => {
      calls.push({ url, options });
      assert.ok(options.signal instanceof AbortSignal);
      assert.equal(options.credentials, 'include');
      return Response.json(url.endsWith('/csrf/') ? { csrfToken: 'test-csrf' } : { reference: 'test-response' });
    };
    const result = await customerRequest('/api/customers/guest-reservations/', { method: 'POST', body: JSON.stringify({ name: 'Test guest' }) });
    assert.equal(calls.length, 2);
    assert.equal(calls[1].options.headers['X-CSRFToken'], 'test-csrf');
    assert.equal(calls[1].options.headers['Content-Type'], 'application/json');
    assert.equal(result.reference, 'test-response');
  } finally { globalThis.fetch = original; }
});

test('public guest story cards escape feedback and expose accessible ratings and full long reviews', () => {
  const review = { display_name: 'Jane W.', facility_name: 'Garden hotel', rating: 4, comment: '<script>unsafe</script>', created_at: '2026-11-15T10:00:00Z' };
  const html = render(GuestStoryCard, { review });
  assert.match(html, /4 out of 5 stars/);
  assert.match(html, /Jane W\./);
  assert.match(html, /&lt;script&gt;unsafe&lt;\/script&gt;/);
  assert.doesNotMatch(html, /<script>/);
  const longComment = 'Wonderful gardens. '.repeat(30);
  const expanded = render(GuestStoryCard, { review: { ...review, comment: longComment } });
  assert.match(expanded, /<details><summary>Read full review<\/summary>/);
  assert.ok(expanded.includes(longComment));
});

test('gallery photographs open through labeled buttons while staff previews retain their static layout', () => {
  const html = render(Grid, { images: [photo] });
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /aria-label="View Garden photograph"/);
  assert.match(html, /View photo/);
  assert.doesNotMatch(render(Card, { image: photo }), /<button/);
});
test('gallery viewer starts at the selected photograph and exposes navigation and zoom controls', () => {
  const second = { ...photo, id: 2, title: 'Quiet room', alt_text: 'A quiet hotel room' };
  const html = render(GalleryLightbox, { images: [photo, second], initialIndex: 1, onClose() {} });
  const labelledBy = html.match(/<dialog[^>]*aria-labelledby="([^"]+)"/)?.[1];
  assert.ok(labelledBy);
  assert.ok(html.includes(`id="${labelledBy}"`));
  assert.match(html, /alt="A quiet hotel room"/);
  assert.match(html, /Previous photograph/);
  assert.match(html, /Next photograph/);
  assert.match(html, /Zoom photograph/);
  assert.match(html, /Play slideshow/);
  assert.match(html, /Close photograph viewer/);
  assert.match(html, /2 \/ 2/);
  const single = render(GalleryLightbox, { images: [photo], onClose() {} });
  assert.doesNotMatch(single, /Previous photograph|Next photograph|Play slideshow/);
  assert.match(single, /Open original photograph in a new tab/);
});

test('private stay photographs normalize both API formats without repeating images', () => {
  const photos = unitPhotos({ id: 4, name: 'Garden studio', images: ['/one.jpg', { image_url: '/two.jpg', thumbnail_url: '/two-small.jpg', alt_text: 'Bedroom' }, '/one.jpg', null] });
  assert.equal(photos.length, 2);
  assert.equal(photos[1].thumbnail_url, '/two-small.jpg');
  assert.equal(photos[1].alt_text, 'Bedroom');
  assert.deepEqual(unitPhotos({ id: 1, name: 'No photos' }), []);
  assert.equal(stayRate(0), null);
  assert.equal(stayRate('invalid'), null);
  assert.equal(stayRate('6500.00'), 'KES 6,500');
  const url = new URL(unitBookingUrl({ id: 7, facility: 3 }), 'https://hotel.test');
  assert.equal(url.searchParams.get('unit'), '7');
  assert.equal(url.searchParams.get('facility'), '3');
  assert.equal(url.searchParams.get('service'), 'airbnb');
  assert.equal(new URL(unitBookingUrl({ id: 8, max_guests: 1 }), 'https://hotel.test').searchParams.get('adults'), '1');
  assert.equal(privateStayMap, 'https://maps.app.goo.gl/fuHdjgeqCpJpvmfF9');
});
test('private stay cards show actual room details, clickable photography and room-specific enquiries', () => {
  const unit = { id: 7, facility: 3, property_name: 'Private grounds', name: 'Garden studio', max_guests: 2, bedrooms: 0, bathrooms: 1, nightly_rate: '6500', description: 'Your own little hideaway.', amenities: ['Wi-Fi', 'Kitchen'], images: ['/one.jpg', '/two.jpg'] };
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, {}, React.createElement(PrivateStayCard, { unit, property: { check_in_time: '14:00:00', check_out_time: '10:00:00', house_rules: 'No smoking indoors.' }, onView() {} })));
  for (const content of ['Garden studio', 'Up to 2 guests', 'Studio', '1 bathroom', 'KES 6,500', 'Kitchen', 'No smoking indoors.', '14:00', '10:00', 'aria-haspopup="dialog"']) assert.ok(html.includes(content), content);
  assert.match(html, /service=airbnb&amp;unit=7&amp;facility=3/);
});
test('grounds gallery requests retain the facility filter', async () => {
  const original = globalThis.fetch;
  try {
    let requested;
    globalThis.fetch = async url => { requested = new URL(url); return { ok: true, json: async () => ({ count: 0, results: [] }) }; };
    await api.list({ facility: 8, category: 'garden', page: 2 });
    assert.equal(requested.searchParams.get('facility'), '8');
    assert.equal(requested.searchParams.get('category'), 'garden');
    assert.equal(requested.searchParams.get('page'), '2');
  } finally { globalThis.fetch = original; }
});

test('editorial page headers retain booking destinations and provide accessible photograph viewing', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, {}, React.createElement(PageHero, { title: 'A beautiful occasion', copy: 'Bring your people.', category: 'conference', to: '/booking?service=conference', action: 'Plan a meeting' })));
  assert.match(html, /<h1>A beautiful occasion<\/h1>/);
  assert.match(html, /href="\/booking\?service=conference"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.match(html, /View The conference hall photographs/);
  assert.match(html, /alt="Conference hall at Elparaiso Hotel"/);
});
test('service cards keep photo viewing separate from navigation and retain a clear booking process', () => {
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, {}, React.createElement(ServiceCard, { title: 'Time around the table', copy: 'Plan your meal.', category: 'restaurant', to: '/restaurant', label: 'DINING' })));
  assert.match(html, /href="\/restaurant"/);
  assert.match(html, /aria-haspopup="dialog"/);
  assert.doesNotMatch(html, /<a[^>]*>[^<]*<button/);
  const faq = render(PlanningFAQ);
  assert.match(faq, /<summary>How do I confirm my visit\?<\/summary>/);
  assert.match(faq, /when our team confirms it/);
});

test('advertised room amenities retain room-specific scope and provide a useful empty state', () => {
  const rooms = [{ amenities: ['Wi-Fi', 'Balcony'] }, { amenities: ['Wi-Fi'] }];
  const html = renderToStaticMarkup(React.createElement(MemoryRouter, {}, React.createElement(HotelAmenitiesView, { rooms })));
  assert.match(html, /Wi-Fi/);
  assert.match(html, /Balcony/);
  assert.match(html, /selected hotel rooms/);
  assert.match(html, /Check your chosen room/);
  assert.doesNotMatch(html, /Swimming pool|Spa|Gym/);
  const empty = renderToStaticMarkup(React.createElement(MemoryRouter, {}, React.createElement(HotelAmenitiesView, { rooms: [] })));
  assert.match(empty, /ask our team about what you need/);
});

test('facility editor keeps accommodation selection independent of conference availability', () => {
  const html = render(FacilityEditor, { facility: { id: 4, name: 'Private retreat', code: 'private-retreat', facility_type: 'airbnb', has_conference: true, is_active: true }, onSave() {}, onCancel() {} });
  assert.match(html, /Edit Private retreat/);
  const inputs = [...html.matchAll(/<input\b[^>]*>/g)].map(match => match[0]);
  assert.match(inputs.find(input => input.includes('type="radio"') && input.includes('value="airbnb"')), /checked/);
  assert.match(inputs.find(input => input.includes('name="has_conference"')), /checked/);
  assert.match(html, /Hotel rooms/);
  assert.match(html, /Conference only/);
  assert.match(html, /Existing bookings and records are retained/);
  assert.match(html, /Save facility changes/);
  assert.match(html, /<fieldset/);
});

test('private availability requests preserve unit and property and use a read-only call', async () => {
  const { shortstayApi } = await server.ssrLoadModule('/src/services/shortstayApi.js');
  const original = globalThis.fetch;
  try {
    globalThis.fetch = async (url, options) => {
      const target = new URL(url);
      assert.equal(target.pathname, '/api/shortstays/availability/');
      assert.equal(target.searchParams.get('unit_id'), '22');
      assert.equal(target.searchParams.get('facility'), 'caanan-resort');
      assert.equal(target.searchParams.get('check_in'), '2027-02-03');
      assert.equal(target.searchParams.get('check_out'), '2027-02-04');
      assert.ok(!options.method || options.method === 'GET');
      return Response.json({ available: false });
    };
    assert.deepEqual(await shortstayApi.availability(22, '2027-02-03', '2027-02-04', 'caanan-resort'), { available: false });
  } finally {
    globalThis.fetch = original;
  }
});

test('resource sheet renders searchable text and KES prices without interpreting markup', async () => {
  const { ResourceRows } = await server.ssrLoadModule('/src/resources/ResourceLibrary.jsx');
  const html = render(ResourceRows, { rows: [{
    name: '<img src=x>', category: 'Test dishes', description: 'Test description',
    price: '22.50', serving: 'One portion', allergens: 'Contains milk', available: false,
  }] });
  assert.match(html, /Test dishes/);
  assert.match(html, /KES 22.50/);
  assert.match(html, /Contains milk/);
  assert.match(html, /Currently unavailable/);
  assert.match(html, /&lt;img src=x&gt;/);
  assert.doesNotMatch(html, /<img/);
});

test('resource download routing is stable and scoped to the property and slug', async () => {
  const { downloadUrl } = await server.ssrLoadModule('/src/resources/api.js');
  const resource = { property: 'caanan-resort', slug: 'restaurant-menu' };
  const original = downloadUrl({ ...resource, revision: 1 });
  assert.equal(original, downloadUrl({ ...resource, revision: 2 }));
  assert.equal(new URL(original).pathname, '/api/resources/caanan-resort/restaurant-menu/pdf/');
  assert.notEqual(original, downloadUrl({ ...resource, property: 'elparaiso-hotel' }));
});

test('resource service filters only offer the selected property’s services', async () => {
  const { default: ResourceLibrary } = await server.ssrLoadModule('/src/resources/ResourceLibrary.jsx');
  const { hotel, resort } = await server.ssrLoadModule('/src/hospitality/properties.js');
  const renderLibrary = (property, path) => renderToStaticMarkup(React.createElement(HelmetProvider, null,
    React.createElement(MemoryRouter, { initialEntries: [path] }, React.createElement(ResourceLibrary, { property }))));

  const hotelLibrary = renderLibrary(hotel, '/elparaiso-hotel/resources');
  assert.match(hotelLibrary, /<option value="rooms">/);
  assert.match(hotelLibrary, /<option value="bar">/);
  assert.doesNotMatch(hotelLibrary, /<option value="(private_stays|garden|kids_zone)">/);

  for (const resortLibrary of [renderLibrary(resort, '/caanan-resort/resources'), renderLibrary(null, '/resources?property=caanan-resort&service=bar')]) {
    assert.match(resortLibrary, /<option value="private_stays">/);
    assert.match(resortLibrary, /<option value="kids_zone">/);
    assert.doesNotMatch(resortLibrary, /<option value="(rooms|bar|lounge)">/);
  }
});
