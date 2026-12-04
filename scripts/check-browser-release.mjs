import assert from 'node:assert/strict';
import { mkdir, writeFile } from 'node:fs/promises';
import { createRequire } from 'node:module';
import { chromium, firefox, webkit } from 'playwright';
import { canonicalPaths, propertySectionPaths } from '../src/config/site.js';

const origin = new URL(process.env.FRONTEND_TEST_URL || 'http://localhost:4173');
assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(origin.hostname), 'Use the local preview only.');
const directory = process.env.FRONTEND_SCREENSHOTS || 'release-screenshots';
const property = { id: 101, code: 'elparaiso-hotel', name: 'Elparaiso Hotel', has_conference: true };
const resort = { id: 202, code: 'caanan-resort', name: 'Caanan Resort', has_conference: true };
const room = { id: 11, facility: 101, name: 'Fixture hotel room', max_occupancy: 2, nightly_rate: '3500', double_occupancy_rate: '4000' };
const unit = { id: 22, facility: 202, name: 'Fixture private stay', max_guests: 4, nightly_rate: '6000' };
const viewports = [[320, 720], [390, 844], [430, 932], [768, 1024], [1024, 768], [1440, 900], [1920, 1080]];
const engine = process.env.FRONTEND_BROWSER || 'chromium';
const engines = { chromium, firefox, webkit };
assert.ok(Object.hasOwn(engines, engine), 'Choose chromium, firefox or webkit.');
const axe = createRequire(import.meta.url).resolve('axe-core/axe.min.js');
const accessibility = {};
const account = { name: 'Fixture Guest', verified: true, email: 'fixture@example.test', kra_pin: 'fixture' };
const screenshots = new Map([['/', 'gateway'], ['/elparaiso-hotel', 'hotel'], ['/caanan-resort', 'resort'], ['/elparaiso-hotel/rooms', 'hotel-rooms'], ['/caanan-resort/private-stays', 'resort-stays'], ['/elparaiso-hotel/gallery', 'gallery'], ['/caanan-resort/reservations', 'reserve']]);

await mkdir(directory, { recursive: true });
const browser = await engines[engine].launch(engine === 'chromium' ? { chromiumSandbox: true } : {});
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
    if (url.origin === origin.origin && !url.pathname.startsWith('/api/')) return route.continue();
    if (request.method() === 'OPTIONS') return route.fulfill({ status: 204, headers: {
      ...cors, 'Access-Control-Allow-Headers': 'content-type, x-csrftoken',
      'Access-Control-Allow-Methods': 'GET, POST, OPTIONS',
    } });
    if (request.method() === 'POST' && url.pathname === '/api/customers/guest-reservations/') {
      assert.equal(url.searchParams.get('facility'), property.code);
      const data = request.postDataJSON();
      assert.equal(data.facility, String(property.id));
      assert.equal(data.room_type, String(room.id));
      bookingAttempts.push(data);
      if (bookingAttempts.length < 3) return route.abort('connectionreset');
      return route.fulfill({ status: 201, headers: cors, json: { reference: 'fixture-stay-request' } });
    }
    if (request.method() !== 'GET') return route.fulfill({ status: 204, headers: cors });
    if (url.pathname === '/api/gallery/files/1/full/') {
      return route.fulfill({ path: 'dist/images/editorial/hotel-640.webp', contentType: 'image/webp' });
    }
    let json = {};
    if (url.pathname === '/api/customers/auth/csrf/') {
      json = { csrfToken: 'fixture-only' };
    } else if (url.pathname === '/api/customers/booking-options/') {
      json = { facilities: [property, resort], rooms: [room], units: [unit], packages: [], event_types: [], events: [] };
    } else if (url.pathname === '/api/gallery/images/') {
      json = { count: 1, results: [{ id: 1, facility: 101, title: 'Fixture room photo', category: 'rooms', image_url: `https://api.elparaisohotelltd.com/api/gallery/files/1/full/`, alt_text: 'Hotel bed' }] };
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
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), `${path} overflows at ${width}px`);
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
  const scenes = page.getByRole('group', { name: 'Featured scenes' });
  assert.equal(await scenes.getByRole('button', { name: 'Pause slides' }).count(), 0);
  await scenes.getByRole('button', { name: 'Next slide' }).click();
  await page.getByRole('heading', { name: 'Make an evening of it' }).waitFor();
  assert.equal(await scenes.getByRole('button', { name: /Slide 2:/ }).getAttribute('aria-current'), 'true');
  await scenes.getByRole('button', { name: 'Previous slide' }).focus();
  await page.keyboard.press('Enter');
  await page.getByRole('heading', { name: 'Stay beautifully in Laikipia.' }).waitFor();
  await page.locator('.hr-cinema').getByRole('link', { name: 'Reserve your stay' }).click();
  await page.waitForURL('**/elparaiso-hotel/reservations?property=elparaiso-hotel');
  await page.goto(new URL('/caanan-resort/private-stays', origin).href);
  await page.getByRole('heading', { name: 'Fixture private stay' }).waitFor();
  assert.equal(await page.getByText('Fixture hotel room').count(), 0);
  await page.goto(new URL('/elparaiso-hotel/rooms', origin).href);
  await page.getByRole('heading', { name: 'Fixture hotel room' }).waitFor();
  assert.equal(await page.getByText('Fixture private stay').count(), 0);
  await page.goto(new URL('/elparaiso-hotel/gallery', origin).href);
  const photo = page.getByRole('button', { name: 'View photograph: Fixture room photo' });
  await photo.click();
  const lightbox = page.getByRole('dialog').last();
  await lightbox.waitFor();
  await capture('lightbox', 390);
  await audit('Gallery lightbox');
  await page.keyboard.press('Escape');
  await lightbox.waitFor({ state: 'hidden' });
  assert.ok(await photo.evaluate(button => button === document.activeElement));
  await page.goto(new URL('/caanan-resort/reservations', origin).href);
  await page.getByRole('heading', { name: 'Request your stay' }).waitFor();
  assert.equal(await page.getByRole('combobox', { name: 'Stay type' }).locator('option').allTextContents().then(options => options.join(',')), 'Private stays');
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
  await page.getByRole('button', { name: /Continue/ }).click();
  await page.getByLabel('First name').fill('Fixture');
  await page.getByLabel('Surname').fill('Guest');
  await page.getByLabel('Email').fill('fixture@example.test');
  await page.getByLabel('Phone').fill('+254712345678');
  await page.getByRole('button', { name: /Review request/ }).click();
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
  assert.notEqual(bookingAttempts[1].submission_key, bookingAttempts[2].submission_key);
  await page.goto(new URL('/account/invoices/2', origin).href);
  await page.waitForURL('**/account/login?next=*');
  assert.equal(new URL(page.url()).searchParams.get('next'), '/account/invoices/2');
  const severe = Object.entries(accessibility).flatMap(([name, issues]) =>
    issues.filter(issue => ['critical', 'serious'].includes(issue.impact)).map(issue => `${name}: ${issue.id}`));
  assert.deepEqual(severe, [], 'Critical or serious accessibility findings');
  const missing = await page.goto(new URL('/rc3-unregistered-route', origin).href);
  assert.equal(missing.status(), 404);
  await page.getByRole('heading', { name: 'Page not found' }).waitFor();
  assert.deepEqual(errors, []);
} finally {
  await browser.close();
}
