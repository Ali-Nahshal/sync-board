const { connectDB } = require("../backend/db");
const { createAppServer } = require("../backend/server");

// Vercel Functions have no listen() step. Start MongoDB on module load; the
// request middleware also awaits the shared connection for /api and /health.
connectDB().catch(() => {});

const { server } = createAppServer();

// Vercel serves WebSocket upgrades when the HTTP server is the default export.
// Socket.IO attaches its upgrade handler to this server in createAppServer().
module.exports = server;
