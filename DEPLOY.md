# Deploy / Runbook (Vercel)

Sync Board runs as one Vercel project:

- Vite builds `frontend` into `backend/dist` (static SPA output).
- `api/index.js` is the only Serverless Function entry. It imports `backend/server.js`, which wraps the Express app in an HTTP server and attaches Socket.io.
- `/api/*`, `/health`, and `/socket.io` paths are rewritten to `api/index.js`; every other path is served from `backend/dist/index.html`.
- `api/index.js` exports the HTTP server with Socket.IO attached (not a plain `(req, res)` handler), which is required for WebSocket upgrades.
- The browser client is configured with `transports: ["websocket"]`; Socket.IO long-polling is not reliable across Vercel Function instances.
- Redis pub/sub fans board events out across Function instances (`backend/realtime/bus.js`). `REDIS_URL` is required in production.

Production URL: `https://sync-board-kanban.vercel.app`.

`https://sync-board.vercel.app` is a different project and must not be used as `CLIENT_ORIGIN` for this app.

## Project settings

| Setting          | Value                                                 |
| ---------------- | ----------------------------------------------------- |
| Framework Preset | Other                                                 |
| Root Directory   | repo root (leave empty)                               |
| Install Command  | `npm --prefix frontend ci && npm --prefix backend ci` |
| Build Command    | `npm --prefix frontend run build`                     |
| Output Directory | `backend/dist`                                        |
| Function         | `api/index.js` (`maxDuration: 300`, fluid compute)    |

These are committed in `vercel.json`. Do not point `functions` at a root `server.js` — Vercel fails with `unused_function`.

## Environment variables

Set these in Vercel (Project → Settings → Environment Variables):

| Key             | Value                                                 |
| --------------- | ----------------------------------------------------- |
| `NODE_ENV`      | `production`                                          |
| `MONGODB_URI`   | MongoDB Atlas connection string with rotated password |
| `JWT_SECRET`    | 48-byte hex secret                                    |
| `CLIENT_ORIGIN` | `https://sync-board-kanban.vercel.app`                |
| `REDIS_URL`     | Redis connection string (required in production)     |

Do not set `PORT`.

Each variable must be enabled for **Production**. Vercel snapshots environment variables at deploy time, so changing or adding a variable requires a fresh Production deployment before it takes effect.

Generate `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## Owner migration (old boards)

Boards created before ownership was added have no `owner` and will be invisible. After registering a user, run:

```bash
cd backend
node scripts/assign-owner.js
```

Run it against the same Atlas database used by Vercel (set `MONGODB_URI` locally first). Alternatively, wipe the `boards` collection in Atlas.

## Deploy

Push to the connected branch (Vercel auto-deploys), or run `vercel --prod`.
Do not create a second Vercel project for this app.

## Rollback

Vercel dashboard → Deployments → find the last green deployment → **Promote to Production**.
Redeploying `main` always builds from source; nothing in `backend/dist` is committed.

## Smoke test

Run the automated checks first:

```bash
curl -H "Accept: application/json" https://sync-board-kanban.vercel.app/health
# expected: 200 {"ok":true,"db":true,"redis":true}

curl -i -H "Accept: application/json" https://sync-board-kanban.vercel.app/api/auth/me
# expected: 401, not 500

curl -o NUL -w "%{http_code} %{content_type}\n" -H "Accept: text/html" https://sync-board-kanban.vercel.app/boards/test123
# expected: 200 text/html
```

An unauthenticated Socket.IO connection must be rejected with `unauthorized`.

Then run the browser checks:

1. `/health` → `200` with `db: true`, `redis: true`.
2. Register two accounts in two browsers.
3. Create a board as account A; invite B by email.
4. B sees the board live; a third account gets `403`.
5. Add/edit/move/delete tasks — both browsers update within ~1s.
6. Refresh a deep link like `/boards/<id>` — the SPA loads, no 404.
7. DevTools → Network → WS shows `/socket.io/?...` on the Vercel domain (not localhost).
8. Redeploy (or force a new deployment) — clients reconnect and rejoin their board.
