import { expect, test, type APIRequestContext, type Page } from "@playwright/test";
import { startUc02Backend } from "./helpers/uc02-live-db";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires the UC-02 backend and a disposable local MySQL schema",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(105_000);

let backend: Awaited<ReturnType<typeof startUc02Backend>>;
const baseUrl = process.env.VITE_API_BASE_URL ?? "";
const isStream = (url: string) =>
  new URL(url).origin === baseUrl &&
  new URL(url).pathname.startsWith("/notifications/stream/");

test.beforeAll(async () => {
  backend = await startUc02Backend();
});
test.afterAll(async () => {
  await backend?.close();
});

async function login(page: Page, email: string) {
  await page.goto("/signin");
  await page.getByPlaceholder("Email").fill(email);
  await page.getByPlaceholder("Mật khẩu").fill(backend.password);
  const opened = page.waitForResponse(
    (response) => isStream(response.url()) && response.status() === 200,
  );
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page.getByRole("button", { name: "Thông báo", exact: true })).toBeVisible();
  const stream = await opened;
  expect(new URL(stream.url()).searchParams.get("audience")).toBe("client");
}

async function signInApi(
  request: APIRequestContext,
  email: string,
  audience: "client" | "cms",
) {
  const response = await request.post(baseUrl + "/auth/sign-in", {
    data: { email, password: backend.password, audience },
  });
  expect(response.status()).toBe(200);
  return ((await response.json()) as { accessToken: string }).accessToken;
}

async function submitOwnerRequest(request: APIRequestContext, token: string) {
  const response = await request.post(baseUrl + "/users/me/owner-request", {
    headers: { Authorization: "Bearer " + token },
    data: {
      otp: backend.otp,
      businessName: "E2E Portal UC-02",
      businessAddress: "123 E2E Portal Street",
    },
  });
  expect(response.status()).toBe(201);
}

test("opens real Portal notifications with audience=client, persists reads, and recovers missed events through MySQL", async ({
  page,
  request,
  context,
}) => {
  const [first, second] = backend.customers;
  const firstToken = await signInApi(request, first.email, "client");
  const adminToken = await signInApi(request, backend.admin.email, "cms");

  await login(page, first.email);
  const bell = page.getByRole("button", { name: "Thông báo", exact: true });
  await bell.click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();

  await submitOwnerRequest(request, firstToken);

  const rejectedItem = page.getByRole("button", {
    name: /Hồ sơ Chủ cơ sở/,
  });
  const start = performance.now();
  const rejectRes = await request.patch(
    baseUrl + "/admin/owners/" + first.id + "/status",
    {
      headers: { Authorization: "Bearer " + adminToken },
      data: { status: "rejected", rejectReason: "E2E test verification" },
    },
  );
  expect(rejectRes.status()).toBe(200);
  await rejectedItem.waitFor({ state: "visible", timeout: 1000 });
  const latency = performance.now() - start;
  expect(latency).toBeLessThan(1000);
  console.log(`Portal live UC-02 stable request-to-visible: ${latency.toFixed(0)} ms`);
  await expect(bell.locator(".ant-badge-count")).toHaveText("1");

  await rejectedItem.click();
  await expect(page).not.toHaveURL(/\/admin\/owners/);
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);

  const reloadedStream = page.waitForResponse(
    (response) => isStream(response.url()) && response.status() === 200,
  );
  await page.reload();
  await reloadedStream;
  await bell.click();
  await expect(page.getByText(/Kết quả hồ sơ ·/)).toHaveCount(1);
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);

  await context.setOffline(true);
  expect(await backend.disconnectStreams()).toBeGreaterThan(0);

  await backend.reseedOtp(first.email);
  await submitOwnerRequest(request, firstToken);
  const approveRes = await request.patch(
    baseUrl + "/admin/owners/" + first.id + "/status",
    {
      headers: { Authorization: "Bearer " + adminToken },
      data: { status: "approved" },
    },
  );
  expect(approveRes.status()).toBe(200);
  await expect(page.getByText(/Kết quả hồ sơ ·/)).toHaveCount(1);

  const reconnect = page.waitForResponse(
    (response) => isStream(response.url()) && response.status() === 200,
  );
  await context.setOffline(false);
  await reconnect;
  await expect(page.getByText(/Kết quả hồ sơ ·/)).toHaveCount(2);
  await expect(bell.locator(".ant-badge-count")).toHaveText("1");

  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByText("Đăng xuất").click();
  await expect(bell).toBeHidden();

  await login(page, second.email);
  await bell.click();
  await expect(page.getByText("Chưa có thông báo.")).toBeVisible();
  await expect(page.getByText(/Kết quả hồ sơ ·/)).toHaveCount(0);

  const logoutResponse = page.waitForResponse(
    (response) => new URL(response.url()).pathname === "/auth/logout",
  );
  await page.getByRole("button", { name: "Tài khoản" }).click();
  await page.getByText("Đăng xuất").click();
  expect((await logoutResponse).status()).toBe(200);
  await expect(bell).toBeHidden();
});

test("reaches and reads the notifications after the first 100", async ({ page }) => {
  await login(page, backend.customers[2].email);
  const bell = page.getByRole("button", { name: "Thông báo", exact: true });
  await expect(bell.locator(".ant-badge-count")).toHaveAttribute("title", "130");
  await bell.click();

  const items = page.getByRole("list", { name: "Danh sách thông báo" }).getByRole("listitem");
  await expect(items).toHaveCount(100);
  await page.getByRole("button", { name: "Xem thông báo cũ hơn" }).click();
  await expect(items).toHaveCount(130);
  await expect(page.getByRole("button", { name: "Xem thông báo cũ hơn" })).toHaveCount(0);

  await items.last().getByRole("button").click();
  await expect(bell.locator(".ant-badge-count")).toHaveAttribute("title", "129");
  await expect(items).toHaveCount(130);

  // Reload first: only 100 are on the page when all 129 are marked.
  await page.reload();
  await bell.click();
  await expect(items).toHaveCount(100);
  await page.getByRole("button", { name: "Đánh dấu tất cả là đã đọc" }).click();
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);
  await page.reload();
  await bell.click();
  await expect(items).toHaveCount(100);
  await expect(bell.locator(".ant-badge-count")).toHaveCount(0);
  await expect(page.getByRole("button", { name: "Đánh dấu tất cả là đã đọc" })).toHaveCount(0);
});
