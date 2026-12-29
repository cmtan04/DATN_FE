import { App as AntdApp } from "antd";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { useAuthModalStore } from "@shared/stores/authModal.store";
import { authApi } from "../../api/auth.api";
import { AuthModal } from "./index";

vi.mock("@shared/hooks/useAuth", () => ({
  useAuth: () => ({
    user: null,
    isAuthenticated: false,
    isBootstrapping: false,
    isSigningIn: false,
    signIn: vi.fn(),
  }),
}));

vi.mock("../../api/auth.api", () => ({
  authApi: {
    signUp: vi.fn(),
    verifyEmail: vi.fn(),
    getOtp: vi.fn(),
    verifyOtp: vi.fn(),
    ownerRegister: vi.fn(),
    resetPassword: vi.fn(),
  },
}));

const renderModal = () =>
  render(
    <AntdApp>
      <AuthModal />
    </AntdApp>,
  );

describe("AuthModal", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    useAuthModalStore.getState().closeAuthModal();
  });

  it("preserves spaces while typing fullName in signup mode", async () => {
    const user = userEvent.setup();
    useAuthModalStore.getState().openAuthModal("signup");
    renderModal();

    const nameInput = screen.getByLabelText(/Họ và tên/);
    await user.type(nameInput, "Nguyễn Minh Ánh");

    expect(nameInput).toHaveValue("Nguyễn Minh Ánh");
  });

  it("preserves spaces in owner-register fullName and businessName fields", async () => {
    const user = userEvent.setup();
    useAuthModalStore.getState().openAuthModal("owner-register");
    renderModal();

    const nameInput = screen.getByLabelText(/Họ và tên/);
    const businessInput = screen.getByLabelText(/Tên cơ sở kinh doanh/);

    await user.type(nameInput, "Trần Quốc Bảo");
    await user.type(businessInput, "Villa Biển Xanh");

    expect(nameInput).toHaveValue("Trần Quốc Bảo");
    expect(businessInput).toHaveValue("Villa Biển Xanh");
  });

  it("rejects whitespace-only fullName on submit", async () => {
    const user = userEvent.setup();
    useAuthModalStore.getState().openAuthModal("signup");
    renderModal();

    await user.type(screen.getByLabelText(/Họ và tên/), "   ");
    fireEvent.submit(
      screen.getByRole("button", { name: /Tiếp tục/ }).closest("form")!,
    );

    await waitFor(() => {
      expect(
        screen.getByText("Họ tên không được chỉ chứa khoảng trắng."),
      ).toBeInTheDocument();
    });
    expect(authApi.signUp).not.toHaveBeenCalled();
  });
});
