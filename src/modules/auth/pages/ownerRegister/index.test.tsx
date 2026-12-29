import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import { AuthProvider } from "@app/providers/AuthProvider";
import { authApi } from "@modules/auth/api/auth.api";
import { userApi } from "@modules/user/api/user.api";
import * as uploadService from "@/shared/services/upload.service";
import { persistAuthToken } from "@/shared/services/auth.storage";
import { OwnerRegister } from "./index";

vi.mock("@shared/components/FormInput/formInput", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  return {
    FormInput: ({
      label,
      name,
      placeholder,
      type,
      inputProps,
      formItemProps,
    }: {
      label: string;
      name: string;
      placeholder?: string;
      type?: string;
      inputProps?: Record<string, unknown>;
      formItemProps?: Record<string, unknown>;
    }) => (
      <actual.Form.Item label={label} name={name} {...formItemProps}>
        <actual.Input type={type} placeholder={placeholder} {...inputProps} />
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

const renderOwnerRegister = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/register-owner"]}>
            <Routes>
              <Route path="/register-owner" element={<OwnerRegister />} />
              <Route path="/user/profile" element={<div>Profile Target</div>} />
              <Route path="/signin" element={<div>SignIn Screen</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("OwnerRegister public visitor flow (UC-01.7 Path B)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("redirects signed-in Customer to /user/profile#owner-upgrade", async () => {
    persistAuthToken({ accessToken: "acc", refreshToken: "ref" });
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({
      id: 7,
      email: "user@example.com",
      userRole: 2,
      ownerRequestStatus: 0,
      profile: { fullName: "Customer", phoneNumber: "0912345678" },
    });

    renderOwnerRegister();

    expect(await screen.findByText("Profile Target")).toBeInTheDocument();
  });

  it("verifies OWN OTP, invalidates verificationToken if email changes, uses URL-only identityDocUrl without upload signature, and submits /auth/owner-register", async () => {
    const user = userEvent.setup();
    const uploadSpy = vi.spyOn(uploadService, "uploadImageWithSignature");
    const getOtpSpy = vi
      .spyOn(authApi, "getOtp")
      .mockResolvedValue({ success: true, message: "Sent" });
    const verifyOtpSpy = vi.spyOn(authApi, "verifyOtp").mockResolvedValue({
      success: true,
      message: "Verified",
      resetToken: "guest-own-token",
    });
    const registerSpy = vi.spyOn(authApi, "ownerRegister").mockResolvedValue({
      message: "Submitted",
      applicationId: 88,
      ownerRequestStatus: 1,
    });

    renderOwnerRegister();

    const emailInput = screen.getByLabelText("Email");
    await user.type(emailInput, "host@example.com");
    await user.click(screen.getByRole("button", { name: /Gửi mã OTP/i }));

    await waitFor(() => {
      expect(getOtpSpy).toHaveBeenCalledWith({
        email: "host@example.com",
        purpose: "OWN",
      });
    });

    await user.type(screen.getByPlaceholderText(/Nhập 6 số OTP/i), "112233");
    await user.click(screen.getByRole("button", { name: /Xác thực OTP/i }));
    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenCalledWith({
        email: "host@example.com",
        otp: "112233",
        purpose: "OWN",
      });
    });

    // Editing email invalidates previous OTP verification token
    await user.clear(emailInput);
    await user.type(emailInput, "host2@example.com");

    await user.type(screen.getByLabelText("Họ tên"), "Le Chu Nha");
    await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
    await user.type(screen.getByLabelText("Mật khẩu", { exact: true }), "HostPass1");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "HostPass1");
    await user.type(screen.getByLabelText("Tên cơ sở kinh doanh"), "StayHub Da Lat");
    await user.type(screen.getByLabelText("Địa chỉ kinh doanh"), "01 Le Loi");
    await user.type(
      screen.getByLabelText(/URL giấy tờ định danh/i),
      "https://docs.example.com/cccd.jpg",
    );
    await user.click(screen.getByRole("button", { name: /Hoàn tất đăng ký chủ nhà/i }));

    await waitFor(() => {
      const alerts = screen.getAllByRole("alert");
      expect(
        alerts.some((el) =>
          el.textContent?.includes("Vui lòng xác thực Email OTP"),
        ),
      ).toBe(true);
    });
    expect(registerSpy).not.toHaveBeenCalled();

    // Re-verify OTP for host2@example.com
    await user.click(screen.getByRole("button", { name: /Gửi mã OTP/i }));
    await user.clear(screen.getByPlaceholderText(/Nhập 6 số OTP/i));
    await user.type(screen.getByPlaceholderText(/Nhập 6 số OTP/i), "445566");
    await user.click(screen.getByRole("button", { name: /Xác thực OTP/i }));
    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenLastCalledWith({
        email: "host2@example.com",
        otp: "445566",
        purpose: "OWN",
      });
    });

    await user.click(screen.getByRole("button", { name: /Hoàn tất đăng ký chủ nhà/i }));

    await waitFor(() => {
      expect(registerSpy).toHaveBeenCalledWith(
        expect.objectContaining({
          fullName: "Le Chu Nha",
          email: "host2@example.com",
          phoneNumber: "0912345678",
          password: "HostPass1",
          businessName: "StayHub Da Lat",
          businessAddress: "01 Le Loi",
          identityDocUrl: "https://docs.example.com/cccd.jpg",
          verificationToken: "guest-own-token",
        }),
      );
      expect(
        screen.getByText("Đang chờ duyệt", { exact: true }),
      ).toBeInTheDocument();
    });
    expect(uploadSpy).not.toHaveBeenCalled();
  });

  it("recovers from expired OTP on submit by unlocking OTP re-verification while preserving form fields", async () => {
    const user = userEvent.setup();
    vi.spyOn(authApi, "getOtp").mockResolvedValue({ success: true, message: "Sent" });
    vi.spyOn(authApi, "verifyOtp").mockResolvedValue({
      success: true,
      message: "Verified",
      resetToken: "expired-token",
    });
    vi.spyOn(authApi, "ownerRegister").mockRejectedValueOnce(
      new Error("OTP đã hết hạn"),
    );

    renderOwnerRegister();

    await user.type(screen.getByLabelText("Email"), "retry@example.com");
    await user.click(screen.getByRole("button", { name: /Gửi mã OTP/i }));
    await user.type(screen.getByPlaceholderText(/Nhập 6 số OTP/i), "123456");
    await user.click(screen.getByRole("button", { name: /Xác thực OTP/i }));

    await user.type(screen.getByLabelText("Họ tên"), "Nguyen Retry");
    await user.type(screen.getByLabelText("Số điện thoại"), "0912345678");
    await user.type(screen.getByLabelText("Mật khẩu", { exact: true }), "RetryPass1");
    await user.type(screen.getByLabelText("Xác nhận mật khẩu"), "RetryPass1");
    await user.type(screen.getByLabelText("Tên cơ sở kinh doanh"), "Retry Villa");
    await user.type(screen.getByLabelText("Địa chỉ kinh doanh"), "99 Retry St");
    await user.click(screen.getByRole("button", { name: /Hoàn tất đăng ký chủ nhà/i }));

    await waitFor(() => {
      expect(screen.getByRole("button", { name: /Gửi mã OTP/i })).toBeEnabled();
      expect(screen.getByLabelText("Tên cơ sở kinh doanh")).toHaveValue("Retry Villa");
      expect(screen.getByLabelText("Địa chỉ kinh doanh")).toHaveValue("99 Retry St");
      expect(screen.getByPlaceholderText(/Nhập 6 số OTP/i)).toHaveValue("");
    });
  });
});
