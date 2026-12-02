import axios from "axios";

export const API_URL = (import.meta.env.VITE_API_URL || "https://accountant-application-4-ucz4.onrender.com/api").replace(/\/$/, "");
const KEY = "bw_admin_token";

export const getToken = () => { try { return localStorage.getItem(KEY) || ""; } catch { return ""; } };
export const setToken = (t) => { try { if (t) localStorage.setItem(KEY, t); else localStorage.removeItem(KEY); } catch { /* private mode */ } };

const api = axios.create({ baseURL: `${API_URL}/admin`, timeout: 30000 });

api.interceptors.request.use((cfg) => {
  const t = getToken();
  if (t) cfg.headers.Authorization = `Bearer ${t}`;
  return cfg;
});

// an expired or invalid admin session sends the person back to the sign-in screen
api.interceptors.response.use((r) => r, (err) => {
  if (err.response?.status === 401 && err.response?.data?.code === "ADMIN_AUTH") {
    setToken("");
    window.dispatchEvent(new Event("bw-admin-signed-out"));
  }
  return Promise.reject(err);
});

export const errorText = (err, fallback = "Something went wrong. Please try again.") =>
  err?.response?.data?.message || (err?.code === "ERR_NETWORK" ? "Can't reach the server. Check your connection." : fallback);

export default api;
