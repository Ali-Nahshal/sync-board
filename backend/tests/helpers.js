const request = require("supertest");
const app = require("../app");

let ipCounter = 1;
const nextIp = () => `203.0.113.${(ipCounter++ % 200) + 1}`;

const api = () => request(app);

const withIp = (req, ip = nextIp()) => req.set("X-Forwarded-For", ip);

const register = async (overrides = {}) => {
  const payload = {
    name: "Test User",
    email: `user-${Date.now()}-${Math.random().toString(16).slice(2)}@test.com`,
    password: "password123",
    ...overrides,
  };

  const agent = request.agent(app);
  const res = await withIp(agent.post("/api/auth/register")).send(payload);
  return { agent, res, payload };
};

const login = async ({ email, password }) => {
  const agent = request.agent(app);
  const res = await withIp(agent.post("/api/auth/login")).send({
    email,
    password,
  });
  return { agent, res };
};

module.exports = { api, withIp, nextIp, register, login, app };
