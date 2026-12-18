# Sync Board

A real-time collaborative Kanban board (MERN + Socket.io) with cookie-based auth, board sharing, and same-origin deployment.

## Features

- **Auth:** register/login/logout with an httpOnly cookie session (`sb_session`)
- **Boards:** create, rename, delete; each board belongs to an owner
- **Sharing:** owner invites registered users by email as `editor` or `viewer`
- **Realtime:** task/column/board updates sync over Socket.io rooms (`board:<id>`)
- **Tasks:** add, edit, delete, drag-and-drop between columns, priority (`low|medium|high`)
- **Columns:** add, rename, delete
- **UX:** protected routes, toasts/confirm dialogs, mobile-friendly layout

## Tech stack

**Frontend:** React 19, Vite, Redux Toolkit, React Router, Socket.io Client, @hello-pangea/dnd, Tailwind CSS  
**Backend:** Node.js, Express, Socket.io, MongoDB/Mongoose, Zod, helmet, cookie-parser, bcryptjs, jsonwebtoken  
**Tests:** Vitest, Supertest, mongodb-memory-server/socket.io-client (backend), Testing Library (frontend)

## Project structure

```text
sync-board/
  api/                Vercel Function entry (Express + Socket.io handler)
  frontend/           React app (Vite)
  backend/            Express API + Socket.io app
    controllers/      auth + board routes
    models/           User, Board
    middleware/       auth + board access
    schemas/          Zod request schemas
    socket/           socket auth/rooms/handlers
    tests/            Vitest backend tests
  .github/workflows/  CI (lint, test, build)
  vercel.json         Vercel build + routing config
  DEPLOY.md           Deploy/runbook
```
