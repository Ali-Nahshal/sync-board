const logger = require("./logger");

// Logs method, path, status and duration only — never bodies, cookies or headers.
const requestLogger = (req, res, next) => {
  const start = Date.now();

  res.on("finish", () => {
    logger.info(
      `${req.method} ${req.path} ${res.statusCode} ${Date.now() - start}ms`,
    );
  });

  next();
};

const unknownEndpoint = (req, res) => {
  res.status(404).json({ error: "unknown endpoint" });
};

// Always answers with JSON. Never leaks a stack trace to the client.
const errorHandler = (error, request, response, next) => {
  if (response.headersSent) return next(error);

  if (error.name === "CastError") {
    return response.status(400).json({ error: "malformatted id" });
  }

  if (error.name === "ValidationError") {
    return response.status(400).json({ error: error.message });
  }

  if (error.code === 11000) {
    return response.status(409).json({ error: "duplicate key" });
  }

  if (error.name === "JsonWebTokenError") {
    return response.status(401).json({ error: "token invalid" });
  }

  if (error.name === "TokenExpiredError") {
    return response.status(401).json({ error: "token expired" });
  }

  logger.error(`${request.method} ${request.path} -> 500 ${error.message}`);
  logger.error(error.stack);

  return response.status(500).json({ error: "internal server error" });
};

module.exports = {
  requestLogger,
  unknownEndpoint,
  errorHandler,
};
