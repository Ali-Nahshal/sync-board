const http = require("http");
const { Server } = require("socket.io");

const app = require("./backend/app");
const config = require("./backend/utils/config");
const { registerSocketHandlers } = require("./backend/socket");
const { attachRealtimeBus } = require("./backend/realtime/bus");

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

module.exports = server;
