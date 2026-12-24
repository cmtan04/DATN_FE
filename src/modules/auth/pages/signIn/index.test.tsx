import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import axios from "axios";
import { AuthProvider } from "@app/providers/AuthProvider";
import { authApi } from "@modules/auth/api/auth.api";
import { userApi } from "@modules/user/api/user.api";
import { axiosClient } from "@/shared/services/axiosClient";
import { ADMIN_PORTAL_BLOCKED_MESSAGE } from "@/shared/utils/auth-validation";
import { persistAuthToken, getAccessToken } from "@/shared/services/auth.storage";
import { SignIn } from "./index";

vi.mock("@shared/components/FormInput/formInput", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  return {
    FormInput: ({
      label,
      name,
      placeholder,
      type,
      formItemProps,
    }: {
      label: string;
      name: string;
      placeholder?: string;
      type?: string;
      formItemProps?: Record<string, unknown>;
    }) => (
      <actual.Form.Item label={label} name={name} {...formItemProps}>
        <actual.Input type={type} placeholder={placeholder} />
      </actual.Form.Item>
    ),
  };
});

vi.mock("@shared/components/FormPassword/formPassword", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  return {
    FormPassword: ({
      label,
      name,
      placeholder,
      formItemProps,
    }: {
      label: string;
      name: string;
      placeholder?: string;
      formItemProps?: Record<string, unknown>;
    }) => (
      <actual.Form.Item label={label} name={name} {...formItemProps}>
        <actual.Input.Password placeholder={placeholder} />
      </actual.Form.Item>
    ),
  };
});

const renderSignIn = (initialPath = "/signin") => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={[initialPath]}>
            <Routes>
              <Route path="/signin" element={<SignIn />} />
              <Route path="/home" element={<div>Home Page</div>} />
              <Route path="/register-owner" element={<div>Owner Register</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
  return queryClient;
};

describe("SignIn & AuthProvider client scope guard (UC-01.1)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("signs in Customer with trimmed email and audience='client'", async () => {
    const user = userEvent.setup();
    const signInSpy = vi
      .spyOn(authApi, "signIn")
      .mockResolvedValue({ accessToken: "acc", refreshToken: "ref" });
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({
      id: 10,
      email: "user@example.com",
      userRole: 2,
      ownerRequestStatus: 0,
      profile: { fullName: "Nguyen User", phoneNumber: "0912345678" },
    });

    renderSignIn();

    await user.type(screen.getByLabelText("Email"), "  user@example.com  ");
    await user.type(screen.getByLabelText("Mật khẩu"), "Secret123");
    await user.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      expect(signInSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          email: "user@example.com",
          password: "Secret123",
        }),
      );
      expect(screen.getByText("Home Page")).toBeInTheDocument();
    });
    expect(getAccessToken()).toBe("acc");
  });

  it("blocks Admin role on sign-in and clears stored tokens", async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, "signIn").mockResolvedValue({
      accessToken: "admin-acc",
      refreshToken: "admin-ref",
    });
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({
      id: 1,
      email: "admin@example.com",
      userRole: 0,
      profile: { fullName: "System Admin", phoneNumber: "0912345678" },
    });

    renderSignIn();

    await user.type(screen.getByLabelText("Email"), "admin@example.com");
    await user.type(screen.getByLabelText("Mật khẩu"), "Admin123");
    await user.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(
        alerts.some((el) =>
          el.textContent?.includes(ADMIN_PORTAL_BLOCKED_MESSAGE),
        ),
      ).toBe(true);
    });
    expect(getAccessToken()).toBeNull();
  });

  it("surfaces exact backend error message when email is unverified", async () => {
    const user = userEvent.setup();
    const axiosErr = new axios.AxiosError(
      "Request failed with status code 401",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        data: { message: "Email is not verified" },
        status: 401,
        statusText: "Unauthorized",
        headers: {},
        config: {} as never,
      },
    );
    vi.spyOn(authApi, "signIn").mockRejectedValue(axiosErr);

    renderSignIn();

    await user.type(screen.getByLabelText("Email"), "pending@example.com");
    await user.type(screen.getByLabelText("Mật khẩu"), "Secret123");
    await user.click(screen.getByRole("button", { name: /Đăng nhập/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(
        alerts.some((el) => el.textContent?.includes("Email is not verified")),
      ).toBe(true);
    });
  });

  it("clears Admin tokens during session bootstrap", async () => {
    persistAuthToken({ accessToken: "stale-admin-acc", refreshToken: "ref" });
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({
      id: 1,
      email: "admin@example.com",
      userRole: 0,
      profile: { fullName: "Admin", phoneNumber: "0912345678" },
    });

    renderSignIn();

    await waitFor(() => {
      expect(getAccessToken()).toBeNull();
    });
  });

  it("injects audience='client' in authApi.signIn HTTP payload", async () => {
    const postSpy = vi
      .spyOn(axiosClient, "post")
      .mockResolvedValue({ data: { accessToken: "a", refreshToken: "r" } });

    await authApi.signIn({
      email: "user@example.com",
      password: "Secret123",
      rememberMe: true,
    });

    expect(postSpy).toHaveBeenCalledWith("/auth/sign-in", {
      email: "user@example.com",
      password: "Secret123",
      rememberMe: true,
      audience: "client",
    });
  });
});

