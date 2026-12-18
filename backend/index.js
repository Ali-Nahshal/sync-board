const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const config = require("./utils/config");
const { connectDB, disconnectDB } = require("./db");
const { registerSocketHandlers } = require("./socket");
const { attachRealtimeBus } = require("./realtime/bus");
const logger = require("./utils/logger");

const server = http.createServer(app);
const io = new Server(server, {
  cors: {
    origin: config.allowedOrigins,
    credentials: true,
  },
});

app.set("io", io);
registerSocketHandlers(io);
attachRealtimeBus(io);

(async () => {
  await connectDB();
  server.listen(config.PORT, () => {
    logger.info(`Server running on port ${config.PORT}`);
  });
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
