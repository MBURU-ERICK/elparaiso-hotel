import assert from 'node:assert/strict';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium, firefox, webkit } from 'playwright';
import { canonicalPaths, propertySectionPaths } from '../src/config/site.js';
import { releasePreviewFile } from './release-preview-file.mjs';

const origin = new URL(process.env.FRONTEND_TEST_URL || 'http://localhost:4173');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname), 'Use the local preview only.');
const directory = process.env.FRONTEND_SCREENSHOTS || 'release-screenshots';
const hosting = JSON.parse(await readFile('vercel.json', 'utf8'));
const csp = hosting.headers.find(rule => rule.source === '/(.*)').headers.find(header =>
  header.key === 'Content-Security-Policy').value;
const property = { id: 1, code: 'elparaiso-hotel', name: 'Elparaiso Hotel', has_conference: true };
const resort = { id: 2, code: 'caanan-resort', name: 'Caanan Resort', has_conference: true };
const room = { id: 11, facility: 1, name: 'Fixture hotel room', image_url: '/images/editorial/hotel-1200.webp', max_occupancy: 2, nightly_rate: '3500', double_occupancy_rate: '4000' };
const unit = { id: 22, facility: 2, name: 'Fixture private stay', images: ['https://api.elparaisohotelltd.com/api/gallery/files/17/full/'], max_guests: 4, nightly_rate: '6000' };
const viewports = [[320, 720], [375, 812], [390, 844], [430, 932], [768, 1024], [1024, 768], [1280, 900], [1440, 900], [1920, 1080]];
const engine = process.env.FRONTEND_BROWSER || 'chromium';
const engines = { chromium, firefox, webkit };
assert.ok(Object.hasOwn(engines, engine), 'Choose chromium, firefox or webkit.');
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const accessibility = {};
const account = { name: 'Fixture Guest', verified: true, email: 'fixture@example.test', kra_pin: 'fixture' };
const screenshots = new Map([['/', 'gateway'], ['/elparaiso-hotel', 'hotel'], ['/caanan-resort', 'resort'], ['/elparaiso-hotel/rooms', 'hotel-rooms'], ['/caanan-resort/private-stays', 'resort-stays'], ['/elparaiso-hotel/gallery', 'gallery'], ['/caanan-resort/reservations', 'reserve'], ['/elparaiso-hotel/restaurant', 'restaurant'], ['/elparaiso-hotel/conference', 'conference'], ['/elparaiso-hotel/reservations', 'booking-introduction']]);

