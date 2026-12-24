import { expect, test } from "@playwright/test";

test.setTimeout(60_000);

const mockUser = {
  id: 7,
  email: "customer@example.test",
  userRole: 2,
  ownerRequestStatus: 0,
  profile: {
    fullName: "Nguyen Van A",
    phoneNumber: "0912345678",
  },
};

const futureDate = (daysFromNow: number) => {
  const d = new Date(Date.now() + daysFromNow * 86_400_000);
  return d.toISOString().slice(0, 10);
};

test("UC-04.2: reload recovery on /payment/qr-code?bookingCode= uses paymentId SSE, hides QR on FAILED, and CheckoutResult verifies server", async ({
  page,
}) => {
  const futureHold = new Date(Date.now() + 9 * 60 * 1000).toISOString();

  await page.addInitScript(() => {
    class MockEventSource extends EventTarget {
      static CLOSED = 2;
      readyState = 1;
      onopen: (() => void) | null = null;
      onmessage: ((e: MessageEvent<string>) => void) | null = null;
      onerror: (() => void) | null = null;
      constructor(url: string) {
        super();
        Object.assign(window, {
          __uc04StreamUrl: url,
          __uc04Emit: (payload: unknown) =>
            this.onmessage?.(
              new MessageEvent("message", { data: JSON.stringify(payload) }),
            ),
        });
        setTimeout(() => this.onopen?.(), 20);
      }
      close() {
        this.readyState = MockEventSource.CLOSED;
      }
    }
    Object.assign(window, { EventSource: MockEventSource });
  });

  await page.route("**/users/me", (r) => r.fulfill({ json: mockUser }));
  await page.route("**/notifications/me**", (r) =>
    r.fulfill({ json: { items: [], unreadCount: 0 } }),
  );
  await page.route("**/booking/me**", (r) =>
    r.fulfill({
      json: {
        data: [
          {
            id: 10,
            bookingCode: "BK-E2E-1",
            bookingType: "NIGHTLY",
            startDate: futureDate(5),
            endDate: futureDate(7),
            roomNumber: 1,
            status: 1,
            totalAmount: 2000000,
            currency: "VND",
            createdAt: new Date().toISOString(),
            holdExpiresAt: futureHold,
            paymentStatus: 0,
            depositAmount: 300000,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
            location: { id: 101, name: "Villa Test", price: 1000000, priceUnit: "đêm", area: 50, address: "HN", thumbnailUrl: "" },
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        summary: { allCount: 1, pendingCount: 1, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
      },
    }),
  );
  await page.route("**/transactions/checkout", (r) =>
    r.fulfill({
      status: 201,
      json: {
        paymentId: 505,
        orderCode: 909090,
        depositAmount: 300000,
        holdExpiresAt: futureHold,
        qrCode: "000201010212",
        bankName: "VCB",
        accountName: "STAYHUB",
        accountNumber: "9988776655",
        ammount: 300000,
        description: "BK-E2E-1",
      },
    }),
  );

  await page.goto("/home");
  await page.evaluate(() => {
    localStorage.setItem("accessToken", "e2e-acc");
    localStorage.setItem("refreshToken", "e2e-ref");
  });

  await page.goto("/payment/qr-code?bookingCode=BK-E2E-1");
  await expect(page.getByText("909090")).toBeVisible();
  await expect(page.getByText("9988776655")).toBeVisible();

  const streamUrlSeen = await page.evaluate(
    () => (window as unknown as { __uc04StreamUrl?: string }).__uc04StreamUrl || "",
  );
  expect(streamUrlSeen).toContain("paymentId=505");
  expect(streamUrlSeen).toContain("audience=client");

  // Emit FAILED SSE -> QR and account number disappear
  await page.evaluate(() => {
    (window as unknown as { __uc04Emit: (p: unknown) => void }).__uc04Emit({
      paymentId: 505,
      bookingId: 10,
      paymentStatus: 2,
      bookingStatus: 3,
    });
  });
  await expect(page.getByText("Thanh toán thất bại")).toBeVisible();
  await expect(page.getByText("9988776655")).toHaveCount(0);

  // PaymentCheckoutResult without bookingCode must NOT claim success
  await page.goto("/checkout/success");
  await expect(page.getByText("Chưa xác minh được thanh toán")).toBeVisible();
});

test("UC-04.2: a notification clicked on the QR page asks before leaving the payment", async ({
  page,
}) => {
  const holdExpiresAt = new Date(Date.now() + 9 * 60 * 1000).toISOString();

  await page.route("**/users/me", (r) => r.fulfill({ json: mockUser }));
  await page.route("**/notifications/me**", (r) =>
    r.fulfill({
      json: {
        items: [
          {
            id: 1,
            userId: mockUser.id,
            type: "BOOKING_CREATED",
            title: "Đơn khác đã tạo",
            message: "Đơn BK-OTHER",
            bookingCode: "BK-OTHER",
            isRead: true,
            createdAt: new Date().toISOString(),
            updatedAt: new Date().toISOString(),
          },
        ],
        unreadCount: 0,
      },
    }),
  );
  await page.route("**/booking/me**", (r) =>
    r.fulfill({
      json: {
        data: [
          {
            id: 11,
            bookingCode: "BK-E2E-2",
            bookingType: "NIGHTLY",
            startDate: futureDate(5),
            endDate: futureDate(7),
            roomNumber: 1,
            status: 0,
            totalAmount: 2000000,
            currency: "VND",
            createdAt: new Date().toISOString(),
            holdExpiresAt,
            paymentStatus: 0,
            depositAmount: 300000,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
            location: { id: 101, name: "Villa Test", price: 1000000, priceUnit: "đêm", area: 50, address: "HN", thumbnailUrl: "" },
          },
        ],
        meta: { page: 1, limit: 20, total: 1, totalPages: 1 },
        summary: { allCount: 1, pendingCount: 1, confirmedCount: 0, completedCount: 0, cancelledCount: 0 },
      },
    }),
  );
  await page.route("**/transactions/checkout", (r) =>
    r.fulfill({
      status: 201,
      json: {
        paymentId: 506,
        orderCode: 909091,
        depositAmount: 300000,
        holdExpiresAt,
        qrCode: "000201010212",
        bankName: "VCB",
        accountName: "STAYHUB",
        accountNumber: "9988776655",
        ammount: 300000,
        description: "BK-E2E-2",
      },
    }),
  );

  await page.goto("/home");
  await page.evaluate(() => {
    localStorage.setItem("accessToken", "e2e-acc");
    localStorage.setItem("refreshToken", "e2e-ref");
  });
  await page.goto("/user/bookings");
  await page.getByRole("button", { name: "Thanh toán tiếp" }).click();
  await expect(page.getByText("909091")).toBeVisible();
  await page.reload();
  await expect(page.getByText("909091")).toBeVisible();

  const warning = page.getByRole("dialog", { name: "Rời khỏi trang thanh toán?" });

  // Browser Back
  await page.goBack();
  await expect(warning).toBeVisible();
  await warning.getByRole("button", { name: "Ở lại thanh toán" }).click();
  await expect(warning).toBeHidden();
  await expect(page).toHaveURL(/\/payment\/qr-code\?bookingCode=BK-E2E-2$/);

  // Notification
  await page.getByRole("button", { name: "Thông báo" }).click();
  await page.getByRole("button", { name: /Đơn khác đã tạo/ }).click();
  await expect(warning).toBeVisible();
  await expect(page).toHaveURL(/\/payment\/qr-code/);
  await warning.getByRole("button", { name: "Rời trang (giữ đơn)" }).click();
  await expect(page).toHaveURL(/\/user\/bookings\?search=BK-OTHER$/);
});

test("UC-04.3–UC-04.5: /user/bookings shows status 0/1 filters, summary stats, resume payment CTA, unpaid cancel without bank fields, and paid refund tiers", async ({
  page,
}) => {
  const futureHold = new Date(Date.now() + 9 * 60 * 1000).toISOString();
  const capturedCancels: Record<string, unknown>[] = [];
  const requestedStatuses: Array<string | null> = [];

  await page.route("**/users/me", (r) => r.fulfill({ json: mockUser }));
  await page.route("**/notifications/me**", (r) =>
    r.fulfill({ json: { items: [], unreadCount: 0 } }),
  );
  await page.route("**/booking/me**", (r) => {
    const url = new URL(r.request().url());
    requestedStatuses.push(url.searchParams.get("status"));
    return r.fulfill({
      json: {
        data: [
          {
            id: 1,
            bookingCode: "BK-UNPAID",
            bookingType: "NIGHTLY",
            startDate: futureDate(5),
            endDate: futureDate(6),
            roomNumber: 1,
            status: 0,
            totalAmount: 1000000,
            currency: "VND",
            createdAt: new Date().toISOString(),
            holdExpiresAt: futureHold,
            paymentStatus: 0,
            depositAmount: 150000,
            paidAt: null,
            refundStatus: null,
            refundAmount: null,
            location: { id: 101, name: "Villa Unpaid", price: 1000000, priceUnit: "đêm", area: 40, address: "HN", thumbnailUrl: "" },
          },
          {
            id: 2,
            bookingCode: "BK-PAID-100",
            bookingType: "NIGHTLY",
            startDate: futureDate(10),
            endDate: futureDate(11),
            roomNumber: 1,
            status: 2,
            totalAmount: 2000000,
            currency: "VND",
            createdAt: new Date().toISOString(),
            holdExpiresAt: null,
            paymentStatus: 1,
            depositAmount: 300000,
            paidAt: new Date().toISOString(),
            refundStatus: null,
            refundAmount: null,
            location: { id: 102, name: "Villa Paid 100", price: 2000000, priceUnit: "đêm", area: 60, address: "DN", thumbnailUrl: "" },
          },
        ],
        meta: { page: 1, limit: 6, total: 2, totalPages: 1 },
        summary: { allCount: 2, pendingCount: 1, confirmedCount: 1, completedCount: 0, cancelledCount: 0 },
      },
    });
  });
  await page.route("**/transactions/cancel-booking", async (r) => {
    const body = r.request().postDataJSON() as Record<string, unknown>;
    capturedCancels.push(body);
    return r.fulfill({
      status: 201,
      json: {
        bookingCode: body.bookingCode,
        bookingStatus: 3,
        paymentStatus: body.bookingCode === "BK-UNPAID" ? 3 : 5,
        refundAmount: body.bookingCode === "BK-UNPAID" ? 0 : 300000,
        cancellationFee: 0,
        refundPercentage: body.bookingCode === "BK-UNPAID" ? 0 : 100,
        refundRequestId: body.bookingCode === "BK-UNPAID" ? null : 99,
        message: "Đã hủy thành công",
      },
    });
  });

  await page.route("**/banks", (route) =>
    route.fulfill({ json: [{ bin: "970436", name: "Vietcombank" }] }),
  );

  await page.goto("/home");
  await page.evaluate(() => {
    localStorage.setItem("accessToken", "e2e-acc");
    localStorage.setItem("refreshToken", "e2e-ref");
  });

  await page.goto("/user/bookings");
  await expect(page.getByText("Villa Unpaid")).toBeVisible();
  await expect(page.getByRole("button", { name: "Thanh toán tiếp" })).toBeVisible();

  // Filter status=0 ("Mới tạo")
  await page.locator(".bookings-toolbar__tag").filter({ hasText: "Mới tạo" }).click();
  await expect.poll(() => requestedStatuses.includes("0")).toBe(true);

  // Unpaid cancel hides bank fields and submits without bank info
  const unpaidCard = page.locator(".booking-card").filter({ hasText: "BK-UNPAID" });
  await unpaidCard.getByRole("button", { name: "Hủy đặt phòng" }).click();
  await expect(page.getByText("Chưa thanh toán (hủy không mất phí)")).toBeVisible();
  await expect(page.getByLabel("Số tài khoản")).toHaveCount(0);
  await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();
  await expect.poll(() => capturedCancels.length).toBe(1);
  expect(capturedCancels[0].bankName).toBeUndefined();

  // Paid >= 72h cancel requires bank fields and shows 100% refund preview
  const paidCard = page.locator(".booking-card").filter({ hasText: "BK-PAID-100" });
  await paidCard.getByRole("button", { name: "Hủy đặt phòng" }).click();
  await expect(page.getByText("Số tiền hoàn dự kiến (100%):")).toBeVisible();
  await page.getByLabel("Ngân hàng").click();
  await page.getByTitle("Vietcombank").click();
  await page.getByLabel("Số tài khoản").fill("123456789");
  await page.getByLabel("Tên chủ tài khoản").fill("Nguyen Van A");
  await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();
  await expect.poll(() => capturedCancels.length).toBe(2);
  expect(capturedCancels[1].bankBin).toBe("970436");
});
