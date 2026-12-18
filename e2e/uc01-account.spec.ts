import { expect, test, type Page, type Route } from "@playwright/test";

const isApiRequest = (route: Route) =>
  ["xhr", "fetch", "eventsource"].includes(route.request().resourceType());

interface MockUserState {
  id: number;
  email: string;
  userRole: number;
  ownerRequestStatus: number;
  status: string;
  profile: {
    fullName: string;
    phoneNumber: string;
    avatarUrl?: string;
  };
}

async function setupApiMocks(
  page: Page,
  options?: {
    initialUser?: MockUserState;
    logoutStatus?: number;
    capture?: Record<string, unknown>;
  },
) {
  let currentUser: MockUserState = options?.initialUser ?? {
    id: 10,
    email: "customer@example.com",
    userRole: 2,
    ownerRequestStatus: 0,
    status: "ACTIVE",
    profile: {
      fullName: "Nguyen Khach",
      phoneNumber: "0912345678",
      avatarUrl: "https://cdn.example.com/old-avatar.png",
    },
  };

  await page.route("**/*", async (route) => {
    if (!isApiRequest(route)) {
      await route.fallback();
      return;
    }

    const req = route.request();
    const url = req.url();
    const method = req.method();
    const pathname = new URL(url).pathname;

    if (url.startsWith("https://api.cloudinary.com/")) {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          secure_url: "https://cdn.example.com/uploaded-avatar.png",
        }),
      });
      return;
    }

    if (pathname.endsWith("/auth/sign-in") && method === "POST") {
      const body = req.postDataJSON() as Record<string, unknown>;
      if (options?.capture) {
        options.capture.signInPayload = body;
      }
      if (body.email === "admin@example.com") {
        currentUser = {
          ...currentUser,
          id: 1,
          email: "admin@example.com",
          userRole: 0,
          profile: { fullName: "System Admin", phoneNumber: "0900000000" },
        };
      } else {
        currentUser = {
          id: 10,
          email: "customer@example.com",
          userRole: 2,
          ownerRequestStatus: 0,
          status: "ACTIVE",
          profile: {
            fullName: "Nguyen Khach",
            phoneNumber: "0912345678",
            avatarUrl: "https://cdn.example.com/old-avatar.png",
          },
        };
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Signed in",
          accessToken: "mock-access-token",
          refreshToken: "mock-refresh-token",
        }),
      });
      return;
    }

    if (pathname.endsWith("/auth/logout") && method === "POST") {
      if (options?.capture) {
        options.capture.logoutPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: options?.logoutStatus ?? 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Logged out" }),
      });
      return;
    }

    if (pathname.endsWith("/auth/sign-up") && method === "POST") {
      if (options?.capture) {
        options.capture.signUpPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({ message: "Registration successful" }),
      });
      return;
    }

    if (pathname.endsWith("/auth/verify-email") && method === "POST") {
      if (options?.capture) {
        options.capture.verifyEmailPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "Email verified" }),
      });
      return;
    }

    if (pathname.endsWith("/auth/owner-register") && method === "POST") {
      if (options?.capture) {
        options.capture.ownerRegisterPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          message: "Submitted",
          applicationId: 901,
          ownerRequestStatus: 1,
        }),
      });
      return;
    }

    if (pathname.endsWith("/otp/send") && method === "POST") {
      if (options?.capture) {
        options.capture.otpSendPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ success: true, message: "OTP sent" }),
      });
      return;
    }

    if (pathname.endsWith("/otp/verify") && method === "POST") {
      const body = req.postDataJSON() as Record<string, unknown>;
      if (options?.capture) {
        options.capture.otpVerifyPayload = body;
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({
          success: true,
          message: "OTP verified",
          resetToken:
            body.purpose === "OWN" ? "own-token-e2e" : "reset-token-e2e",
        }),
      });
      return;
    }

    if (pathname.endsWith("/auth/reset-password") && method === "POST") {
      if (options?.capture) {
        options.capture.resetPasswordPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Password reset" }),
      });
      return;
    }

    if (pathname.endsWith("/users/me") && method === "GET") {
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(currentUser),
      });
      return;
    }

    if (pathname.endsWith("/users/me") && method === "PATCH") {
      const patch = req.postDataJSON() as Partial<MockUserState["profile"]>;
      if (options?.capture) {
        options.capture.updateProfilePayload = patch;
      }
      currentUser = {
        ...currentUser,
        profile: {
          ...currentUser.profile,
          ...patch,
        },
      };
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(currentUser),
      });
      return;
    }

    if (pathname.endsWith("/users/me/change-password") && method === "POST") {
      if (options?.capture) {
        options.capture.changePasswordPayload = req.postDataJSON();
      }
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify({ message: "Password changed" }),
      });
      return;
    }

    if (pathname.endsWith("/users/me/owner-request") && method === "POST") {
      if (options?.capture) {
        options.capture.ownerUpgradePayload = req.postDataJSON();
      }
      currentUser = {
        ...currentUser,
        ownerRequestStatus: 1,
      };
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify(currentUser),
      });
      return;
    }

    if (pathname.endsWith("/upload/signature") && method === "POST") {
      await route.fulfill({
        status: 201,
        contentType: "application/json",
        body: JSON.stringify({
          cloudName: "demo",
          apiKey: "key-1",
          timestamp: 1730000000,
          signature: "sig-1",
          folder: "stayhub/general",
          resourceType: "image",
          uploadUrl: "https://api.cloudinary.com/v1_1/demo/image/upload",
          maxFileSize: 10485760,
          allowedMimeTypes: ["image/jpeg", "image/png", "image/webp"],
        }),
      });
      return;
    }

    if (pathname.includes("/notifications/stream")) {
      await route.fulfill({
        status: 200,
        contentType: "text/event-stream",
        body: "",
      });
      return;
    }

    if (pathname.includes("/notifications")) {
      const includeUnreadCount = new URL(route.request().url()).searchParams.has(
        "includeUnreadCount",
      );
      await route.fulfill({
        status: 200,
        contentType: "application/json",
        body: JSON.stringify(
          includeUnreadCount ? { items: [], unreadCount: 0 } : [],
        ),
      });
      return;
    }

    await route.fulfill({
      status: 200,
      contentType: "application/json",
      body: JSON.stringify({ data: [], items: [], meta: { total: 0 } }),
    });
  });
}

