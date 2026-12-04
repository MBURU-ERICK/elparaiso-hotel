// Loopback-only server for checking prerendered routes and the private SPA shell.
import { createServer } from 'node:http';
import { readFile, stat } from 'node:fs/promises';
import { releasePreviewFile } from './release-preview-file.mjs';

await stat('dist/index.html');
createServer(async (request, response) => {
  try {
    const { file, status, headers } = await releasePreviewFile(new URL(request.url, 'http://localhost').pathname);
    const content = await readFile(file);
    response.writeHead(status, headers);
    response.end(request.method === 'HEAD' ? undefined : content);
  } catch {
    response.writeHead(400).end();
  }
}).listen(4173, 'localhost', () => console.log('Production artifact preview at http://localhost:4173'));
