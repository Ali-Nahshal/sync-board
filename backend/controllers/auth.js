const router = require("express").Router();
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/user");
const config = require("../utils/config");
const { requireAuth } = require("../middleware/auth");
const { validate } = require("../middleware/validate");
const schemas = require("../schemas");

const cookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: config.NODE_ENV === "production",
  path: "/",
  maxAge: 7 * 24 * 60 * 60 * 1000,
};

const sign = (user) =>
  jwt.sign({ sub: user.id }, config.JWT_SECRET, { expiresIn: "7d" });

router.post("/register", validate(schemas.register), async (req, res) => {
  const { email, password, name } = req.body;
  if (!email || typeof password !== "string" || password.length < 8) {
    return res
      .status(400)
      .json({ error: "email and 8+ char password required" });
  }
  const exists = await User.exists({ email: String(email).toLowerCase() });
  if (exists)
    return res.status(409).json({ error: "email already registered" });

  const passwordHash = await bcrypt.hash(password, 12);
  const user = await User.create({ email, name, passwordHash });
  res.cookie("sb_session", sign(user), cookieOptions).status(201).json(user);
});

router.post("/login", validate(schemas.login), async (req, res) => {
  const { email, password } = req.body;
  const user = await User.findOne({ email: String(email).toLowerCase() });
  const ok = user && (await bcrypt.compare(password ?? "", user.passwordHash));
  if (!ok) return res.status(401).json({ error: "invalid credentials" });
  res.cookie("sb_session", sign(user), cookieOptions).json(user);
});

router.post("/logout", (_req, res) => {
  res
    .clearCookie("sb_session", { ...cookieOptions, maxAge: undefined })
    .status(204)
    .end();
});

router.get("/me", requireAuth, (req, res) => res.json(req.user));

module.exports = router;
