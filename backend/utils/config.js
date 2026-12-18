require("dotenv").config();
const { z } = require("zod");

const schema = z.object({
  NODE_ENV: z
    .enum(["development", "test", "production"])
    .default("development"),
  PORT: z.coerce.number().default(3001),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(32),
  CLIENT_ORIGIN: z.string().url().optional(),
  REDIS_URL: z.string().url().optional(),
});

const parsed = schema.safeParse(process.env);

if (!parsed.success) {
  console.error("Invalid env:", parsed.error.flatten().fieldErrors);
  throw new Error("Invalid environment configuration");
}

const data = parsed.data;

const vercelOrigin = process.env.VERCEL_URL
  ? `https://${process.env.VERCEL_URL}`
  : null;

const localOrigin =
  data.NODE_ENV === "production" ? null : "http://localhost:5173";

const localApiOrigin =
  data.NODE_ENV === "production" ? null : "http://localhost:3001";

const allowedOrigins = [
  data.CLIENT_ORIGIN,
  vercelOrigin,
  localOrigin,
  localApiOrigin,
].filter(Boolean);

module.exports = {
  ...data,
  allowedOrigins,
};
