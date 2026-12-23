import { expect, test, type Page } from "@playwright/test";

interface MockNotice {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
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
