import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import axios from "axios";
import { AuthProvider } from "@app/providers/AuthProvider";
import { authApi } from "@modules/auth/api/auth.api";
import { getAccessToken } from "@/shared/services/auth.storage";
import { SignUp } from "./index";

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

const renderSignUp = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/signup"]}>
            <Routes>
              <Route path="/signup" element={<SignUp />} />
              <Route path="/signin" element={<div>SignIn Screen</div>} />
              <Route path="/register-owner" element={<div>Owner Register Screen</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("SignUp 2-step registration & Email OTP verification (UC-01.6)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("blocks weak password lacking letter+digit before calling API", async () => {
    const user = userEvent.setup();
    const signUpSpy = vi.spyOn(authApi, "signUp");

    renderSignUp();

    await user.type(screen.getByLabelText("Họ tên"), "Nguyen Van A");
    await user.type(screen.getByLabelText("Email"), "new@example.com");
    await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
    await user.type(screen.getByLabelText("Mật khẩu"), "123456");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "123456");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Đăng ký/i }));

    expect(
      await screen.findByText(/ít nhất 1 chữ cái và 1 chữ số/i),
    ).toBeInTheDocument();
    expect(signUpSpy).not.toHaveBeenCalled();
  });

  it("transitions to 6-digit REG Email OTP step without persisting tokens, then verifies email to /signin", async () => {
    const user = userEvent.setup();
    const signUpSpy = vi
      .spyOn(authApi, "signUp")
      .mockResolvedValue({ message: "Registration successful" });
    const verifyEmailSpy = vi
      .spyOn(authApi, "verifyEmail")
      .mockResolvedValue({ success: true, message: "Verified" });

    renderSignUp();

    await user.type(screen.getByLabelText("Họ tên"), "  Nguyen Van A  ");
    await user.type(screen.getByLabelText("Email"), "  new@example.com  ");
    await user.type(screen.getByLabelText("Số điện thoại"), "  0912345678  ");
    await user.type(screen.getByLabelText("Mật khẩu"), "Secret123");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "Secret123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Đăng ký/i }));

    await waitFor(() => {
      expect(signUpSpy).toHaveBeenCalledWith({
        fullName: "Nguyen Van A",
        email: "new@example.com",
        phoneNumber: "0912345678",
        password: "Secret123",
      });
    });

    expect(getAccessToken()).toBeNull();
    const verifyBtn = await screen.findByRole("button", {
      name: /Xác thực email/i,
    });

    const otpInputs = document.querySelectorAll<HTMLInputElement>(".ant-otp-input");
    expect(otpInputs.length).toBe(6);
    await user.type(otpInputs[0], "123456");
    await user.click(verifyBtn);

    await waitFor(() => {
      expect(verifyEmailSpy).toHaveBeenCalledWith({
        email: "new@example.com",
        otp: "123456",
      });
      expect(screen.getByText("SignIn Screen")).toBeInTheDocument();
    });
  });

  it("shows exact backend 409 conflict error when email is already registered", async () => {
    const user = userEvent.setup();
    const conflictErr = new axios.AxiosError(
      "Request failed with status code 409",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        data: { message: "Email đã được đăng ký" },
        status: 409,
        statusText: "Conflict",
        headers: {},
        config: {} as never,
      },
    );
    vi.spyOn(authApi, "signUp").mockRejectedValue(conflictErr);

    renderSignUp();

    await user.type(screen.getByLabelText("Họ tên"), "Nguyen Van A");
    await user.type(screen.getByLabelText("Email"), "dup@example.com");
    await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
    await user.type(screen.getByLabelText("Mật khẩu"), "Secret123");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "Secret123");
    await user.click(screen.getByRole("checkbox"));
    await user.click(screen.getByRole("button", { name: /Đăng ký/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(
        alerts.some((el) => el.textContent?.includes("Email đã được đăng ký")),
      ).toBe(true);
    });
  });
});