await mkdir(directory, { recursive: true });
const browser = await engines[engine].launch(engine === 'chromium' ? { chromiumSandbox: !process.env.FRONTEND_CHROMIUM_EXECUTABLE, executablePath: process.env.FRONTEND_CHROMIUM_EXECUTABLE } : {});
try {
  const context = await browser.newContext({ reducedMotion: 'reduce' });
  let privateAvailabilityChecks = 0;
  let signedIn = true;
  const bookingAttempts = [];
  const cors = {
    'Access-Control-Allow-Origin': origin.origin,
    'Access-Control-Allow-Credentials': 'true',
  };
  // Intercept every API request. This browser suite never reaches a real application backend.
  await context.route('**/*', async route => {
    const request = route.request();
    const url = new URL(request.url());
    if (url.origin === origin.origin && !url.pathname.startsWith('/api/')) {
      if (process.env.FRONTEND_TEST_URL) return route.continue();
      const { file, status, headers } = await releasePreviewFile(url.pathname);
      return route.fulfill({ path: file, status, headers: { ...headers, 'Content-Security-Policy': csp } });
    }
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: {
      ...cors, 'Access-Control-Allow-Headers': 'content-type, x-csrftoken',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    } });
    if (request.method() === 'POST' && url.pathname === '/api/customers/guest-reservations/') {
      assert.equal(url.searchParams.get('facility'), property.code);
      assert.equal(request.headers()['x-csrftoken'], 'fixture-only');
      const data = request.postDataJSON();
      assert.equal(data.facility, String(property.id));
      assert.equal(data.room_type, String(room.id));
      bookingAttempts.push(data);
      if (bookingAttempts.length < 3) return route.abort('connectionreset');
      return route.fulfill({ status: 201, headers: cors, json: { reference: 'fixture-stay-request' } });
    }
    if (request.method() === 'POST' && url.pathname.startsWith('/api/customers/auth/')) {
      assert.equal(request.headers()['x-csrftoken'], 'fixture-only');
      if (url.pathname.endsWith('/login/')) signedIn = true;
      if (url.pathname.endsWith('/logout/')) signedIn = false;
      return route.fulfill({ headers: cors, json: { detail: 'Fixture account response' } });
    }
    if (request.method() !== 'GET') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/api/gallery/files/1/full/' || url.pathname === '/api/gallery/files/1/thumbnail/') {
      return route.fulfill({ path: 'dist/images/editorial/hotel-640.webp', contentType: 'image/webp' });
    }
    if (/^\/api\/gallery\/files\/(8|17)\/(full|thumbnail)\/$/.test(url.pathname) && process.env.FRONTEND_GALLERY_FIXTURES) {
      const [, id, variant] = url.pathname.match(/(8|17)\/(full|thumbnail)/);
      return route.fulfill({ path: `${process.env.FRONTEND_GALLERY_FIXTURES}/${id}-${variant}`, contentType: 'image/webp' });
    }
    let json = {};
    if (url.pathname === '/api/customers/auth/csrf/') {
      json = { csrfToken: 'fixture-only' };
    } else if (url.pathname === '/api/customers/booking-options/') {
      json = { facilities: [property, resort], rooms: [room], units: [unit], packages: [], event_types: [], events: [] };
    } else if (url.pathname === '/api/gallery/images/') {
      if (url.searchParams.get('facility') === '2') {
        const records = process.env.FRONTEND_GALLERY_FIXTURES ? [
          { id: 8, facility: 2, title: 'Gazebo', category: 'garden', image_url: '/api/gallery/files/8/full/', thumbnail_url: '/api/gallery/files/8/thumbnail/' },
          { id: 17, facility: 2, title: 'Eagle', category: 'airbnb', image_url: '/api/gallery/files/17/full/', thumbnail_url: '/api/gallery/files/17/thumbnail/' },
        ] : [];
        const category = url.searchParams.get('category');
        const results = records.filter(image => !category || image.category === category);
        json = { count: results.length, results };
      } else {
        json = { count: 1, results: [{ id: 1, facility: 1, title: 'Fixture room photo', category: 'rooms', image_url: 'https://api.elparaisohotelltd.com/api/gallery/files/1/full/', thumbnail_url: '/api/gallery/files/1/thumbnail/', alt_text: 'Hotel bed' }] };
      }
    } else if (url.pathname === '/api/rooms/availability/') {
      json = { room_types: [{ id: 11, available_rooms: 1 }] };
    } else if (url.pathname === '/api/shortstays/availability/') {
      assert.equal(url.searchParams.get('facility'), 'caanan-resort');
      assert.equal(url.searchParams.get('unit_id'), String(unit.id));
      privateAvailabilityChecks++;
      json = { available: false };
    } else if (url.pathname === '/api/customers/auth/me/') {
      if (signedIn) json = account;
      else return route.fulfill({ status: 401, json: { detail: 'Sign in.' }, headers: cors });
    } else if (url.pathname === '/api/customers/bookings/') {
      json = { count: 1, results: [{ id: 1, kind: 'airbnb', facility_name: resort.name, reference: 'fixture-only', check_in: '2027-04-20', check_out: '2027-04-22', status: 'confirmed' }] };
    } else if (url.pathname === '/api/customers/invoices/1/') {
      json = { id: 1, facility_name: resort.name, reference: 'fixture-invoice', bill_to: account.name, customer_email: account.email, issued_at: '2026-12-03T10:00:00Z', due_date: '2027-04-19', subject: 'Fixture private stay', line_items: [], total: '6000.00' };
    } else if (url.pathname === '/api/customers/invoices/2/') {
      signedIn = false;
      return route.fulfill({ status: 403, json: { detail: 'Authentication required.' }, headers: cors });
    }
    return route.fulfill({ json, headers: cors });
  });
  const page = await context.newPage();
  const errors = [];
  page.on('pageerror', error => errors.push(error.message));
  const capture = (name, width) => page.screenshot({ path: `${directory}/${engine}-${name}-${width}.png`, fullPage: true });
  async function audit(name) {
    // CSP remains active. Playwright evaluates the installed axe module directly.
    const source = await import('node:fs/promises').then(fs => fs.readFile(axe, 'utf8'));
    await page.evaluate(source);
    const result = await page.evaluate(() => window.axe.run({ runOnly: { type: 'tag', values: [
      'wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa',
    ] } }));
    accessibility[name] = result.violations.map(({ id, impact, nodes }) => ({ id, impact, targets: nodes.map(node => node.target) }));
    await writeFile(`${directory}/${engine}-accessibility.json`, JSON.stringify(accessibility, null, 2));
  }
  for (const [width, height] of viewports) {
    await page.setViewportSize({ width, height });
    const paths = width === 390 || width === 1440 ? new Set([...canonicalPaths, ...propertySectionPaths, ...screenshots.keys()]) : screenshots.keys();
    for (const path of paths) {
      await page.goto(new URL(path, origin).href);
      await page.locator('main h1').first().waitFor();
      await page.evaluate(() => document.fonts.ready);
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1
        ? [...document.querySelectorAll('main *')].filter(element => element.getBoundingClientRect().right > innerWidth + 1)
          .slice(0, 6).map(element => `${element.tagName}.${element.className}`)
        : null);
      assert.equal(overflow, null, `${path} overflows at ${width}px (${overflow?.join(', ')})`);
      if (screenshots.has(path)) {
        await capture(screenshots.get(path), width);
        if (width === 390 || width === 1440) await audit(`${path} @ ${width}`);
      }
    }
    await page.goto(new URL('/account', origin).href);
    await page.getByRole('heading', { name: 'Welcome, Fixture' }).waitFor();
    await capture('account', width);
    if (width === 390 || width === 1440) await audit(`Account @ ${width}`);
    await page.goto(new URL('/account/invoices/1', origin).href);
    await page.getByRole('heading', { name: 'Invoice review' }).waitFor();
    await page.getByRole('article').getByText(resort.name).first().waitFor();
    assert.equal(await page.getByRole('article').getByText(property.name, { exact: true }).count(), 0);
    assert.equal(await page.getByRole('button', { name: /pay now|download receipt/i }).count(), 0);
    await capture('invoice', width);
    if (width === 390 || width === 1440) await audit(`Invoice @ ${width}`);
  }
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(origin.href);
  const switcher = page.locator('.hr-switcher');
  await switcher.locator('summary').click();
  await switcher.getByRole('link', { name: 'Caanan Resort' }).click();
  await page.waitForURL('**/caanan-resort');
  await page.getByRole('heading', { name: 'Slow days in Rumuruti.' }).waitFor();
  const resortNavigation = page.getByRole('navigation', { name: 'Caanan Resort navigation' });
  await resortNavigation.getByRole('link', { name: 'Garden', exact: true }).waitFor();
  assert.equal(await resortNavigation.getByRole('link', { name: 'Bar & Lounge' }).count(), 0);
  assert.equal(await page.locator('.story-arrival').getByRole('link', { name: 'Get directions' }).getAttribute('href'),
    'https://maps.app.goo.gl/fuHdjgeqCpJpvmfF9');
  await switcher.locator('summary').click();
  await switcher.getByRole('link', { name: 'Elparaiso Hotel' }).click();
  await page.waitForURL('**/elparaiso-hotel');
  await page.getByRole('heading', { name: 'A stay in the heart of Laikipia.' }).waitFor();
  assert.equal(await page.locator('.story-arrival').getByRole('link', { name: 'Get directions' }).getAttribute('href'),
    'https://maps.app.goo.gl/bqnUQygTMt633k7R9');
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(origin.href);
  await page.keyboard.press('Tab');
  assert.equal(await page.evaluate(() => document.activeElement.textContent), 'Skip to content');
  const menu = page.getByRole('button', { name: 'Open menu' });
  await menu.focus();
  await page.keyboard.press('Enter');
  const navigation = page.getByRole('dialog', { name: 'Site navigation' });
  await navigation.waitFor();
  await capture('open-menu', 390);
  await audit('Mobile menu');
  await page.keyboard.press('Escape');
  await navigation.waitFor({ state: 'hidden' });
  assert.ok(await menu.evaluate(button => button === document.activeElement));
  await page.goto(new URL('/elparaiso-hotel', origin).href);
  await page.getByRole('heading', { name: 'A stay in the heart of Laikipia.' }).waitFor();
  const heroImage = page.locator('.hr-cinema img');
  assert.ok(await heroImage.evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }));
  await page.locator('.hr-cinema').getByRole('link', { name: 'Reserve your stay' }).click();
  await page.waitForURL('**/elparaiso-hotel/reservations?property=elparaiso-hotel');
  await page.goto(new URL('/caanan-resort/private-stays', origin).href);
  await page.getByRole('heading', { name: 'Fixture private stay' }).waitFor();
  assert.equal(await page.getByText('Fixture hotel room').count(), 0);
  await page.goto(new URL('/elparaiso-hotel/rooms', origin).href);
  await page.getByRole('heading', { name: 'Fixture hotel room' }).waitFor();
  assert.equal(await page.getByText('Fixture private stay').count(), 0);
  await page.getByRole('link', { name: 'View room details' }).first().click();
  await page.waitForURL('**/elparaiso-hotel/rooms/fixture-hotel-room-11*');
  await page.getByRole('heading', { name: room.name, exact: true }).waitFor();
  await capture('room-detail', 390);
  assert.ok(await page.locator('.stay-card-photo img').first().evaluate(async img => { await img.decode(); return img.naturalWidth > 0; }));
  await page.goto(new URL('/elparaiso-hotel/gallery', origin).href);
  const photo = page.getByRole('button', { name: 'View photograph: Fixture room photo' });
  assert.ok(await photo.locator('img').evaluate(async image => { await image.decode(); return image.naturalWidth > 0; }));
  await photo.click();
  const lightbox = page.getByRole('dialog').last();
  await lightbox.waitFor();
  assert.ok(await lightbox.locator('.gallery-viewer-stage img').evaluate(async image => { await image.decode(); return image.naturalWidth > 0 && image.currentSrc.endsWith('/full/'); }));
  await capture('lightbox', 390);
  await audit('Gallery lightbox');
  await page.keyboard.press('Escape');
  await lightbox.waitFor({ state: 'hidden' });
  assert.ok(await photo.evaluate(button => button === document.activeElement));
  await page.goto(new URL('/caanan-resort/reservations', origin).href);
  await page.getByRole('heading', { name: 'Request your stay' }).waitFor();
  await page.locator('.concierge-stay-type').filter({ hasText: 'Private stays' }).waitFor();
  assert.equal(await page.getByRole('combobox', { name: 'Stay type' }).count(), 0);
  await page.getByRole('button', { name: 'Find private stays' }).click();
  await page.getByRole('button', { name: 'Select room' }).click();
  await page.getByRole('button', { name: /Continue/ }).click();
  await page.getByRole('alert').filter({ hasText: 'This stay is unavailable for your dates' }).waitFor();
  assert.equal(privateAvailabilityChecks, 1);
  await capture('private-stay-unavailable', 390);
  await page.goto(new URL('/elparaiso-hotel/reservations', origin).href);
  await page.getByRole('heading', { name: 'Request your stay' }).waitFor();
  const arrival = page.getByLabel('Check-in');
  const validDate = await arrival.inputValue();
  await arrival.fill('2000-01-01');
  assert.ok(await arrival.evaluate(input => input.validity.rangeUnderflow));
  await arrival.fill(validDate);
  const departure = page.getByLabel('Check-out');
  const validDeparture = await departure.inputValue();
  await departure.fill(validDate);
  assert.ok(await departure.evaluate(input => input.validity.rangeUnderflow));
  await departure.fill(validDeparture);
  await page.getByRole('button', { name: /Search availability/ }).click();
  await page.getByRole('button', { name: 'Select room' }).click();
  await page.locator('.concierge-summary-total').filter({ hasText: 'KES 4,000' }).waitFor();
  const captureBooking = async name => {
    for (const [width, height] of [[390, 844], [1440, 900]]) {
      await page.setViewportSize({ width, height });
      await page.evaluate(() => {
        document.activeElement?.blur();
        window.scrollTo({ top: 0, behavior: 'instant' });
      });
      await capture(name, width);
    }
    await page.setViewportSize({ width: 390, height: 844 });
  };
  await captureBooking('booking-availability');
  await page.getByRole('button', { name: /Continue/ }).click();
  await captureBooking('booking-guest');
  await page.getByLabel('First name').fill('Fixture');
  await page.getByLabel('Surname').fill('Guest');
  await page.getByLabel('Email').fill('fixture@example.test');
  await page.getByLabel('Phone').fill('+254712345678');
  await page.getByRole('button', { name: /Review request/ }).click();
  await captureBooking('booking-review');
  const send = page.getByRole('button', { name: 'Send Booking Request' });
  for (let index = 0; index < 2; index++) {
    await send.click();
    await page.getByRole('alert').filter({ hasText: 'We could not connect' }).waitFor();
  }
  assert.equal(bookingAttempts.length, 2);
  assert.equal(bookingAttempts[0].submission_key, bookingAttempts[1].submission_key);
  await page.getByRole('button', { name: '← Guest details', exact: true }).click();
  await page.getByLabel('Meal preferences or other requests').fill('Edited fixture request');
  await page.getByRole('button', { name: /Review request/ }).click();
  await send.click();
  await page.getByText('Request reference: fixture-stay-request').waitFor();
  assert.equal(bookingAttempts.length, 3);
  await captureBooking('booking-received');
  assert.notEqual(bookingAttempts[1].submission_key, bookingAttempts[2].submission_key);
  await page.goto(new URL('/account/invoices/2', origin).href);
  await page.waitForURL('**/account/login?next=*');
  assert.equal(new URL(page.url()).searchParams.get('next'), '/account/invoices/2');
  await page.goto(new URL('/account/login', origin).href);
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await page.getByRole('button', { name: 'Sign in' }).click();
  await page.getByRole('heading', { name: 'Welcome, Fixture' }).waitFor();
  await page.getByText('Reservation reference fixture-only').waitFor();
  await page.getByRole('button', { name: 'Sign out' }).click();
  await page.getByRole('heading', { name: 'Welcome back.' }).waitFor();
  await page.getByRole('link', { name: 'Forgot password?' }).click();
  await page.getByLabel('Email address').fill(account.email);
  await page.getByRole('button', { name: 'Email reset link' }).click();
  await page.getByRole('status').filter({ hasText: 'Fixture account response' }).waitFor();
  await page.goto(new URL('/account/register', origin).href);
  await page.getByLabel('Full name').fill(account.name);
  await page.getByLabel('Phone number').fill('+254712345678');
  await page.getByLabel('Email address').fill(account.email);
  await page.getByLabel('Password', { exact: true }).fill('fixture-password');
  await page.getByRole('button', { name: 'Create account' }).click();
  await page.getByRole('status').filter({ hasText: 'Fixture account response' }).waitFor();
  const severe = Object.entries(accessibility).flatMap(([name, issues]) =>
    issues.filter(issue => ['critical', 'serious'].includes(issue.impact)).map(issue => `${name}: ${issue.id}`));
  assert.deepEqual(severe, [], 'Critical or serious accessibility findings');
  const missing = await page.goto(new URL('/rc3-unregistered-route', origin).href);
  assert.equal(missing.status(), 404);
  await page.getByRole('heading', { name: 'Page not found' }).waitFor();
  assert.deepEqual(errors, []);
  console.log(`Passed ${engine} release acceptance at ${viewports.map(([width]) => width).join(', ')}px.`);
} finally {
  await browser.close();
}
