import assert from 'node:assert/strict';
import { test } from 'node:test';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.STAFF_TEST_ORIGIN || 'http://127.0.0.1:5190';
const hotel = { id: 41, name: 'Elparaiso Hotel', facility_type: 'hotel', has_conference: true, role: 'manager', actions: ['view', 'manage', 'confirm'] };
const resort = { id: 87, name: 'Caanan Resort', facility_type: 'airbnb', has_conference: true, role: 'manager', actions: ['view', 'manage'] };
const property = 'elparaiso-hotel';
const resourcePath = '/' + property + '/resources/dinner';
const paginated = results => ({ results, count: results.length, next: null, previous: null });

test('staff authentication, property scope, resource revisions, feedback and mobile workspace', async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  try {
    const page = await browser.newPage({ viewport: { width: 1440, height: 920 }, reducedMotion: 'reduce' });
    page.setDefaultTimeout(8500);
    let authenticated = false;
    let draft;
    let published;
    let writes = 0;
    let moderated;
    let meCalls = 0;
    let failedLists = 0;
    let singleProperty = false;
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    page.on('dialog', dialog => dialog.accept());

    await page.route('**/api/**', async route => {
      const req = route.request();
      const url = new URL(req.url());
      const path = url.pathname;
      const json = (value, status = 200) => route.fulfill({ json: value, status });
      if (path.endsWith('/csrf/')) return json({ csrfToken: 'browser-fixture' });
      if (path === '/api/staff/login/') { authenticated = true; return json({ authenticated }); }
      if (path === '/api/staff/me/') {
        meCalls += 1;
        return authenticated ? json({ user: { id: 7, username: 'staff-fixture', facilities: singleProperty ? [hotel] : [hotel, resort] } }) : json({}, 401);
      }
      if (!authenticated) return json({ detail: 'Authentication required.' }, 403);
      if (path === '/api/staff/resources/catalogue/') return json([
        { code: property, name: hotel.name, services: ['general', 'restaurant'] },
        { code: 'caanan-resort', name: resort.name, services: ['general', 'garden'] },
      ]);
      if ((path === '/api/staff/resources/' && req.method() === 'POST') || (path === '/api/staff/resources/1/' && req.method() === 'PUT')) {
        writes += 1;
        await new Promise(resolve => setTimeout(resolve, 150));
        draft = { ...req.postDataJSON(), id: 1, revision: writes, date: '2026-12-05T08:30:00Z', property_name: hotel.name, path: resourcePath, status: published ? 'published' : 'draft', published_revision: published?.revision };
        return json(draft, 201);
      }
      if (path.endsWith('/publish/')) {
        published = { ...draft, status: 'published' };
        draft = { ...published, published_revision: published.revision };
        return json(published);
      }
      if (path.endsWith('/qr/')) return route.fulfill({ contentType: 'image/png', body: Buffer.from('fixture-qr') });
      if (path.endsWith('/preview/') || path.endsWith('/pdf/')) return published || path.endsWith('/preview/')
        ? route.fulfill({ contentType: 'application/pdf', headers: { 'Content-Disposition': 'attachment; filename="dinner.pdf"' }, body: '%PDF-1.4 fixture' })
        : json({}, 404);
      if (path === '/api/staff/resources/1/') return json(draft);
      if (path === '/api/staff/resources/') {
        if (failedLists) { failedLists -= 1; return route.abort('timedout'); }
        const scope = url.searchParams.get('property');
        const row = draft && (!scope || scope === property) ? draft : null;
        return json(paginated(row ? [row] : []));
      }
      if (path === '/api/customers/staff/feedback/analytics/') {
        return json({ count: 0, average: null, distribution: {}, pending: 1, verified: 0, response_rate: null, properties: [], services: [], months: [] });
      }
      if (path.endsWith('/moderate/')) { moderated = req.postDataJSON(); return json(moderated); }
      if (path === '/api/customers/staff/feedback/') return json(paginated([{
        id: 4, display_name: 'Guest fixture', title: 'A peaceful stay', comment: 'Quiet room', status: 'pending', property, property_name: hotel.name,
        rating: 5, service: 'overall', verified: true, created_at: '2026-12-05T09:00:00Z', history: [], reports: [], report_count: 0, dimensions: {},
      }]));
      if (path === '/api/customers/staff/guest-reservations/') return json(paginated([
        { id: 5, facility: hotel.id, service: 'hotel', name: 'Hotel booking fixture', status: 'new', start_date: '2030-12-01', end_date: '2030-12-02' },
        { id: 6, facility: resort.id, service: 'airbnb', name: 'Resort booking fixture', status: 'new', start_date: '2030-12-01', end_date: '2030-12-02' },
      ]));
      if (path === '/api/customers/staff/guest-reservations/overview/') return json({});
      if (path === '/api/reservations/dashboard/') return json({ summary: { total_rooms: 3, occupied_rooms: 1, available_rooms: 2, arrivals_today: 0, departures_today: 0 } });
      return json(paginated([]));
    });

    await page.goto(origin + '/staff/dashboard');
    await page.waitForURL('**/staff/login');
    await page.getByLabel('Username').fill('staff-fixture');
    await page.getByLabel('Password').fill('disposable-placeholder');
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.getByRole('heading', { name: 'Operations overview' }).waitFor();
    const initialSessionChecks = meCalls;
    const selector = page.getByLabel('Property', { exact: true }).first();
    await selector.selectOption(String(resort.id));
    await page.getByText('Resort booking fixture').waitFor();
    assert.equal(await page.getByText('Hotel booking fixture').count(), 0);
    assert.equal(await page.getByText('Hotel room inventory today').count(), 0);
    assert.equal(await page.getByRole('link', { name: 'Hotel rooms', exact: true }).count(), 0);
    await page.getByRole('navigation', { name: 'Staff navigation' }).getByRole('link', { name: 'Booking inbox', exact: true }).click();
    await page.getByText('Resort booking fixture').waitFor();
    assert.equal(await page.getByText('Hotel booking fixture').count(), 0);
    await selector.selectOption(String(hotel.id));
    await page.getByRole('link', { name: 'Resource Library', exact: true }).click();
    await page.getByRole('link', { name: 'Create resource' }).click();
    await page.getByLabel('Resource service', { exact: true }).selectOption('restaurant');
    await page.getByLabel('Category', { exact: true }).selectOption('food-menu');
    await page.getByLabel('Permanent slug').fill('dinner');
    await page.getByLabel('Title', { exact: true }).fill('Dinner menu');
    await page.getByRole('button', { name: 'Add row' }).click();
    await page.getByLabel('Item name, row 1').fill('Soup');
    await page.getByLabel('Price in KES, row 1').fill('150.00');
    await page.getByRole('button', { name: 'Save draft' }).evaluate(button => { button.click(); button.click(); });
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    assert.equal(writes, 1);
    assert.equal(published, undefined);
    await page.getByRole('button', { name: 'Publish revision' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Publish resource' }).click();
    await page.getByText('Resource published.', { exact: true }).waitFor();
    assert.equal(published.rows[0].price, '150.00');
    const permanentLink = await page.getByRole('link', { name: 'Open published resource' }).getAttribute('href');
    const download = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download published PDF' }).click();
    assert.equal((await download).suggestedFilename(), 'dinner.pdf');
    await page.getByLabel('Price in KES, row 1').fill('175.00');
    await page.getByRole('button', { name: 'Save draft' }).click();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    assert.equal(published.rows[0].price, '150.00');
    await page.getByRole('button', { name: 'Publish revision' }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Publish resource' }).click();
    await page.getByText('Resource published.', { exact: true }).waitFor();
    assert.equal(published.rows[0].price, '175.00');
    assert.equal(await page.getByRole('link', { name: 'Open published resource' }).getAttribute('href'), permanentLink);

    await page.getByRole('link', { name: 'Resource Library', exact: true }).first().click();
    await page.getByRole('region', { name: 'Resource library table' }).waitFor();
    failedLists = 2;
    await page.getByLabel('Search title').fill('Dinner');
    await page.getByRole('button', { name: 'Retry', exact: true }).click();
    await page.getByRole('region', { name: 'Resource library table' }).getByRole('table').waitFor();

    for (const width of [320, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 920 });
      assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `resource page exceeds ${width}px`);
    }
    await page.setViewportSize({ width: 390, height: 844 });
    await page.getByRole('button', { name: 'Menu', exact: true }).click();
    await page.getByRole('link', { name: 'Guest reviews', exact: true }).click();
    await page.getByText('A peaceful stay').waitFor();
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
    await page.getByLabel('Moderation status').selectOption('published');
    await page.getByLabel('Reason for this action').fill('Reviewed by staff');
    await page.getByRole('button', { name: 'Save moderation' }).click();
    await page.getByRole('button', { name: 'Save moderation' }).waitFor();
    assert.equal(moderated?.status, 'published');
    assert.equal(meCalls, initialSessionChecks);

    if (process.env.AXE_SCRIPT) {
      await page.addScriptTag({ path: process.env.AXE_SCRIPT });
      const violations = await page.evaluate(async () => {
        const results = await window.axe.run({ runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] } });
        return results.violations.map(result => ({ id: result.id, nodes: result.nodes.map(node => node.target) }));
      });
      assert.deepEqual(violations, []);
    }

    singleProperty = true;
    await page.goto(origin + '/staff/airbnb');
    await page.getByRole('heading', { name: 'Access unavailable' }).waitFor();
    assert.equal(await page.getByLabel('Property', { exact: true }).locator('option').count(), 1);
    authenticated = false;
    await page.getByRole('link', { name: 'Back to dashboard' }).click();
    await page.waitForURL('**/staff/login');
    await page.getByText('Your staff session expired. Sign in to continue.').waitFor();
    await page.goto(origin + '/staff/resources');
    await page.waitForURL('**/staff/login');
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
