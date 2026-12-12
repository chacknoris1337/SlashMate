import { copyFile, cp, mkdir, readdir, rm } from 'node:fs/promises';
import './build-standalone.js';

// Keep the dist directory itself: a running workerd preview holds it open,
// including when a test or deployment rebuilds the files in another process.
await mkdir('dist', { recursive: true });
const assets = new Set([...(await readdir('public')), 'phaser.min.js']);
for (const entry of await readdir('dist', { withFileTypes: true })) {
  if (!entry.isFile() || !assets.has(entry.name)) await rm(`dist/${entry.name}`, { recursive: true, force: true });
}
await cp('public', 'dist', { recursive: true });
await copyFile('node_modules/phaser/dist/phaser.min.js', 'dist/phaser.min.js');
