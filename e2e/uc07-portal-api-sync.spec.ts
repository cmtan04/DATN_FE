import { expect, test, type Page } from "@playwright/test";

const user = {
  id: 3,
  email: "customer@example.test",
  userRole: 2,
  profile: { fullName: "Nguyen Van A", phoneNumber: "0912345678", avatarUrl: null },
};

const ACCOUNT_NUMBER = "0123456789";

const booking = (overrides: Record<string, unknown> = {}) => ({
  id: 1,
  bookingCode: "BK-07",
  bookingType: "NIGHTLY",
  startDate: "2099-05-01",
  endDate: "2099-05-03",
  roomNumber: 1,
  status: 3,
  totalAmount: 1000000,
  depositAmount: 150000,
  paymentStatus: 5,
  refundStatus: null,
  refundAmount: 150000,
  createdAt: "2026-12-21T01:00:00.000Z",
  location: {
    id: 10,
    name: "StayHub Villa",
    address: "10 Test St",
    price: 500000,
    priceUnit: "đêm",
    area: 60,
    thumbnailUrl: "",
  },
  ...overrides,
});

const location = {
  id: 10,
  name: "StayHub Villa",
  description: "Yên tĩnh",
  owner: { id: 8, fullName: "Lê Chủ", avatarUrl: null },
  quantity: 2,
  price: 500000,
  nightlyPrice: 500000,
  hourlyPrice: null,
  minHours: 1,
  bufferMinutes: 0,
  priceUnit: "đêm",
  area: 60,
  maxGuestCount: 4,
  averageRating: 4.7,
  reviewCount: 12,
  isFavourite: false,
  isActive: true,
  isLocked: false,
  createdAt: "2026-12-01T00:00:00.000Z",
  address: { id: 1, fullAddress: "10 Test St", lat: 21, lng: 105 },
  type: { id: 1, name: "Villa", code: "VILLA", typeUnit: "phòng" },
  media: [],
  services: [],
};

/** Everything a page needs that these tests do not look at. */
const mockShell = async (page: Page, notifications: unknown[] = []) => {
  await page.route("**/auth/sign-in", (route) =>
    route.fulfill({ json: { accessToken: "token", refreshToken: "refresh" } }),
  );
  await page.route("**/users/me", (route) => route.fulfill({ json: user }));
  await page.route("**/notifications/me**", (route) =>
    route.fulfill({ json: { items: notifications, unreadCount: 0 } }),
  );
  await page.route("**/notifications/stream/**", (route) =>
    route.fulfill({ status: 200, contentType: "text/event-stream", body: "" }),
  );
};

const mockBookings = (page: Page, current: () => Record<string, unknown>) =>
  page.route("**/booking/me**", (route) =>
    route.fulfill({
      json: {
        data: [current()],
        meta: { page: 1, limit: 6, total: 1, totalPages: 1 },
        summary: {
          allCount: 1,
          confirmedCount: 0,
          completedCount: 0,
          cancelledCount: 0,
          noShowCount: 4,
        },
      },
    }),
  );

/**
 * When a dialog finishes opening, Ant Design takes focus back if no field holds
 * it. A script tabs fast enough to be between two fields at that moment.
 */
const dialogSettled = async (page: Page) => {
  await expect(
    page.getByRole("dialog").getByRole("button", { name: "Close" }),
  ).toBeFocused();
  await expect(page.locator('.ant-modal[class*="ant-zoom"]')).toHaveCount(0);
};

const signIn = async (page: Page) => {
  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill(user.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill("MockTest1");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/home/);
};