test.describe("fe-datn UC-01 Account Management E2E", () => {
  test("keeps sign-in field backgrounds uniform during Chromium autofill", async ({
    page,
  }) => {
    await setupApiMocks(page);
    await page.goto("/signin");

    const session = await page.context().newCDPSession(page);
    await session.send("DOM.enable");
    await session.send("CSS.enable");
    const { root } = await session.send("DOM.getDocument");

    for (const field of [
      { name: "Email", type: "email", value: "customer@example.com" },
      { name: "Mật khẩu", type: "password", value: "Secret123" },
    ]) {
      const input = page.getByLabel(field.name, { exact: true });
      await input.fill(field.value);
      await input.blur();

      const { nodeId } = await session.send("DOM.querySelector", {
        nodeId: root.nodeId,
        selector: `.auth-page input[type="${field.type}"]`,
      });
      await session.send("CSS.forcePseudoState", {
        nodeId,
        forcedPseudoClasses: ["autofill"],
      });

      const background = await input
        .locator("..")
        .evaluate((wrapper) => getComputedStyle(wrapper).backgroundColor);
      await expect(input).toHaveCSS(
        "box-shadow",
        `${background} 0px 0px 0px 1000px inset`,
      );
    }
  });

  test("UC-01.1: signs in Customer with client audience and rejects Admin role", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { capture });

    await page.goto("/signin");
    await page.getByLabel("Email").fill("admin@example.com");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("Admin123");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();

    await expect(
      page.locator(".ant-alert").getByText(/Quản trị viên/i),
    ).toBeVisible();
    const adminToken = await page.evaluate(() =>
      localStorage.getItem("accessToken"),
    );
    expect(adminToken).toBeNull();

    await page.getByLabel("Email").fill("customer@example.com");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("Secret123");
    await page.getByRole("button", { name: "Đăng nhập", exact: true }).click();

    await expect(page).toHaveURL(/\/home/);
    await expect(page.getByRole("button", { name: "Tài khoản" })).toBeVisible();
    expect(capture.signInPayload).toEqual({
      email: "customer@example.com",
      password: "Secret123",
      rememberMe: false,
      audience: "client",
    });
  });

  test("UC-01.2: logs out cleanly even when POST /auth/logout returns 401", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { logoutStatus: 401, capture });

    await page.goto("/home");
    await page.evaluate(() => {
      localStorage.setItem("accessToken", "e2e-acc");
      localStorage.setItem("refreshToken", "e2e-ref");
    });

    await page.goto("/user/profile");
    await expect(page.getByRole("button", { name: "Tài khoản" })).toBeVisible();

    await page.getByRole("button", { name: "Tài khoản" }).click();
    await page.getByText("Đăng xuất").click();

    await expect(page).toHaveURL(/\/home/);
    expect(capture.logoutPayload).toEqual({ refreshToken: "e2e-ref" });
    const tokenAfter = await page.evaluate(() =>
      localStorage.getItem("accessToken"),
    );
    expect(tokenAfter).toBeNull();
  });

  test("UC-01.3 & UC-01.4: views/edits profile without bio or fake stats, uploads avatar, and changes password", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { capture });

    await page.goto("/home");
    await page.evaluate(() => {
      localStorage.setItem("accessToken", "e2e-acc");
      localStorage.setItem("refreshToken", "e2e-ref");
    });

    await page.goto("/user/profile");
    await expect(page.getByText("Người dùng", { exact: true })).toBeVisible();
    await expect(page.getByText("Chuyến đã đặt")).toHaveCount(0);

    await page.getByRole("button", { name: "Chỉnh sửa" }).click();
    await expect(page.getByLabel("Email")).toBeDisabled();
    await page.getByLabel("Họ và tên").fill("Nguyen Khach Moi");
    await page.getByLabel("Số điện thoại").fill("0987654321");
    await page.getByRole("button", { name: "Lưu thay đổi" }).click();

    await expect.poll(() => capture.updateProfilePayload).toEqual({
      fullName: "Nguyen Khach Moi",
      phoneNumber: "0987654321",
    });

    await page
      .locator('input[aria-label="Tải ảnh đại diện"]')
      .setInputFiles({
        name: "avatar.png",
        mimeType: "image/png",
        buffer: Buffer.from("png-bytes"),
      });

    await expect.poll(() => capture.updateProfilePayload).toEqual({
      avatarUrl: "https://cdn.example.com/uploaded-avatar.png",
    });

    await page.getByText("Đổi mật khẩu").click();
    await page.getByLabel("Mật khẩu hiện tại").fill("OldPass1");
    await page
      .getByLabel("Mật khẩu mới", { exact: true })
      .fill("NewPass2");
    await page.getByLabel("Xác nhận mật khẩu mới").fill("NewPass2");
    await page.getByRole("button", { name: "Cập nhật mật khẩu" }).click();

    await expect.poll(() => capture.changePasswordPayload).toEqual({
      currentPassword: "OldPass1",
      newPassword: "NewPass2",
      confirmPassword: "NewPass2",
    });
  });

  test("UC-01.5: completes 3-step forgot password RESET OTP flow", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { capture });

    await page.goto("/forgot-password");
    await page.getByLabel("Email").fill("reset@example.com");
    await page.getByRole("button", { name: "Gửi OTP" }).click();

    await expect.poll(() => capture.otpSendPayload).toEqual({
      email: "reset@example.com",
      purpose: "RESET",
    });

    await page.locator(".ant-otp-input").first().fill("1");
    await page.locator(".ant-otp-input").nth(1).fill("2");
    await page.locator(".ant-otp-input").nth(2).fill("3");
    await page.locator(".ant-otp-input").nth(3).fill("4");
    await page.locator(".ant-otp-input").nth(4).fill("5");
    await page.locator(".ant-otp-input").nth(5).fill("6");
    await page.getByRole("button", { name: "Xác thực OTP" }).click();

    await expect.poll(() => capture.otpVerifyPayload).toEqual({
      email: "reset@example.com",
      otp: "123456",
      purpose: "RESET",
    });

    await page
      .getByLabel("Mật khẩu mới", { exact: true })
      .fill("Strong123");
    await page.getByLabel("Xác nhận mật khẩu").fill("Strong123");
    await page.getByRole("button", { name: "Đặt lại mật khẩu" }).click();

    await expect(page).toHaveURL(/\/signin/);
    expect(capture.resetPasswordPayload).toEqual({
      resetToken: "reset-token-e2e",
      password: "Strong123",
    });
  });

  test("UC-01.6: registers Customer and completes 6-digit REG Email OTP verification", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { capture });

    await page.goto("/signup");
    await page.getByLabel("Họ tên").fill("Tran Moi");
    await page.getByLabel("Email").fill("new@example.com");
    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("Secret123");
    await page.getByLabel("Xác nhận mật khẩu").fill("Secret123");
    await page.getByRole("checkbox").check();
    await page.getByRole("button", { name: "Đăng ký", exact: true }).click();

    await expect.poll(() => capture.signUpPayload).toEqual({
      fullName: "Tran Moi",
      email: "new@example.com",
      phoneNumber: "0912345678",
      password: "Secret123",
    });
    expect(
      await page.evaluate(() => localStorage.getItem("accessToken")),
    ).toBeNull();

    await page.locator(".ant-otp-input").first().fill("6");
    await page.locator(".ant-otp-input").nth(1).fill("5");
    await page.locator(".ant-otp-input").nth(2).fill("4");
    await page.locator(".ant-otp-input").nth(3).fill("3");
    await page.locator(".ant-otp-input").nth(4).fill("2");
    await page.locator(".ant-otp-input").nth(5).fill("1");
    await page.getByRole("button", { name: "Xác thực email" }).click();

    await expect(page).toHaveURL(/\/signin/);
    expect(capture.verifyEmailPayload).toEqual({
      email: "new@example.com",
      otp: "654321",
    });
  });

  test("UC-01.7 Path A: upgrades logged-in Customer to Owner via OWN OTP", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { capture });

    await page.goto("/home");
    await page.evaluate(() => {
      localStorage.setItem("accessToken", "e2e-acc");
      localStorage.setItem("refreshToken", "e2e-ref");
    });

    await page.goto("/user/profile#owner-upgrade");
    await page.getByRole("button", { name: "Gửi mã OTP" }).click();
    await expect.poll(() => capture.otpSendPayload).toEqual({
      email: "customer@example.com",
      purpose: "OWN",
    });

    await page.getByPlaceholder("Nhập 6 số OTP").fill("123456");
    await page.getByRole("button", { name: "Xác thực OTP" }).click();
    await expect.poll(() => capture.otpVerifyPayload).toEqual({
      email: "customer@example.com",
      otp: "123456",
      purpose: "OWN",
    });

    await page.getByLabel("Tên cơ sở kinh doanh").fill("Homestay E2E");
    await page.getByLabel("Địa chỉ kinh doanh").fill("10 Bach Dang");
    await page
      .getByLabel("URL giấy tờ định danh (tùy chọn)")
      .fill("https://cdn.example.com/id.png");
    await page
      .getByRole("button", { name: "Gửi hồ sơ nâng cấp Chủ nhà" })
      .click();

    await expect(page.getByText("Đang chờ duyệt", { exact: true })).toBeVisible();
    expect(capture.ownerUpgradePayload).toEqual({
      businessName: "Homestay E2E",
      businessAddress: "10 Bach Dang",
      identityDocUrl: "https://cdn.example.com/id.png",
      verificationToken: "own-token-e2e",
    });
  });

  test("UC-01.7 Path B: registers Guest visitor directly as Owner via /register-owner", async ({
    page,
  }) => {
    const capture: Record<string, unknown> = {};
    await setupApiMocks(page, { capture });

    await page.goto("/register-owner");
    await page.getByLabel("Họ tên").fill("Le Chu Nha");
    await page.getByLabel("Email").fill("host@example.com");
    await page.getByRole("button", { name: "Gửi mã OTP" }).click();
    await expect.poll(() => capture.otpSendPayload).toEqual({
      email: "host@example.com",
      purpose: "OWN",
    });

    await page.getByPlaceholder("Nhập 6 số OTP").fill("888999");
    await page.getByRole("button", { name: "Xác thực OTP" }).click();
    await expect.poll(() => capture.otpVerifyPayload).toEqual({
      email: "host@example.com",
      otp: "888999",
      purpose: "OWN",
    });

    await page.getByLabel("Số điện thoại").fill("0912345678");
    await page.getByLabel("Mật khẩu", { exact: true }).fill("HostPass1");
    await page.getByLabel("Xác nhận mật khẩu").fill("HostPass1");
    await page.getByLabel("Tên cơ sở kinh doanh").fill("Host Villa");
    await page.getByLabel("Địa chỉ kinh doanh").fill("01 Le Loi");
    await page
      .getByLabel("URL giấy tờ định danh (tùy chọn)")
      .fill("https://cdn.example.com/doc.jpg");
    await page
      .getByRole("button", { name: "Hoàn tất đăng ký chủ nhà" })
      .click();

    await expect(
      page.getByText("Hồ sơ Chủ nhà đang chờ duyệt"),
    ).toBeVisible();
    expect(capture.ownerRegisterPayload).toEqual({
      fullName: "Le Chu Nha",
      email: "host@example.com",
      phoneNumber: "0912345678",
      password: "HostPass1",
      businessName: "Host Villa",
      businessAddress: "01 Le Loi",
      identityDocUrl: "https://cdn.example.com/doc.jpg",
      verificationToken: "own-token-e2e",
    });
  });
});
