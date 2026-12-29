import { describe, it, expect, vi, beforeEach, afterEach } from "vitest";
import axios from "axios";
import {
  AUTH_SESSION_EXPIRED_EVENT,
  AUTH_TOKEN_REFRESHED_EVENT,
  axiosClient,
} from "./axiosClient";
import * as authStorage from "./auth.storage";

describe("axiosClient 401 refresh & event handling", () => {
  const originalAdapter = axiosClient.defaults.adapter;

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  afterEach(() => {
    axiosClient.defaults.adapter = originalAdapter;
    localStorage.clear();
  });

  it("refreshes token once for concurrent 401 requests and emits AUTH_TOKEN_REFRESHED_EVENT", async () => {
    authStorage.persistAuthToken({
      accessToken: "expired-access",
      refreshToken: "valid-refresh",
    });

    const refreshedEvents: string[] = [];
    const onRefreshed = (e: Event) => {
      const custom = e as CustomEvent<{ accessToken: string }>;
      refreshedEvents.push(custom.detail.accessToken);
    };
    window.addEventListener(AUTH_TOKEN_REFRESHED_EVENT, onRefreshed);

    const postSpy = vi.spyOn(axios, "post").mockResolvedValueOnce({
      data: { message: "ok", accessToken: "new-access" },
    });

    let attempts = 0;
    axiosClient.defaults.adapter = async (config) => {
      attempts += 1;
      const authHeader = config.headers?.Authorization as string | undefined;
      if (authHeader === "Bearer new-access") {
        return {
          data: { ok: true, url: config.url },
          status: 200,
          statusText: "OK",
          headers: {},
          config,
        };
      }

      throw new axios.AxiosError(
        "Unauthorized",
        "ERR_BAD_REQUEST",
        config,
        undefined,
        {
          data: { message: "Token expired" },
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config,
        },
      );
    };

    const [res1, res2] = await Promise.all([
      axiosClient.get("/users/me"),
      axiosClient.get("/notifications/me"),
    ]);

    window.removeEventListener(AUTH_TOKEN_REFRESHED_EVENT, onRefreshed);

    expect(res1.status).toBe(200);
    expect(res2.status).toBe(200);
    expect(attempts).toBe(4);
    expect(postSpy).toHaveBeenCalledTimes(1);
    expect(authStorage.getAccessToken()).toBe("new-access");
    expect(refreshedEvents).toEqual(["new-access"]);
  });

  it("does not trigger refresh recursion on /auth/verify-email or /auth/owner-register", async () => {
    authStorage.persistAuthToken({
      accessToken: "some-access",
      refreshToken: "some-refresh",
    });

    const postSpy = vi.spyOn(axios, "post");

    axiosClient.defaults.adapter = async (config) => {
      throw new axios.AxiosError(
        "Unauthorized",
        "ERR_BAD_REQUEST",
        config,
        undefined,
        {
          data: { message: "Invalid OTP" },
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config,
        },
      );
    };

    await expect(
      axiosClient.post("/auth/verify-email", { email: "a@b.com", otp: "123456" }),
    ).rejects.toBeTruthy();

    await expect(
      axiosClient.post("/auth/owner-register", { email: "a@b.com" }),
    ).rejects.toBeTruthy();

    expect(postSpy).not.toHaveBeenCalled();
  });

  it("clears tokens and emits AUTH_SESSION_EXPIRED_EVENT when refresh fails", async () => {
    authStorage.persistAuthToken({
      accessToken: "expired-access",
      refreshToken: "bad-refresh",
    });

    let expiredFired = 0;
    const onExpired = () => {
      expiredFired += 1;
    };
    window.addEventListener(AUTH_SESSION_EXPIRED_EVENT, onExpired);

    vi.spyOn(axios, "post").mockRejectedValueOnce(new Error("Invalid refresh"));

    axiosClient.defaults.adapter = async (config) => {
      throw new axios.AxiosError(
        "Unauthorized",
        "ERR_BAD_REQUEST",
        config,
        undefined,
        {
          data: { message: "Token expired" },
          status: 401,
          statusText: "Unauthorized",
          headers: {},
          config,
        },
      );
    };

    await expect(axiosClient.get("/users/me")).rejects.toBeTruthy();

    window.removeEventListener(AUTH_SESSION_EXPIRED_EVENT, onExpired);

    expect(expiredFired).toBe(1);
    expect(authStorage.getAccessToken()).toBeNull();
    expect(authStorage.getRefreshToken()).toBeNull();
  });

  it("leaves the saved session alone when an unlock request is refused", async () => {
    authStorage.persistAuthToken({ accessToken: "a", refreshToken: "r" });
    const refresh = vi.spyOn(axios, "post");
    axiosClient.defaults.adapter = async (config) => {
      throw new axios.AxiosError("401", "ERR", config, undefined, {
        status: 401, statusText: "", data: {}, headers: {}, config,
      });
    };
    await expect(axiosClient.post("/auth/unlock-requests", {})).rejects.toMatchObject({
      response: { status: 401 },
    });
    expect(refresh).not.toHaveBeenCalled();
    expect(authStorage.getAccessToken()).toBe("a");
  });
});
