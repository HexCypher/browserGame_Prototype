import { cp, mkdir, rm, writeFile, realpath } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const projectRoot = fileURLToPath(new URL('../', import.meta.url));

/** Copy only browser assets. No bundling, dependencies, credentials, or repository files. */
export async function build(destination = path.join(projectRoot, 'dist')) {
  const target = path.resolve(destination);
  if (target === path.parse(target).root || target === path.resolve(projectRoot) ||
      path.resolve(projectRoot).startsWith(target + path.sep)) {
    throw new Error('Build destination must not contain the source repository.');
  }
  // Only the known generated dist directory is cleared. Other destinations must be empty.
  if (target === path.join(projectRoot, 'dist')) {
    const resolved = await realpath(target).catch(error => { if (error.code === 'ENOENT') return target; throw error; });
    if (resolved !== target) throw new Error('Refusing to remove a linked build directory.');
    await rm(target, { recursive: true, force: true });
  } else {
    await mkdir(target, { recursive: false });
  }
  await mkdir(target, { recursive: true });
  for (const item of ['index.html', 'src', 'styles']) {
    await cp(path.join(projectRoot, item), path.join(target, item), { recursive: true, dereference: false });
  }
  await writeFile(path.join(target, '.nojekyll'), '');
  return target;
}

if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  console.log(`Static site: ${await build()}`);
}
