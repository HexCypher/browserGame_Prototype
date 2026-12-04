import test from 'node:test';
import assert from 'node:assert/strict';
import { mkdtemp, readdir, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { once } from 'node:events';
import { build } from '../scripts/build.mjs';
import { createStaticServer } from '../scripts/serve.mjs';

test('built site and every module load under a nested Pages path; private files stay excluded', async t => {
  const temporary = await mkdtemp(path.join(tmpdir(), 'private-game-test-'));
  t.after(async () => { await rm(temporary, { recursive: true, force: true }); });
  const directory = await build(path.join(temporary, 'site'));
  assert.deepEqual((await readdir(directory)).sort(), ['.nojekyll', 'index.html', 'src', 'styles']);
  const basePath = '/account/repository/';
  const server = createStaticServer({ root: directory, basePath });
  server.listen(0, '127.0.0.1'); await once(server, 'listening');
  t.after(() => new Promise(resolve => { server.closeAllConnections(); server.close(resolve); }));
  const origin = `http://127.0.0.1:${server.address().port}`;
  const indexUrl = new URL(basePath, origin), response = await fetch(indexUrl);
  assert.equal(response.status, 200);
  const html = await response.text();
  assert.ok(html.includes('src="./src/app.js"')); assert.ok(html.includes('href="./styles/main.css"'));
  const stylesheet = await fetch(new URL('./styles/main.css', indexUrl));
  assert.equal(stylesheet.status, 200); assert.match(stylesheet.headers.get('content-type'), /text\/css/);
  const queue = [new URL('./src/app.js', indexUrl)], visited = new Set();
  while (queue.length) {
    const url = queue.shift(); if (visited.has(url.href)) continue; visited.add(url.href);
    const module = await fetch(url); assert.equal(module.status, 200, url.href);
    assert.match(module.headers.get('content-type'), /javascript/);
    for (const match of (await module.text()).matchAll(/from\s+['"]([^'"]+)['"]/g)) queue.push(new URL(match[1], url));
  }
  assert.ok(visited.size >= 14);
  for (const resource of ['.git/config', 'package.json', 'README.md', 'src/%2e%2e/%2e%2e/README.md', 'unknown.js']) {
    assert.ok((await fetch(origin + basePath + resource)).status >= 400, resource);
  }
  assert.equal((await fetch(indexUrl, { method: 'POST' })).status, 405);
  assert.equal((await fetch(indexUrl, { method: 'HEAD' })).status, 200);
  assert.equal((await fetch(indexUrl, { method: 'HEAD' })).headers.get('x-content-type-options'), 'nosniff');
});
