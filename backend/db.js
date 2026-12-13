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
