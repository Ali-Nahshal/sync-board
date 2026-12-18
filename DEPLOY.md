# Deploy / Runbook (Vercel)

Sync Board runs as one Vercel project:

- Vite builds `frontend` into `backend/dist`
- `server.js` exports the Express + Socket.io HTTP server
- `/api/*` and `/socket.io/*` run on Vercel Functions with Fluid compute
- Redis pub/sub fans board events out across Function instances

## Environment variables

Set these in Vercel:

| Key             | Value                                                 |
| --------------- | ----------------------------------------------------- |
| `NODE_ENV`      | `production`                                          |
| `MONGODB_URI`   | MongoDB Atlas connection string with rotated password |
| `JWT_SECRET`    | 48-byte hex secret                                    |
| `CLIENT_ORIGIN` | `https://<your-app>.vercel.app`                       |
| `REDIS_URL`     | Upstash Redis connection string                       |

Do not set `PORT`.

Generate `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
