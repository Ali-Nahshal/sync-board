const mongoose = require("mongoose");
const config = require("./utils/config");
const logger = require("./utils/logger");

let pendingConnection = null;

async function connectDB() {
  mongoose.set("strictQuery", false);

  if (mongoose.connection.readyState === 1) return;
  if (pendingConnection) return pendingConnection;

  pendingConnection = mongoose
    .connect(config.MONGODB_URI, {
      serverSelectionTimeoutMS: 10000,
      maxPoolSize: 5,
    })
    .then(() => {
      logger.info("connected to MongoDB");
    })
    .catch((error) => {
      pendingConnection = null;
      logger.error("MongoDB connection failed:", error.message);
      throw error;
    });

  return pendingConnection;
}

async function disconnectDB() {
  if (mongoose.connection.readyState !== 0) {
    await mongoose.connection.close();
  }
  pendingConnection = null;
}

module.exports = { connectDB, disconnectDB };
