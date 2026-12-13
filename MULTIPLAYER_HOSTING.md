# Public multiplayer hosting (without Cloudflare)

The repository includes a Render Blueprint (`render.yaml`) for a single Node.js Web Service. Render accepts WebSocket connections, so the public game endpoint will be `wss://<your-service>.onrender.com/ws` after deployment.

## Deploy the free hobby service

1. Push this repository to a Git provider account that Render can access, or connect the existing repository in the Render dashboard.
2. In Render, create a **Blueprint** from this repository and select the branch containing `render.yaml`.
3. Review the service before deploying. It is configured as a **Free** web service, with `npm ci`, `npm start`, and `/health` as its health check.
4. When deployment succeeds, copy the service's `onrender.com` URL and change its scheme from `https://` to `wss://`, appending `/ws`.
5. Build the Yandex Games archive with that actual URL:

   ```sh
   SLASHMATE_WS_URL=wss://<your-service>.onrender.com/ws npm run build:yandex
   ```

   PowerShell:

   ```powershell
   $env:SLASHMATE_WS_URL = "wss://<your-service>.onrender.com/ws"
   npm run build:yandex
   ```

6. Upload `exports/SlashMate-Yandex-Games.zip` to Yandex Games. The ZIP must be rebuilt whenever the WebSocket host URL changes.

## Clans and clan battles

The server also exposes a small clan service at `/api/clans`. Players can create a clan, join by invite code, see the top-ten clan ranking, and queue for a live 1v1 against a member of a different clan. A clan-battle win adds 3 clan points and a loss adds 1. The battle itself uses the same authoritative WebSocket simulation as regular PvP.

The browser creates a random guest profile ID in local storage; the clan API uses it to remember membership. It is not a Yandex account or secure authentication, so this MVP is suitable for testing and casual play, not competitive anti-cheat use. Clan data is written to `data/clans.json` by default. Set `CLAN_STORE_PATH` to a mounted persistent file path on a host with durable storage. The free Render service has ephemeral storage, so its clan data can reset on redeploy or restart.

When building the Yandex archive, the API origin is inferred from `SLASHMATE_WS_URL`. If the API is hosted on a different HTTPS origin, set `SLASHMATE_API_URL` as well:

```sh
SLASHMATE_WS_URL=wss://<your-service>.onrender.com/ws \
SLASHMATE_API_URL=https://<your-service>.onrender.com \
npm run build:yandex
```

## Important limitations

- This free Render service is for testing/hobby use, not reliable production hosting. Render documents that free web services spin down after 15 minutes without inbound traffic; waking one can take about a minute. A player may hit that delay when connecting after a quiet period.
- The server keeps its matchmaking queue and live matches in process memory. Restarts end active matches, and the free service is limited to one instance. Do not scale it to multiple independent instances.
- Do not point the game at an unrelated public WebSocket URL found online. A random public endpoint is not a SlashMate match server you control; its owner could change, disappear, collect traffic, or serve incompatible behavior.
- A truly always-on production deployment requires selecting a paid always-on service or operating a VPS, which may incur charges and requires an account/payment setup.

Yandex Games hosts the client files only; it does not run this Node.js server. The deployment and final Yandex upload still require access to the relevant hosting and Yandex accounts. No public service has been deployed by this repository change.
