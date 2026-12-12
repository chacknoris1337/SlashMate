import { createConnection, createServer } from 'node:net';
import { runtime } from './runtime.js';

// Miniflare also binds an internal control port to its configured host. Keep
// both listeners private and forward only the game's HTTP/WebSocket traffic.
const worker = runtime();
const ready = worker.ready;
const preview = createServer(async (client) => {
  const { hostname: host, port } = await ready;
  if (client.destroyed) return;
  const upstream = createConnection({ host, port: Number(port) });
  client.on('error', () => upstream.destroy());
  upstream.on('error', () => client.destroy());
  client.pipe(upstream).pipe(client);
});
preview.listen(Number(process.env.PORT || 8787), '0.0.0.0', async () => {
  await ready;
  console.log(`SlashMate preview on port ${preview.address().port}`);
});
for (const signal of ['SIGTERM', 'SIGINT']) {
  process.once(signal, async () => {
    preview.close();
    await worker.dispose();
  });
}
