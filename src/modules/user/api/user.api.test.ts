import { afterEach, describe, expect, it, vi } from "vitest";
import { axiosClient } from "@shared/services/axiosClient";
import { userApi } from "./user.api";

describe("userApi notifications (UC-02.1)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("requests GET /notifications/me with includeUnreadCount=true and AbortSignal", async () => {
    const payload = { items: [], unreadCount: 0 };
    const getSpy = vi.spyOn(axiosClient, "get").mockResolvedValue({ data: payload });
    const controller = new AbortController();

    await expect(userApi.listNotifications(controller.signal)).resolves.toEqual(payload);
    expect(getSpy).toHaveBeenCalledWith("/notifications/me", {
      params: { includeUnreadCount: true },
      signal: controller.signal,
    });
  });
});
