import { describe, expect, it } from "vitest";
import {
  computeRefundPreview,
  getZaloLink,
  normalizeRefundAccount,
} from "./booking.utils";

describe("computeRefundPreview (UC-04.4 US3)", () => {
  it("returns unpaid free cancel with no bank info required for CREATED/PENDING_PAYMENT", () => {
    const res = computeRefundPreview({
      status: 0,
      totalAmount: 1000000,
      depositAmount: 150000,
      paymentStatus: 0,
      startDate: "2030-05-10",
    });
    expect(res.isPaid).toBe(false);
    expect(res.requiresBankInfo).toBe(false);
    expect(res.refundAmount).toBe(0);
    expect(res.cancellationFee).toBe(0);
  });

  it("computes 100% refund at exactly 72h for NIGHTLY (14:00 GMT+7 = 07:00 UTC)", () => {
    const now = new Date("2030-05-07T07:00:00.000Z");
    const res = computeRefundPreview(
      {
        status: 2,
        bookingType: "NIGHTLY",
        startDate: "2030-05-10",
        totalAmount: 2000000,
        depositAmount: 300000,
        paymentStatus: 1,
      },
      now,
    );
    expect(res.refundPercentage).toBe(100);
    expect(res.refundAmount).toBe(300000);
    expect(res.cancellationFee).toBe(0);
    expect(res.requiresBankInfo).toBe(true);
  });

  it("computes 50% refund at exactly 24h for HOURLY", () => {
    const now = new Date("2030-05-09T10:00:00.000Z");
    const res = computeRefundPreview(
      {
        status: 2,
        bookingType: "HOURLY",
        startTime: "2030-05-10T10:00:00.000Z",
        totalAmount: 1000000,
        depositAmount: 150001,
        paymentStatus: 1,
      },
      now,
    );
    expect(res.refundPercentage).toBe(50);
    expect(res.refundAmount).toBe(75001);
    expect(res.cancellationFee).toBe(75000);
    expect(res.requiresBankInfo).toBe(true);
  });

  it("computes 0% refund under 24h and disables bank info requirement", () => {
    const now = new Date("2030-05-09T11:00:00.000Z");
    const res = computeRefundPreview(
      {
        status: 2,
        bookingType: "HOURLY",
        startTime: "2030-05-10T10:00:00.000Z",
        totalAmount: 1000000,
        depositAmount: 150000,
        paymentStatus: 1,
      },
      now,
    );
    expect(res.refundPercentage).toBe(0);
    expect(res.refundAmount).toBe(0);
    expect(res.cancellationFee).toBe(150000);
    expect(res.requiresBankInfo).toBe(false);
  });
});

describe("getZaloLink", () => {
  it("links digits and zalo.me addresses, and nothing else", () => {
    expect(getZaloLink("0901234567")).toBe("https://zalo.me/0901234567");
    expect(getZaloLink("https://zalo.me/stayhub")).toBe("https://zalo.me/stayhub");
    expect(getZaloLink("javascript:alert(1)")).toBeNull();
    expect(getZaloLink("https://zalo.me.evil.test/x")).toBeNull();
    expect(getZaloLink("StayHub hotline")).toBeNull();
  });
});

describe("normalizeRefundAccount", () => {
  it("drops spaces from the number and upper-cases the holder", () => {
    expect(
      normalizeRefundAccount({ accountNumber: " 0123 456 789 ", accountHolder: " nguyen van a " }),
    ).toEqual({ accountNumber: "0123456789", accountHolder: "NGUYEN VAN A" });
  });
});
