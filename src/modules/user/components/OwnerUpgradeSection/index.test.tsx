import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp } from "antd";
import { authApi } from "@modules/auth/api/auth.api";
import { userApi } from "@modules/user/api/user.api";
import * as uploadService from "@/shared/services/upload.service";
import type { User } from "@/shared/types/user.types";
import { OwnerUpgradeSection } from "./index";

const renderSection = (userObj: User | null) => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <OwnerUpgradeSection user={userObj} />
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("OwnerUpgradeSection authenticated upgrade (UC-01.7 Path A)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it("shows approved badge for OWNER and blocks duplicate form", () => {
    renderSection({
      id: 1,
      email: "owner@example.com",
      userRole: 1,
      ownerRequestStatus: 2,
      profile: { fullName: "Owner A", phoneNumber: "0912345678" },
    });

    expect(screen.getByText(/Đã là Chủ nhà/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gửi hồ sơ/i })).not.toBeInTheDocument();
  });

  it("shows pending badge when ownerRequestStatus === 1", () => {
    renderSection({
      id: 2,
      email: "pending@example.com",
      userRole: 2,
      ownerRequestStatus: 1,
      profile: { fullName: "Pending User", phoneNumber: "0912345678" },
    });

    expect(screen.getByText(/Đang chờ duyệt/i)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gửi hồ sơ/i })).not.toBeInTheDocument();
  });

  it("verifies OWN OTP, uploads optional identityDoc image, and submits POST /users/me/owner-request", async () => {
    const user = userEvent.setup();
    const customer: User = {
      id: 3,
      email: "cust@example.com",
      userRole: 2,
      ownerRequestStatus: 3,
      profile: { fullName: "Customer C", phoneNumber: "0912345678" },
    };

    const getOtpSpy = vi
      .spyOn(authApi, "getOtp")
      .mockResolvedValue({ success: true, message: "OTP sent" });
    const verifyOtpSpy = vi.spyOn(authApi, "verifyOtp").mockResolvedValue({
      success: true,
      message: "OTP verified",
      resetToken: "own-verify-tok",
    });
    const uploadSpy = vi
      .spyOn(uploadService, "uploadImageWithSignature")
      .mockResolvedValue("https://cdn.example.com/id-card.png");
    const submitSpy = vi
      .spyOn(userApi, "submitOwnerRequest")
      .mockResolvedValue({ ...customer, ownerRequestStatus: 1 });

    renderSection(customer);

    expect(screen.getByText("Bị từ chối", { exact: true })).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Gửi mã OTP/i }));
    await waitFor(() => {
      expect(getOtpSpy).toHaveBeenCalledWith({
        email: "cust@example.com",
        purpose: "OWN",
      });
    });

    await user.type(screen.getByPlaceholderText(/Nhập 6 số OTP/i), "123456");
    await user.click(screen.getByRole("button", { name: /Xác thực OTP/i }));
    await waitFor(() => {
      expect(verifyOtpSpy).toHaveBeenCalledWith({
        email: "cust@example.com",
        otp: "123456",
        purpose: "OWN",
      });
    });

    const docFileInput = screen.getByLabelText(/Tải ảnh giấy tờ/i);
    const idFile = new File(["id"], "cccd.png", { type: "image/png" });
    fireEvent.change(docFileInput, { target: { files: [idFile] } });
    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(idFile);
    });

    await user.type(screen.getByLabelText(/Tên cơ sở kinh doanh/i), "Villa Biển Xanh");
    await user.type(screen.getByLabelText(/Địa chỉ kinh doanh/i), "12 Trần Phú, Đà Nẵng");
    await user.type(screen.getByLabelText(/Mô tả/i), "Homestay gần biển");

    await user.click(screen.getByRole("button", { name: /Gửi hồ sơ nâng cấp/i }));

    await waitFor(() => {
      expect(submitSpy).toHaveBeenCalledWith({
        businessName: "Villa Biển Xanh",
        businessAddress: "12 Trần Phú, Đà Nẵng",
        identityDocUrl: "https://cdn.example.com/id-card.png",
        description: "Homestay gần biển",
        verificationToken: "own-verify-tok",
      });
    });
  });
});
