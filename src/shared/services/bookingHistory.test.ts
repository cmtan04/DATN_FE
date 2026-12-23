import { describe, expect, it, vi, beforeEach } from "vitest";
import { axiosClient } from "./axiosClient";
import {
  BOOKING_STATUS,
  PAYMENT_STATUS_CODE,
  cancelBookingTransaction,
  claimArrival,
  fetchBanks,
  fetchBookingHistory,
  findBookingByExactCode,
  paymentOutcome,
  updateRefundAccount,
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

  it("sends the chosen bank code when cancelling", async () => {
    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValueOnce({ data: {} });

    await cancelBookingTransaction({
      bookingCode: "BK-123",
      bankBin: "970436",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    });

    expect(postSpy).toHaveBeenCalledWith("/transactions/cancel-booking", {
      bookingCode: "BK-123",
      bankBin: "970436",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    });
  });

  it("sends the arrival claim to the booking", async () => {
    const postSpy = vi.spyOn(axiosClient, "post").mockResolvedValueOnce({
      data: { bookingCode: "BK-123", status: 6, noShowState: "DISPUTED" },
    });

    const result = await claimArrival({ bookingCode: "BK-123", note: "Tôi đã đến" });

    expect(postSpy).toHaveBeenCalledWith("/booking/BK-123/arrival-claim", {
      note: "Tôi đã đến",
    });
    expect(result.noShowState).toBe("DISPUTED");
  });

  it("loads the bank list and updates the refund account", async () => {
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: [{ bin: "970436", name: "Vietcombank" }],
    });
    const putSpy = vi.spyOn(axiosClient, "put").mockResolvedValueOnce({
      data: { bookingCode: "BK-123", refundStatus: "PENDING" },
    });
    const payload = {
      bookingCode: "BK-123",
      bankBin: "970436",
      accountNumber: "0123456789",
      accountHolder: "NGUYEN VAN A",
    };

    const getSpy = vi.mocked(axiosClient.get);
    expect(await fetchBanks()).toEqual([{ bin: "970436", name: "Vietcombank" }]);
    // A hanging list must give way to typing before the refund rate drops.
    expect(getSpy).toHaveBeenCalledWith("/banks", { timeout: 5000 });
    expect((await updateRefundAccount(payload)).refundStatus).toBe("PENDING");
    expect(putSpy).toHaveBeenCalledWith("/transactions/refund-account", payload);
  });
});

describe("paymentOutcome", () => {
  const { CREATED, PENDING_PAYMENT, CONFIRMED, CANCELLED, COMPLETED, CHECKED_IN, NO_SHOW } =
    BOOKING_STATUS;
  const { UNPAID, PAID, FAILED, EXPIRED, REFUND_PENDING, REFUNDED } = PAYMENT_STATUS_CODE;

  it.each([
    ["the deposit is kept after a late cancellation", CANCELLED, PAID, "cancelled"],
    ["a refund is on its way", CANCELLED, REFUND_PENDING, "cancelled"],
    ["a refund was sent", CANCELLED, REFUNDED, "cancelled"],
    ["cancelled before paying", CANCELLED, PAYMENT_STATUS_CODE.CANCELLED, "cancelled"],
    ["cancelled without a payment", CANCELLED, null, "cancelled"],
    ["the payment failed, which closes the booking", CANCELLED, FAILED, "failed"],
    ["the hold ran out, which closes the booking", CANCELLED, EXPIRED, "expired"],
    ["confirmed", CONFIRMED, PAID, "paid"],
    ["paid through an earlier attempt", CONFIRMED, PAYMENT_STATUS_CODE.CANCELLED, "paid"],
    ["the guest is there", CHECKED_IN, PAID, "paid"],
    ["the stay is over", COMPLETED, PAID, "paid"],
    ["the guest did not come", NO_SHOW, PAID, "paid"],
    ["paid a moment ago", PENDING_PAYMENT, PAID, "paid"],
    ["waiting for the money", PENDING_PAYMENT, UNPAID, null],
    ["only the last payment link was given up", PENDING_PAYMENT, PAYMENT_STATUS_CODE.CANCELLED, null],
    ["no payment yet", CREATED, null, null],
  ])("%s", (_, status, paymentStatus, expected) => {
    expect(paymentOutcome({ status, paymentStatus })).toBe(expected);
  });
});
