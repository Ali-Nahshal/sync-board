# Sync Board — Master Plan & Checklist

Single source of truth for hardening + deploying this project. If it isn't written down here, it isn't part of the plan.

- **Repo:** `https://github.com/Ali-Nahshal/sync-board`
- **Stack:** React 19 + Vite + Redux + Tailwind v4 + Socket.io / Express + Mongoose + Socket.io
- **Target hosting:** Vercel (Node Serverless Function + static SPA)
- **Last updated:** 2026-12-19
- **Start from:** `main` @ `221cdf9`

---

## How to use this file (read this first)

1. Work **top to bottom**, one phase at a time.
2. Do **only** the first unchecked item. Don't jump ahead.
3. One branch per phase. Never commit or push directly to `main`.
4. End every phase with: push branch → open PR → wait for `ci` → squash/merge → delete branch → sync `main`.
5. Tick a box only after the phase's **Verify** step passes.
6. Anything not done is tracked below; don't rely on memory.

At the end of every phase:

```bash
git push -u origin <branch>
gh pr create --fill
# wait for the "ci" check to be green
gh pr merge --squash --delete-branch
git switch main
git pull --ff-only
```

Set once:

```bash
git config --global pull.ff only
```

---

## Status board

| Phase | Branch                 | What it delivers                                                                 | Status           |
| ----- | ---------------------- | -------------------------------------------------------------------------------- | ---------------- |
| 0     | `chore/ci`             | GitHub Actions CI + PR gate                                                      | ✅ done & merged |
| 0.5   | —                      | Protect `main` (required `ci` check)                                             | ✅ done & merged |
| 1     | `chore/build-pipeline` | Build into backend, `/health`, env validation, same-origin socket, Vercel config | ✅ done & merged |
| 2     | `feat/auth-backend`    | Users + cookie JWT + register/login/me                                           | ✅ done & merged |
| 3     | `feat/board-access`    | Board owner/members + authorization                                              | ✅ done & merged |
| 4     | `fix/realtime`         | Socket auth, rooms, broadcasts, reconnect                                        | ✅ done & merged |
| 5     | `feat/security`        | Zod validation, headers, rate limits, origin check                               | ✅ done & merged |
| 6     | `feat/ui-complete`     | Login/register, routing, task edit, priority, sharing, UX                        | ✅ done & merged |
| 7     | `test/coverage`        | Backend + frontend tests, CI test jobs                                           | ✅ done & merged |
| 8     | `docs/launch`          | Vercel settings, env vars, runbook, smoke test                                   | ✅ done & merged |

**Current state facts (verified):**

- You are on `main`, clean, at `d4ea340`.
- `.github/workflows/ci.yml` passes with `backend`, `frontend`, `ci`, and dependency audit gates.
- `main` is **protected**: required `ci` check, strict, no bypass, no force push, no deletion.
- Production is healthy at `https://sync-board-kanban.vercel.app`: `/health` returns `db: true`, `redis: true`.

---

## Non-negotiables

- **No direct pushes to `main`.** Branch protection is the hard block; Actions only runs checks.
- **No secrets in git.** `.env` stays out. Only `.env.example` is committed.
- **Use `npm ci` in CI**, not `npm install`.
- **Every phase must leave the app working** (build + run locally) before the PR.
- **Commit the lockfile** whenever dependencies change.
- **Never create a second Vercel project for this app** — one project serves both the SPA and the API function.
- **Rotate the Atlas password** before going live (the current one has been exposed).

---

## Known problems this plan fixes

These are the real bugs; the phases exist to eliminate them.

| #   | Problem                                                                           | Where                                   | Fixed in     |
| --- | --------------------------------------------------------------------------------- | --------------------------------------- | ------------ |
| 1   | Socket URL hardcoded to `http://localhost:3001` (and baked into the built bundle) | `frontend/src/components/Board.jsx:16`  | Phase 1      |
| 2   | Socket CORS pinned to `http://localhost:5173`                                     | `backend/index.js:13`                   | Phase 1      |
| 3   | No `/health` endpoint                                                             | —                                       | Phase 1      |
| 4   | `backend/dist` committed, stale, contains orphaned assets                         | `backend/dist/*`                        | Phase 1      |
| 5   | Build is manual; no frontend build in deploy path                                 | `backend/package.json`, Vercel          | Phase 1      |
| 6   | Adding a task doesn't update UI unless the socket works                           | `AddTask.jsx:13`                        | Phases 1 + 4 |
| 7   | Task delete never syncs (`task_deleted` has no server handler)                    | `Board.jsx:61`, `controllers/boards.js` | Phase 4      |
| 8   | Switching boards never leaves the old socket room                                 | `Board.jsx:28`                          | Phases 1 + 4 |
| 9   | No room re-join after reconnect (Vercel function restart)                        | `Board.jsx:28-31`                       | Phases 1 + 4 |
| 10  | Board/column create & board delete not broadcast                                  | `controllers/boards.js`                 | Phase 3/4    |
| 11  | `PUT /api/boards/:id` unvalidated, can wipe columns                               | `controllers/boards.js:76`              | Phase 3/5    |
| 12  | No task edit, no column rename/delete, no board rename                            | frontend                                | Phase 6      |
| 13  | `priority` field unused                                                           | `AddTask.jsx`                           | Phase 6      |
| 14  | App refetches all boards whenever active board changes                            | `App.jsx:15-22`                         | Phase 6      |
| 15  | No auth; anyone can read/delete all boards                                        | whole app                               | Phases 2/3   |
| 16  | Open CORS, no rate limits, no headers                                             | `app.js`, `middleware.js`               | Phases 1/5   |
| 17  | Mongo failure only logs; server looks healthy                                     | `app.js:14-21`                          | Phase 1      |
| 18  | Junk deps `npx`, `init`; unused `@tanstack/react-query`                           | `frontend/package.json`                 | Phase 1      |
| 19  | `100vh !important` / `100vw` mobile issues                                        | `index.css:9-17`                        | Phase 6      |
| 20  | Wrong page title/favicon; no tests; no `engines`                                  | misc                                    | Phases 1/6/7 |

---

## Phase 0 — CI ✅ DONE

- [x] `.github/workflows/ci.yml` with `backend`, `frontend`, `ci` jobs
- [x] Push branch, PR, CI green, merge

No further action.

---

## Phase 0.5 — Protect `main` ✅ DONE

Branch protection is the only thing that actually prevents direct pushes. It is now **on**.

### Option A — UI (reliable)

GitHub → **Settings → Branches → Add branch protection rule**, pattern `main`:

