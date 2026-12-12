// Verify the generated single-file edition works from file:// with no server.
import assert from 'node:assert/strict';
import { pathToFileURL } from 'node:url';
import { chromium } from 'playwright-core';
import { setTimeout as delay } from 'node:timers/promises';

assert.ok(process.env.CHROMIUM_PATH, 'Set CHROMIUM_PATH to a Chromium executable.');
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH,
  args: ['--disable-webgl', '--allow-file-access-from-files'],
});
const errors = [],
  networkRequests = [];
try {
  const page = await browser.newPage({ viewport: { width: 1280, height: 760 } });
  page.on('pageerror', (error) => errors.push(error));
  page.on('request', (request) => {
    if (/^https?:/i.test(request.url())) networkRequests.push(request.url());
  });
  await page.goto(pathToFileURL('public/SlashMate.html').href);
  await page.waitForSelector('#game canvas');
  await delay(600);
  assert.equal(
    await page.evaluate(() => location.protocol),
    'file:',
    'The standalone game must launch directly from disk.',
  );
  assert.ok(
    await page.evaluate(() => document.fonts.check('400 32px "Russo One"', 'SLASHMATE Боссы Игрок')),
    'The embedded Latin and Cyrillic display font must be available offline.',
  );

  // Enter a real AI match and let the three-second start countdown finish.
  await page.mouse.click(390, 621);
  await delay(3900);
  assert.equal(await page.locator('#error').textContent(), '', 'The standalone game must not report JS errors.');
  assert.deepEqual(networkRequests, [], 'The downloaded file must not need network assets.');
  assert.deepEqual(errors, []);
  console.log('OK: standalone HTML, embedded font, local AI match, zero network requests');
} finally {
  await browser.close();
}
