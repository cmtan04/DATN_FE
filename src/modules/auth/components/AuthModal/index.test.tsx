import { describe, it, expect, vi, beforeEach } from "vitest";
import { act, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter } from "react-router-dom";
import { App as AntdApp } from "antd";
import { AuthProvider } from "@app/providers/AuthProvider";
import { useAuthModalStore } from "@shared/stores/authModal.store";
import { authApi } from "../../api/auth.api";
import { AuthModal } from "./index";

const renderAuthModal = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter>
            <AuthModal />
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("AuthModal parity and token fallback removal", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    useAuthModalStore.getState().closeAuthModal();
  });

  it("rejects forgot-password OTP step when verifyOtp omits resetToken (no mock-reset-token fallback)", async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, "getOtp").mockResolvedValue({ success: true, message: "Sent" });
    vi.spyOn(authApi, "verifyOtp").mockResolvedValue({
      success: true,
      message: "Verified",
    });

    useAuthModalStore.getState().openAuthModal("forgot-password");
    renderAuthModal();

    await user.type(screen.getByLabelText("Email đã đăng ký"), "u@example.com");
    await user.click(screen.getByRole("button", { name: "Gửi mã OTP" }));

    await waitFor(() => {
      expect(screen.getByText(/u@example.com/)).toBeInTheDocument();
    });

    const otpInputs = document.querySelectorAll(".ant-otp-input");
    for (let i = 0; i < 6; i += 1) {
      await user.type(otpInputs[i], String(i + 1));
    }
    await user.click(screen.getByRole("button", { name: "Xác thực OTP" }));

    await waitFor(() => {
      expect(screen.getByText("Không nhận được mã đặt lại mật khẩu.")).toBeInTheDocument();
    });
    expect(screen.queryByLabelText("Mật khẩu mới")).not.toBeInTheDocument();
  });

  it("rejects guest owner-register when verifyOtp omits token (no 'verified' fallback)", async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, "verifyOtp").mockResolvedValue({
      success: true,
      message: "Verified",
    });
    const registerSpy = vi.spyOn(authApi, "ownerRegister");

    useAuthModalStore.getState().openAuthModal("owner-register");
    renderAuthModal();

    await user.type(screen.getByLabelText("Họ và tên"), "Le Host");
    await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
    await user.type(screen.getByLabelText("Email"), "host@example.com");
    await user.type(screen.getByLabelText("Mật khẩu"), "HostPass1");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "HostPass1");
    await user.type(screen.getByLabelText("Mã OTP email"), "123456");
    await user.type(screen.getByLabelText("Tên cơ sở kinh doanh"), "StayHub Villa");
    await user.type(screen.getByLabelText("Địa chỉ cơ sở"), "10 Bach Dang");
    await user.click(screen.getByRole("button", { name: "Gửi hồ sơ chờ duyệt" }));

    await waitFor(() => {
      expect(screen.getByText("Không nhận được mã xác nhận OTP.")).toBeInTheDocument();
    });
    expect(registerSpy).not.toHaveBeenCalled();
  });

  it("validates PHONE_REGEX, PASSWORD_REGEX, and confirmPassword in signup mode", async () => {
    const user = userEvent.setup();
    const signUpSpy = vi.spyOn(authApi, "signUp");

    useAuthModalStore.getState().openAuthModal("signup");
    renderAuthModal();

    await user.type(screen.getByLabelText("Họ và tên"), "Nguyen Test");
    await user.type(screen.getByLabelText("Email"), "test@example.com");
    await user.type(screen.getByLabelText("Số điện thoại"), "12345");
    await user.type(screen.getByLabelText("Mật khẩu"), "abcdef");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "different1");
    await user.click(screen.getByRole("button", { name: /Tiếp tục/i }));

    await waitFor(() => {
      expect(screen.getByText("Số điện thoại Việt Nam không hợp lệ.")).toBeInTheDocument();
      expect(screen.getByText("Mật khẩu cần gồm cả chữ và số.")).toBeInTheDocument();
      expect(screen.getByText("Mật khẩu xác nhận không khớp.")).toBeInTheDocument();
    });
    expect(signUpSpy).not.toHaveBeenCalled();
  });

  it("shows the lock in place of the sign-in form, and forgets it when closed", async () => {
    const user = userEvent.setup();
    const signIn = vi.spyOn(authApi, "signIn").mockRejectedValue(
      Object.assign(new Error("refused"), {
        isAxiosError: true,
        response: {
          status: 401,
          data: {
            code: "AUTH_ACCOUNT_BLOCKED",
            message: "Tài khoản đã bị khóa",
            lock: { reason: "Đăng nội dung sai", lockedAt: null, unlockRequest: null },
          },
        },
      }),
    );
    useAuthModalStore.getState().openAuthModal("signin", "u@example.com");
    renderAuthModal();
    await user.type(screen.getByLabelText("Mật khẩu"), "Secret123");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));

    expect(await screen.findByText(/Đăng nội dung sai/)).toBeInTheDocument();
    expect(screen.queryByLabelText("Mật khẩu")).toBeNull();
    expect(screen.queryByText("Chào mừng trở lại")).toBeNull();
    expect(screen.queryByText("Tài khoản đã bị khóa")).toBeNull();

    act(() => useAuthModalStore.getState().closeAuthModal());
    act(() => useAuthModalStore.getState().openAuthModal("signin"));
    expect(await screen.findByLabelText("Mật khẩu")).toHaveValue("");
    expect(screen.queryByText(/Đăng nội dung sai/)).toBeNull();

    await user.type(screen.getByLabelText("Email"), "u@example.com");
    await user.type(screen.getByLabelText("Mật khẩu"), "Secret123");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
    await screen.findByText(/Đăng nội dung sai/);

    // Closed before the answer: nothing pops up over the page.
    const refusal = await signIn.mock.results[0].value.catch((error: unknown) => error);
    let refuse: () => void = () => undefined;
    signIn.mockReturnValueOnce(new Promise((_, reject) => (refuse = () => reject(refusal))));
    await user.click(screen.getByRole("button", { name: /Kiểm tra lại/ }));
    act(() => useAuthModalStore.getState().closeAuthModal());
    await act(async () => refuse());
    expect(document.querySelector(".ant-message-notice")).toBeNull();
    act(() => useAuthModalStore.getState().openAuthModal("signin", "u@example.com"));
    await user.type(await screen.findByLabelText("Mật khẩu"), "Secret123");
    await user.click(screen.getByRole("button", { name: "Đăng nhập" }));
    await screen.findByText(/Đăng nội dung sai/);

    signIn.mockResolvedValue({
      accessToken: "a",
      refreshToken: "r",
      user: { id: 2, email: "u@example.com", userRole: 2 } as never,
    });
    // Unlocked since: checking again signs in and closes the dialog.
    await user.click(screen.getByRole("button", { name: /Kiểm tra lại/ }));
    await waitFor(() => expect(useAuthModalStore.getState().mode).toBeNull());
  });
});