- [x] Require a pull request before merging (approvals: **0**)
- [x] Require status checks to pass → select **`ci`**
- [x] Require branches to be up to date before merging
- [x] Do not allow bypassing the above settings
- [x] Block force pushes
- [x] Do not allow deletions

### Option B — PowerShell API

```powershell
$json = @'
{
  "required_status_checks": { "strict": true, "contexts": ["ci"] },
  "enforce_admins": true,
  "required_pull_request_reviews": { "required_approving_review_count": 0, "dismiss_stale_reviews": false },
  "restrictions": null,
  "allow_force_pushes": false,
  "allow_deletions": false,
  "block_creations": false,
  "required_conversation_resolution": true
}
'@
$json | gh api -X PUT repos/Ali-Nahshal/sync-board/branches/main/protection --input -
```

**Verify:**

```bash
gh api repos/Ali-Nahshal/sync-board/rules/branches/main --jq '.[].type'
# -> ["ci"]
```

- [x] Protection enabled and verified

---

# Phase 1 — Build/serve foundation ✅ DONE

**Branch:** `chore/build-pipeline`

```bash
git switch main
git pull --ff-only
git switch -c chore/build-pipeline
```

Goal: source builds the frontend into `backend/dist`, Express serves it with an absolute path, `/health` exists, env is validated, the socket uses the same origin, and Vercel is configured. **No auth yet.**

## 1.1 Dependencies

```bash
cd frontend
npm uninstall npx init @tanstack/react-query
npm install
cd ../backend
npm install zod helmet compression cookie-parser
cd ..
```

- [ ] `frontend/package.json` no longer contains `npx`, `init`, `@tanstack/react-query`
- [ ] Backend installed `zod`, `helmet`, `compression`, `cookie-parser`
- [ ] Both `package-lock.json` files updated

## 1.2 Secrets & env

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

Add to `backend/.env` (never commit):

```env
NODE_ENV=development
JWT_SECRET=<the-48-byte-hex>
```

Create `backend/.env.example` (commit this):

```env
NODE_ENV=development
PORT=3001
MONGODB_URI=mongodb+srv://<user>:<pass>@<cluster>/<db>?retryWrites=true&w=majority
JWT_SECRET=<48-byte-hex>
CLIENT_ORIGIN=http://localhost:5173
```

- [ ] `backend/.env` has `JWT_SECRET`
- [ ] `backend/.env.example` created
- [ ] `git status` does **not** show `.env`

## 1.3 Stop tracking build output

```bash
git rm -r --cached backend/dist
```

`backend/.gitignore`:

```gitignore
node_modules
.env
dist
coverage
```

- [ ] `backend/dist` untracked
- [ ] `backend/.gitignore` updated

## 1.4 `backend/utils/config.js` (replace)

```js
require("dotenv").config();
const { z } = require("zod");

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(3001),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.string().optional(),
});

const parsed = schema.safeParse(process.env);
if (!parsed.success) {
  console.error("Invalid env:", parsed.error.flatten().fieldErrors);
  process.exit(1);
}

module.exports = parsed.data;
```

- [ ] File replaced

## 1.5 `backend/db.js` (new)

```js
const mongoose = require("mongoose");
const config = require("./utils/config");
const logger = require("./utils/logger");

async function connectDB() {
  mongoose.set("strictQuery", false);
  try {
    await mongoose.connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
    });
    logger.info("connected to MongoDB");
  } catch (err) {
    logger.error("MongoDB connection failed:", err.message);
    process.exit(1);
  }
}

async function disconnectDB() {
  await mongoose.connection.close();
}

module.exports = { connectDB, disconnectDB };
```

- [ ] File created

## 1.6 `backend/socket/index.js` (new — no auth yet)

```js
const Board = require("../models/board");

function registerSocketHandlers(io) {
  io.on("connection", (socket) => {
    console.log("user connected:", socket.id);

    socket.on("join_board", (boardId) => {
      socket.join(`board:${boardId}`);
    });

    socket.on("leave_board", (boardId) => {
      socket.leave(`board:${boardId}`);
    });

    socket.on("move_task", async ({ boardId, source, destination }) => {
      try {
        const board = await Board.findById(boardId);
        if (!board) return;

        const sourceCol = board.columns.id(source.droppableId);
        const destCol = board.columns.id(destination.droppableId);
        if (!sourceCol || !destCol) return;

        const [task] = sourceCol.tasks.splice(source.index, 1);
        if (!task) return;
        destCol.tasks.splice(destination.index, 0, task);

        await board.save();
        io.to(`board:${boardId}`).emit("board_updated", board.toJSON());
      } catch (error) {
        console.error("Socket Move Task Error:", error.message);
      }
    });

    socket.on("disconnect", () => {
      console.log("user disconnected");
    });
  });
}

module.exports = { registerSocketHandlers };
```

> Room name is standardized as `board:<id>` from here on. All HTTP broadcasts must match.

- [ ] File created

## 1.7 `backend/app.js` (replace)

```js
const path = require("path");
const fs = require("fs");
const express = require("express");
require("express-async-errors");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const config = require("./utils/config");
const middleware = require("./utils/middleware");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

const allowedOrigins = config.CLIENT_ORIGIN
  ? [config.CLIENT_ORIGIN]
  : ["http://localhost:5173", "http://localhost:3001"];

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "connect-src": ["'self'", "ws:", "wss:"],
        "style-src": ["'self'", "'unsafe-inline'"],
      },
    },
  }),
);
app.use(compression());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(middleware.requestLogger);

app.get("/health", (_req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});

app.use("/api/boards", require("./controllers/boards"));
// Phase 2: app.use("/api/auth", require("./controllers/auth"));

const dist = path.join(__dirname, "dist");
app.use(express.static(dist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api") || !req.accepts("html")) return next();
  const index = path.join(dist, "index.html");
  if (!fs.existsSync(index)) return next();
  res.sendFile(index);
});

app.use(middleware.unknownEndpoint);
app.use(middleware.errorHandler);

module.exports = app;
```

- [ ] File replaced
- [ ] MongoDB connect removed from `app.js` (now in `index.js`)

## 1.8 `backend/index.js` (replace)

