const http = require("http");
const { Server } = require("socket.io");

const app = require("./app");
const config = require("./utils/config");
const { registerSocketHandlers } = require("./socket");
const { attachRealtimeBus } = require("./realtime/bus");

function createAppServer() {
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

  return { server, io };
}

module.exports = { createAppServer };
