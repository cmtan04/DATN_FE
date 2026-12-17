import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import { AuthProvider } from "@app/providers/AuthProvider";
import { userApi } from "@modules/user/api/user.api";
import * as uploadService from "@/shared/services/upload.service";
import { persistAuthToken } from "@/shared/services/auth.storage";
import type { User } from "@/shared/types/user.types";
import { ProfilePage } from "./index";

vi.mock("@shared/components/FormInput/formInput", async () => {
  const actual = await vi.importActual<typeof import("antd")>("antd");
  return {
    FormInput: ({
      label,
      name,
      disabled,
      readOnly,
      placeholder,
      formItemProps,
    }: {
      label: string;
      name: string;
      disabled?: boolean;
      readOnly?: boolean;
      placeholder?: string;
      formItemProps?: Record<string, unknown>;
    }) => (
      <actual.Form.Item label={label} name={name} {...formItemProps}>
        <actual.Input
          disabled={disabled}
          readOnly={readOnly}
          placeholder={placeholder}
        />
      </actual.Form.Item>
    ),
  };
});

const baseCustomer: User = {
  id: 5,
  email: "customer@example.com",
  userRole: 2,
  ownerRequestStatus: 0,
  status: "ACTIVE",
  profile: {
    fullName: "Tran Thi B",
    phoneNumber: "0912345678",
    avatarUrl: "https://cdn.example.com/old-avatar.png",
  },
};

const renderProfilePage = () => {
  const queryClient = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });

  return render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/user/profile"]}>
            <Routes>
              <Route path="/user/profile" element={<ProfilePage />} />
              <Route path="/user/bookings" element={<div>Bookings</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("ProfilePage & PersonalInfoForm (UC-01.4)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
    persistAuthToken({ accessToken: "acc", refreshToken: "ref" });
  });

  it("renders avatar, honest role badge without bio or hardcoded stats, and keeps email disabled in edit mode", async () => {
    const user = userEvent.setup();
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue(baseCustomer);

    renderProfilePage();

    expect(await screen.findByText("customer@example.com")).toBeInTheDocument();
    expect(screen.getByText("Người dùng")).toBeInTheDocument();
    expect(screen.queryByText("Quản trị viên")).not.toBeInTheDocument();
    expect(screen.queryByText("Chuyến đã đặt")).not.toBeInTheDocument();
    expect(screen.queryByLabelText(/Giới thiệu|bio/i)).not.toBeInTheDocument();

    const avatarImg = document.querySelector<HTMLImageElement>(".profile-hero__avatar-wrap img");
    expect(avatarImg?.src).toBe("https://cdn.example.com/old-avatar.png");

    await user.click(screen.getByRole("button", { name: /Chỉnh sửa/i }));
    const emailInput = screen.getByLabelText("Email") as HTMLInputElement;
    expect(emailInput).toBeDisabled();
  });

  it("blocks redundant PATCH on unchanged values and rejects invalid phone number", async () => {
    const user = userEvent.setup();
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue(baseCustomer);
    const updateSpy = vi.spyOn(userApi, "updateCurrentUser");

    renderProfilePage();

    await user.click(await screen.findByRole("button", { name: /Chỉnh sửa/i }));
    await user.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    expect(await screen.findByText(/Không có thay đổi/i)).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();

    await user.click(screen.getByRole("button", { name: /Chỉnh sửa/i }));
    const phoneInput = screen.getByLabelText("Số điện thoại");
    await user.clear(phoneInput);
    await user.type(phoneInput, "123");
    await user.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    expect(await screen.findByText(/Số điện thoại.*không hợp lệ/i)).toBeInTheDocument();
    expect(updateSpy).not.toHaveBeenCalled();
  });

  it("uploads valid avatar image and saves updated profile fields", async () => {
    const user = userEvent.setup();
    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue(baseCustomer);
    const uploadSpy = vi
      .spyOn(uploadService, "uploadImageWithSignature")
      .mockResolvedValue("https://cdn.example.com/new-avatar.png");
    const updateSpy = vi
      .spyOn(userApi, "updateCurrentUser")
      .mockImplementation(async (payload) => ({
        ...baseCustomer,
        profile: {
          fullName: payload.fullName ?? baseCustomer.profile!.fullName,
          phoneNumber: payload.phoneNumber ?? baseCustomer.profile!.phoneNumber,
          avatarUrl: payload.avatarUrl ?? baseCustomer.profile!.avatarUrl,
        },
      }));

    renderProfilePage();

    const fileInput = await screen.findByLabelText(/Tải ảnh đại diện/i);
    const pngFile = new File(["avatar-bytes"], "avatar.png", {
      type: "image/png",
    });
    fireEvent.change(fileInput, { target: { files: [pngFile] } });

    await waitFor(() => {
      expect(uploadSpy).toHaveBeenCalledWith(pngFile);
      expect(updateSpy).toHaveBeenCalledWith({
        avatarUrl: "https://cdn.example.com/new-avatar.png",
      });
    });

    await user.click(screen.getByRole("button", { name: /Chỉnh sửa/i }));
    const nameInput = screen.getByLabelText("Họ và tên");
    await user.clear(nameInput);
    await user.type(nameInput, "  Tran Thi Moi  ");
    await user.click(screen.getByRole("button", { name: /Lưu thay đổi/i }));

    await waitFor(() => {
      expect(updateSpy).toHaveBeenCalledWith({
        fullName: "Tran Thi Moi",
        phoneNumber: "0912345678",
      });
    });
  });
});
