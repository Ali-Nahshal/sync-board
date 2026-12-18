const { EventEmitter } = require("events");
const config = require("../utils/config");
const logger = require("../utils/logger");

const CHANNEL = "sync-board:events";

const memory = new EventEmitter();
memory.setMaxListeners(0);

let publisher = null;
let subscriber = null;
let ioRef = null;
let attached = false;

function useRedis() {
  return Boolean(config.REDIS_URL);
}

function clients() {
  const Redis = require("ioredis");

  if (!publisher) {
    publisher = new Redis(config.REDIS_URL);
    publisher.on("error", (error) => {
      logger.error(`redis publisher error: ${error.message}`);
    });
  }

  if (!subscriber) {
    subscriber = new Redis(config.REDIS_URL);
    subscriber.on("error", (error) => {
      logger.error(`redis subscriber error: ${error.message}`);
    });
  }

  return { publisher, subscriber };
}

function emitToLocalSockets(event) {
  if (!ioRef) return;

  const { room, event: name, payload } = event;

  if (name === "board_revoke") {
    ioRef.in(room).socketsLeave(`board:${payload.boardId}`);
    return;
  }

  ioRef.to(room).emit(name, payload);
}

function handleMessage(raw) {
  try {
    emitToLocalSockets(JSON.parse(raw));
  } catch (error) {
    logger.error(`bad realtime event: ${error.message}`);
  }
}

function attachRealtimeBus(io) {
  ioRef = io;

  if (config.NODE_ENV === "production" && !config.REDIS_URL) {
    throw new Error("REDIS_URL is required in production");
  }

  if (attached) return;
  attached = true;

  if (!useRedis()) {
    memory.on(CHANNEL, handleMessage);
    logger.info("realtime bus: in-memory");
    return;
  }

  const { publisher, subscriber } = clients();

  subscriber.on("message", (_channel, raw) => handleMessage(raw));

  subscriber.subscribe(CHANNEL).catch((error) => {
    logger.error(`redis subscribe failed: ${error.message}`);
  });

  publisher.ping().catch(() => {});

  logger.info("realtime bus: redis pub/sub");
}

async function publish(event) {
  const raw = JSON.stringify(event);

  if (config.NODE_ENV === "production" && !config.REDIS_URL) {
    throw new Error("REDIS_URL is required in production");
  }

  if (!useRedis()) {
    memory.emit(CHANNEL, raw);
    return;
  }

  await clients().publisher.publish(CHANNEL, raw);
}

function redisHealthy() {
  if (!useRedis()) return true;
  return publisher?.status === "ready" && subscriber?.status === "ready";
}

module.exports = {
  CHANNEL,
  attachRealtimeBus,
  publish,
  redisHealthy,
};
