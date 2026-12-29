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

describe("OwnerUpgradeSection authenticated upgrade (no OTP required)", () => {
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

  it("submits POST /users/me/owner-request directly without calling OTP APIs", async () => {
    const user = userEvent.setup();
    const customer: User = {
      id: 3,
      email: "cust@example.com",
      userRole: 2,
      ownerRequestStatus: 3,
      profile: { fullName: "Customer C", phoneNumber: "0912345678" },
    };

    const getOtpSpy = vi.spyOn(authApi, "getOtp");
    const verifyOtpSpy = vi.spyOn(authApi, "verifyOtp");
    const uploadSpy = vi
      .spyOn(uploadService, "uploadImageWithSignature")
      .mockResolvedValue("https://cdn.example.com/id-card.png");
    const submitSpy = vi
      .spyOn(userApi, "submitOwnerRequest")
      .mockResolvedValue({ ...customer, ownerRequestStatus: 1 });

    renderSection(customer);

    expect(screen.getByText("Bị từ chối", { exact: true })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Gửi mã OTP/i })).not.toBeInTheDocument();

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
      });
    });

    expect(getOtpSpy).not.toHaveBeenCalled();
    expect(verifyOtpSpy).not.toHaveBeenCalled();
  });
});
