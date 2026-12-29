import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import { authApi } from "@modules/auth/api/auth.api";
import { ForgotPassword } from "./index";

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

const renderForgotPassword = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <MemoryRouter initialEntries={["/forgot-password"]}>
          <Routes>
            <Route path="/forgot-password" element={<ForgotPassword />} />
            <Route path="/signin" element={<div>SignIn Screen</div>} />
          </Routes>
        </MemoryRouter>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("ForgotPassword 3-step RESET OTP flow (UC-01.5)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("sends RESET OTP, verifies OTP, enforces password complexity, and resets password to /signin", async () => {
    const user = userEvent.setup();
    const getOtpSpy = vi
      .spyOn(authApi, "getOtp")
      .mockResolvedValue({ success: true, message: "OTP sent" });
    const verifyOtpSpy = vi.spyOn(authApi, "verifyOtp").mockResolvedValue({
      success: true,
      message: "OTP verified",
      resetToken: "reset-tok-123",
    });
    const resetSpy = vi
      .spyOn(authApi, "resetPassword")
      .mockResolvedValue({ message: "Password reset successfully" });

    renderForgotPassword();

    await user.type(screen.getByLabelText("Email"), "  user@example.com  ");
    await user.click(screen.getByRole("button", { name: /Gửi OTP/i }));

    await waitFor(() => {
      expect(getOtpSpy).toHaveBeenCalledWith({
        email: "user@example.com",
        purpose: "RESET",
      });
    });

    const otpInputs = document.querySelectorAll<HTMLInputElement>(".ant-otp-input");
    await user.type(otpInputs[0], "654321");
    await user.click(screen.getByRole("button", { name: /Xác thực OTP/i }));

    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenCalledWith({
        email: "user@example.com",
        otp: "654321",
        purpose: "RESET",
      });
    });

    await user.type(screen.getByLabelText("Mật khẩu mới", { exact: true }), "123456");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "123456");
    await user.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }));

    expect(
      await screen.findByText(/ít nhất 1 chữ cái và 1 chữ số/i),
    ).toBeInTheDocument();
    expect(resetSpy).not.toHaveBeenCalled();

    const newPw = screen.getByLabelText("Mật khẩu mới", { exact: true });
    const confirmPw = screen.getByLabelText("Xác nhận mật khẩu");
    await user.clear(newPw);
    await user.clear(confirmPw);
    await user.type(newPw, "Strong123");
    await user.type(confirmPw, "Strong123");
    await user.click(screen.getByRole("button", { name: /Đặt lại mật khẩu/i }));

    await waitFor(() => {
      expect(resetSpy).toHaveBeenCalledWith({
        resetToken: "reset-tok-123",
        password: "Strong123",
      });
      expect(screen.getByText("SignIn Screen")).toBeInTheDocument();
    });
  });
});
