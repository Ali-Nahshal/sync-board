const config = require("./utils/config");
const { connectDB, disconnectDB } = require("./db");
const { createAppServer } = require("./server");
const logger = require("./utils/logger");

const { server, io } = createAppServer();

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
