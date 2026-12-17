import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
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

  return render(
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
