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

describe("userApi bookings & cancellation (UC-04.3–UC-04.5)", () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it("forwards status 0 and search params to GET /booking/me", async () => {
    const response = {
      data: [],
      meta: { page: 1, limit: 6, total: 0, totalPages: 0 },
      summary: { allCount: 1, pendingCount: 1, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
    };
    const getSpy = vi.spyOn(axiosClient, "get").mockResolvedValue({ data: response });

    const res = await userApi.getUserBookings({ page: 1, limit: 6, status: 0, search: "BK-0" });
    expect(getSpy).toHaveBeenCalledWith("/booking/me", {
      params: { page: 1, limit: 6, status: 0, search: "BK-0" },
      signal: undefined,
    });
    expect(res.summary.pendingCount).toBe(1);
  });

  it("returns CancelBookingResult from POST /transactions/cancel-booking without blank bank fields", async () => {
    const mockResult = {
      bookingCode: "BK-CAN",
      bookingStatus: 3,
      paymentStatus: 3,
      refundAmount: 0,
      cancellationFee: 0,
      refundPercentage: 0,
      refundRequestId: null,
      message: "Đã hủy đơn chưa thanh toán",
    };
    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValue({ data: mockResult });

    const res = await userApi.cancelBooking("BK-CAN", { reason: "Đổi lịch" });
    expect(postSpy).toHaveBeenCalledWith("/transactions/cancel-booking", {
      bookingCode: "BK-CAN",
      reason: "Đổi lịch",
    });
    expect(res).toEqual(mockResult);
  });
});
