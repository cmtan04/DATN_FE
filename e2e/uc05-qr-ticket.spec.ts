import { expect, test } from "@playwright/test";

test("fetches real signed QR ticket for CONFIRMED and CHECKED_IN, and handles errors without fake QR", async ({
  page,
}) => {
  const user = {
    id: 3,
    email: "customer@example.test",
    userRole: 2,
    profile: { fullName: "Nguyen Van A", phoneNumber: "0912345678", avatarUrl: null },
  };
  await page.route("**/auth/sign-in", async (route) => {
    await route.fulfill({ json: { accessToken: "cust-token", refreshToken: "cust-refresh" } });
  });
  await page.route("**/users/me", async (route) => {
    await route.fulfill({ json: user });
  });
  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({ json: { items: [], unreadCount: 0 } });
  });
  await page.route("**/notifications/stream/**", async (route) => {
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: "" });
  });
  await page.route("**/booking/me**", async (route) => {
    await route.fulfill({
      json: {
        data: [
          {
            id: 1,
            bookingCode: "BK-CONF-01",
            bookingType: "NIGHTLY",
            startDate: "2030-05-01",
            endDate: "2030-05-03",
            roomNumber: 2,
            status: 2,
            totalAmount: 2000000,
            depositAmount: 300000,
            paymentStatus: 1,
            createdAt: "2026-12-21T01:00:00.000Z",
            location: {
              id: 5,
              name: "StayHub Villa",
              address: "10 Test St",
              price: 1000000,
              priceUnit: "đêm",
              area: 60,
              thumbnailUrl: "",
            },
          },
          {
            id: 2,
            bookingCode: "BK-IN-02",
            bookingType: "NIGHTLY",
            startDate: "2030-05-04",
            endDate: "2030-05-06",
            roomNumber: 1,
            status: 5,
            totalAmount: 1000000,
            depositAmount: 150000,
            paymentStatus: 1,
            createdAt: "2026-12-21T02:00:00.000Z",
            location: {
              id: 6,
              name: "Lake House",
              address: "20 Lake Rd",
              price: 500000,
              priceUnit: "đêm",
              area: 45,
              thumbnailUrl: "",
            },
          },
        ],
        meta: { page: 1, limit: 10, total: 2, totalPages: 1 },
        summary: { allCount: 2, confirmedCount: 1, completedCount: 0, cancelledCount: 0 },
      },
    });
  });

  let confTicketCalls = 0;
  await page.route("**/booking/BK-CONF-01/ticket", async (route) => {
    confTicketCalls += 1;
    if (confTicketCalls === 1) {
      return route.fulfill({
        status: 500,
        json: { message: "Ticket service unavailable" },
      });
    }
    await route.fulfill({
      json: {
        bookingId: 1,
        bookingCode: "BK-CONF-01",
        qrTicketToken: "STH1.confpayload.confsig",
        status: 2,
        bookingType: "NIGHTLY",
        startDate: "2030-05-01",
        endDate: "2030-05-03",
        startTime: null,
        endTime: null,
        roomNumber: 2,
        totalAmount: 2000000,
        depositAmount: 300000,
        checkedInAt: null,
        checkedOutAt: null,
        location: { id: 5, name: "StayHub Villa", address: "10 Test St" },
        guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: "0912345678", email: user.email },
      },
    });
  });

  await page.route("**/booking/BK-IN-02/ticket", async (route) => {
    await route.fulfill({
      json: {
        bookingId: 2,
        bookingCode: "BK-IN-02",
        qrTicketToken: "STH1.checkedin.sig",
        status: 5,
        bookingType: "NIGHTLY",
        startDate: "2030-05-04",
        endDate: "2030-05-06",
        startTime: null,
        endTime: null,
        roomNumber: 1,
        totalAmount: 1000000,
        depositAmount: 150000,
        checkedInAt: "2030-05-04T07:00:00.000Z",
        checkedOutAt: null,
        location: { id: 6, name: "Lake House", address: "20 Lake Rd" },
        guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: "0912345678", email: user.email },
      },
    });
  });

  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill(user.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await page.goto("/user/bookings");

  // Filter status=5 ("Đã nhận phòng")
  await expect(page.getByText("BK-CONF-01")).toBeVisible();
  await expect(page.getByText("BK-IN-02")).toBeVisible();

  // Open first booking QR -> error then retry
  const cards = page.locator(".booking-card");
  await cards.nth(0).getByRole("button", { name: /Xem vé QR/i }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Ticket service unavailable")).toBeVisible();
  await dialog.getByRole("button", { name: /Thử lại/i }).click();
  await expect(dialog.getByText("Đã xác nhận")).toBeVisible();
  await expect(dialog.getByText("2 phòng")).toBeVisible();
  await dialog.getByRole("button", { name: /Đóng vé/i }).click();

  // Open CHECKED_IN booking QR -> verify status badge & no cancel button
  await expect(cards.nth(1).getByRole("button", { name: /Hủy đặt phòng/i })).toHaveCount(0);
  await cards.nth(1).getByRole("button", { name: /Xem vé QR/i }).click();
  await expect(dialog.getByText("Đã nhận phòng")).toBeVisible();
  await expect(dialog.getByText("Lake House")).toBeVisible();
});
