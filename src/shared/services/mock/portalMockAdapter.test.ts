import { describe, it, expect, beforeEach } from "vitest";
import type { InternalAxiosRequestConfig } from "axios";
import { portalMockAdapter, resetPortalMockData } from "./portalMockAdapter";

const callMock = async (method: string, url: string, data?: unknown, params?: Record<string, unknown>) => {
  return portalMockAdapter({
    method,
    url,
    data,
    params,
    headers: {},
  } as InternalAxiosRequestConfig);
};

describe("portalMockAdapter", () => {
  beforeEach(() => {
    localStorage.clear();
    resetPortalMockData();
  });

  it("returns filtered locations and toggles favourite", async () => {
    const res = await callMock("get", "/locations", undefined, { keyword: "Hà Nội" });
    expect(res.status).toBe(200);
    expect(res.data.data.length).toBeGreaterThan(0);

    const favRes = await callMock("post", "/locations/2/toggle-favourite");
    expect(favRes.data.isFavourite).toBe(true);
  });

  it("creates a booking, returns VietQR checkout, and reports a review", async () => {
    const bookingRes = await callMock("post", "/booking", {
      locationId: 1,
      bookingType: "HOURLY",
      quantity: 1,
      guestCount: 2,
    });
    expect(bookingRes.status).toBe(201);
    expect(bookingRes.data.bookingCode).toMatch(/^SHB-/);

    const checkoutRes = await callMock("post", "/transactions/checkout", {
      bookingCode: bookingRes.data.bookingCode,
    });
    expect(checkoutRes.status).toBe(200);
    expect(checkoutRes.data.qrCode).toContain("STAYHUB");

    const reportRes = await callMock("post", "/location-reviews/1/report", {
      reason: "SPAM",
      note: "test",
    });
    expect(reportRes.status).toBe(201);
  });
});