describe("SignIn: locked account", () => {
  const request = {
    id: 5,
    message: "Tôi đã sửa",
    status: "PENDING",
    rejectReason: null as string | null,
    createdAt: "2026-12-23T04:00:00.000Z",
    decidedAt: null,
  };
  const lock = {
    reason: "Đăng nội dung sai" as string | null,
    lockedAt: "2026-12-23T03:00:00.000Z" as string | null,
    unlockRequest: null as typeof request | null,
  };
  const refusal = (status: number, data: object) =>
    Object.assign(new Error("refused"), {
      isAxiosError: true,
      config: { data: JSON.stringify({ password: "Secret123" }) },
      response: { status, data },
    });
  const locked = (changes: object = {}) =>
    refusal(401, {
      code: "AUTH_ACCOUNT_BLOCKED",
      message: "Tài khoản đã bị khóa",
      lock: { ...lock, ...changes },
    });
  const post = () => vi.mocked(axiosClient.post);
  const emailBox = () => screen.queryByLabelText("Email");
  const button = (name: string) => screen.getByRole("button", { name: new RegExp(name) });
  const box = () => screen.queryByLabelText("Lời nhắn cho quản trị viên");

  const signIn = async (error: unknown) => {
    vi.spyOn(axiosClient, "post").mockRejectedValueOnce(error);
    const client = renderSignIn();
    fireEvent.change(emailBox()!, { target: { value: "khach@stayhub.vn" } });
    fireEvent.change(screen.getByLabelText("Mật khẩu"), { target: { value: "Secret123" } });
    fireEvent.click(button("^Đăng nhập$"));
    return client;
  };
  const signInLocked = async (changes?: object) => {
    const client = await signIn(locked(changes));
    await screen.findByText(/bị khóa/);
    return client;
  };
  const ask = (message: string) => {
    fireEvent.change(box()!, { target: { value: message } });
    fireEvent.click(button("Gửi yêu cầu mở khóa"));
  };

  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("shows why instead of the form, keeping nothing in the browser", async () => {
    await signInLocked();
    expect(screen.getByText(/Đăng nội dung sai/)).toBeInTheDocument();
    expect(screen.getByText(/Tài khoản bị khóa từ 23\/12\/2026/)).toBeInTheDocument();
    expect(emailBox()).toBeNull();
    expect(screen.queryByText("Tài khoản đã bị khóa")).toBeNull();
    expect(screen.getByRole("region", { name: "Tài khoản bị khóa" })).toHaveFocus();
    expect(JSON.stringify({ ...localStorage, ...sessionStorage })).not.toContain("Secret123");
  });

  it("says so when no reason or time was saved", async () => {
    await signInLocked({ reason: null, lockedAt: null });
    expect(screen.getByText(/Không có lý do được lưu/)).toBeInTheDocument();
    expect(screen.getByText("Tài khoản đang bị khóa")).toBeInTheDocument();
  });

  it.each([
    ["a wrong password", { code: "AUTH_INVALID_CREDENTIALS", message: "Sai thông tin" }],
    ["an answer without the lock", { code: "AUTH_ACCOUNT_BLOCKED", message: "Sai thông tin" }],
  ])("keeps the form after %s", async (_, data) => {
    await signIn(refusal(401, data));
    expect((await screen.findAllByText("Sai thông tin")).length).toBeGreaterThan(0);
    expect(emailBox()).toHaveValue("khach@stayhub.vn");
    expect(box()).toBeNull();
  });

  it("sends one trimmed message, then waits, without caching the password", async () => {
    const client = await signInLocked();
    expect(box()).toHaveAttribute("maxlength", "1000");
    post().mockResolvedValueOnce({ data: request });
    ask("  Tôi đã sửa ");
    fireEvent.click(button("Gửi yêu cầu mở khóa"));
    expect(await screen.findByText(/Đang chờ quản trị viên/)).toBeInTheDocument();
    expect(box()).toBeNull();
    expect(post().mock.calls.slice(1)).toEqual([
      [
        "/auth/unlock-requests",
        { email: "khach@stayhub.vn", password: "Secret123", message: "Tôi đã sửa" },
      ],
    ]);
    await waitFor(() => expect(client.getMutationCache().getAll()).toEqual([]));
    expect(JSON.stringify(client.getQueryCache().getAll().map(({ state }) => state))).not.toContain("Secret123");
  });

  it("asks for a message", async () => {
    await signInLocked();
    ask("   ");
    expect(await screen.findByText("Vui lòng nhập lời nhắn.")).toBeInTheDocument();
    expect(post()).toHaveBeenCalledTimes(1);
  });

  it("shows why the last request was rejected, and lets them ask again", async () => {
    await signInLocked({
      unlockRequest: { ...request, status: "REJECTED", rejectReason: "Chưa đủ" },
    });
    expect(screen.getByText(/Chưa đủ/)).toBeInTheDocument();
    expect(screen.getByText(/Tôi đã sửa/)).toBeInTheDocument();
    expect(box()).toHaveValue("");
  });

  it.each([
    ["the reason given", refusal(409, { message: "Tài khoản này không bị khóa" }), /Tài khoản này không bị khóa/],
    ["a refused password", refusal(401, { message: "Sai thông tin" }), /Sai thông tin/],
    ["that the outcome is unknown", Object.assign(new Error("Network Error"), { isAxiosError: true }), /Chưa rõ kết quả/],
    ["an unknown outcome after a crash", refusal(500, { message: "Lỗi" }), /Chưa rõ kết quả/],
  ])("shows %s when sending fails, and keeps the message", async (_, error, text) => {
    const client = await signInLocked();
    post().mockRejectedValueOnce(error);
    ask("Xin mở");
    expect(await screen.findByText(text)).toBeInTheDocument();
    expect(box()).toHaveValue("Xin mở");
    await waitFor(() => expect(client.getMutationCache().getAll()).toEqual([]));
  });

  it("does not offer again a message that was sent without an answer", async () => {
    await signInLocked();
    post().mockRejectedValueOnce(Object.assign(new Error("Network Error"), { isAxiosError: true }));
    ask("Xin mở");
    await screen.findByText(/Chưa rõ kết quả/);
    for (const unlockRequest of [request, { ...request, status: "REJECTED", rejectReason: "Chưa đủ" }]) {
      post().mockRejectedValueOnce(locked({ unlockRequest }));
      fireEvent.click(button("Kiểm tra lại"));
      await screen.findByText(unlockRequest.rejectReason ? /Chưa đủ/ : /Đang chờ quản trị viên/);
    }
    expect(box()).toHaveValue("");
  });

  it("allows nothing else while sending or checking", async () => {
    await signInLocked();
    let refuse: (error: unknown) => void = () => undefined;
    const pending = () => post().mockReturnValueOnce(new Promise((_, reject) => (refuse = reject)));
    pending();
    ask("Xin mở");
    await waitFor(() => expect(button("Dùng tài khoản khác")).toBeDisabled());
    expect(button("Kiểm tra lại")).toBeDisabled();
    refuse(refusal(409, { message: "Chưa được" }));
    await waitFor(() => expect(button("Kiểm tra lại")).toBeEnabled());
    pending();
    fireEvent.click(button("Kiểm tra lại"));
    await waitFor(() => expect(button("Gửi yêu cầu mở khóa")).toBeDisabled());
    expect(button("Dùng tài khoản khác")).toBeDisabled();
    refuse(locked());
    await waitFor(() => expect(button("Dùng tài khoản khác")).toBeEnabled());
  });

  it("enters the site once unlocked", async () => {
    await signInLocked();
    post().mockResolvedValueOnce({ data: { accessToken: "a", refreshToken: "r" } });
    vi.spyOn(axiosClient, "get").mockResolvedValueOnce({
      data: { id: 2, email: "khach@stayhub.vn", userRole: 2 },
    });
    fireEvent.click(button("Kiểm tra lại"));
    expect(await screen.findByText("Home Page")).toBeInTheDocument();
    expect(post().mock.calls[1]).toEqual(post().mock.calls[0]);
  });

  it("shows the newest state when still locked", async () => {
    await signInLocked({ unlockRequest: request });
    post().mockRejectedValueOnce(
      locked({ unlockRequest: { ...request, status: "REJECTED", rejectReason: "Chưa đủ" } }),
    );
    fireEvent.click(button("Kiểm tra lại"));
    expect(await screen.findByText(/Chưa đủ/)).toBeInTheDocument();
    expect(screen.getByText("Tài khoản vẫn đang bị khóa.")).toBeInTheDocument();
  });

  it("returns to the form when refused for another reason", async () => {
    await signInLocked();
    post().mockRejectedValueOnce(refusal(401, { message: "Sai thông tin" }));
    fireEvent.click(button("Kiểm tra lại"));
    expect((await screen.findAllByText("Sai thông tin")).length).toBeGreaterThan(0);
    expect(emailBox()).toHaveValue("khach@stayhub.vn");
    expect(screen.getByLabelText("Mật khẩu")).toHaveValue("");
    await waitFor(() => expect(emailBox()).toHaveFocus());
  });

  it.each([
    ["too many tries", refusal(429, { message: "Thử lại sau" })],
    ["a crash", refusal(503, { message: "Thử lại sau" })],
    ["no answer", Object.assign(new Error("Network Error"), { isAxiosError: true }), /Không thể kết nối đến máy chủ/],
  ])("stays after %s", async (_, error, text: string | RegExp = "Thử lại sau") => {
    await signInLocked();
    post().mockRejectedValueOnce(error);
    fireEvent.click(button("Kiểm tra lại"));
    expect((await screen.findAllByText(text)).length).toBeGreaterThan(0);
    expect(screen.getByText(/Đăng nội dung sai/)).toBeInTheDocument();
  });

  it("forgets the account on leaving it", async () => {
    await signInLocked();
    post().mockRejectedValueOnce(refusal(429, { message: "Thử lại sau" }));
    fireEvent.click(button("Kiểm tra lại"));
    await screen.findAllByText("Thử lại sau");
    fireEvent.click(button("Dùng tài khoản khác"));
    expect(emailBox()).toHaveValue("");
    expect(screen.getByLabelText("Mật khẩu")).toHaveValue("");
    expect(screen.queryByText(/Đăng nội dung sai/)).toBeNull();
    expect(document.querySelector(".auth-page__alert")).toBeNull();
    await waitFor(() => expect(emailBox()).toHaveFocus());
  });
});
