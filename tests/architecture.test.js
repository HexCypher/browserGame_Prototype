import test from 'node:test';
import assert from 'node:assert/strict';
import { readdir, readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../src/', import.meta.url));
const dependencies = {
  core: ['core'], simulation: ['simulation', 'world'], generation: ['generation', 'world'],
  world: ['world'], persistence: ['persistence'], input: ['input'], presentation: ['presentation', 'world'],
};
test('system dependencies remain independent, with browser globals restricted to adapters', async () => {
  for (const [system, allowed] of Object.entries(dependencies)) {
    for (const name of await readdir(path.join(root, system))) {
      if (!name.endsWith('.js')) continue;
      const file = path.join(root, system, name), source = await readFile(file, 'utf8');
      for (const match of source.matchAll(/(?:from\s*|import\s*)['"]([^'"]+)['"]/g)) {
        assert.ok(match[1].startsWith('.'), `External dependency in ${system}/${name}`);
        const resolved = path.resolve(path.dirname(file), match[1]);
        const target = path.relative(root, resolved).split(path.sep)[0];
        assert.ok(allowed.includes(target), `${system}/${name} depends on ${target}`);
      }
      if (['core', 'simulation', 'generation', 'world', 'persistence'].includes(system)) {
        assert.doesNotMatch(source, /\b(window|document|localStorage|requestAnimationFrame)\s*[.(]/, `${system}/${name} uses browser globals`);
        assert.doesNotMatch(source, /Math\.random\s*\(|Date\.now\s*\(/, `${system}/${name} uses ambient randomness or time`);
      }
    }
  }
});
