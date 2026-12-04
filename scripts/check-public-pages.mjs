import assert from 'node:assert/strict';
import { readFile, access } from 'node:fs/promises';
import { canonicalPaths, routeAliases, canonicalUrl, site, propertySectionPaths } from '../src/config/site.js';
const titles = new Set();
const publicPaths = new Set([...canonicalPaths, ...propertySectionPaths, '/account', ...Object.keys(routeAliases), '/booking', '/review']);
const schemasFor = html => [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap(match => { const data = JSON.parse(match[1]); return data['@graph'] || [data]; });
const attr = (tag, name) => tag.match(new RegExp(`\\b${name}="([^"]*)"`))?.[1];
for (const route of canonicalPaths) {
  const html = await readFile(`dist${route === '/' ? '' : route}/index.html`, 'utf8');
  const head = html.split('</head>')[0];
  const title = head.match(/<title>(.*?)<\/title>/)?.[1];
  assert.ok(title && !titles.has(title), `${route}: missing or duplicate title`); titles.add(title);
  assert.equal((head.match(/<title>/g) || []).length, 1);
  assert.equal((head.match(/name="description"/g) || []).length, 1);
  assert.equal((head.match(/rel="canonical"/g) || []).length, 1);
  assert.ok(head.includes(`rel="canonical" href="${canonicalUrl(route)}"`), `${route}: incorrect canonical`);
  assert.match(head, /<meta name="description" content="[^"]+"/);
  assert.match(head, /content="index, follow, max-image-preview:large"/);
  assert.ok(head.includes(`property="og:url" content="${canonicalUrl(route)}"`));
  assert.match(head, /name="twitter:card" content="summary_large_image"/);
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, `${route}: expected one H1`);
  assert.match(html, /<main(?:\s|>)/);
  assert.ok(!html.includes('https://elparaisohotelltd.com'), `${route}: stale apex URL`);
  const schemas = schemasFor(html);
  assert.equal((html.match(/<script type="application\/ld\+json">/g) || []).length, 1, `${route}: duplicate structured data`);
  if (route.startsWith('/caanan-resort') || route === '/private-stays') {
    assert.ok(!schemas.some(s => s['@type'] === 'Hotel' || s.address || s.telephone), 'Resort must not inherit Elparaiso Hotel details');
    assert.ok(head.includes('/images/editorial/caanan-social.png'));
    assert.ok(schemas.some(s => s['@type'] === 'Resort' && s.name === 'Caanan Resort'));
  } else {
    assert.ok(schemas.some(s => s['@type'] === 'Hotel' && s['@id'] === `${site.origin}/#hotel`));
    assert.ok(schemas.some(s => s['@type'] === 'WebSite' && s.url === `${site.origin}/`));
  }
  assert.ok(!schemas.some(s => s.aggregateRating || s.review), 'No fabricated ratings or reviews');
  if (route !== '/') assert.ok(schemas.some(s => s['@type'] === 'BreadcrumbList'));
  for (const match of html.matchAll(/<a\b[^>]*href="([^" ]*)"/g)) {
    const value = match[1].replaceAll('&amp;', '&');
    const link = new URL(value, `${site.origin}${route}`);
    if (link.origin !== site.origin || link.pathname.startsWith('/staff/')) continue;
    assert.ok(publicPaths.has(link.pathname), `${route}: unknown destination ${link.pathname}`);
    assert.ok(!routeAliases[link.pathname], `${route}: link uses a redirect alias ${link.pathname}`);
    if (link.pathname === '/booking' && link.searchParams.has('service')) assert.ok(['hotel', 'airbnb', 'conference', 'event'].includes(link.searchParams.get('service')));
    if (link.hash && link.pathname === route) assert.ok(html.includes(`id="${link.hash.slice(1)}"`), `${route}: broken fragment ${link.hash}`);
  }
  for (const [tag] of html.matchAll(/<img\b[^>]*>/g)) {
    assert.ok(attr(tag, 'alt') !== undefined, `${route}: image missing alt`);
    const src = attr(tag, 'src');
    if (src?.startsWith('/')) await access(`dist${decodeURIComponent(src)}`);
  }
  assert.ok(!html.includes('alice@example.test'));
}
for (const [alias, preferred] of Object.entries(routeAliases)) {
  const html = await readFile(`dist${alias}/index.html`, 'utf8');
  assert.ok(html.includes(`rel="canonical" href="${canonicalUrl(preferred)}"`));
}
for (const route of propertySectionPaths) {
  const html = await readFile(`dist${route}/index.html`, 'utf8');
  assert.equal((html.match(/<h1(?:\s|>)/g) || []).length, 1, `${route}: expected one H1`);
  assert.match(html, route.startsWith('/caanan-') ? /Caanan Resort/ : /Elparaiso Hotel/);
}
const hotelOverview = await readFile('dist/elparaiso-hotel/index.html', 'utf8');
const resortOverview = await readFile('dist/caanan-resort/index.html', 'utf8');
const mainContent = html => html.match(/<main(?:\s|>)[\s\S]*?<\/main>/)?.[0] || '';
for (const section of ['rooms', 'conference', 'restaurant', 'bar-lounge']) {
  assert.ok(mainContent(hotelOverview).includes(`href="/elparaiso-hotel/${section}"`));
}
for (const section of ['private-stays', 'garden', 'kids-zone', 'conference', 'restaurant']) {
  assert.ok(mainContent(resortOverview).includes(`href="/caanan-resort/${section}"`));
}
assert.doesNotMatch(mainContent(hotelOverview), /garden|kids zone|private stays|airbnb/i);
assert.doesNotMatch(mainContent(resortOverview), /hotel room|bar &amp; lounge|elparaiso-hotel\/rooms/i);
const gateway = await readFile('dist/index.html', 'utf8');
const opening = gateway.match(/<section[^>]*id="properties"[\s\S]*?<\/section>/)?.[0];
assert.ok(opening, 'The gateway opens with the destination directory');
for (const property of ['/elparaiso-hotel', '/caanan-resort']) {
  assert.ok(opening.includes(`href="${property}"`), `Missing first-screen link to ${property}`);
}
assert.ok(gateway.indexOf('id="properties"') < gateway.indexOf('id="reserve"'), 'Booking follows destination discovery');
const sitemap = await readFile('dist/sitemap.xml', 'utf8');
assert.deepEqual([...sitemap.matchAll(/<loc>(.*?)<\/loc>/g)].map(m => m[1]).sort(), canonicalPaths.map(canonicalUrl).sort());
assert.match(await readFile('dist/robots.txt', 'utf8'), /Sitemap: https:\/\/www\.elparaisohotelltd.com\/sitemap.xml/);
const restaurant = schemasFor(await readFile('dist/restaurant/index.html', 'utf8'));
assert.ok(restaurant.some(s => s['@type'] === 'Restaurant'));
const booking = await readFile('dist/booking/index.html', 'utf8');
assert.match(booking, /Request your stay/);
assert.match(booking, /noindex, nofollow/);
assert.ok(booking.includes(`href="${canonicalUrl('/booking')}"`));
const missing = await readFile('dist/404.html', 'utf8');
assert.match(missing, /Page not found/);
assert.match(missing, /noindex, nofollow/);
assert.ok(!missing.includes('rel="canonical"'));
const shell = await readFile('dist/app.html', 'utf8');
assert.match(shell, /noindex, nofollow/);
assert.ok(shell.includes('<div id="root"></div>'));
await assert.rejects(access('dist/account')); await assert.rejects(access('dist/staff'));
assert.ok(!(await readFile('dist/index.html', 'utf8')).includes('TESTIMONIAL PLACEHOLDER'));
for (const file of ['index.html', ...canonicalPaths.filter(path => path !== '/').map(path => `${path.slice(1)}/index.html`), 'booking/index.html', 'app.html', '404.html']) {
  const html = await readFile(`dist/${file}`, 'utf8');
  const stylesheets = [...html.matchAll(/<link\b[^>]*rel="stylesheet"[^>]*>/g)].map(([tag]) => attr(tag, 'href')).filter(href => href?.startsWith('/assets/'));
  assert.ok(stylesheets.length > 0, `${file}: production stylesheet missing`);
  const scripts = [...html.matchAll(/<script\b[^>]*src="(\/assets\/[^" ]+)"/g)].map(match => match[1]);
  assert.ok(scripts.length > 0, `${file}: production JavaScript missing`);
  for (const asset of [...stylesheets, ...scripts]) assert.ok((await readFile(`dist${asset}`, 'utf8')).length > 0, `${file}: empty asset ${asset}`);
}
const config = JSON.parse(await readFile('vercel.json', 'utf8'));
assert.ok(!config.rewrites.some(rule => rule.source.includes('?!api')), 'Unknown URLs must not receive the SPA shell');
assert.ok(!config.redirects.some(rule => rule.has?.some(h => ['www.elparaisohotelltd.com', 'elparaisohotelltd.com'].includes(h.value))), 'Public-host redirects belong in hosting; conflicting platform rules can loop CSS/JS requests');
for (const [alias, target] of Object.entries(routeAliases)) assert.ok(config.redirects.some(rule => rule.source === alias && rule.destination === target && rule.permanent));
console.log(`SEO verified: ${canonicalPaths.length} canonical pages, 3 aliases, exact sitemap, metadata in head, single schema graph, headings, internal links, image alt/local assets, noindex booking/private shell, 404 document and redirect configuration.`);