```js
const http = require("http");
const { Server } = require("socket.io");
const app = require("./app");
const config = require("./utils/config");
const { connectDB, disconnectDB } = require("./db");
const { registerSocketHandlers } = require("./socket");
const logger = require("./utils/logger");

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.CLIENT_ORIGIN
      ? [config.CLIENT_ORIGIN]
      : ["http://localhost:5173", "http://localhost:3001"],
    credentials: true,
  },
});

app.set("io", io);
registerSocketHandlers(io);

(async () => {
  await connectDB();
  server.listen(config.PORT, () =>
    logger.info(`Server running on port ${config.PORT}`),
  );
})();

async function shutdown() {
  logger.info("shutting down");
  io.close();
  server.close(async () => {
    await disconnectDB();
    process.exit(0);
  });
}
process.on("SIGTERM", shutdown);
process.on("SIGINT", shutdown);
```

- [ ] File replaced

## 1.9 Fix `req.io` in `backend/controllers/boards.js`

`req.io` is gone. Replace **both** occurrences:

```js
req.io.to(req.params.id).emit("board_updated", board);
```

with:

```js
req.app.get("io")?.to(`board:${req.params.id}`).emit("board_updated", board);
```

(one in the add-task handler, one in the `PUT` handler)

- [ ] Both occurrences updated

## 1.10 `frontend/vite.config.js` (replace)

```js
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import tailwindcss from "@tailwindcss/vite";

export default defineConfig({
  plugins: [react(), tailwindcss()],
  build: {
    outDir: "../backend/dist",
    emptyOutDir: true,
  },
  server: {
    proxy: {
      "/api": { target: "http://localhost:3001", changeOrigin: true },
      "/socket.io": { target: "http://localhost:3001", ws: true },
    },
  },
});
```

- [ ] File replaced

## 1.11 Same-origin client socket

New file `frontend/src/services/socket.js`:

```js
import { io } from "socket.io-client";

const socket = io({
  withCredentials: true,
  autoConnect: false,
  // Vercel Functions upgrade WebSockets directly; long-polling sessions do not
  // survive cold starts / multiple function instances.
  transports: ["websocket"],
});
export default socket;
```

In `frontend/src/components/Board.jsx`:

- [ ] Remove `import { io } from "socket.io-client";`
- [ ] Remove `const socket = io("http://localhost:3001");`
- [ ] Add `import socket from "../services/socket";`
- [ ] Replace the socket `useEffect` with:

```js
useEffect(() => {
  boardService.getById(boardId).then((data) => dispatch(setBoard(data)));

  socket.connect();
  const join = () => socket.emit("join_board", boardId);
  const onBoard = (updated) => dispatch(updateBoard(updated));

  join();
  socket.on("connect", join);
  socket.on("board_updated", onBoard);

  return () => {
    socket.off("connect", join);
    socket.off("board_updated", onBoard);
    socket.emit("leave_board", boardId);
    socket.disconnect();
  };
}, [boardId, dispatch]);
```

## 1.12 `vercel.json` (new)

```json
{
  "$schema": "https://openapi.vercel.sh/vercel.json",
  "framework": null,
  "fluid": true,
  "installCommand": "npm --prefix frontend ci && npm --prefix backend ci",
  "buildCommand": "npm --prefix frontend run build",
  "outputDirectory": "backend/dist",
  "functions": {
    "api/index.js": {
      "maxDuration": 300
    }
  },
  "rewrites": [
    { "source": "/api/(.*)", "destination": "/api" },
    { "source": "/health", "destination": "/api" },
    { "source": "/socket.io", "destination": "/api" },
    { "source": "/socket.io/(.*)", "destination": "/api" },
    { "source": "/(.*)", "destination": "/index.html" }
  ]
}
```

> The function pattern must match a file under `api/` (`api/index.js`). A root `server.js` pattern causes `unused_function` and fails the build.
> `api/index.js` exports the HTTP server (not an Express app) so Socket.IO can handle WebSocket upgrades.

- [ ] File created

## 1.13 Verify locally

Terminal 1:

```bash
cd backend
npm ci
npm run dev
```

Terminal 2:

```bash
cd frontend
npm run build
npm run dev
```

Check:

- [ ] `http://localhost:3001/health` → `{"ok":true,"db":true}`
- [ ] `http://localhost:5173` loads and can add/move/delete cards
- [ ] Two tabs sync
- [ ] DevTools → Network → WS shows `socket.io` on the same host (5173 in dev)
- [ ] `backend/dist/index.html` exists after build
- [ ] Production bundle has no `localhost:3001` (search `backend/dist/assets/*.js`)

## 1.14 Commit

```bash
git add frontend/package.json frontend/package-lock.json backend/package.json backend/package-lock.json
git add backend/utils/config.js backend/db.js backend/socket backend/app.js backend/index.js backend/controllers/boards.js backend/.gitignore backend/.env.example
git commit -m "chore: restructure server, add health endpoint and env validation"

git add frontend/vite.config.js
git commit -m "chore: build frontend into backend/dist"

git add frontend/src/services/socket.js frontend/src/components/Board.jsx
git commit -m "fix(realtime): use same-origin socket"

git add vercel.json
git commit -m "chore: add Vercel config"
```

Push → PR → wait for `ci` → merge → delete branch → sync `main`.

## 1.15 Update the Vercel project (after merge)

| Setting          | Value                                                            |
| ---------------- | ---------------------------------------------------------------- |
| Root Directory   | **empty / repo root** (if it was `backend`, build will fail)     |
| Framework Preset | **Other**                                                        |
| Build Command    | `npm --prefix frontend run build`                                |
| Install Command  | `npm --prefix frontend ci && npm --prefix backend ci`            |
| Output Directory | `backend/dist`                                                   |
| `NODE_ENV`       | `production`                                                     |
| `JWT_SECRET`     | 48-byte hex                                                      |
| `CLIENT_ORIGIN`  | `https://sync-board-kanban.vercel.app`                           |
| `MONGODB_URI`    | existing Atlas URI (rotate password)                             |
| `REDIS_URL`      | Redis connection string (required in production for realtime)    |

- [ ] Settings updated
- [ ] Manual deploy succeeds
- [ ] `/health` on Vercel returns 200
- [ ] Two tabs sync in production
- [ ] DevTools shows the socket on the Vercel domain, not localhost

**Phase 1 done.** Do not start Phase 2 until production works.

---

# Phase 2 — Auth backend (cookie JWT) ✅ DONE

**Branch:** `feat/auth-backend`

```bash
git switch main
git pull --ff-only
git switch -c feat/auth-backend
```

## 2.1 Dependencies

```bash
cd backend
npm install bcryptjs jsonwebtoken cookie
cd ..
```

- [ ] Installed, lockfile committed later

## 2.2 `backend/models/user.js` (new)

