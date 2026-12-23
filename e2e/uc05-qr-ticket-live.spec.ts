import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test, type APIRequestContext } from "@playwright/test";

test.skip(
  process.env.LIVE_E2E !== "1",
  "Requires built be-datn and local MySQL 3306",
);
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(90_000);

interface ReadyMsg {
  type: "ready";
  owner: { id: number; email: string };
  customer: { id: number; email: string };
  password: string;
  bookingCode: string;
}
type Msg = ReadyMsg | { type: "cleaned" } | { type: "failed"; phase: string; code?: string };

const baseUrl = process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089";
const beRoot = resolve(process.env.UC05_BE_WORKTREE || resolve(process.cwd(), "../be-datn"));

function waitMsg<T extends Msg["type"]>(child: ChildProcess, type: T, timeout = 60_000) {
  return new Promise<Extract<Msg, { type: T }>>((res, rej) => {
    const timer = setTimeout(() => done(new Error("IPC timeout: " + type)), timeout);
    const onMsg = (m: Msg) => {
      if (m.type === "failed") done(new Error(m.phase + " " + (m.code || "")));
      else if (m.type === type) done(undefined, m as Extract<Msg, { type: T }>);
    };
    const onExit = (code: number | null) => done(new Error("Fixture exited: " + code));
    const done = (err?: Error, val?: Extract<Msg, { type: T }>) => {
      clearTimeout(timer);
      child.off("message", onMsg);
      child.off("exit", onExit);
      if (err) rej(err);
      else if (val) res(val);
    };
    child.on("message", onMsg);
    child.once("exit", onExit);
  });
}

// One backend on one port serves every test of this file.
test.describe.configure({ mode: "serial" });

let child: ChildProcess;
let fixture: ReadyMsg;

test.beforeAll(async () => {
  child = fork(
    fileURLToPath(new URL("./helpers/uc05-live-backend.cjs", import.meta.url)),
    [],
    {
      cwd: beRoot,
      env: { ...process.env, VITE_API_BASE_URL: baseUrl },
      stdio: ["ignore", "pipe", "pipe", "ipc"],
    },
  );
  fixture = await waitMsg(child, "ready");
});

test.afterAll(async () => {
  if (!child) return;
  const cleaned = waitMsg(child, "cleaned", 20_000);
  const exited = once(child, "exit");
  child.send("stop");
  await cleaned;
  await exited;
});

test("displays real HMAC-signed STH1 QR ticket from BE+MySQL in Portal", async ({ page }) => {
  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill(fixture.customer.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/home/);

  await page.goto("/user/bookings");
  await expect(page.getByText(fixture.bookingCode)).toBeVisible();

  const ticketRespPromise = page.waitForResponse(
    (r) => r.url().includes(`/booking/${fixture.bookingCode}/ticket`) && r.request().method() === "GET",
  );
  await page.getByRole("button", { name: /Xem vé QR/i }).click();
  const ticketResp = await ticketRespPromise;
  expect(ticketResp.status()).toBe(200);
  const ticketBody = (await ticketResp.json()) as { qrTicketToken: string };
  expect(ticketBody.qrTicketToken.startsWith("STH1.")).toBe(true);

  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("UC05 FE Villa")).toBeVisible();
  await expect(dialog.getByText("2 phòng")).toBeVisible();
  await expect(dialog.getByText(fixture.bookingCode)).toBeVisible();
  await expect(dialog.locator("svg")).not.toHaveCount(0);
});

async function createHourlyOnlyPlace(request: APIRequestContext) {
  const signIn = await request.post(`${baseUrl}/auth/sign-in`, {
    data: { email: fixture.owner.email, password: fixture.password, audience: "cms" },
  });
  const { accessToken } = (await signIn.json()) as { accessToken: string };
  const types = await request.get(`${baseUrl}/locations/location-types`);
  const [{ id: locationTypeId }] = (await types.json()) as { id: number }[];
  const created = await request.post(`${baseUrl}/owner/location`, {
    headers: { Authorization: `Bearer ${accessToken}` },
    data: {
      name: "E2E Hourly Room",
      price: 150000,
      priceUnit: "VND/giờ",
      hourlyPrice: 150000,
      minHours: 2,
      area: 20,
      maxGuestCount: 4,
      quantity: 2,
      locationTypeId,
      media: [{ type: "image", url: "https://example.com/a.jpg" }],
      address: {
        fullAddress: "1 Test",
        province: "Hà Nội",
        district: "Tây Hồ",
        country: "Việt Nam",
        lat: 21,
        lng: 105,
      },
    },
  });
  expect(created.status()).toBe(201);
  return ((await created.json()) as { id: number }).id;
}

test("books an hourly-only place by the hour", async ({ page, request }) => {
  const id = await createHourlyOnlyPlace(request);
  await page.goto("/signin");
  await page.getByPlaceholder("Nhập email").fill(fixture.customer.email);
  await page.getByPlaceholder("Nhập mật khẩu").fill(fixture.password);
  await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  await expect(page).toHaveURL(/\/home/);

  const nightly: string[] = [];
  page.on("request", (r) => {
    if (r.url().includes("bookingType=NIGHTLY")) nightly.push(r.url());
  });
  await page.goto(`/locations/${id}`);
  await expect(page.getByText("Ngày thuê", { exact: true })).toBeVisible();
  await expect(page.getByText("Thuê theo đêm")).toHaveCount(0);

  const tomorrow = new Date(Date.now() + 86_400_000);
  const [day, month, year] = [
    String(tomorrow.getDate()).padStart(2, "0"),
    String(tomorrow.getMonth() + 1).padStart(2, "0"),
    tomorrow.getFullYear(),
  ];
  const date = page.locator(".availability-card__controls .ant-picker input").first();
  await date.fill(`${day}/${month}/${year}`);
  await date.press("Enter");
  await page.getByRole("button", { name: /09:00 - 10:00/ }).click();
  await page.getByRole("button", { name: /10:00 - 11:00/ }).click();

  const booked = page.waitForResponse(
    (r) => r.url().endsWith("/booking") && r.request().method() === "POST",
  );
  await page.getByRole("button", { name: "Đặt ngay" }).click();
  const response = await booked;
  expect(response.status()).toBe(201);
  expect(await response.json()).toMatchObject({ bookingType: "HOURLY", totalAmount: 300000 });
  await expect(page).toHaveURL(new RegExp(`/locations/${id}/booking`));
  await expect(page.getByText(/300[.,]000/).first()).toBeVisible();
  expect(nightly).toEqual([]);
});
