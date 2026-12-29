import { fork, type ChildProcess } from "node:child_process";
import { once } from "node:events";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { expect, test } from "@playwright/test";

test.skip(process.env.LIVE_E2E !== "1", "Requires built be-datn and local MySQL 3306");
test.use({ trace: "off", video: "off", screenshot: "off" });
test.setTimeout(90_000);

interface Fixture {
  type: string;
  admin: { id: number; email: string };
  locked: { id: number; email: string };
  password: string;
}

const baseUrl = process.env.VITE_API_BASE_URL || "http://127.0.0.1:8089";
let child: ChildProcess;
let fixture: Fixture;

// Its own backend: the API allows 10 sign-ins a minute, which the other live file nearly uses up.
test.beforeAll(async () => {
  child = fork(fileURLToPath(new URL("./helpers/uc07-live-backend.cjs", import.meta.url)), [], {
    cwd: resolve(process.env.UC07_BE_WORKTREE || resolve(process.cwd(), "../be-datn")),
    env: { ...process.env, VITE_API_BASE_URL: baseUrl },
    stdio: ["ignore", "ignore", "inherit", "ipc"],
  });
  [fixture] = (await once(child, "message", { signal: AbortSignal.timeout(60_000) })) as [Fixture];
  expect(fixture.type).toBe("ready");
});

test.afterAll(async () => {
  if (!child || child.exitCode !== null) return;
  const cleaned = once(child, "message");
  const exited = once(child, "exit");
  child.send("stop");
  expect((await cleaned)[0]).toEqual({ type: "cleaned" });
  await exited;
});

test("a locked customer asks at sign-in, is refused, asks again and gets in", async ({ page, request }) => {
  const { admin, locked, password } = fixture;
  const signedIn = await request.post(`${baseUrl}/auth/sign-in`, {
    data: { email: admin.email, password, audience: "cms" },
  });
  const { accessToken } = (await signedIn.json()) as { accessToken: string };
  const headers = { Authorization: `Bearer ${accessToken}` };
  const setStatus = async (data: object) =>
    expect((await request.patch(`${baseUrl}/admin/users/${locked.id}/status`, { headers, data })).ok()).toBe(true);
  const waiting = async () => {
    const answer = await request.get(`${baseUrl}/admin/account-unlock-requests?status=PENDING`, { headers });
    return ((await answer.json()) as { data: { id: number; message: string; user: { id: number } }[] }).data;
  };
  await setStatus({ status: 2, reason: "Đăng nội dung sai" });

  await page.goto("/signin");
  const signIn = async (secret: string) => {
    await page.getByPlaceholder("Nhập email").fill(locked.email);
    await page.getByPlaceholder("Nhập mật khẩu").fill(secret);
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();
  };
  // Someone without the password learns nothing about the lock.
  await signIn("Wrong-password-1");
  await expect(page.locator(".auth-page__alert")).toBeVisible();
  await expect(page.getByText(/Đăng nội dung sai/)).toHaveCount(0);

  await signIn(password);
  await expect(page.getByText(/Đăng nội dung sai/)).toBeVisible();
  const ask = async (message: string) => {
    await page.getByLabel("Lời nhắn cho quản trị viên").fill(message);
    await page.getByRole("button", { name: "Gửi yêu cầu mở khóa" }).click();
    await expect(page.getByText(/Đang chờ quản trị viên xử lý/)).toBeVisible();
    const rows = await waiting();
    expect(rows).toMatchObject([{ message, user: { id: locked.id } }]);
    return rows[0].id;
  };
  const id = await ask("Tôi đã gỡ nội dung");
  const rejected = await request.patch(`${baseUrl}/admin/account-unlock-requests/${id}/reject`, {
    headers,
    data: { reason: "Vẫn còn một bài" },
  });
  expect(rejected.ok()).toBe(true);

  const check = page.getByRole("button", { name: "Kiểm tra lại" });
  await check.click();
  await expect(page.getByText(/Vẫn còn một bài/)).toBeVisible();
  await ask("Đã gỡ nốt");
  await setStatus({ status: 0 });
  expect(await waiting()).toEqual([]);
  expect(await page.evaluate(() => JSON.stringify(localStorage))).not.toContain(password);

  await check.click();
  await expect(page).toHaveURL(/\/home/);
  await expect(page.getByRole("button", { name: "Tài khoản", exact: true })).toBeVisible();
});