```js
const mongoose = require("mongoose");

const userSchema = new mongoose.Schema(
  {
    email: {
      type: String,
      required: true,
      unique: true,
      lowercase: true,
      trim: true,
    },
    name: { type: String, trim: true, maxlength: 60 },
    passwordHash: { type: String, required: true },
  },
  { timestamps: true },
);

userSchema.set("toJSON", {
  transform: (_doc, ret) => {
    ret.id = ret._id.toString();
    delete ret._id;
    delete ret.__v;
    delete ret.passwordHash;
  },
});

module.exports = mongoose.model("User", userSchema);
```

- [ ] File created

## 2.3 `backend/middleware/auth.js` (new)

```js
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const config = require("../utils/config");

async function requireAuth(req, res, next) {
  const token = req.cookies?.sb_session;
  if (!token) return res.status(401).json({ error: "unauthorized" });
  try {
    const { sub } = jwt.verify(token, config.JWT_SECRET);
    const user = await User.findById(sub);
    if (!user) return res.status(401).json({ error: "unauthorized" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "unauthorized" });
  }
}

module.exports = { requireAuth };
```

- [ ] File created

## 2.4 `backend/controllers/auth.js` (new)

```js
const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const config = require("../utils/config");
const { requireAuth } = require("../middleware/auth");

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.NODE_ENV === "production",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const sign = (user) =>
  jwt.sign({ sub: user.id }, config.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || typeof password !== "string" || password.length < 8) {
    return res
      .status(400)
      .json({ error: "email and 8+ char password required" });
  }
  const exists = await User.exists({ email: String(email).toLowerCase() });
  if (exists)
    return res.status(409).json({ error: "email already registered" });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ email, name, passwordHash });
  res.cookie("sb_session", sign(user), cookieOptions).status(201).json(user);
});

router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() });
  const ok = user && (await bcrypt.compare(password ?? "", user.passwordHash));
  if (!ok) return res.status(401).json({ error: "invalid credentials" });
  res.cookie("sb_session", sign(user), cookieOptions).json(user);
});

router.post("/logout", (_req, res) => {
  res
    .clearCookie("sb_session", { ...cookieOptions, maxAge: undefined })
    .status(204)
    .end();
});

router.get("/me", requireAuth, (req, res) => res.json(req.user));

module.exports = router;
```

- [ ] File created

## 2.5 Mount auth in `backend/app.js`

Uncomment / add:

```js
app.use("/api/auth", require("./controllers/auth"));
```

before the boards router.

- [ ] Mounted

## 2.6 Commit

```bash
git add backend/package.json backend/package-lock.json backend/models/user.js backend/middleware/auth.js
git commit -m "feat(auth): add user model and cookie sessions"

git add backend/controllers/auth.js backend/app.js
git commit -m "feat(auth): add register/login/me routes"
```

**Verify** (REST client):

- [ ] `POST /api/auth/register` sets `sb_session` cookie and returns the user
- [ ] Duplicate email → 409
- [ ] Wrong password → 401
- [ ] `GET /api/auth/me` without cookie → 401
- [ ] `GET /api/auth/me` with cookie → user
- [ ] `POST /api/auth/logout` clears the cookie

PR → `ci` → merge.

---

# Phase 3 — Board ownership + invited members ✅ DONE

**Branch:** `feat/board-access`

```bash
git switch main
git pull --ff-only
git switch -c feat/board-access
```

## 3.1 `backend/models/board.js` (update)

Add to `boardSchema`, and switch the schema to `{ timestamps: true }` (remove the manual `createdAt`):

```js
owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
members: [
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true },
    role: { type: String, enum: ["editor", "viewer"], default: "editor" },
  },
],
```

Add index:

```js
boardSchema.index({ "members.user": 1 });
```

- [ ] Model updated
- [ ] `toJSON` still exposes `id` and keeps `owner`/`members`

## 3.2 `backend/middleware/boardAccess.js` (new)

```js
const Board = require("../models/board");

function requireBoardAccess(mode = "read") {
  return async (req, res, next) => {
    const board = await Board.findById(req.params.id);
    if (!board) return res.status(404).json({ error: "board not found" });

    const uid = req.user._id.toString();
    const isOwner = board.owner.toString() === uid;
    const member = board.members.find((m) => m.user.toString() === uid);

    if (!isOwner && !member)
      return res.status(403).json({ error: "forbidden" });
    if (mode === "owner" && !isOwner)
      return res.status(403).json({ error: "forbidden" });
    if (mode === "write" && !isOwner && member?.role !== "editor") {
      return res.status(403).json({ error: "forbidden" });
    }

    req.board = board;
    next();
  };
}

module.exports = { requireBoardAccess };
```

- [ ] File created

## 3.3 `backend/controllers/boards.js` (replace)

