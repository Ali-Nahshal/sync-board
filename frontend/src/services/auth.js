import api from "./api";

const login = async (credentials) => {
  const response = await api.post("/auth/login", credentials);
  return response.data;
};

const register = async (payload) => {
  const response = await api.post("/auth/register", payload);
  return response.data;
};

const logout = async () => {
  await api.post("/auth/logout");
};

const me = async () => {
  const response = await api.get("/auth/me");
  return response.data;
};

export default { login, register, logout, me };
