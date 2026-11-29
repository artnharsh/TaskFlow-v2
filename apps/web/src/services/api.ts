// ============================================
// API Service — Axios instance + refresh token rotation
// ============================================

import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import type { AuthTokensDTO } from "../types/models";

const TOKEN_KEY = "taskflow_token";
const REFRESH_TOKEN_KEY = "taskflow_refresh_token";
const BASE_URL = import.meta.env.VITE_API_URL || "http://localhost:8000/api/v1";

export const getToken = (): string | null => localStorage.getItem(TOKEN_KEY);
export const setToken = (t: string): void => localStorage.setItem(TOKEN_KEY, t);
export const getRefreshToken = (): string | null => localStorage.getItem(REFRESH_TOKEN_KEY);
export const setRefreshToken = (t: string): void => localStorage.setItem(REFRESH_TOKEN_KEY, t);

export const setTokens = (accessToken: string, refreshToken: string): void => {
  setToken(accessToken);
  setRefreshToken(refreshToken);
};

export const clearToken = (): void => {
  localStorage.removeItem(TOKEN_KEY);
  localStorage.removeItem(REFRESH_TOKEN_KEY);
};

const api = axios.create({
  baseURL: BASE_URL,
});

interface ApiErrorPayload {
  error?: string | { code?: string; message?: string };
  detail?: string | Array<{ msg?: string }>;
}

export function extractErrorMessage(err: unknown): string {
  if (err instanceof AxiosError) {
    const data = err.response?.data as ApiErrorPayload | undefined;
    if (data?.error) {
      if (typeof data.error === "string") return data.error;
      if (typeof data.error.message === "string") return data.error.message;
    }
    if (typeof data?.detail === "string") return data.detail;
    if (Array.isArray(data?.detail) && data.detail[0]?.msg) return data.detail[0].msg;
    return err.message || "Something went wrong";
  }
  if (err instanceof Error) return err.message;
  return "Something went wrong";
}

let refreshPromise: Promise<string | null> | null = null;

async function refreshAccessToken(): Promise<string | null> {
  const refreshToken = getRefreshToken();
  if (!refreshToken) return null;

  if (!refreshPromise) {
    refreshPromise = axios
      .post<AuthTokensDTO>(`${BASE_URL}/auth/refresh`, {
        refresh_token: refreshToken,
      })
      .then((res) => {
        setTokens(res.data.access_token, res.data.refresh_token);
        return res.data.access_token;
      })
      .catch(() => {
        clearToken();
        return null;
      })
      .finally(() => {
        refreshPromise = null;
      });
  }

  return refreshPromise;
}

api.interceptors.request.use((config) => {
  const token = getToken();
  if (token) {
    config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

interface RetryableConfig extends InternalAxiosRequestConfig {
  _retry?: boolean;
}

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as RetryableConfig | undefined;
    const url = original?.url || "";
    const isAuthEndpoint =
      url.includes("/auth/login") ||
      url.includes("/auth/register") ||
      url.includes("/auth/refresh");

    if (
      error.response?.status === 401 &&
      original &&
      !original._retry &&
      !isAuthEndpoint &&
      getRefreshToken()
    ) {
      original._retry = true;
      const newToken = await refreshAccessToken();
      if (newToken) {
        original.headers.Authorization = `Bearer ${newToken}`;
        return api(original);
      }
      if (!location.pathname.startsWith("/login") && !location.pathname.startsWith("/register")) {
        location.assign("/login");
      }
    }

    return Promise.reject(new Error(extractErrorMessage(error)));
  },
);

export default api;
