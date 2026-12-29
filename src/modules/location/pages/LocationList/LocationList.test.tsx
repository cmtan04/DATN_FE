import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp, Grid } from "antd";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationListItem } from "@shared/types/location";
import * as useLocationListModule from "../../hooks/useLocationList";
import * as useLocationMapModule from "../../hooks/useLocationMapLocations";
import { LocationList } from "./index";

vi.mock("../../components/LocationListMap", () => ({
  LocationListMap: ({ locations }: { locations: LocationListItem[] }) => (
    <div data-testid="location-list-map">Map markers: {locations.length}</div>
  ),
}));

vi.mock("@shared/components/LocationCard", () => ({
  LocationCard: ({ location }: { location: LocationListItem }) => (
    <div data-testid="location-card">{location.name}</div>
  ),
}));

vi.mock("@shared/components/LocationFilterDrawer", () => ({
  LocationFilterDrawer: ({
    open,
    onClose,
    onApply,
  }: {
    open: boolean;
    onClose: () => void;
    onApply: (filter: Record<string, unknown>) => void;
  }) => (
    <div data-testid="filter-drawer" data-open={String(open)}>
      {open && (
        <button
          type="button"
          onClick={() => {
            onApply({ region: "south" });
            onClose();
          }}
        >
          Apply Drawer Mock
        </button>
      )}
    </div>
  ),
}));

const sampleItem: LocationListItem = {
  id: 1,
  name: "Studio Sài Gòn",
  price: 250000,
  priceUnit: "VND",
  area: 45,
  maxGuestCount: 4,
  averageRating: 4.8,
  isFavourite: false,
  isActive: true,
  isLocked: false,
  address: { id: 1, fullAddress: "Quận 1, TP.HCM", lat: 10.7769, lng: 106.7009 },
  type: { id: 1, name: "Studio", code: "STUDIO", typeUnit: "ROOM" },
  thumbnailMedia: null,
};

describe("LocationList page (UC-03.1)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(useLocationMapModule, "useLocationMapLocations").mockReturnValue({
      data: undefined,
      isFetching: false,
    } as ReturnType<typeof useLocationMapModule.useLocationMapLocations>);
  });

  const renderPage = () => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry: false } },
    });
    return render(
      <QueryClientProvider client={queryClient}>
        <AntdApp>
          <MemoryRouter>
            <LocationList />
          </MemoryRouter>
        </AntdApp>
      </QueryClientProvider>,
    );
  };

  it("switches between grid and map as the only desktop view modes", async () => {
    vi.spyOn(Grid, "useBreakpoint").mockReturnValue({ lg: true } as ReturnType<
      typeof Grid.useBreakpoint
    >);
    vi.spyOn(useLocationListModule, "useLocationList").mockReturnValue({
      locations: [sampleItem],
      total: 1,
      isEmpty: false,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isError: false,
      error: null,
      refetch: vi.fn(),
      filter: {},
      updateFilter: vi.fn(),
      handleFilterApply: vi.fn(),
      handleSearch: vi.fn(),
      openLocationDetail: vi.fn(),
    });

    renderPage();

    expect(screen.getByTestId("location-card")).toBeInTheDocument();
    expect(screen.queryByTestId("location-list-map")).not.toBeInTheDocument();

    const user = userEvent.setup();
    expect(screen.queryByRole("button", { name: /Chia đôi/i })).not.toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xem trong bản đồ" }));
    expect(screen.queryByTestId("location-card")).not.toBeInTheDocument();
    expect(screen.getByTestId("location-list-map")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: "Xem dạng lưới" }));
    expect(screen.getByTestId("location-card")).toBeInTheDocument();
    expect(screen.queryByTestId("location-list-map")).not.toBeInTheDocument();
  });

  it("opens filter drawer on mobile trigger click and closes after applying", async () => {
    vi.spyOn(Grid, "useBreakpoint").mockReturnValue({ lg: false } as ReturnType<
      typeof Grid.useBreakpoint
    >);
    const handleFilterApply = vi.fn();
    vi.spyOn(useLocationListModule, "useLocationList").mockReturnValue({
      locations: [sampleItem],
      total: 1,
      isEmpty: false,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isError: false,
      error: null,
      refetch: vi.fn(),
      filter: {},
      updateFilter: vi.fn(),
      handleFilterApply,
      handleSearch: vi.fn(),
      openLocationDetail: vi.fn(),
    });

    renderPage();

    const user = userEvent.setup();
    const filterBtn = screen.getByRole("button", { name: /Bộ lọc/i });
    await user.click(filterBtn);
    expect(screen.getByTestId("filter-drawer")).toHaveAttribute(
      "data-open",
      "true",
    );

    await user.click(screen.getByRole("button", { name: "Apply Drawer Mock" }));
    await waitFor(() => {
      expect(handleFilterApply).toHaveBeenCalledWith({ region: "south" });
      expect(screen.getByTestId("filter-drawer")).toHaveAttribute(
        "data-open",
        "false",
      );
    });
  });

  it("renders accented Vietnamese retry button when list fails to load", async () => {
    vi.spyOn(Grid, "useBreakpoint").mockReturnValue({ lg: true } as ReturnType<
      typeof Grid.useBreakpoint
    >);
    const refetch = vi.fn();
    vi.spyOn(useLocationListModule, "useLocationList").mockReturnValue({
      locations: [],
      total: 0,
      isEmpty: false,
      isLoading: false,
      isFetching: false,
      isFetchingNextPage: false,
      hasNextPage: false,
      fetchNextPage: vi.fn(),
      isError: true,
      error: new Error("Network error"),
      refetch,
      filter: {},
      updateFilter: vi.fn(),
      handleFilterApply: vi.fn(),
      handleSearch: vi.fn(),
      openLocationDetail: vi.fn(),
    });

    renderPage();
    const retryBtn = screen.getByRole("button", { name: "Thử lại" });
    await userEvent.click(retryBtn);
    expect(refetch).toHaveBeenCalledTimes(1);
  });
});
