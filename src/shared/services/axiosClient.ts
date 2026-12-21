import type { AuthResponse } from "@/modules/auth/types";
import axios, { AxiosError, type InternalAxiosRequestConfig } from "axios";
import * as authStorage from "@/shared/services/auth.storage";
import { AUTH_ENDPOINT } from "@/modules/auth/api/auth.endpoints";
import { isMockModeEnabled, portalMockAdapter } from "./mock";

const baseURL = import.meta.env.VITE_API_BASE_URL || "";
const AUTH_ENDPOINTS = Object.values(AUTH_ENDPOINT);

type RetryableRequestConfig = InternalAxiosRequestConfig & {
  _retry?: boolean;
};

type PendingRequest = {
  resolve: (accessToken: string) => void;
  reject: (error: unknown) => void;
};

export const axiosClient = axios.create({
  baseURL,
  timeout: 30000,
  headers: {
    "ngrok-skip-browser-warning": "true",
    "Content-Type": "application/json",
  },
  ...(isMockModeEnabled() ? { adapter: portalMockAdapter } : {}),
});

let isRefreshing = false;
let pendingRequests: PendingRequest[] = [];

export const AUTH_SESSION_EXPIRED_EVENT = "auth:session-expired";
export const AUTH_TOKEN_REFRESHED_EVENT = "auth:token-refreshed";

const handleSessionExpired = () => {
  authStorage.clearAuthToken();
  if (typeof window !== "undefined") {
    window.dispatchEvent(new CustomEvent(AUTH_SESSION_EXPIRED_EVENT));
  }
};

const setAuthorizationHeader = (
  config: InternalAxiosRequestConfig,
  accessToken: string,
) => {
  config.headers.set("Authorization", `Bearer ${accessToken}`);
};

const flushPendingRequests = (error: unknown, accessToken?: string) => {
  pendingRequests.forEach(({ resolve, reject }) => {
    if (error) {
      reject(error);
      return;
    }

    if (accessToken) {
      resolve(accessToken);
    }
  });

  pendingRequests = [];
};

const refreshAccessToken = async (refreshToken: string) => {
  const { data } = await axios.post<AuthResponse>(
    `${baseURL}${AUTH_ENDPOINT.refreshToken}`,
    { refreshToken },
    {
      headers: {
        "Content-Type": "application/json",
      },
      timeout: 10000,
    },
  );

  if (!data.accessToken) {
    throw new Error("Refresh token response is missing accessToken.");
  }

  authStorage.persistAuthToken({
    accessToken: data.accessToken,
    refreshToken: data.refreshToken || refreshToken,
  });

  if (typeof window !== "undefined") {
    window.dispatchEvent(
      new CustomEvent(AUTH_TOKEN_REFRESHED_EVENT, {
        detail: { accessToken: data.accessToken },
      }),
    );
  }

  return data.accessToken;
};

axiosClient.interceptors.request.use(
  (config) => {
    const accessToken = authStorage.getAccessToken();

    if (accessToken) {
      setAuthorizationHeader(config, accessToken);
    }

    return config;
  },
  (error) => Promise.reject(error),
);

axiosClient.interceptors.response.use(
  (response) => response,
  async (error: AxiosError) => {
    const originalRequest = error.config as RetryableRequestConfig | undefined;

    if (
      error.response?.status !== 401 ||
      !originalRequest ||
      originalRequest._retry
    ) {
      return Promise.reject(error);
    }

    if (
      AUTH_ENDPOINTS.some((endpoint) => originalRequest.url?.includes(endpoint))
    ) {
      return Promise.reject(error);
    }

    const accessToken = authStorage.getAccessToken();

    if (!accessToken) {
      return Promise.reject(error);
    }

    const refreshToken = authStorage.getRefreshToken();

    if (!refreshToken) {
      handleSessionExpired();
      return Promise.reject(error);
    }

    originalRequest._retry = true;

    if (isRefreshing) {
      return new Promise((resolve, reject) => {
        pendingRequests.push({
          resolve: (accessToken) => {
            setAuthorizationHeader(originalRequest, accessToken);
            resolve(axiosClient(originalRequest));
          },
          reject,
        });
      });
    }

    isRefreshing = true;

    try {
      const newAccessToken = await refreshAccessToken(refreshToken);
      flushPendingRequests(null, newAccessToken);
      setAuthorizationHeader(originalRequest, newAccessToken);
      return axiosClient(originalRequest);
    } catch (refreshError) {
      flushPendingRequests(refreshError);
      handleSessionExpired();
      return Promise.reject(refreshError);
    } finally {
      isRefreshing = false;
    }
  },
);