```js
const boardsRouter = require("express").Router();
const Board = require("../models/board");
const User = require("../models/user");
const { requireAuth } = require("../middleware/auth");
const { requireBoardAccess } = require("../middleware/boardAccess");

const broadcast = (req, board) =>
  req.app.get("io")?.to(`board:${board.id}`).emit("board_updated", board);

const findColumn = (board, columnId) => {
  const column = board.columns.id(columnId);
  return column || null;
};

// All board routes require a session
boardsRouter.use(requireAuth);

// List only accessible boards
boardsRouter.get("/", async (req, res) => {
  const boards = await Board.find({
    $or: [{ owner: req.user._id }, { "members.user": req.user._id }],
  });
  res.json(boards);
});

// Create
boardsRouter.post("/", async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: "title missing" });

  const board = await Board.create({
    title,
    owner: req.user._id,
    members: [],
    columns: [
      { title: "To Do", tasks: [] },
      { title: "In Progress", tasks: [] },
      { title: "Done", tasks: [] },
    ],
  });
  res.status(201).json(board);
});

// Read one
boardsRouter.get("/:id", requireBoardAccess("read"), (req, res) => {
  res.json(req.board);
});

// Rename
boardsRouter.patch("/:id", requireBoardAccess("owner"), async (req, res) => {
  const { title } = req.body;
  if (!title) return res.status(400).json({ error: "title missing" });
  req.board.title = title;
  await req.board.save();
  broadcast(req, req.board);
  res.json(req.board);
});

// Delete
boardsRouter.delete("/:id", requireBoardAccess("owner"), async (req, res) => {
  const id = req.board.id;
  await req.board.deleteOne();
  req.app.get("io")?.to(`board:${id}`).emit("board_deleted", id);
  res.status(204).end();
});

// Add column
boardsRouter.post(
  "/:id/columns",
  requireBoardAccess("write"),
  async (req, res) => {
    const { title } = req.body;
    if (!title) return res.status(400).json({ error: "title missing" });

    req.board.columns.push({ title, tasks: [] });
    await req.board.save();
    broadcast(req, req.board);
    res.status(201).json(req.board.columns[req.board.columns.length - 1]);
  },
);

// Rename column
boardsRouter.patch(
  "/:id/columns/:columnId",
  requireBoardAccess("write"),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });
    if (!req.body.title)
      return res.status(400).json({ error: "title missing" });

    column.title = req.body.title;
    await req.board.save();
    broadcast(req, req.board);
    res.json(req.board);
  },
);

// Delete column
boardsRouter.delete(
  "/:id/columns/:columnId",
  requireBoardAccess("write"),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });

    column.deleteOne();
    await req.board.save();
    broadcast(req, req.board);
    res.status(204).end();
  },
);

// Add task
boardsRouter.post(
  "/:id/columns/:columnId/tasks",
  requireBoardAccess("write"),
  async (req, res) => {
    const { content, priority } = req.body;
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });
    if (!content) return res.status(400).json({ error: "content missing" });

    column.tasks.push({ content, priority });
    await req.board.save();
    broadcast(req, req.board);
    res.status(201).json(req.board);
  },
);

// Edit task
boardsRouter.patch(
  "/:id/columns/:columnId/tasks/:taskId",
  requireBoardAccess("write"),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });

    const task = column.tasks.id(req.params.taskId);
    if (!task) return res.status(404).json({ error: "task not found" });

    if (typeof req.body.content === "string") task.content = req.body.content;
    if (req.body.priority) task.priority = req.body.priority;

    await req.board.save();
    broadcast(req, req.board);
    res.json(req.board);
  },
);

// Delete task
boardsRouter.delete(
  "/:id/columns/:columnId/tasks/:taskId",
  requireBoardAccess("write"),
  async (req, res) => {
    const column = findColumn(req.board, req.params.columnId);
    if (!column) return res.status(404).json({ error: "column not found" });

    const task = column.tasks.id(req.params.taskId);
    if (!task) return res.status(404).json({ error: "task not found" });

    task.deleteOne();
    await req.board.save();
    broadcast(req, req.board);
    res.status(204).end();
  },
);

// Add member (owner)
boardsRouter.post(
  "/:id/members",
  requireBoardAccess("owner"),
  async (req, res) => {
    const { email } = req.body;
    if (!email) return res.status(400).json({ error: "email missing" });

    const user = await User.findOne({ email: String(email).toLowerCase() });
    if (!user) return res.status(404).json({ error: "user not registered" });

    const uid = user._id.toString();
    if (req.board.owner.toString() === uid) {
      return res.status(409).json({ error: "owner is already a member" });
    }
    if (req.board.members.some((m) => m.user.toString() === uid)) {
      return res.status(409).json({ error: "already a member" });
    }

    req.board.members.push({ user: user._id, role: "editor" });
    await req.board.save();
    broadcast(req, req.board);
    res.status(201).json(req.board);
  },
);

// Remove member (owner)
boardsRouter.delete(
  "/:id/members/:userId",
  requireBoardAccess("owner"),
  async (req, res) => {
    req.board.members = req.board.members.filter(
      (m) => m.user.toString() !== req.params.userId,
    );
    await req.board.save();
    broadcast(req, req.board);
    res.status(204).end();
  },
);

module.exports = boardsRouter;
```

- [ ] File replaced
- [ ] Every route is behind `requireAuth`
- [ ] Every mutation broadcasts to `board:<id>`

## 3.4 Migration for old boards (required)

Old boards have no `owner`, so they will disappear from lists / be inaccessible.

**Option A — keep data** (register a user first): `backend/scripts/assign-owner.js`

```js
require("dotenv").config();
const mongoose = require("mongoose");
const config = require("./utils/config");
const User = require("./models/user");
const Board = require("./models/board");

(async () => {
  await mongoose.connect(config.MONGODB_URI);
  const user = await User.findOne().sort({ createdAt: 1 });
  if (!user) throw new Error("register a user first");
  const res = await Board.updateMany(
    { owner: { $exists: false } },
    { $set: { owner: user._id, members: [] } },
  );
  console.log("updated", res.modifiedCount);
  await mongoose.disconnect();
})();
```

Run: `node scripts/assign-owner.js`

**Option B — wipe practice data:** delete all documents in the `boards` collection in Atlas.

- [ ] Migration chosen and run locally
- [ ] Migration run against Atlas before deploying

## 3.5 Commit

```bash
git add backend/models/board.js backend/middleware/boardAccess.js backend/scripts
git commit -m "feat(boards): add owner and member model"

git add backend/controllers/boards.js
git commit -m "feat(boards): enforce member access"
```

**Verify:**

- [ ] User A cannot read/delete user B's board (403)
- [ ] `viewer` cannot write (403)
- [ ] Owner can add/remove members
- [ ] Create board sets `owner` to the session user

PR → `ci` → merge.

---

# Phase 4 — Realtime correctness ✅ DONE

**Branch:** `fix/realtime`

```bash
git switch main
git pull --ff-only
git switch -c fix/realtime
```

## 4.1 Replace `backend/socket/index.js`

```js
const jwt = require("jsonwebtoken");
const { parseCookie } = require("cookie");
const config = require("../utils/config");
const Board = require("../models/board");

function userIdFromSocket(socket) {
  const raw = socket.handshake.headers.cookie;
  if (!raw) return null;
  const token = parseCookie(raw).sb_session;
  if (!token) return null;
  try {
    return jwt.verify(token, config.JWT_SECRET).sub;
  } catch {
    return null;
  }
}

async function accessibleBoard(boardId, userId) {
  const board = await Board.findById(boardId);
  if (!board) return null;
  const uid = userId.toString();
  const isOwner = board.owner.toString() === uid;
  const member = board.members.find((m) => m.user.toString() === uid);
  return isOwner || member ? board : null;
}

function registerSocketHandlers(io) {
  io.use((socket, next) => {
    const userId = userIdFromSocket(socket);
    if (!userId) return next(new Error("unauthorized"));
    socket.userId = userId;
    next();
  });

  io.on("connection", (socket) => {
    socket.on("join_board", async (boardId, ack) => {
      const board = await accessibleBoard(boardId, socket.userId);
      if (!board) return ack?.({ error: "forbidden" });

      for (const room of socket.rooms) {
        if (room !== socket.id) socket.leave(room);
      }
      socket.join(`board:${boardId}`);
      ack?.({ ok: true });
    });

    socket.on("leave_board", (boardId) => {
      socket.leave(`board:${boardId}`);
    });

    socket.on("move_task", async ({ boardId, source, destination }, ack) => {
      try {
        const board = await accessibleBoard(boardId, socket.userId);
        if (!board) return ack?.({ error: "forbidden" });

        const sourceCol = board.columns.id(source.droppableId);
        const destCol = board.columns.id(destination.droppableId);
        if (!sourceCol || !destCol) return ack?.({ error: "bad columns" });
        if (source.index < 0 || source.index >= sourceCol.tasks.length) {
          return ack?.({ error: "bad index" });
        }

        const [task] = sourceCol.tasks.splice(source.index, 1);
        if (!task) return ack?.({ error: "bad index" });
        destCol.tasks.splice(
          Math.min(destination.index, destCol.tasks.length),
          0,
          task,
        );

        await board.save();
        io.to(`board:${boardId}`).emit("board_updated", board.toJSON());
        ack?.({ ok: true, board });
      } catch {
        ack?.({ error: "move failed" });
      }
    });
  });
}

module.exports = { registerSocketHandlers };
```

