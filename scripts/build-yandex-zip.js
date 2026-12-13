import { mkdir, readFile, writeFile } from 'node:fs/promises';
import { zipSync, strToU8 } from 'fflate';

const output = 'exports/SlashMate-Yandex-Games.zip';
const source = await readFile('public/SlashMate.html', 'utf8');
const title = '<title>SlashMate · автономная игра</title>';
if (!source.includes(title)) throw new Error('Standalone game title was not found in the built HTML.');

const wsUrl = process.env.SLASHMATE_WS_URL || '';
if (wsUrl) {
  const parsed = new URL(wsUrl);
  if (!['wss:', 'https:'].includes(parsed.protocol) || parsed.pathname !== '/ws') {
    throw new Error('SLASHMATE_WS_URL must be a secure WebSocket URL ending in /ws.');
  }
}
const inferredApiUrl = wsUrl ? new URL(wsUrl).origin.replace(/^wss:/, 'https:') : '';
const apiUrl = process.env.SLASHMATE_API_URL || inferredApiUrl;
if (apiUrl) {
  const parsed = new URL(apiUrl);
  if (parsed.protocol !== 'https:' || parsed.pathname !== '/') {
    throw new Error('SLASHMATE_API_URL must be an HTTPS origin, such as https://slashmate.example.');
  }
}
const yandexScripts = `${title}
    <script src="https://yandex.ru/games/sdk/v2"></script>
    <script>window.SLASHMATE_WS_URL = ${JSON.stringify(wsUrl)}; window.SLASHMATE_API_URL = ${JSON.stringify(apiUrl)};</script>`;
const html = source.replace(title, yandexScripts);
if (!html.includes('https://yandex.ru/games/sdk/v2')) throw new Error('Yandex Games SDK script was not inserted.');

await mkdir('exports', { recursive: true });
const archive = zipSync({ 'index.html': strToU8(html) }, { level: 9 });
await writeFile(output, archive);
console.log(`Built ${output} (${archive.byteLength.toLocaleString()} bytes)`);
console.log(
  `Archive root: index.html${wsUrl ? `; multiplayer endpoint: ${wsUrl}` : '; no public multiplayer endpoint configured'}`,
);
