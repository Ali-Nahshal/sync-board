const jwt = require("jsonwebtoken");
const User = require("../models/user");
const config = require("../utils/config");

async function requireAuth(req, res, next) {
  const token = req.cookies?.sb_session;
  if (!token) return res.status(401).json({ error: "unauthorized" });
  try {
    const { sub } = jwt.verify(token, config.JWT_SECRET);
    const user = await User.findById(sub);
    if (!user) return res.status(401).json({ error: "unauthorized" });
    req.user = user;
    next();
  } catch {
    res.status(401).json({ error: "unauthorized" });
  }
}

module.exports = { requireAuth };
