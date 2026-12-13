const validate = (schema) => (req, res, next) => {
  const parsed = schema.safeParse(req.body);

  if (!parsed.success) {
    return res.status(400).json({
      error: "invalid request",
      details: parsed.error.flatten(),
    });
  }

  req.body = parsed.data;
  next();
};

module.exports = { validate };
