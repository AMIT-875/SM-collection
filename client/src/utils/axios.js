import axios from "axios";

const normalizeBaseUrl = (url) => String(url || "").replace(/\/+$/, "");
const envApiUrl = normalizeBaseUrl(import.meta.env.VITE_API_URL);
const API_BASE = envApiUrl || "/api";
const ASSET_BASE = API_BASE.replace(/\/api$/, "") || "";
const API_TIMEOUT = Number(import.meta.env.VITE_API_TIMEOUT_MS || 15000);
const DEBUG_API = import.meta.env.DEV || import.meta.env.VITE_DEBUG_API === "true";
export const FALLBACK_IMAGE = "https://placehold.co/900x1100/F5F5F5/111111?text=SM+Collection";

const resolveAssetUrl = (path) => {
  if (!path) return FALLBACK_IMAGE;
  if (/^https?:\/\//i.test(path)) return path;
  const cleanPath = String(path).replace(/^\/+/, "");
  if (ASSET_BASE) return new URL(cleanPath, `${ASSET_BASE}/`).toString();
  return `/${cleanPath}`;
};

const api = axios.create({
  baseURL: API_BASE,
  withCredentials: true,
  timeout: API_TIMEOUT,
  headers: {
    Accept: "application/json"
  }
});

let refreshPromise = null;

api.interceptors.request.use((config) => {
  const token = localStorage.getItem("sm_token");
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  config.metadata = { startedAt: Date.now() };
  if (DEBUG_API) {
    console.debug("[api:request]", config.method?.toUpperCase(), config.baseURL, config.url, config.params || "");
  }
  return config;
});

api.interceptors.response.use(
  (response) => {
    if (DEBUG_API) {
      const startedAt = response.config.metadata?.startedAt;
      const ms = startedAt ? `${Date.now() - startedAt}ms` : "";
      console.debug("[api:response]", response.status, response.config.url, ms);
    }
    return response;
  },
  async (error) => {
    if (DEBUG_API) {
      const status = error.response?.status || "network";
      const url = error.config?.url || "unknown-url";
      console.debug("[api:error]", status, url, error.message);
    }
    const originalRequest = error.config;
    const isAuthRefresh = originalRequest?.url?.includes("/auth/refresh");
    if (error.response?.status === 401 && originalRequest && !originalRequest._retry && !isAuthRefresh) {
      originalRequest._retry = true;
      try {
        refreshPromise ||= api.post("/auth/refresh").finally(() => {
          refreshPromise = null;
        });
        const { data } = await refreshPromise;
        if (data.token) localStorage.setItem("sm_token", data.token);
        if (data.user) localStorage.setItem("sm_user", JSON.stringify(data.user));
        originalRequest.headers.Authorization = `Bearer ${data.token}`;
        return api(originalRequest);
      } catch {
        localStorage.removeItem("sm_token");
        localStorage.removeItem("sm_user");
      }
    }
    return Promise.reject(error);
  }
);

export const getApiErrorMessage = (error, fallback = "Something went wrong. Please try again.") => {
  if (error?.code === "ECONNABORTED") return "The server took too long to respond. Please try again.";
  if (error?.name === "CanceledError") return "Request cancelled";
  if (!error?.response) return "Unable to reach the server. Please check that the backend is running.";
  return error.response?.data?.message || fallback;
};

export const imageUrl = (path) => resolveAssetUrl(path);

export default api;