- [ ] Socket connections require a valid cookie
- [ ] `join_board` checks membership and leaves old rooms
- [ ] `move_task` validates columns, indices, membership, and acks

## 4.2 Client (`frontend/src/components/Board.jsx`)

- [ ] Pass an ack to `move_task`; if it returns `{ error }`, re-fetch the board (rollback)
- [ ] Remove the `socket.emit("task_deleted", ...)` line (server now broadcasts on HTTP delete)
- [ ] Make `AddTask` dispatch the server response (`addTask` should return the board) instead of relying only on the socket
- [ ] Ignore `board_updated` events older than the current board (`updatedAt` check; add `updatedAt` to the Redux state)

## 4.3 Commit

```bash
git add backend/socket backend/index.js
git commit -m "fix(realtime): authenticate socket connections"

git add backend/controllers/boards.js frontend/src
git commit -m "fix(realtime): broadcast every mutation"
```

**Verify:**

- [ ] Two accounts on the same board see add/edit/move/delete in <1s
- [ ] A third account not on the board receives nothing and gets 403 on join
- [ ] Closing/reopening a tab resumes realtime without refresh
- [ ] Socket without a cookie is rejected

PR → `ci` → merge.

---

# Phase 5 — Validation, headers, limits ✅ DONE

**Branch:** `feat/security`

```bash
git switch main
git pull --ff-only
git switch -c feat/security
```

## 5.1 Install

```bash
cd backend
npm install express-rate-limit
cd ..
```

## 5.2 `backend/middleware/validate.js` (new)

```js
const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse({
    body: req.body,
    params: req.params,
    query: req.query,
  });
  if (!parsed.success) {
    return res
      .status(400)
      .json({ error: "invalid request", details: parsed.error.flatten() });
  }
  req.validated = parsed.data;
  next();
};

module.exports = { validate };
```

## 5.3 `backend/schemas/` (new)

Create Zod schemas and apply `validate(...)` to every route:

- `id` → 24-char hex string
- `title` → trimmed, 1–80 chars
- `taskContent` → 1–500 chars
- `priority` → `z.enum(["low", "medium", "high"])`
- `email` → `z.string().email()`
- `password` → 8–128 chars
- `moveTask` → non-negative integer indices + valid ids

- [ ] All body/param inputs validated
- [ ] Handlers read from `req.validated` where applicable

## 5.4 Rate limits, origin check, logging, errors

In `backend/app.js` (before routers):

```js
const rateLimit = require("express-rate-limit");

app.use(
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);

app.use(
  "/api/auth",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 10,
    standardHeaders: "draft-7",
    legacyHeaders: false,
  }),
);
```

Origin check for state-changing requests:

```js
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();
  const origin = req.get("origin");
  if (origin && config.CLIENT_ORIGIN && origin !== config.CLIENT_ORIGIN) {
    return res.status(403).json({ error: "bad origin" });
  }
  next();
});
```

`backend/utils/middleware.js`:

- [ ] `requestLogger` logs method, path, status only (no bodies, no cookies)
- [ ] `errorHandler` returns JSON only, never a stack; handle `CastError`, `ValidationError`, duplicate key (`code === 11000`)
- [ ] `unknownEndpoint` returns JSON

## 5.5 Commit

```bash
git add backend/package.json backend/package-lock.json backend/middleware/validate.js backend/schemas backend/controllers
git commit -m "feat(security): validate requests with zod"

git add backend/app.js backend/utils/middleware.js
git commit -m "feat(security): add headers, rate limits, and origin checks"
```

**Verify:**

- [ ] Malformed id/body → 400 with a clean message
- [ ] 11th login in 15 min → 429
- [ ] Security headers present in DevTools
- [ ] No request bodies in logs

PR → `ci` → merge.

---

# Phase 6 — Frontend completeness ✅ DONE

**Branch:** `feat/ui-complete`

```bash
git switch main
git pull --ff-only
git switch -c feat/ui-complete
```

## 6.1 Target frontend structure

```
frontend/src/
  main.jsx                    # BrowserRouter + Provider
  App.jsx                     # Routes
  services/
    api.js                    # axios instance (withCredentials)
    boards.js                 # board API calls
    auth.js                   # auth API calls
    socket.js                 # socket singleton
  store/
    index.js
    authSlice.js
    boardSlice.js
  components/
    ProtectedRoute.jsx
    Workspace.jsx             # current App shell
    Sidebar.jsx               # board tabs
    Board.jsx
    Column.jsx
    TaskCard.jsx
    AddTask.jsx
    EditTask.jsx
    AddColumn.jsx
    SharePanel.jsx
    ConfirmDialog.jsx
    Toast.jsx
    EmptyState.jsx
    ErrorBoundary.jsx
  pages/
    Login.jsx
    Register.jsx
```

## 6.2 API client — `frontend/src/services/api.js`

```js
import axios from "axios";

const api = axios.create({ baseURL: "/api", withCredentials: true });

api.interceptors.response.use(
  (r) => r,
  (error) => {
    if (
      error.response?.status === 401 &&
      !location.pathname.startsWith("/login")
    ) {
      window.location.assign("/login");
    }
    return Promise.reject(error);
  },
);

export default api;
```

- [x] `services/boards.js` and `services/auth.js` use `api`
- [x] No component calls `axios` directly

## 6.3 Auth state

`store/authSlice.js`:

- `{ user, status }` where `status` is `loading | authenticated | anonymous`
- actions/thunks: `fetchMe`, `login`, `register`, `logout`

- [x] On app boot, call `GET /api/auth/me`
- [x] Show a splash while `status === "loading"`
- [x] Logout clears state and redirects to `/login`

