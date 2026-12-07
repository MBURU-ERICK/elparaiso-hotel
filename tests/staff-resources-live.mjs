import assert from 'node:assert/strict';
import { mkdir, readFile } from 'node:fs/promises';
import { test } from 'node:test';
import { resolve } from 'node:path';

const { chromium } = await import(process.env.PLAYWRIGHT_MODULE || 'playwright');
const origin = process.env.STAFF_TEST_ORIGIN;
const api = process.env.STAFF_TEST_API;
const screenshots = process.env.STAFF_TEST_SCREENSHOTS;
const uploadFixtures = [process.env.STAFF_TEST_PDF, process.env.STAFF_TEST_REPLACEMENT_PDF];
const credentials = {
  manager: process.env.STAFF_TEST_MANAGER,
  restricted: process.env.STAFF_TEST_RESTRICTED,
  password: process.env.STAFF_TEST_PASSWORD,
};
assert.ok(origin && api && screenshots && uploadFixtures.every(Boolean) && Object.values(credentials).every(Boolean), 'Configure the disposable frontend, API, accounts, two valid static PDF files and screenshot directory.');
for (const address of [origin, api]) {
  assert.ok(['localhost', '127.0.0.1', '[::1]'].includes(new URL(address).hostname), 'This mutation test requires loopback services and a fresh disposable database.');
}
await mkdir(screenshots, { recursive: true });

