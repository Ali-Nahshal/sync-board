# Deploy / Runbook (Render Free)

Sync Board runs as **one** Render web service: Express serves the built React app from `backend/dist`, the JSON API under `/api`, Socket.io on the same origin, and `/health` for checks.

## Environment variables

Set these in the Render service (do **not** commit real values):

| Key             | Value                                                               |
| --------------- | ------------------------------------------------------------------- |
| `NODE_VERSION`  | `22`                                                                |
| `NODE_ENV`      | `production`                                                        |
| `MONGODB_URI`   | MongoDB Atlas connection string (rotated password)                  |
| `JWT_SECRET`    | 48-byte hex secret (generate below)                                 |
| `CLIENT_ORIGIN` | `https://<your-app>.onrender.com` (exact origin, no trailing slash) |

`PORT` is provided by Render — do not set it.

Generate `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```
