import { describe, expect, it, vi, beforeEach } from "vitest";
import { axiosClient } from "./axiosClient";
import {
  BOOKING_STATUS,
  PAYMENT_STATUS_CODE,
  cancelBookingTransaction,
  fetchBookingHistory,
  findBookingByExactCode,
} from "./bookingHistory";

describe("bookingHistory shared service", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("forwards status 0 (CREATED) and preserves paymentStatus 0 vs null and null holdExpiresAt", async () => {
    const getSpy = vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        data: [
          {
            id: 1,
            bookingCode: "BK-001",
            roomNumber: 1,
            status: BOOKING_STATUS.CREATED,
            totalAmount: 1000000,
            createdAt: "2026-12-21T01:00:00.000Z",
            holdExpiresAt: null,
            paymentStatus: PAYMENT_STATUS_CODE.UNPAID,
            depositAmount: 150000,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
          },
          {
            id: 2,
            bookingCode: "BK-002",
            roomNumber: 1,
            status: BOOKING_STATUS.CREATED,
            totalAmount: 1000000,
            createdAt: "2026-12-21T01:05:00.000Z",
            holdExpiresAt: "2026-12-21T01:15:00.000Z",
            paymentStatus: null,
            depositAmount: null,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
          },
        ],
        meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
        summary: {
          allCount: 2,
          pendingCount: 2,
          confirmedCount: 0,
          completedCount: 0,
          cancelledCount: 0,
        },
      },
    });

    const result = await fetchBookingHistory({ status: 0, page: 1, limit: 10 });

    expect(getSpy).toHaveBeenCalledWith("/booking/me", {
      params: { status: 0, page: 1, limit: 10 },
      signal: undefined,
    });
    expect(result.data[0].paymentStatus).toBe(0);
    expect(result.data[0].holdExpiresAt).toBeNull();
    expect(result.data[1].paymentStatus).toBeNull();
  });

  it("matches bookingCode exactly and ignores substring matches", async () => {
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: {
        data: [
          {
            id: 10,
            bookingCode: "BK-1234",
            roomNumber: 1,
            status: 1,
            totalAmount: 500000,
            createdAt: "2026-12-21T01:00:00.000Z",
            holdExpiresAt: null,
            paymentStatus: 0,
            depositAmount: 75000,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
          },
          {
            id: 11,
            bookingCode: "BK-123",
            roomNumber: 1,
            status: 1,
            totalAmount: 500000,
            createdAt: "2026-12-21T01:00:00.000Z",
            holdExpiresAt: null,
            paymentStatus: 0,
            depositAmount: 75000,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
          },
        ],
        meta: { page: 1, limit: 20, total: 2, totalPages: 1 },
      },
    });

    const found = await findBookingByExactCode("BK-123");
    expect(found?.id).toBe(11);
  });

  it("omits blank bank fields when cancelling and returns server cancellation result", async () => {
    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: {
        bookingCode: "BK-123",
        bookingStatus: BOOKING_STATUS.CANCELLED,
        paymentStatus: PAYMENT_STATUS_CODE.CANCELLED,
        refundAmount: 0,
        cancellationFee: 0,
        refundPercentage: 0,
        refundRequestId: null,
        message: "Cancelled",
      },
    });

    const res = await cancelBookingTransaction({
      bookingCode: "BK-123",
      reason: "  Đổi kế hoạch  ",
      bankName: "   ",
      accountNumber: "",
      accountHolder: undefined,
    });

    expect(postSpy).toHaveBeenCalledWith("/transactions/cancel-booking", {
      bookingCode: "BK-123",
      reason: "Đổi kế hoạch",
    });
    expect(res.refundRequestId).toBeNull();
    expect(res.refundPercentage).toBe(0);
  });
});
