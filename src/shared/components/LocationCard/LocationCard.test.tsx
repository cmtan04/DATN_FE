import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { AxiosError, AxiosHeaders } from "axios";
import { useState } from "react";
import { MemoryRouter, Route, Routes, useLocation } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationListItem } from "@shared/types/location";
import * as locationApi from "@modules/location/api/location.api";
import { LocationCard } from "./index";

let mockAuthState = {
  isAuthenticated: false,
};

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => mockAuthState,
}));

const activeLocation: LocationListItem = {
  id: 31,
  name: "Homestay Đà Lạt",
  price: 550000,
  priceUnit: "VND",
  area: 35,
  maxGuestCount: 2,
  averageRating: 4.7,
  isFavourite: false,
  isActive: true,
  isLocked: false,
  address: { id: 1, fullAddress: "Phường 1, Đà Lạt", lat: 11.94, lng: 108.43 },
  type: { id: 1, name: "Homestay", code: "HOMESTAY", typeUnit: "ROOM" },
  thumbnailMedia: { id: 1, type: "IMAGE", url: "/uploads/locations/dl.jpg" },
};

const unavailableLocation: LocationListItem = {
  ...activeLocation,
  id: 32,
  name: "Phòng Đã Khóa",
  isFavourite: true,
  isActive: false,
  isLocked: true,
};

const SignInInspector = () => {
  const loc = useLocation();
  const state = loc.state as {
    from?: { pathname?: string; search?: string; hash?: string };
  } | null;
  const fromPath = state?.from
    ? `${state.from.pathname ?? ""}${state.from.search ?? ""}${state.from.hash ?? ""}`
    : "";
  return <div data-testid="signin-page">SignIn from: {fromPath}</div>;
};

describe("LocationCard & useToggleLocationFavourite (UC-03.4 & UC-03.5)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    mockAuthState = { isAuthenticated: false };
  });

  const renderCard = (
    item: LocationListItem,
    initialEntry = "/locations?region=north",
  ) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return {
      queryClient,
      ...render(
        <QueryClientProvider client={queryClient}>
          <AntdApp>
            <MemoryRouter initialEntries={[initialEntry]}>
              <Routes>
                <Route
                  path="/locations"
                  element={<LocationCard location={item} />}
                />
                <Route path="/signin" element={<SignInInspector />} />
              </Routes>
            </MemoryRouter>
          </AntdApp>
        </QueryClientProvider>,
      ),
    };
  };

  it("redirects guest to /signin preserving return URL when clicking favourite", async () => {
    mockAuthState = { isAuthenticated: false };
    const toggleSpy = vi.spyOn(locationApi, "toggleFavoriteLocation");

    renderCard(activeLocation, "/locations?region=north&q=dalat");

    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Thêm vào yêu thích" }),
    );

    expect(toggleSpy).not.toHaveBeenCalled();
    expect(await screen.findByTestId("signin-page")).toHaveTextContent(
      "SignIn from: /locations?region=north&q=dalat",
    );
  });

  it("shows how many reviews stand behind the rating, only when there are some", () => {
    const { unmount } = renderCard({ ...activeLocation, reviewCount: 12 });
    expect(screen.getByText("4.7 (12 đánh giá)")).toBeInTheDocument();
    unmount();
    renderCard({ ...activeLocation, averageRating: 0, reviewCount: 0 });
    expect(screen.getByText("Chưa có đánh giá")).toBeInTheDocument();
    expect(screen.queryByText(/\(0/)).not.toBeInTheDocument();
  });

  it("names the unit the listed price is for", () => {
    renderCard({ ...activeLocation, priceUnit: "VND/giờ" });
    expect(screen.getByText(/Giá mỗi giờ/)).toBeInTheDocument();
    renderCard(activeLocation);
    expect(screen.getByText(/Giá mỗi đêm/)).toBeInTheDocument();
  });

  it("renders unavailable tag on inactive/locked location while keeping unfavourite enabled and shows API error toast on failure rollback", async () => {
    mockAuthState = { isAuthenticated: true };
    const apiError = new AxiosError(
      "Not Found",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 404,
        statusText: "Not Found",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { message: "Địa điểm không còn tồn tại" },
      },
    );
    vi.spyOn(locationApi, "toggleFavoriteLocation").mockRejectedValueOnce(apiError);

    renderCard(unavailableLocation);

    expect(screen.getByText("Hiện không khả dụng")).toBeInTheDocument();
    const unfavBtn = screen.getByRole("button", { name: "Bỏ yêu thích" });
    expect(unfavBtn).toBeEnabled();

    const user = userEvent.setup();
    await user.click(unfavBtn);

    expect(
      await screen.findByText("Địa điểm không còn tồn tại"),
    ).toBeInTheDocument();
    expect(
      screen.getByRole("button", { name: "Bỏ yêu thích" }),
    ).toBeInTheDocument();
  });

  it("resets favourite heart state when auth session logs out (cross-session cache isolation)", async () => {
    mockAuthState = { isAuthenticated: true };
    vi.spyOn(locationApi, "toggleFavoriteLocation").mockResolvedValue({
      isFavourite: true,
    });

    const Harness = () => {
      const [, setAuthTick] = useState(0);

      return (
        <>
          <button
            type="button"
            onClick={() => {
              mockAuthState = { isAuthenticated: false };
              setAuthTick((v) => v + 1);
            }}
          >
            Logout Test
          </button>
          <LocationCard location={activeLocation} />
        </>
      );
    };

    const queryClient = new QueryClient();
    render(
      <QueryClientProvider client={queryClient}>
        <AntdApp>
          <MemoryRouter initialEntries={["/locations"]}>
            <Harness />
          </MemoryRouter>
        </AntdApp>
      </QueryClientProvider>,
    );

    const user = userEvent.setup();
    await user.click(
      screen.getByRole("button", { name: "Thêm vào yêu thích" }),
    );
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Bỏ yêu thích" }),
      ).toBeInTheDocument();
    });

    await user.click(screen.getByRole("button", { name: "Logout Test" }));
    await waitFor(() => {
      expect(
        screen.getByRole("button", { name: "Thêm vào yêu thích" }),
      ).toBeInTheDocument();
    });
  });
});
