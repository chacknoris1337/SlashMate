import { readFile, writeFile } from 'node:fs/promises';
import { build } from 'esbuild';

const fonts = [
  'russo-one-cyrillic-400-normal.woff2',
  'russo-one-latin-ext-400-normal.woff2',
  'russo-one-latin-400-normal.woff2',
];

const [{ outputFiles }, phaser, template, fontData, newsBanner] = await Promise.all([
  build({
    entryPoints: ['public/bootstrap.js'],
    bundle: true,
    format: 'esm',
    platform: 'browser',
    target: 'es2022',
    minify: true,
    legalComments: 'none',
    write: false,
  }),
  readFile('node_modules/phaser/dist/phaser.min.js', 'utf8'),
  readFile('public/index.html', 'utf8'),
  Promise.all(fonts.map((name) => readFile(`public/fonts/${name}`))),
  readFile('public/news-banner.jpg'),
]);

function inlineScript(source, type = '') {
  const safe = source.replace(/<\/script/gi, '<\\/script');
  return `<script${type ? ` type="${type}"` : ''}>\n${safe}\n</script>`;
}

const bannerUrl = `data:image/jpeg;base64,${newsBanner.toString('base64')}`,
  bundledGame = outputFiles[0].text.replaceAll('/news-banner.jpg', bannerUrl);
if (bundledGame === outputFiles[0].text) throw new Error('News banner URL was not found in the bundled game.');
await writeFile('public/bootstrap.bundle.js', bundledGame);

let html = template
  .replace('<title>SlashMate · Онлайн</title>', '<title>SlashMate · автономная игра</title>')
  .replace('<script src="/phaser.min.js"></script>', () => inlineScript(phaser))
  .replace('<script type="module" src="/bootstrap.bundle.js"></script>', () => inlineScript(bundledGame, 'module'));

for (let i = 0; i < fonts.length; i++) {
  const localUrl = `url('/fonts/${fonts[i]}')`;
  const embeddedUrl = `url('data:font/woff2;base64,${fontData[i].toString('base64')}')`;
  if (!html.includes(localUrl)) throw new Error(`Standalone font URL missing from index.html: ${fonts[i]}`);
  html = html.replace(localUrl, embeddedUrl);
}

const [phaserLicense, fontLicense] = await Promise.all([
  readFile('node_modules/phaser/LICENSE.md', 'utf8'),
  readFile('public/fonts/OFL-Russo-One.txt', 'utf8'),
]);
const escapeHtml = (text) => text.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;');
const licenses = escapeHtml(
  `PHASER (MIT)\n\n${phaserLicense.replace(/\r\n/g, '\n')}\n\nRUSSO ONE (SIL OFL 1.1)\n\n${fontLicense}`,
);
const bodyClose = html.lastIndexOf('</body>');
if (bodyClose < 0) throw new Error('Standalone template is missing its closing body tag.');
html = `${html.slice(0, bodyClose)}<template id="third-party-licenses"><pre>${licenses}</pre></template>\n${html.slice(bodyClose)}`;

if (html.includes('/game.js') || html.includes('/phaser.min.js') || html.includes('/fonts/') || html.includes('/news-banner.jpg')) {
  throw new Error('Standalone HTML still refers to external local assets.');
}
if (/<\/script/i.test(outputFiles[0].text)) {
  throw new Error('Cannot safely inline a script containing an HTML closing-script token.');
}

await writeFile('public/SlashMate.html', html);
console.log(`Built public/SlashMate.html (${Buffer.byteLength(html).toLocaleString()} bytes)`);