test("fixes a stuck refund with the keyboard, and leaves no trace of the account number", async ({
  page,
}) => {
  const logs: string[] = [];
  page.on("console", (message) => logs.push(message.text()));
  let current = booking({
    refundStatus: "NEEDS_BANK_INFO",
    refundBankUpdateReason: "Số tài khoản không tồn tại",
  });
  await mockShell(page);
  await mockBookings(page, () => current);
  await page.route("**/banks", (route) =>
    route.fulfill({
      json: [
        { bin: "970407", name: "Techcombank" },
        { bin: "970436", name: "Vietcombank" },
      ],
    }),
  );
  let sent: unknown;
  await page.route("**/transactions/refund-account", async (route) => {
    sent = route.request().postDataJSON();
    current = booking({ refundStatus: "PENDING" });
    await route.fulfill({ json: { bookingCode: "BK-07", refundStatus: "PENDING" } });
  });

  await signIn(page);
  await page.goto("/user/bookings");
  const card = page.locator(".booking-card");
  await expect(card.getByText("Số tài khoản không tồn tại")).toBeVisible();

  // The detail offers the same way in.
  await card.getByRole("button", { name: /Chi tiết/ }).click();
  await page.getByRole("dialog").getByRole("button", { name: "Cập nhật tài khoản" }).click();

  const form = page.getByRole("dialog", { name: "Tài khoản nhận tiền hoàn" });
  await expect(form).toBeVisible();
  await dialogSettled(page);
  await expect(form.getByLabel("Ngân hàng")).toBeEnabled();
  await page.keyboard.press("Tab");
  await expect(form.getByLabel("Ngân hàng")).toBeFocused();
  await page.keyboard.type("vietcom");
  await page.keyboard.press("Enter");
  // The select swallows a Tab pressed while its list is still closing.
  await expect(form.getByLabel("Ngân hàng")).toHaveAttribute("aria-expanded", "false");
  await page.keyboard.press("Tab");
  await page.keyboard.type("0123 456 789");
  await page.keyboard.press("Tab");
  await page.keyboard.type("nguyen van a");
  await page.keyboard.press("Enter");

  await expect(form).toBeHidden();
  expect(sent).toEqual({
    bookingCode: "BK-07",
    bankBin: "970436",
    accountNumber: ACCOUNT_NUMBER,
    accountHolder: "NGUYEN VAN A",
  });
  await expect(card.getByRole("button", { name: "Cập nhật tài khoản" })).toHaveCount(0);

  await card.getByRole("button", { name: /Chi tiết/ }).click();
  await expect(page.getByText("Chờ duyệt hoàn tiền")).toBeVisible();

  const stored = await page.evaluate(() =>
    JSON.stringify([{ ...localStorage }, { ...sessionStorage }]),
  );
  for (const place of [stored, page.url(), logs.join("\n")]) {
    expect(place).not.toContain(ACCOUNT_NUMBER);
  }
});

test("still cancels a paid booking when the bank list is down", async ({ page }) => {
  await mockShell(page);
  await mockBookings(page, () => booking({ status: 2, paymentStatus: 1 }));
  await page.route("**/banks", (route) => route.fulfill({ status: 500, json: {} }));
  let sent: unknown;
  await page.route("**/transactions/cancel-booking", async (route) => {
    sent = route.request().postDataJSON();
    await route.fulfill({
      json: { bookingCode: "BK-07", refundRequestId: 1, refundPercentage: 100, refundAmount: 150000 },
    });
  });

  await signIn(page);
  await page.goto("/user/bookings");
  await page.getByRole("button", { name: "Hủy đặt phòng" }).click();
  await page.getByLabel("Tên ngân hàng").fill("Vietcombank");
  await page.getByLabel("Số tài khoản").fill(ACCOUNT_NUMBER);
  await page.getByLabel("Tên chủ tài khoản").fill("Nguyen Van A");
  await page.getByRole("button", { name: "Xác nhận hủy phòng" }).click();

  await expect(page.getByText(/Yêu cầu hoàn tiền 100%/)).toBeVisible();
  expect(sent).toMatchObject({ bankName: "Vietcombank", accountNumber: ACCOUNT_NUMBER });
  expect(sent).not.toHaveProperty("bankBin");
});