## 6.4 Routing — `main.jsx` / `App.jsx`

```jsx
<Routes>
  <Route path="/login" element={<Login />} />
  <Route path="/register" element={<Register />} />
  <Route element={<ProtectedRoute />}>
    <Route path="/" element={<Workspace />} />
    <Route path="/boards/:id" element={<Workspace />} />
  </Route>
  <Route path="*" element={<Navigate to="/" replace />} />
</Routes>
```

- [x] Unauthenticated users are redirected to `/login`
- [x] `Workspace` contains the current nav + board layout
- [x] Active board id comes from the URL where possible

## 6.5 Features (README parity)

- [x] **Edit task** (inline or modal) → `PATCH .../tasks/:taskId`
- [x] **Priority** select on create/edit + colored badge on the card
- [x] **Column rename** → `PATCH .../columns/:columnId`
- [x] **Column delete** (with confirm) → `DELETE .../columns/:columnId`
- [x] **Board rename** → `PATCH /api/boards/:id`
- [x] **Share panel** (owner only): member list, add by email, remove
- [x] **ConfirmDialog** replaces `window.confirm`
- [x] **Toasts** replace `alert`
- [x] **Loading / error / empty states** for every fetch
- [x] **ErrorBoundary** around the board
- [x] **Optimistic updates** with rollback on API failure
- [x] Fix `App.jsx` effect: don't refetch all boards when the active board changes
- [x] `100dvh` instead of `100vh !important`; remove `100vw`; responsive nav/drawer
- [x] Real `<title>Sync Board</title>` + favicon; remove unused `react.svg`

## 6.6 Commit (three commits)

```bash
git add frontend/src/main.jsx frontend/src/App.jsx frontend/src/pages frontend/src/components/ProtectedRoute.jsx frontend/src/store/authSlice.js frontend/src/services/api.js frontend/src/services/auth.js
git commit -m "feat(ui): add auth pages and routing"

git add frontend/src/components frontend/src/store frontend/src/services
git commit -m "feat(ui): add task editing, priority, and sharing"

git add frontend/src/index.css frontend/index.html frontend/public
git commit -m "feat(ui): add toasts, dialogs, and mobile layout"
```

**Verify:**

- [x] Register → login → create board → invite a second account
- [x] All README features work
- [x] No unhandled promise rejections in console
- [x] Usable at 375px width

PR → `ci` → merge.

---

# Phase 7 — Tests + CI expansion ✅ DONE

**Branch:** `test/coverage`

```bash
git switch main
git pull --ff-only
git switch -c test/coverage
```

## 7.1 Backend

```bash
cd backend
npm install -D vitest supertest mongodb-memory-server socket.io-client
cd ..
```

- `backend/vitest.config.js` → `environment: "node"`, `setupFiles`
- `backend/tests/setup.js` starts `MongoMemoryServer` and sets `process.env.MONGODB_URI` + `JWT_SECRET` **before** importing `config`
- `backend/package.json` → `"test": "vitest run"`

Minimum test cases:

- [ ] Register, duplicate email, login wrong password, `/me` without cookie → 401
- [ ] User B on user A's board → 403 (read/write/delete)
- [ ] Viewer cannot write
- [ ] Board create → column → task add/edit/delete → move
- [ ] Malformed id / empty title → 400
- [ ] Socket: two clients same board receive `board_updated`
- [ ] Socket: outsider rejected on join
- [ ] Socket: bad index returns error ack

## 7.2 Frontend

```bash
cd frontend
npm install -D vitest jsdom @testing-library/react @testing-library/user-event @testing-library/jest-dom msw
cd ..
```

- [ ] `frontend/package.json` → `"test": "vitest run"`
- [ ] `vite.config.js` → `test: { environment: "jsdom", setupFiles: "./src/test/setup.js" }`
- [ ] Tests: `moveTask`, `deleteBoard`, `AddTask`, `ProtectedRoute`, board switching

## 7.3 Update CI

In `.github/workflows/ci.yml`, add `- run: npm test` to **both** the backend and frontend jobs (uncomment the backend line).

- [ ] CI runs both suites

## 7.4 Commit

```bash
git add backend/tests backend/vitest.config.js backend/package.json backend/package-lock.json
git commit -m "test: add backend suite"

git add frontend/src/test frontend/package.json frontend/package-lock.json frontend/vite.config.js .github/workflows/ci.yml
git commit -m "test: add frontend suite and CI jobs"
```

**Verify:** PR shows `ci` green with tests running.

PR → `ci` → merge.

---

# Phase 8 — Launch on Vercel ⬜

**Branch:** `docs/launch`

```bash
git switch main
git pull --ff-only
git switch -c docs/launch
```

## 8.1 Vercel project settings

- [x] Framework Preset: **Other**
- [x] Root Directory: **repo root** (leave empty)
- [x] Build Command: `npm --prefix frontend run build`
- [x] Install Command: `npm --prefix frontend ci && npm --prefix backend ci`
- [x] Output Directory: `backend/dist`
- [x] `api/index.js` is the only Serverless Function entry (do not point functions at root `server.js`)
- [x] Fluid compute is enabled (`"fluid": true`) so Socket.IO WebSocket upgrades work
- [x] Function timeout is `maxDuration: 300`

`vercel.json` in the repo already contains these settings plus rewrites that send only `/api/*`, `/health`, and `/socket.io` paths to the function; all other paths are served from `backend/dist/index.html`. `api/index.js` exports the HTTP server with Socket.IO attached, and the client uses WebSocket-only transport.

## 8.2 Environment variables

Set in Vercel (Project → Settings → Environment Variables):

- [x] `NODE_ENV=production`
- [x] `MONGODB_URI` (Atlas, rotated password)
- [x] `JWT_SECRET` (48-byte hex)
- [x] `CLIENT_ORIGIN=https://sync-board-kanban.vercel.app`
- [x] `REDIS_URL` (Upstash/Redis connection string; required in production for realtime fan-out)

Generate `JWT_SECRET`:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

## 8.3 Atlas

- [x] Rotate the DB password
- [x] Network access allows Vercel (`0.0.0.0/0` is the practical free-tier choice)
- [x] Confirm the DB user's roles

## 8.4 `DEPLOY.md`

Document:

- [x] env vars + how to generate `JWT_SECRET`
- [x] owner migration script (Phase 3.4)
- [x] Vercel build/route config (this file / `vercel.json`)
- [x] how to roll back on Vercel
- [x] smoke-test checklist (below)

## 8.5 Commit

