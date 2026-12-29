import { expect, test, type Page } from "@playwright/test";

interface MockNotice {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  bookingCode?: string;
  locationId?: number;
  createdAt: string;
  updatedAt: string;
}

const customerA = {
  id: 101,
  email: "customer-a@stayhub.vn",
  userRole: 2,
  isEmailVerified: true,
  profile: { fullName: "Khách Hàng A", phoneNumber: "0912345678", avatarUrl: "" },
};

const customerB = {
  id: 102,
  email: "customer-b@stayhub.vn",
  userRole: 2,
  isEmailVerified: true,
  profile: { fullName: "Khách Hàng B", phoneNumber: "0987654321", avatarUrl: "" },
};

const notice = (
  id: number,
  userId: number,
  title: string,
  overrides: Partial<MockNotice> = {},
): MockNotice => ({
  id,
  userId,
  type: "PAYMENT_SUCCEEDED",
  title,
  message: `Nội dung ${title}`,
  isRead: false,
  createdAt: "2026-12-18T10:00:00.000Z",
  updatedAt: "2026-12-18T10:00:00.000Z",
  ...overrides,
});

const bell = (page: Page) => page.getByRole("button", { name: "Thông báo", exact: true });

async function installMocks(page: Page) {
  await page.addInitScript(() => {
    class FakeEventSource {
      static readonly CONNECTING = 0;
      static readonly OPEN = 1;
      static readonly CLOSED = 2;
      static current: FakeEventSource | null = null;
      readonly url: string;
      readyState = FakeEventSource.OPEN;
      onopen: (() => void) | null = null;
      onerror: (() => void) | null = null;
      onmessage: ((event: MessageEvent<string>) => void) | null = null;

      constructor(url: string) {
        this.url = url;
        FakeEventSource.current = this;
        queueMicrotask(() => this.onopen?.());
      }

      close() {
        this.readyState = FakeEventSource.CLOSED;
      }
    }

    Object.assign(window, {
      EventSource: FakeEventSource,
      uc02Emit: (payload: unknown) => {
        FakeEventSource.current?.onmessage?.({
          data: JSON.stringify(payload),
        } as MessageEvent<string>);
      },
      uc02Reopen: () => {
        FakeEventSource.current?.onopen?.();
      },
      uc02GetStreamUrl: () => FakeEventSource.current?.url ?? "",
    });
  });

  await page.route("**/auth/sign-in", async (route) => {
    const body = JSON.parse(route.request().postData() || "{}") as { email?: string };
    const user = body.email === customerB.email ? customerB : customerA;
    await route.fulfill({
      json: {
        accessToken: `access-${user.id}`,
        refreshToken: `refresh-${user.id}`,
        user,
      },
    });
  });

  await page.route("**/auth/logout", async (route) => {
    await route.fulfill({ json: { message: "ok" } });
  });

  await page.route("**/users/me", async (route) => {
    const auth = route.request().headers().authorization || "";
    const user = auth.includes("102") ? customerB : customerA;
    await route.fulfill({ json: user });
  });

  await page.route("**/locations**", async (route) => {
    await route.fulfill({ json: { data: [], items: [], meta: { total: 0 } } });
  });
}

async function signIn(page: Page, email = customerA.email) {
  await page.goto("/signin");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Mật khẩu").fill("Password123");
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(bell(page)).toBeVisible();
}

test("shows load error + retry, ordered list with Chung fallback, and keyboard access", async ({ page }) => {
  await installMocks(page);
  let calls = 0;
  await page.route("**/notifications/me**", async (route) => {
    calls += 1;
    if (calls === 1) {
      return route.fulfill({ status: 500, json: { message: "Server error" } });
    }
    const items = [
      notice(2, customerA.id, "Mục mới", { createdAt: "2026-12-18T10:05:00.000Z" }),
      notice(1, customerA.id, "Mục cũ", {
        type: "LEGACY_TYPE",
        isRead: true,
        createdAt: "2026-12-18T09:00:00.000Z",
      }),
    ];
    await route.fulfill({ json: { items, unreadCount: 1 } });
  });

  await signIn(page);
  await bell(page).press("Enter");
  await expect(page.getByText("Không thể tải thông báo.")).toBeVisible();
  await page.getByRole("button", { name: "Thử lại" }).click();

  const list = page.getByRole("list", { name: "Danh sách thông báo" });
  const rows = list.locator("li");
  await expect(rows).toHaveCount(2);
  await expect(rows.first()).toContainText("Mục mới");
  await expect(rows.last()).toContainText("Chung");
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("1");
});

