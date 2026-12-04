import http from 'node:http';
import path from 'node:path';
import { readFile, realpath } from 'node:fs/promises';
import { fileURLToPath } from 'node:url';

const mime = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.svg': 'image/svg+xml', '.png': 'image/png' };
const publicEntries = new Set(['index.html', 'src', 'styles', 'assets']);

export function createStaticServer({ root, basePath = '/' }) {
  if (!basePath.startsWith('/') || !basePath.endsWith('/') || basePath.includes('..')) throw new Error('Base path must start and end with /.');
  const resolvedRoot = path.resolve(root);
  return http.createServer(async (request, response) => {
    if (!['GET', 'HEAD'].includes(request.method)) { response.writeHead(405, { Allow: 'GET, HEAD' }); response.end(); return; }
    let pathname;
    try { pathname = decodeURIComponent(new URL(request.url, 'http://localhost').pathname); }
    catch { response.writeHead(400); response.end('Invalid path'); return; }
    if (!pathname.startsWith(basePath)) { response.writeHead(404); response.end('Not found'); return; }
    const relative = pathname.slice(basePath.length) || 'index.html';
    const segments = relative.split(/[\\/]/);
    if (segments.some(segment => segment.startsWith('.')) || !publicEntries.has(segments[0])) {
      response.writeHead(404); response.end('Not found'); return;
    }
    const file = path.resolve(resolvedRoot, relative);
    if (!file.startsWith(resolvedRoot + path.sep)) { response.writeHead(403); response.end(); return; }
    try {
      const [realFile, realRoot] = await Promise.all([realpath(file), realpath(resolvedRoot)]);
      if (!realFile.startsWith(realRoot + path.sep)) { response.writeHead(403); response.end(); return; }
      const data = await readFile(realFile);
      response.writeHead(200, { 'Content-Type': mime[path.extname(file)] ?? 'application/octet-stream', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
      response.end(request.method === 'HEAD' ? undefined : data);
    } catch (error) {
      response.writeHead(['ENOENT', 'EISDIR', 'ENOTDIR'].includes(error.code) ? 404 : 500); response.end('Not found');
    }
  });
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  const argumentsList = process.argv.slice(2);
  const options = { root: fileURLToPath(new URL('../', import.meta.url)), host: '127.0.0.1', port: 4173, base: '/' };
  for (let index = 0; index < argumentsList.length; index += 2) {
    const name = argumentsList[index]?.slice(2), value = argumentsList[index + 1];
    if (!['root', 'host', 'port', 'base'].includes(name) || !value) throw new Error('Use --root, --host, --port, or --base with a value.');
    options[name] = name === 'port' ? Number(value) : value;
  }
  const server = createStaticServer({ root: options.root, basePath: options.base });
  server.on('error', error => { console.error(error.message); process.exitCode = 1; });
  server.listen(options.port, options.host, () => console.log(`Local: http://${options.host}:${server.address().port}${options.base}`));
  for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => server.close(() => process.exit()));
}