```bash
git add DEPLOY.md README.md AGENTS.md vercel.json api backend/server.js backend/index.js
git commit -m "fix(deploy): add Vercel function entry and routing"
git add render.yaml server.js -u
git commit -m "chore: remove Render and root server config"
```

PR → `ci` → merge.

## 8.6 Post-deploy smoke test

1. [x] `/health` → `200`, `db: true`, `redis: true`
2. [x] Register two accounts in two browsers
3. [x] Create a board as A, invite B by email
4. [x] B sees it live; a third account gets 403
5. [x] Add/edit/move/delete tasks — sync both ways <1s
6. [x] Static SPA routes refresh without 404
7. [x] Vercel redeploy → reconnect and rejoin work without refresh

---

# Appendix A — Environment variables

| Key             | Local                   | Vercel                          |
| --------------- | ----------------------- | ------------------------------- |
| `NODE_ENV`      | `development`           | `production`                    |
| `PORT`          | `3001`                  | not set (functions)             |
| `MONGODB_URI`   | Atlas/local URI         | Atlas URI (rotated)             |
| `JWT_SECRET`    | 48-byte hex             | 48-byte hex                     |
| `CLIENT_ORIGIN` | `http://localhost:5173` | `https://sync-board-kanban.vercel.app` |
| `REDIS_URL`     | optional                | required in production          |
| `NODE_VERSION`  | —                       | `22`                            |

Generate a secret:

```bash
node -e "console.log(require('crypto').randomBytes(48).toString('hex'))"
```

---

# Appendix B — API surface (target)

| Method | Route                                             | Access          |
| ------ | ------------------------------------------------- | --------------- |
| POST   | `/api/auth/register`                              | public          |
| POST   | `/api/auth/login`                                 | public          |
| POST   | `/api/auth/logout`                                | public          |
| GET    | `/api/auth/me`                                    | auth            |
| GET    | `/api/boards`                                     | auth (filtered) |
| POST   | `/api/boards`                                     | auth            |
| GET    | `/api/boards/:id`                                 | member          |
| PATCH  | `/api/boards/:id`                                 | owner           |
| DELETE | `/api/boards/:id`                                 | owner           |
| POST   | `/api/boards/:id/columns`                         | editor          |
| PATCH  | `/api/boards/:id/columns/:columnId`               | editor          |
| DELETE | `/api/boards/:id/columns/:columnId`               | editor          |
| POST   | `/api/boards/:id/columns/:columnId/tasks`         | editor          |
| PATCH  | `/api/boards/:id/columns/:columnId/tasks/:taskId` | editor          |
| DELETE | `/api/boards/:id/columns/:columnId/tasks/:taskId` | editor          |
| GET    | `/api/boards/:id/members`                         | owner           |
| POST   | `/api/boards/:id/members`                         | owner           |
| DELETE | `/api/boards/:id/members/:userId`                 | owner           |
| GET    | `/health`                                         | public          |

---

# Appendix C — Socket contract (target)

```
client → server:
  join_board(boardId, ack?)
  leave_board(boardId)
  move_task({ boardId, source, destination }, ack)

server → client:
  board_updated(fullBoard)
  board_deleted(boardId)
  error({ message })

rooms: board:<boardId>   (always this exact name)
```

Auth: the `sb_session` cookie is verified in `io.use()`. No cookie → connection rejected.

---

# Appendix D — Deploy / ops checklist

- [x] Branch protection on `main` requires `ci`
- [x] Vercel project uses repo root, `api/index.js` function, `backend/dist` output
- [x] All env vars set in Vercel (including `REDIS_URL`)
- [x] Atlas password rotated and allowlist updated
- [x] `backend/dist` not tracked in git
- [x] `.env` not tracked in git
- [x] `npm audit` reviewed
- [x] Manual deploy succeeds
- [x] Smoke test passed

---

# Appendix E — Gotchas / things that will bite

- **Root Directory mismatch:** Vercel Root Directory must be the repo root (leave empty), or `npm --prefix frontend …` cannot find the frontend.
- **Function pattern:** `functions` in `vercel.json` must point to `api/index.js`; a root `server.js` pattern fails with `unused_function`.
- **Cookie `secure`:** must be `false` in dev (HTTP) and `true` in production (HTTPS). The config does this via `NODE_ENV`.
- **Same-origin socket:** `io()` with no URL. Never hardcode a host. Vite proxies `/socket.io` in dev.
- **Room names:** always `board:<id>`. If the socket joins `boardId` but HTTP emits to `board:<id>`, realtime silently stops.
- **Old boards:** after Phase 3 they have no `owner` → run the migration or wipe.
- **Lockfiles:** `npm ci` fails if `package-lock.json` doesn't match `package.json`. Run `npm install` locally and commit the lock.
- **Task delete:** the old `task_deleted` client emit is a phantom — remove it; the server broadcasts after the HTTP delete.
- **Switching boards:** must leave the previous room (the client now does via cleanup + `leave_board`).
- **Reconnect:** re-join on the socket `connect` event; Vercel function cold starts lose rooms.
- **Express middleware order:** routes are mounted in `app.js`; `app.set("io", io)` is done in the function entry (`api/index.js`) and local `index.js`. Controllers publish through the realtime bus, not `req.io`.
- **SPA fallback:** `vercel.json` rewrites all non-API paths to `/index.html`; `backend/app.js` also has an Express fallback for local/dev use.

---

# Appendix F — Command cheat sheet

```bash
# Start a phase
git switch main
git pull --ff-only
git switch -c <branch>

# Commit
git add <files>
git commit -m "<message>"

# Ship it
git push -u origin <branch>
gh pr create --fill
# wait for ci
gh pr merge --squash --delete-branch
git switch main
git pull --ff-only

# Local dev
cd backend && npm run dev
cd frontend && npm run dev

# Production build check
cd frontend && npm run build
cd backend && npm start

# Health
curl http://localhost:3001/health

# Verify protection
gh api repos/Ali-Nahshal/sync-board/rules/branches/main --jq '.[].type'
```

---

# Appendix G — Definition of done (whole project)

- [x] Fresh clone builds `backend/dist` from source; nothing stale tracked in git
- [x] Two accounts, two browsers: live add/edit/move/delete <1s
- [x] Outsider gets 403 over REST **and** socket
- [x] `/health` answers with `db: true` and `redis: true`
- [x] Vercel redeploy → client reconnects and rejoins its board automatically
- [x] CI green (lint + tests + build) on every PR
- [x] No secrets in repo; Atlas password rotated; `npm audit` reviewed
- [x] Task edit, column rename/delete, board rename, priority, sharing all work
- [x] Mobile layout usable at 375px
