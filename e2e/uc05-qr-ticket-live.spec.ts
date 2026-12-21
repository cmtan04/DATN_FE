import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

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
