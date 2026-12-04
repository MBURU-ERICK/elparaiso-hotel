// Loopback-only server for checking prerendered routes and the private SPA shell.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const privateRoute = /^(?:\/account(?:\/|$)|\/staff(?:\/|$)|\/review\/?$|\/(?:elparaiso-hotel\/(?:stay|rooms)|caanan-resort\/private-stays)\/[^/]+\/?$)/;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'application/javascript', '.css': 'text/css',
  '.svg': 'image/svg+xml', '.webp': 'image/webp', '.png': 'image/png', '.jpg': 'image/jpeg',
  '.json': 'application/json', '.woff2': 'font/woff2', '.txt': 'text/plain', '.xml': 'application/xml' };

await stat(resolve(root, 'index.html'));
createServer(async (request, response) => {
  try {
    const pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname);
    let file = resolve(root, '.' + pathname);
    let status = 200;
    if (file !== root && !file.startsWith(root + sep)) {
      response.writeHead(400).end();
      return;
    }
    const entry = await stat(file).catch(() => null);
    if (entry?.isDirectory()) file = resolve(file, 'index.html');
    else if (!entry) {
      const isPrivate = privateRoute.test(pathname);
      file = resolve(root, isPrivate ? 'app.html' : '404.html');
      status = isPrivate ? 200 : 404;
    }
    const content = await readFile(file);
    response.writeHead(status, {
      'Content-Type': types[extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': file.endsWith('app.html') ? 'private, no-store' : 'no-cache',
    });
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(400).end();
  }
}).listen(4173, 'localhost', () => console.log('Production artifact preview at http://localhost:4173'));
