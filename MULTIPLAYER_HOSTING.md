# Multiplayer hosting

## Yandex Games multiplayer without Render

The Yandex Games SDK provides native multiplayer sessions, so the Yandex build can be played without deploying a SlashMate server. This mode is asynchronous: each player submits a match timeline and later plays against a replay of another player's moves. It is not a live simultaneous 1v1 match.

Build the archive with no server URLs configured:

```sh
env -u SLASHMATE_WS_URL -u SLASHMATE_API_URL npm run build:yandex
```

On Windows PowerShell:

```powershell
Remove-Item Env:SLASHMATE_WS_URL -ErrorAction SilentlyContinue
Remove-Item Env:SLASHMATE_API_URL -ErrorAction SilentlyContinue
npm run build:yandex
```

Upload `exports/SlashMate-Yandex-Games.zip` to Yandex Games. The Yandex client shows the SDK multiplayer option and does not offer the live WebSocket button when no server URL is embedded. Yandex must have multiplayer sessions enabled for the game in its developer dashboard, and players need a network connection and an available session/opponent.

Clan profiles and live clan battles still use the `/api/clans` HTTP API and WebSocket match server; they are not provided by Yandex's asynchronous sessions. To use clans, deploy the SlashMate Node.js server (Render or another host) and build the Yandex archive with that service's URLs.

## Live multiplayer hosting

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
