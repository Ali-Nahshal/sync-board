const request = require("supertest");
const app = require("../app");

describe("health", () => {
  test("GET /health returns ok when db is connected", async () => {
    const res = await request(app).get("/health");

    expect(res.status).toBe(200);
    expect(res.body).toEqual({ ok: true, db: true, redis: true });
  });
});
