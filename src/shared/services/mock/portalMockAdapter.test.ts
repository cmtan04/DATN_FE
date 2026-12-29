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

  it("marks every notification as read", async () => {
    const { unreadCount } = (await callMock("get", "/notifications/me")).data;
    expect(unreadCount).toBeGreaterThan(0);
    const { data } = await callMock("patch", "/notifications/read-all");
    expect(data).toEqual({ updated: unreadCount });
    expect((await callMock("get", "/notifications/me")).data.unreadCount).toBe(0);
  });

  it("lets the locked sample account ask for unlocking once", async () => {
    const account = { email: "locked@stayhub.vn", password: "Pass1234" };
    const lock = () => callMock("post", "/auth/sign-in", account).catch((e) => e.response.data.lock);
    expect(await lock()).toMatchObject({ unlockRequest: null });
    const ask = () => callMock("post", "/auth/unlock-requests", { ...account, message: "Xin mở" });
    expect((await ask()).status).toBe(201);
    expect(await lock()).toMatchObject({ unlockRequest: { status: "PENDING", message: "Xin mở" } });
    await expect(ask()).rejects.toMatchObject({ response: { status: 409 } });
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

  it("answers the refund, no-show and question endpoints", async () => {
    const banks = await callMock("get", "/banks");
    expect(banks.data[0]).toEqual({ bin: "970407", name: "Techcombank" });

    const refund = await callMock("put", "/transactions/refund-account", { bookingCode: "BK-1" });
    expect(refund.data).toEqual({ bookingCode: "BK-1", refundStatus: "PENDING" });

    const claim = await callMock("post", "/booking/BK-1/arrival-claim", { note: "x" });
    expect(claim.data.noShowState).toBe("DISPUTED");

    await callMock("post", "/location-questions", { locationId: 1, content: "Mấy giờ nhận phòng?" });
    const list = await callMock("get", "/location-questions/location/1", undefined, { page: 1, limit: 5 });
    expect(list.data.meta.total).toBe(2);
    expect(list.data.data[0]).toMatchObject({ content: "Mấy giờ nhận phòng?", isMine: true, answer: null });
  });
});
