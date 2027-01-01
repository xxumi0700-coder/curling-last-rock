// serve.ts — tiny static server for the game/ folder. Node stdlib only.
import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { dirname, extname, join, normalize } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = join(dirname(fileURLToPath(import.meta.url)), 'game');
const port = Number(process.env.PORT || 8080);
const types = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
};

const server = createServer(async (request, response) => {
  try {
    const url = new URL(request.url || '/', 'http://localhost');
    const relative = normalize(decodeURIComponent(url.pathname))
      .replace(/^(\.\.[/\\])+/, '')
      .replace(/^[/\\]/, '');
    const filePath = join(root, relative === '' ? 'index.html' : relative);
    if (!filePath.startsWith(root)) throw new Error('outside root');
    const body = await readFile(filePath);
    response.writeHead(200, {
      'content-type': types[extname(filePath)] || 'application/octet-stream',
      'cache-control': 'no-store',
    });
    response.end(body);
  } catch {
    response.writeHead(404, { 'content-type': 'text/plain; charset=utf-8' });
    response.end('Not found');
  }
});

server.listen(port, () => {
  console.log(`LAST ROCK serving game/ at http://localhost:${port}/`);
});
