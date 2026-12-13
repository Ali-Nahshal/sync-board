const path = require("path");
const fs = require("fs");
const express = require("express");
require("express-async-errors");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const config = require("./utils/config");
const middleware = require("./utils/middleware");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

const allowedOrigins = config.CLIENT_ORIGIN
  ? [config.CLIENT_ORIGIN]
  : ["http://localhost:5173", "http://localhost:3001"];

app.use(
  helmet({
    contentSecurityPolicy: {
      directives: {
        "connect-src": ["'self'", "ws:", "wss:"],
        "style-src": ["'self'", "'unsafe-inline'"],
      },
    },
  }),
);

app.use(compression());
app.use(cors({ origin: allowedOrigins, credentials: true }));
app.use(express.json({ limit: "100kb" }));
app.use(cookieParser());
app.use(middleware.requestLogger);

app.get("/health", (_req, res) => {
  res.json({ ok: true, db: mongoose.connection.readyState === 1 });
});

app.use("/api/boards", require("./controllers/boards"));
// Phase 2: app.use("/api/auth", require("./controllers/auth"));

const dist = path.join(__dirname, "dist");
app.use(express.static(dist));
app.get("*", (req, res, next) => {
  if (req.path.startsWith("/api") || !req.accepts("html")) return next();
  const index = path.join(dist, "index.html");
  if (!fs.existsSync(index)) return next();
  res.sendFile(index);
});

app.use(middleware.unknownEndpoint);
app.use(middleware.errorHandler);

module.exports = app;