test("answers a no-show report, and reloads when it is too late", async ({ page }) => {
  const waiting = booking({
    status: 6,
    noShowState: "WAITING_GUEST",
    guestDeadline: "2099-05-02T07:00:00.000Z",
    canClaimArrival: true,
  });
  let current = waiting;
  await mockShell(page);
  await mockBookings(page, () => current);
  let isLate = true;
  await page.route("**/booking/BK-07/arrival-claim", async (route) => {
    if (isLate) {
      current = booking({ status: 6, noShowState: "CLOSED", canClaimArrival: false });
      return route.fulfill({
        status: 409,
        json: { message: "Đơn này không còn chờ bạn phản hồi" },
      });
    }
    current = booking({ status: 6, noShowState: "DISPUTED", canClaimArrival: false });
    return route.fulfill({
      json: { bookingCode: "BK-07", status: 6, noShowState: "DISPUTED" },
    });
  });

  await signIn(page);
  await page.goto("/user/bookings");
  const card = page.locator(".booking-card");
  const claim = async () => {
    const button = card.getByRole("button", { name: "Tôi đã đến" });
    await button.focus();
    await page.keyboard.press("Enter");
    await dialogSettled(page);
    await page.keyboard.press("Tab");
    await expect(page.getByLabel("Mô tả việc bạn đã đến")).toBeFocused();
    await page.keyboard.type("Tôi đến lúc 14:00");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await page.keyboard.press("Enter");
  };

  await claim();
  await expect(page.getByText("Đơn này không còn chờ bạn phản hồi")).toBeVisible();
  await expect(card.getByText("Báo không đến: Đã đóng")).toBeVisible();
  await expect(page.getByRole("dialog")).toHaveCount(0);

  isLate = false;
  current = waiting;
  const filtered = page.waitForRequest((r) => r.url().includes("status=6"));
  await page.locator(".bookings-toolbar__tag", { hasText: "Khách không đến" }).click();
  await filtered;
  await claim();
  await expect(card.getByText("Báo không đến: Đang xem xét")).toBeVisible();
  await expect(card.getByRole("button", { name: "Tôi đã đến" })).toHaveCount(0);
});

test("asks the host in public instead of calling", async ({ page }) => {
  const questions = [
    {
      id: 1,
      content: "Phòng có bếp không?",
      answer: "Có, bếp đủ dụng cụ.",
      answeredAt: "2026-12-21T08:00:00.000Z",
      createdAt: "2026-12-20T08:00:00.000Z",
      isMine: false,
      asker: { fullName: "Trần B", avatarUrl: null },
    },
  ];
  await mockShell(page);
  await page.route("**/locations/10", (route) =>
    route.request().resourceType() === "document"
      ? route.fallback()
      : route.fulfill({ json: location }),
  );
  await page.route("**/locations/10/related**", (route) =>
    route.fulfill({ json: { data: [], meta: { page: 1, limit: 4, total: 0, totalPages: 0 } } }),
  );
  await page.route("**/location-reviews/**", (route) =>
    route.fulfill({
      json: { items: [], total: 0, page: 1, limit: 5, averageRating: 4.7, ratingBreakdown: {} },
    }),
  );
  await page.route("**/booking/available-rooms**", (route) =>
    route.fulfill({ json: { availableRooms: 1 } }),
  );
  await page.route("**/booking/available-rooms/preview**", (route) => {
    const count = Number(new URL(route.request().url()).searchParams.get("count"));
    return route.fulfill({ json: { availableRooms: Array(count).fill(1) } });
  });
  await page.route("**/booking/me**", (route) =>
    route.fulfill({ json: { data: [], meta: {}, summary: {} } }),
  );
  await page.route("**/location-questions/location/10**", (route) =>
    route.fulfill({
      json: {
        data: questions,
        meta: { page: 1, limit: 5, total: questions.length, totalPages: 1 },
      },
    }),
  );
  let isFull = true;
  await page.route("**/location-questions", async (route) => {
    if (isFull) {
      return route.fulfill({
        status: 409,
        json: { message: "Bạn đang có 3 câu hỏi chờ trả lời" },
      });
    }
    const { content } = route.request().postDataJSON() as { content: string };
    const created = {
      ...questions[0],
      id: 2,
      content,
      answer: null as unknown as string,
      answeredAt: null as unknown as string,
      isMine: true,
    };
    questions.unshift(created);
    return route.fulfill({ status: 201, json: created });
  });

  await page.goto("/locations/10");
  const section = page.locator("#questions");
  await expect(section.getByText("Có, bếp đủ dụng cụ.")).toBeVisible();
  await expect(page.getByText("(12 đánh giá)")).toBeVisible();
  await expect(page.locator('main a[href^="tel:"]')).toHaveCount(0);
  await section.getByRole("button", { name: "Đăng nhập để đặt câu hỏi" }).click();
  await expect(page.getByRole("dialog", { name: "Đăng nhập" })).toBeVisible();

  await signIn(page);
  await page.goto("/locations/10");
  await page.getByRole("link", { name: /Hỏi chủ phòng/ }).click();
  const input = section.getByLabel("Câu hỏi của bạn");
  await input.focus();
  await page.keyboard.type("Mấy giờ nhận phòng?");
  await page.keyboard.press("Tab");
  await page.keyboard.press("Enter");
  await expect(page.getByText("Bạn đang có 3 câu hỏi chờ trả lời")).toBeVisible();
  await expect(input).toHaveValue("Mấy giờ nhận phòng?");

  // Locked while the refused attempt is still settling.
  await expect(input).toBeEnabled();
  isFull = false;
  await section.getByRole("button", { name: "Gửi câu hỏi" }).click();
  await expect(section.getByText("Chờ chủ phòng trả lời")).toBeVisible();
  await expect(input).toHaveValue("");
});

