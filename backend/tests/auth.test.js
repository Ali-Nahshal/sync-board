const { api, withIp, register, login } = require("./helpers");

describe("auth", () => {
  test("registers a user, sets cookie, returns safe user", async () => {
    const { res, payload } = await register({
      email: "a@test.com",
      name: "Alice",
    });

    expect(res.status).toBe(201);
    expect(res.body.email).toBe("a@test.com");
    expect(res.body.name).toBe("Alice");
    expect(res.body.id).toBeDefined();
    expect(res.body.passwordHash).toBeUndefined();
    expect(res.headers["set-cookie"]?.join(";")).toMatch(/sb_session=/);
    expect(payload.password).toBe("password123");
  });

  test("rejects duplicate email", async () => {
    await register({ email: "dup@test.com" });
    const { res } = await register({ email: "dup@test.com" });

    expect(res.status).toBe(409);
    expect(res.body.error).toMatch(/already registered/i);
  });

  test("rejects wrong password", async () => {
    await register({ email: "b@test.com", password: "password123" });

    const { res } = await login({
      email: "b@test.com",
      password: "wrong-password",
    });

    expect(res.status).toBe(401);
    expect(res.body.error).toMatch(/invalid credentials/i);
  });

  test("GET /me returns 401 without cookie", async () => {
    const res = await withIp(api().get("/api/auth/me"));

    expect(res.status).toBe(401);
  });

  test("GET /me returns the logged-in user", async () => {
    const { agent } = await register({ email: "me@test.com", name: "Me" });

    const res = await withIp(agent.get("/api/auth/me"));

    expect(res.status).toBe(200);
    expect(res.body.email).toBe("me@test.com");
    expect(res.body.name).toBe("Me");
  });

  test("logout clears the session", async () => {
    const { agent } = await register({ email: "out@test.com" });

    const logoutRes = await withIp(agent.post("/api/auth/logout"));
    expect(logoutRes.status).toBe(204);

    const meRes = await withIp(agent.get("/api/auth/me"));
    expect(meRes.status).toBe(401);
  });
});