test("handles read error cleanly, prevents duplicate PATCH, and has no CMS shortcut", async ({ page }) => {
  await installMocks(page);
  const item = notice(3, customerA.id, "Kết quả hồ sơ", {
    type: "OWNER_APPLICATION_DECIDED",
  });
  let items = [item];
  let patchCalls = 0;

  await page.route("**/notifications/me**", async (route) => {
    await route.fulfill({
      json: { items, unreadCount: items.filter((entry) => !entry.isRead).length },
    });
  });

  await page.route("**/notifications/3/read", async (route) => {
    patchCalls += 1;
    if (patchCalls === 1) {
      return route.fulfill({ status: 403, json: { message: "Forbidden" } });
    }
    const updated = { ...item, isRead: true };
    items = [updated];
    await route.fulfill({ json: updated });
  });

  await signIn(page);
  await bell(page).click();

  const btn = page.getByRole("button", { name: /Kết quả hồ sơ/ });
  await btn.click();
  await expect(page.getByText(/Không thể đánh dấu thông báo/)).toBeVisible();
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("1");
  // Even when it cannot be marked as read, the page opens.
  await expect(page).toHaveURL(/\/user\/profile$/);
  await expect(btn).toBeHidden();

  await bell(page).click();
  await btn.click();
  await expect(bell(page).locator(".ant-badge-count")).toHaveCount(0);
  await expect(btn).toBeHidden();

  // Read already: opens its page without another PATCH.
  await page.goto("/support");
  await bell(page).click();
  await btn.click();
  await expect(page).toHaveURL(/\/user\/profile$/);
  expect(patchCalls).toBe(2);
});

test("marks all as read with one click, after an error too, and stays on the page", async ({ page }) => {
  await installMocks(page);
  let items = Array.from({ length: 12 }, (_, i) => notice(20 - i, customerA.id, `Mục ${20 - i}`));
  let attempts = 0;
  await page.route("**/notifications/me**", (route) =>
    route.fulfill({
      json: { items, unreadCount: items.filter((entry) => !entry.isRead).length },
    }),
  );
  await page.route("**/notifications/read-all", async (route) => {
    if (route.request().method() !== "PATCH") return route.fallback();
    attempts++;
    if (attempts === 1) return route.fulfill({ status: 404, json: { message: "Cannot PATCH" } });
    items = items.map((entry) => ({ ...entry, isRead: true }));
    await route.fulfill({ json: { updated: 12 } });
  });

  await signIn(page, customerA.email);
  const address = page.url();
  await bell(page).click();
  const markAll = page.getByRole("button", { name: "Đánh dấu tất cả là đã đọc" });
  await page.getByText("Mục 9", { exact: true }).scrollIntoViewIfNeeded();
  await expect(markAll).toBeInViewport();

  await markAll.click();
  await expect(
    page.getByText("Không thể đánh dấu tất cả là đã đọc. Vui lòng thử lại."),
  ).toBeVisible();
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("12");

  await markAll.press("Enter");
  await expect(markAll).toHaveCount(0);
  await expect(bell(page).locator(".ant-badge-count")).toHaveCount(0);
  await expect(page.locator(".navbarNotificationUnread")).toHaveCount(0);
  await expect(page.locator(".navbarNotifications")).toBeFocused();
  expect(page.url()).toBe(address);
  expect(attempts).toBe(2);
});

test("receives SSE with audience=client, deduplicates, recovers missed items, and clears cache on account switch", async ({ page }) => {
  await installMocks(page);
  const live = notice(4, customerA.id, "Thanh toán trực tiếp");
  const missed = notice(5, customerA.id, "Hết hạn giữ chỗ", { type: "HOLD_EXPIRED" });
  let items: MockNotice[] = [];

  await page.route("**/notifications/me**", async (route) => {
    const auth = route.request().headers().authorization || "";
    const current = auth.includes("102") ? [] : items;
    await route.fulfill({
      json: { items: current, unreadCount: current.filter((entry) => !entry.isRead).length },
    });
  });

  await signIn(page, customerA.email);
  const streamUrl = await page.evaluate(() =>
    (window as unknown as { uc02GetStreamUrl: () => string }).uc02GetStreamUrl(),
  );
  expect(new URL(streamUrl).searchParams.get("audience")).toBe("client");

  await bell(page).click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();

  items = [live];
  await page.evaluate((payload) => {
    const { uc02Emit } = window as unknown as { uc02Emit: (value: unknown) => void };
    uc02Emit(payload);
    uc02Emit(payload);
  }, live);

  await expect(page.getByRole("button", { name: /Thanh toán trực tiếp/ })).toHaveCount(1);
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("1");

  items = [missed, live];
  await page.evaluate(() =>
    (window as unknown as { uc02Reopen: () => void }).uc02Reopen(),
  );
  await expect(page.getByRole("button", { name: /Hết hạn giữ chỗ/ })).toBeVisible();
  await expect(bell(page).locator(".ant-badge-count")).toHaveText("2");

  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByText("Đăng xuất").click();
  await expect(bell(page)).toBeHidden();

  await signIn(page, customerB.email);
  await bell(page).click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Thanh toán trực tiếp|Hết hạn giữ chỗ/ }),
  ).toHaveCount(0);
});