test("shows the host contact on the ticket and names new notifications", async ({ page }) => {
  await mockShell(page, [
    {
      id: 1,
      userId: 3,
      type: "QUESTION_ANSWERED",
      title: "Chủ phòng đã trả lời",
      message: "Xem câu trả lời",
      isRead: true,
      createdAt: "2026-12-21T01:00:00.000Z",
      updatedAt: "2026-12-21T01:00:00.000Z",
    },
  ]);
  await mockBookings(page, () => booking({ status: 2, paymentStatus: 1 }));
  let isOpen = false;
  await page.route("**/booking/BK-07/ticket", (route) =>
    route.fulfill({
      json: {
        bookingId: 1,
        bookingCode: "BK-07",
        qrTicketToken: "STH1.p.s",
        status: 2,
        bookingType: "NIGHTLY",
        startDate: "2099-05-01",
        endDate: "2099-05-03",
        startTime: null,
        endTime: null,
        roomNumber: 1,
        totalAmount: 1000000,
        depositAmount: 150000,
        checkedInAt: null,
        checkedOutAt: null,
        location: { id: 10, name: "StayHub Villa", address: "10 Test St" },
        guest: { id: 3, fullName: "Nguyen Van A", phoneNumber: null, email: user.email },
        owner: { fullName: "Lê Chủ", phoneNumber: isOpen ? "0901234567" : null },
        contactOpensAt: "2099-04-28T07:00:00.000Z",
      },
    }),
  );

  await signIn(page);
  await page.goto("/user/bookings");
  await page.getByRole("button", { name: "Thông báo", exact: true }).click();
  await expect(page.getByText(/^Trả lời câu hỏi ·/)).toBeVisible();
  await page.keyboard.press("Escape");

  const dialog = page.getByRole("dialog");
  await page.getByRole("button", { name: /Xem vé QR/ }).click();
  await expect(dialog.getByText("Lê Chủ")).toBeVisible();
  await expect(dialog.getByText(/Số điện thoại mở lúc/)).toBeVisible();
  await dialog.getByRole("button", { name: "Đóng vé" }).click();
  await expect(dialog).toBeHidden();

  isOpen = true;
  await page.getByRole("button", { name: /Xem vé QR/ }).click();
  await expect(dialog.getByRole("link", { name: "0901234567" })).toHaveAttribute(
    "href",
    "tel:0901234567",
  );
});
