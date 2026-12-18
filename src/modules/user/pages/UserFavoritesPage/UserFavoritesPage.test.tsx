import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationListItem } from "@shared/types/location";
import * as locationApi from "@modules/location/api/location.api";
import * as useFavoritesHook from "../../hooks/useUserFavoritesList";
import { UserFavoritesPage } from "./index";

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: true, user: { id: 10 } }),
}));

const activeFav: LocationListItem = {
  id: 41,
  name: "Loft Active",
  price: 400000,
  priceUnit: "VND",
  area: 40,
  maxGuestCount: 3,
  averageRating: 4.6,
  isFavourite: true,
  isActive: true,
  isLocked: false,
  address: { id: 1, fullAddress: "Hai Bà Trưng, Hà Nội", lat: 21.01, lng: 105.85 },
  type: { id: 1, name: "Loft", code: "LOFT", typeUnit: "ROOM" },
  thumbnailMedia: null,
};

const pausedFav: LocationListItem = {
  ...activeFav,
  id: 42,
  name: "Loft Tạm Ngừng",
  isActive: false,
  isLocked: false,
};

describe("UserFavoritesPage (/user/favorites UC-03.5)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  const renderPage = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <AntdApp>
          <MemoryRouter initialEntries={["/user/favorites"]}>
            <Routes>
              <Route path="/user/favorites" element={<UserFavoritesPage />} />
              <Route path="/locations" element={<div>Khám phá Locations</div>} />
            </Routes>
          </MemoryRouter>
        </AntdApp>
      </QueryClientProvider>,
    );
  };

  it("shows unavailable badge, warns on unavailable card click instead of navigating, and unfavourites cleanly", async () => {
    const openLocationDetail = vi.fn();
    const unfavSpy = vi
      .spyOn(locationApi, "toggleFavoriteLocation")
      .mockResolvedValue({ isFavourite: false });

    vi.spyOn(useFavoritesHook, "useUserFavoritesList").mockReturnValue({
      favorites: [activeFav, pausedFav],
      total: 2,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isError: false,
      error: null,
      refetch: vi.fn(),
      openLocationDetail,
    });

    renderPage();

    expect(screen.getByText("Loft Active")).toBeInTheDocument();
    expect(screen.getByText("Loft Tạm Ngừng")).toBeInTheDocument();
    expect(screen.getByText("Hiện không khả dụng")).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByText("Loft Tạm Ngừng"));
    expect(openLocationDetail).not.toHaveBeenCalled();
    expect(
      await screen.findByText(/Địa điểm này hiện không khả dụng/i),
    ).toBeInTheDocument();

    await user.click(screen.getByText("Loft Active"));
    expect(openLocationDetail).toHaveBeenCalledWith(41);

    const heartButtons = screen.getAllByRole("button", { name: "Bỏ yêu thích" });
    await user.click(heartButtons[1]);
    await waitFor(() => {
      expect(unfavSpy).toHaveBeenCalledWith(42);
    });
  });

  it("renders empty state CTA navigating to /locations", async () => {
    vi.spyOn(useFavoritesHook, "useUserFavoritesList").mockReturnValue({
      favorites: [],
      total: 0,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isError: false,
      error: null,
      refetch: vi.fn(),
      openLocationDetail: vi.fn(),
    });

    renderPage();
    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Khám phá địa điểm" }),
    );
    expect(await screen.findByText("Khám phá Locations")).toBeInTheDocument();
  });

  it("renders accented Vietnamese Thử lại button on load error", async () => {
    const refetch = vi.fn();
    vi.spyOn(useFavoritesHook, "useUserFavoritesList").mockReturnValue({
      favorites: [],
      total: 0,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isError: true,
      error: new Error("Failed"),
      refetch,
      openLocationDetail: vi.fn(),
    });

    renderPage();
    const retryBtn = screen.getByRole("button", { name: "Thử lại" });
    await userEvent.click(retryBtn);
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
