const path = require("path");
const mongoose = require("mongoose");

// Load .env first so we can derive a test DB URI. dotenv won't override values
// we set after this.
require("dotenv").config({ path: path.join(__dirname, "..", ".env") });

process.env.NODE_ENV = "test";
process.env.JWT_SECRET =
  process.env.JWT_SECRET || "test-secret-test-secret-test-secret-123";
process.env.CLIENT_ORIGIN = "http://localhost:5173";

const baseUri = process.env.TEST_MONGODB_URI || process.env.MONGODB_URI;
if (!baseUri) {
  throw new Error("Set TEST_MONGODB_URI or MONGODB_URI for backend tests");
}

const testUri = /syncboard_test/i.test(baseUri)
  ? baseUri
  : baseUri.replace(/\/([^/?]+)(\?|$)/, "/syncboard_test$2");

if (!/test/i.test(testUri)) {
  throw new Error(`Refusing to run tests against non-test DB: ${testUri}`);
}

// Force the app/config to use the test DB (config loads dotenv too, but dotenv
// does not override existing env vars).
process.env.MONGODB_URI = testUri;

beforeAll(async () => {
  await mongoose.connect(process.env.MONGODB_URI, {
    serverSelectionTimeoutMS: 10000,
  });
}, 30000);

afterEach(async () => {
  if (mongoose.connection.readyState !== 1) return;
  const { collections } = mongoose.connection;
  await Promise.all(Object.values(collections).map((c) => c.deleteMany({})));
});

afterAll(async () => {
  if (mongoose.connection.readyState === 0) return;
  if (/test/i.test(process.env.MONGODB_URI)) {
    try {
      await mongoose.connection.dropDatabase();
    } catch (err) {
      // Atlas users often lack dropDatabase permission; collections were already
      // cleared in afterEach, so fall back to best-effort cleanup.
      if (err?.codeName !== "AtlasError" && err?.code !== 8000) throw err;
      const { collections } = mongoose.connection;
      await Promise.all(
        Object.values(collections).map((c) => c.deleteMany({})),
      );
    }
  }
  await mongoose.disconnect();
}, 30000);
