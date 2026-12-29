import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { App as AntdApp } from "antd";
import { AuthProvider } from "@app/providers/AuthProvider";
import { authApi } from "@modules/auth/api/auth.api";
import { userApi } from "@modules/user/api/user.api";
import { NavAccountMenu } from "@shared/components/NavBar/NavAccountMenu";
import { useAuth } from "@shared/hooks/useAuth";
import { persistAuthToken, getAccessToken, getRefreshToken } from "@/shared/services/auth.storage";

const HeaderTestHarness = () => {
  const { user, isAuthenticated, signOut } = useAuth();
  if (!isAuthenticated) {
    return <div>Guest View</div>;
  }
  return <NavAccountMenu user={user} signOut={signOut} />;
};

const renderHarness = (queryClient: QueryClient) =>
  render(
    <QueryClientProvider client={queryClient}>
      <AntdApp>
        <AuthProvider>
          <MemoryRouter initialEntries={["/user/profile"]}>
            <Routes>
              <Route path="/user/profile" element={<HeaderTestHarness />} />
              <Route path="/home" element={<div>Home Destination</div>} />
            </Routes>
          </MemoryRouter>
        </AuthProvider>
      </AntdApp>
    </QueryClientProvider>,
  );

describe("AuthProvider resilient signOut & NavAccountMenu (UC-01.2)", () => {
  beforeEach(() => {
    localStorage.clear();
    vi.restoreAllMocks();
  });

  it("sends refreshToken and clears local session, query cache even if logout API fails with 401", async () => {
    const user = userEvent.setup();
    persistAuthToken({ accessToken: "acc-1", refreshToken: "ref-1" });

    vi.spyOn(userApi, "getCurrentUser").mockResolvedValue({
      id: 2,
      email: "user@example.com",
      userRole: 2,
      ownerRequestStatus: 0,
      profile: { fullName: "Nguyen A", phoneNumber: "0912345678" },
    });
    const logoutSpy = vi
      .spyOn(authApi, "logout")
      .mockRejectedValue(new Error("Unauthorized"));

    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
    });
    queryClient.setQueryData(["notifications", "me"], [{ id: 99 }]);

    renderHarness(queryClient);

    const avatarButton = await screen.findByRole("button", { name: "Tài khoản" });
    await user.click(avatarButton);

    const logoutItem = await screen.findByText("Đăng xuất");
    await user.click(logoutItem);

    await waitFor(() => {
      expect(logoutSpy).toHaveBeenCalledWith({ refreshToken: "ref-1" });
      expect(getAccessToken()).toBeNull();
      expect(getRefreshToken()).toBeNull();
      expect(screen.getByText("Home Destination")).toBeInTheDocument();
    });

    expect(queryClient.getQueryData(["notifications", "me"])).toBeUndefined();
  });
});
