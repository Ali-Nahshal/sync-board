const path = require("path");
const fs = require("fs");
const express = require("express");
require("express-async-errors");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const cookieParser = require("cookie-parser");
const mongoose = require("mongoose");
const { rateLimit } = require("express-rate-limit");
const config = require("./utils/config");
const { connectDB } = require("./db");
const { redisHealthy } = require("./realtime/bus");
const middleware = require("./utils/middleware");

const app = express();
app.set("trust proxy", 1);
app.disable("x-powered-by");

const allowedOrigins = config.allowedOrigins;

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
app.use(async (req, _res, next) => {
  if (req.path === "/health" || req.path.startsWith("/api")) {
    await connectDB();
  }
  next();
});

app.get("/health", (_req, res) => {
  const db = mongoose.connection.readyState === 1;
  const redis = redisHealthy();

  res.status(db && redis ? 200 : 503).json({
    ok: db && redis,
    db,
    redis,
  });
});

// --- Rate limits (API only; /health and static assets are not counted) ---
app.use(
  "/api",
  rateLimit({
    windowMs: 15 * 60 * 1000,
    limit: 300,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (req, res) =>
      res.status(429).json({ error: "too many requests, slow down" }),
  }),
);

const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
  handler: (req, res) =>
    res
      .status(429)
      .json({ error: "too many attempts, try again in a few minutes" }),
});

// Only credential endpoints are throttled — /auth/me runs on every page load
app.use(["/api/auth/login", "/api/auth/register"], authLimiter);

// --- CSRF defence: reject state-changing requests from other origins ---
app.use((req, res, next) => {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return next();

  const origin = req.get("origin");
  if (origin && !allowedOrigins.includes(origin)) {
    return res.status(403).json({ error: "bad origin" });
  }
  next();
});

app.use("/api/auth", require("./controllers/auth"));
app.use("/api/boards", require("./controllers/boards"));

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
