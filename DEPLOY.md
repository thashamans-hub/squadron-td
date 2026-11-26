# Deploy — Squadron TD Pro Edition (public website)

The app is a single Node process that serves the site **and** hosts authoritative
multiplayer. No build step, no npm dependencies. Set `PORT` (the host sets it) and run
`node server.js`.

## Fastest: Render (free tier)

1. Push this folder to a GitHub repo.
2. Go to https://render.com → **New** → **Web Service** → connect the repo.
3. Render detects `render.yaml` automatically. Confirm:
   - Runtime: Docker, Dockerfile `./Dockerfile`
   - Health check: `/health`
4. Deploy. You get `https://squadron-td.onrender.com`.
5. Share `https://squadron-td.onrender.com/?room=PUBLIC` — everyone who opens it
   lands in the same lobby. Use another `?room=TEAM1` for a private game.

> Free instances sleep after inactivity; the first join after sleep takes ~30 s.
> Rooms are in memory and reset when the instance restarts.

## Railway

1. https://railway.app → **New Project** → **Deploy from GitHub repo**.
2. `railway.json` is detected (NIXPACKS, `node server.js`, `/health`).
3. Settings → **Networking** → generate a public domain.
4. Share the domain with `?room=PUBLIC`.

## Fly.io

```bash
fly auth login
fly launch --no-deploy      # uses fly.toml
fly deploy
fly open
```
Share the generated URL with `?room=PUBLIC`.

## Docker (your own VPS / any container host)

```bash
docker build -t squadron-td .
docker run -d -p 3000:3000 --restart unless-stopped squadron-td
```
Then point a reverse proxy (Caddy/Nginx) at port 3000, or just expose it directly.

## Local network test

```bash
npm start
# find your LAN IP, e.g. 192.168.1.20
# friends open http://192.168.1.20:3000/?room=PUBLIC
```

## How joining works

- Open the site → **MULTIPLAYER · 8 PLAYERS**
- The **ROOM CODE** field is filled from `?room=` in the URL (default `PUBLIC`).
- Enter a callsign, pick a builder, **JOIN**.
- **COPY INVITE LINK** gives a URL with the room code to share in Discord/chat.
- Mark **READY**; any player presses **START MATCH**. Empty slots become bots.

## Production notes

- Rooms live in server memory: max 8 players per room, unlimited room codes.
- Empty rooms are removed after 10 minutes.
- `GET /health` returns `{ok:true, uptime, rooms}` for monitoring.
- For persistence/accounts you would add a database; not needed to play.
- Web Audio starts after the user clicks **Start Game / Join** (browser policy).
