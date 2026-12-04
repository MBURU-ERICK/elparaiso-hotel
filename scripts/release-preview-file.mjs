import { stat } from 'node:fs/promises';
import { extname, resolve, sep } from 'node:path';

const root = resolve('dist');
const spa = /^(?:\/account(?:\/|$)|\/staff(?:\/|$)|\/review\/?$|\/(?:elparaiso-hotel\/(?:stay|rooms)|caanan-resort\/private-stays)\/[^/]+\/?$)/;
const mediaTypes = {
  '.html': 'text/html; charset=utf-8',
  '.js': 'application/javascript',
  '.css': 'text/css',
  '.svg': 'image/svg+xml',
  '.webp': 'image/webp',
  '.png': 'image/png',
  '.jpg': 'image/jpeg',
  '.json': 'application/json',
  '.woff2': 'font/woff2',
  '.txt': 'text/plain',
  '.xml': 'application/xml',
};

export async function releasePreviewFile(pathname) {
  const path = decodeURIComponent(pathname);
  let file = resolve(root, '.' + path);
  if (file !== root && !file.startsWith(root + sep)) throw new Error('Invalid preview path');

  let status = 200;
  const entry = await stat(file).catch(() => null);
  if (entry?.isDirectory()) file = resolve(file, 'index.html');
  else if (!entry) {
    const application = spa.test(path);
    file = resolve(root, application ? 'app.html' : '404.html');
    status = application ? 200 : 404;
  }

  return {
    file,
    status,
    headers: {
      'Content-Type': mediaTypes[extname(file)] || 'application/octet-stream',
      'X-Content-Type-Options': 'nosniff',
      'Cache-Control': file.endsWith('app.html') ? 'private, no-store' : 'no-cache',
    },
  };
}