test("opens the booking or the answer a notification is about, every time it is clicked", async ({ page }) => {
  await installMocks(page);
  const items = [
    notice(21, customerA.id, "Thanh toán thành công", { isRead: true, bookingCode: "BK-21" }),
    notice(22, customerA.id, "Chủ phòng đã trả lời", {
      type: "QUESTION_ANSWERED",
      isRead: true,
      locationId: 10,
    }),
  ];
  await page.route("**/notifications/me**", (route) =>
    route.fulfill({ json: { items, unreadCount: 0 } }),
  );
  await page.route("**/booking/me**", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: 21,
            bookingCode: "BK-21",
            bookingType: "NIGHTLY",
            startDate: "2030-05-01",
            endDate: "2030-05-03",
            roomNumber: 1,
            status: 2,
            totalAmount: 2000000,
            depositAmount: 300000,
            paymentStatus: 1,
            createdAt: "2026-12-21T01:00:00.000Z",
            location: { id: 10, name: "Nhà bên hồ", address: "1 Hồ Tây", price: 1000000, priceUnit: "đêm", area: 60, thumbnailUrl: "" },
          },
        ],
        meta: { page: 1, limit: 6, total: 1, totalPages: 1 },
        summary: { allCount: 1, confirmedCount: 1, completedCount: 0, cancelledCount: 0 },
      },
    }),
  );
  await page.route("**/locations/10", (route) =>
    route.fulfill({
      json: {
        id: 10,
        name: "Nhà bên hồ",
        description: "Yên tĩnh",
        quantity: 1,
        price: 1000000,
        nightlyPrice: 1000000,
        priceUnit: "VND",
        area: 60,
        maxGuestCount: 4,
        averageRating: 5,
        reviewCount: 5,
        isFavourite: false,
        isActive: true,
        isLocked: false,
        createdAt: "2026-12-01T00:00:00.000Z",
        owner: { id: 7, fullName: "Chủ phòng" },
        address: { id: 1, fullAddress: "1 Hồ Tây", lat: 21.05, lng: 105.82 },
        type: { id: 1, name: "Villa", code: "VILLA", typeUnit: "ROOM" },
        media: [],
        services: [],
      },
    }),
  );
  // A broken calendar must not keep the reader from the answer.
  await page.route("**/booking/available-rooms/preview**", (route) =>
    route.fulfill({ status: 500, json: { message: "Server error" } }),
  );
  // Arrives after the page, and pushes the questions further down.
  await page.route("**/location-reviews/location/10**", async (route) => {
    await new Promise((resolve) => setTimeout(resolve, 800));
    await route.fulfill({
      json: {
        items: Array.from({ length: 5 }, (_, i) => ({
          id: i + 1,
          userId: 50 + i,
          locationId: 10,
          bookingId: 90 + i,
          rating: 5,
          comment: `Rất tốt ${i + 1}`,
          ownerReply: null,
          repliedAt: null,
          isHidden: false,
          createdAt: "2026-12-20T00:00:00.000Z",
          updatedAt: "2026-12-20T00:00:00.000Z",
          userFullName: "Khách",
          userAvatarUrl: null,
        })),
        total: 5,
        page: 1,
        limit: 5,
        averageRating: 5,
        ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 5 },
      },
    });
  });
  await page.route("**/location-questions/location/10**", (route) =>
    route.fulfill({
      json: {
        data: [
          {
            id: 1,
            content: "Có chỗ để xe không?",
            answer: "Có bạn nhé",
            createdAt: "2026-12-20T00:00:00.000Z",
            answeredAt: "2026-12-20T01:00:00.000Z",
            asker: { id: 101, fullName: "Khách Hàng A", avatarUrl: null },
          },
        ],
        meta: { page: 1, limit: 5, total: 1, totalPages: 1 },
      },
    }),
  );
  await signIn(page);

  const detail = page.getByRole("dialog", { name: "Chi tiết đặt phòng" });
  const questions = page.locator("#questions");
  const top = () => questions.evaluate((el) => Math.round(el.getBoundingClientRect().top));
  for (let click = 0; click < 2; click += 1) {
    await bell(page).click();
    await page.getByRole("button", { name: /Xem đơn đặt phòng/ }).click();
    await expect(detail).toContainText("BK-21");
    await detail.getByRole("button", { name: "Close", exact: true }).click();
    await expect(detail).toBeHidden();
  }
  for (let click = 0; click < 2; click += 1) {
    await bell(page).click();
    await page.getByRole("button", { name: /Xem câu trả lời/ }).click();
    await expect(page).toHaveURL(/\/locations\/10#questions$/);
    await expect(page.getByText("Rất tốt 5")).toBeAttached();
    // Just under the sticky header, once the smooth scroll has ended.
    await expect.poll(top).toBeLessThan(200);
    expect(await top()).toBeGreaterThanOrEqual(0);
    await page.evaluate(() => window.scrollTo({ top: 0, behavior: "instant" }));
  }
});
