import axios from "axios";

const api = axios.create({ baseURL: "/api", withCredentials: true });

api.interceptors.response.use(
  (response) => response,
  (error) => {
    const { pathname } = window.location;
    const onAuthPage =
      pathname.startsWith("/login") || pathname.startsWith("/register");

    if (error.response?.status === 401 && !onAuthPage) {
      window.location.assign("/login");
    }

    return Promise.reject(error);
  },
);

export default api;