test('browser resource lifecycle against disposable Django', { timeout: 100_000 }, async () => {
  const browser = await chromium.launch({ args: ['--no-sandbox'] });
  const screenshot = (page, filename) => page.screenshot({ path: resolve(screenshots, filename), fullPage: true });
  const fit = async (page, width) => {
    await page.setViewportSize({ width, height: 950 });
    assert.ok(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth), `Document overflows at ${width}px on ${page.url()}`);
  };
  const widths = [320, 390, 768, 1024, 1440, 1920];
  const login = async (page, name, path = '/staff/dashboard') => {
    await page.goto(origin + path);
    await page.getByLabel('Username').fill(name);
    await page.getByLabel('Password').fill(credentials.password);
    await page.getByRole('button', { name: 'Sign in' }).click();
    await page.waitForURL(origin + path);
  };
  const checkAxe = async page => {
    if (!process.env.AXE_SCRIPT) return;
    await page.addScriptTag({ path: process.env.AXE_SCRIPT });
    const violations = await page.evaluate(async () => (await window.axe.run({
      runOnly: { type: 'tag', values: ['wcag2a', 'wcag2aa', 'wcag21aa'] },
    })).violations.map(entry => ({ id: entry.id, nodes: entry.nodes.map(node => node.target) })));
    assert.deepEqual(violations, []);
  };

  try {
    const context = await browser.newContext({ viewport: { width: 1440, height: 950 }, reducedMotion: 'reduce' });
    await context.route('**/api/**', route => new URL(route.request().url()).origin === api ? route.continue() : route.abort());
    const page = await context.newPage();
    page.setDefaultTimeout(12_000);
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    await login(page, credentials.manager);
    await page.getByRole('heading', { name: 'Operations overview' }).waitFor();
    await page.getByRole('heading', { name: 'Upcoming arrivals' }).waitFor();
    for (const width of widths) await fit(page, width);
    await fit(page, 1440);
    await screenshot(page, '02-desktop.png');
    await fit(page, 390);
    await screenshot(page, '03-mobile.png');
    const menu = page.getByRole('button', { name: 'Menu', exact: true });
    await menu.press('Enter');
    await page.getByRole('dialog', { name: 'Staff navigation drawer' }).waitFor();
    await page.keyboard.press('Escape');
    assert.ok(await menu.evaluate(element => document.activeElement === element));
    await fit(page, 1440);
    const nav = page.getByRole('navigation', { name: 'Staff navigation' });
    await nav.getByRole('link', { name: 'Resource Library' }).click();
    await page.getByRole('heading', { name: 'No resources yet' }).waitFor();
    assert.equal(await nav.getByRole('link', { name: 'Resource Library' }).getAttribute('aria-current'), 'page');
    for (const width of widths) await fit(page, width);
    await fit(page, 1440);
    await screenshot(page, '04-library.png');
    await checkAxe(page);
    await page.reload();
    await page.getByRole('heading', { name: 'No resources yet' }).waitFor();
    await page.getByRole('link', { name: 'Create resource', exact: true }).click();
    await page.waitForURL(url => url.pathname === '/staff/resources/new');
    await page.getByRole('heading', { name: 'New resource', exact: true }).waitFor();
    await screenshot(page, '05-new-resource.png');
    await page.getByLabel('Resource service').selectOption('restaurant');
    await page.getByLabel('Title', { exact: true }).fill('Disposable dinner menu');
    await page.getByLabel('New section').fill('Starters');
    await page.getByRole('button', { name: 'Add section' }).click();
    await page.getByLabel('Item name, row 1').fill('Tomato soup');
    await page.getByLabel('Description, row 1').fill('Served warm');
    await page.getByLabel('Price in KES, row 1').fill('150.00');
    await page.getByRole('button', { name: 'Add row' }).click();
    await page.getByLabel('Item name, row 2').fill('Garden salad');
    await page.getByLabel('Price in KES, row 2').fill('220.00');
    await page.getByRole('button', { name: 'Move row 2 up' }).click();
    assert.equal(await page.getByLabel('Item name, row 1').inputValue(), 'Garden salad');
    await page.getByRole('button', { name: 'Move row 1 down' }).click();
    for (const width of widths) await fit(page, width);
    await fit(page, 1440);
    await screenshot(page, '06-menu-editor.png');
    await page.getByRole('button', { name: 'Desktop preview' }).click();
    await page.locator('.resource-preview').getByText('Tomato soup').waitFor();
    await screenshot(page, '07-preview.png');
    await fit(page, 390);
    await page.getByRole('button', { name: 'Save draft' }).click();
    await page.waitForURL(/\/staff\/resources\/\d+\/edit$/);
    await page.getByRole('heading', { name: 'Disposable dinner menu' }).waitFor();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    const editUrl = page.url();
    const id = editUrl.match(/\/(\d+)\/edit$/)[1];
    const apiResource = '/api/resources/elparaiso-hotel/disposable-dinner-menu/';
    const apiStaff = '/api/staff/resources/' + id + '/';
    assert.equal((await page.request.get(api + apiResource)).status(), 404);
    await page.reload();
    assert.equal(await page.getByLabel('Price in KES, row 1').inputValue(), '150.00');
    await page.getByRole('button', { name: 'Publish revision' }).click();
    const confirm = page.getByRole('dialog', { name: 'Publish this resource?' });
    await confirm.waitFor();
    await screenshot(page, '09-publication.png');
    await confirm.getByRole('button', { name: 'Cancel' }).click();
    assert.equal((await page.request.get(api + apiResource)).status(), 404);
    await page.getByRole('button', { name: 'Publish revision' }).click();
    await confirm.getByRole('button', { name: 'Publish resource' }).click();
    await page.getByText('Resource published.', { exact: true }).waitFor();
    const canonical = await page.getByRole('link', { name: 'Open published resource' }).getAttribute('href');
    assert.equal(canonical, 'https://www.elparaisohotelltd.com/elparaiso-hotel/resources/disposable-dinner-menu');
    const guestPage = await context.newPage();
    await guestPage.goto(origin + new URL(canonical).pathname);
    await guestPage.getByRole('heading', { name: 'Disposable dinner menu' }).waitFor();
    await guestPage.getByText('Tomato soup').waitFor();
    const downloadPromise = page.waitForEvent('download');
    await page.getByRole('link', { name: 'Download published PDF' }).click();
    const pdf = await downloadPromise;
    assert.equal(pdf.suggestedFilename(), 'disposable-dinner-menu.pdf');
    const pdfBytes = await readFile(await pdf.path());
    assert.equal(pdfBytes.subarray(0, 5).toString(), '%PDF-');
    const beforeQr = await page.request.get(api + apiStaff + 'qr/');
    assert.equal(beforeQr.status(), 200);
    const qrBytes = await beforeQr.body();
    await fit(page, 1440);
    await page.getByRole('button', { name: 'View QR code' }).click();
    await page.getByRole('img', { name: 'QR code for Disposable dinner menu' }).waitFor();
    assert.ok(await page.getByRole('img', { name: 'QR code for Disposable dinner menu' }).evaluate(img => img.decode().then(() => img.naturalWidth > 0)));

    await page.getByLabel('Price in KES, row 1').fill('175.00');
    await page.getByRole('button', { name: 'Save draft' }).click();
    await page.getByText(/remains live/).waitFor();
    assert.equal((await (await page.request.get(api + apiResource)).json()).rows[0].price, '150.00');
    await page.getByRole('button', { name: 'Publish revision' }).click();
    await confirm.getByRole('button', { name: 'Publish resource' }).click();
    await page.getByText('Resource published.', { exact: true }).waitFor();
    assert.equal((await (await page.request.get(api + apiResource)).json()).rows[0].price, '175.00');
    assert.deepEqual(await (await page.request.get(api + apiStaff + 'qr/')).body(), qrBytes);
    assert.equal(await page.getByRole('link', { name: 'Open published resource' }).getAttribute('href'), canonical);
    await guestPage.reload();
    await guestPage.getByText(/175/).waitFor();

    await page.goto(origin + '/staff/resources/' + id + '?panel=history');
    await page.getByRole('heading', { name: 'Revision history' }).waitFor();
    await page.goto(origin + '/staff/resources/' + id + '?panel=qr');
    await page.getByRole('heading', { name: 'Permanent QR code' }).waitFor();
    await page.getByRole('img', { name: 'QR code for Disposable dinner menu' }).waitFor();
    await screenshot(page, '08-qr.png');
    await page.reload();
    await page.getByRole('img', { name: 'QR code for Disposable dinner menu' }).waitFor();

    await page.goto(origin + '/staff/resources');
    await page.getByRole('link', { name: 'Upload PDF' }).click();
    await page.getByLabel('Title', { exact: true }).fill('Disposable guest brochure');
    const input = page.getByLabel('PDF file');
    const originalUpload = await readFile(uploadFixtures[0]);
    await input.setInputFiles(uploadFixtures[0]);
    await page.getByTitle('Selected PDF preview').waitFor();
    await fit(page, 390);
    await page.getByRole('button', { name: 'Save draft' }).click();
    await page.getByRole('heading', { name: 'Disposable guest brochure' }).waitFor();
    await page.getByText('Draft saved.', { exact: true }).waitFor();
    const publicPdf = '/api/resources/elparaiso-hotel/disposable-guest-brochure/pdf/';
    assert.equal((await page.request.get(api + publicPdf)).status(), 404);
    await page.getByRole('button', { name: 'Preview saved PDF' }).click();
    await page.getByTitle('Saved resource PDF preview').waitFor();
    await page.getByRole('button', { name: 'Publish revision' }).click();
    await confirm.getByRole('button', { name: 'Publish resource' }).click();
    await page.getByText('Resource published.', { exact: true }).waitFor();
    assert.deepEqual(await (await page.request.get(api + publicPdf)).body(), originalUpload);
    const updatedPdf = await readFile(uploadFixtures[1]);
    await page.getByLabel('PDF file').setInputFiles(uploadFixtures[1]);
    await page.getByRole('button', { name: 'Save draft' }).click();
    await page.getByText(/remains live/).waitFor();
    assert.deepEqual(await (await page.request.get(api + publicPdf)).body(), originalUpload);
    await page.getByRole('button', { name: 'Publish revision' }).click();
    await confirm.getByRole('button', { name: 'Publish resource' }).click();
    await page.getByText('Resource published.', { exact: true }).waitFor();
    assert.deepEqual(await (await page.request.get(api + publicPdf)).body(), updatedPdf);

    const propertySelect = page.locator('.staff-topbar').getByLabel('Property', { exact: true });
    await propertySelect.selectOption({ label: 'Caanan Resort' });
    await page.waitForURL('**/staff/resources');
    await page.getByRole('heading', { name: 'No resources yet' }).waitFor();
    await page.getByRole('link', { name: 'Create resource' }).click();
    await page.getByLabel('Resource service').waitFor();
    assert.equal(await page.getByLabel('Resource service').locator('option[value="bar"]').count(), 0);
    assert.equal(await page.getByLabel('Resource service').locator('option[value="garden"]').count(), 1);

    const restricted = await browser.newPage();
    await login(restricted, credentials.restricted, '/staff/resources/' + id + '/edit');
    await restricted.getByRole('alert').waitFor();
    assert.equal((await restricted.request.get(api + apiStaff)).status(), 404);
    assert.equal((await restricted.request.get(api + '/api/staff/resources/?property=elparaiso-hotel')).status(), 200);
    assert.equal((await (await restricted.request.get(api + '/api/staff/resources/?property=elparaiso-hotel')).json()).count, 0);
    const csrf = (await (await restricted.request.get(api + '/api/staff/csrf/')).json()).csrfToken;
    assert.equal((await restricted.request.put(api + apiStaff, { headers: { 'X-CSRFToken': csrf }, data: {} })).status(), 404);
    await page.goto(origin + '/staff/resources');
    await page.locator('.staff-topbar').getByLabel('Property', { exact: true }).selectOption({ label: 'Elparaiso Hotel' });
    await page.goto(editUrl);
    await page.getByRole('button', { name: 'Archive', exact: true }).click();
    await page.getByRole('dialog').getByRole('button', { name: 'Archive resource' }).click();
    await page.getByText('Resource archived.', { exact: true }).waitFor();
    assert.equal((await page.request.get(api + apiResource)).status(), 404);
    assert.equal((await page.request.get(api + apiStaff + 'qr/')).status(), 404);
    assert.deepEqual(errors, []);
  } finally {
    await browser.close();
  }
});
