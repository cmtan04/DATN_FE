import { QueryClient, QueryClientProvider, useQuery } from "@tanstack/react-query";
import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { App as AntdApp } from "antd";
import { AxiosError, AxiosHeaders } from "axios";
import { Link, MemoryRouter, Route, Routes } from "react-router-dom";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationDetail as LocationDetailType } from "@shared/types/location";
import * as locationApi from "../../api/location.api";
import { LOCATION_QUERY_KEYS } from "../../constants/queryKeys";
import { LocationDetail } from "./index";

vi.mock("../../components/LocationDetail/LocationDetailMap", () => ({
  LocationDetailMap: () => <div data-testid="detail-map">Map</div>,
}));

vi.mock("../../components/LocationDetail/LocationAvailabilityCalendar", () => ({
  LocationAvailabilityCalendar: () => <div data-testid="availability-calendar">Calendar</div>,
}));

vi.mock("../../components/LocationDetail/LocationReviewsSection", () => ({
  LocationReviewsSection: ({ location }: { location: LocationDetailType }) => {
    useQuery({
      queryKey: LOCATION_QUERY_KEYS.reviews(location.id),
      queryFn: () => locationApi.getLocationReviews(location.id, {}),
    });
    return <div data-testid="reviews-section">Reviews</div>;
  },
}));

vi.mock("../../components/LocationDetail/LocationQuestionsSection", () => ({
  LocationQuestionsSection: ({ locationId }: { locationId: number }) => {
    useQuery({
      queryKey: LOCATION_QUERY_KEYS.locationQuestions(locationId),
      queryFn: () => locationApi.getLocationQuestions(locationId, { page: 1, limit: 5 }),
    });
    return <div data-testid="questions-section">Questions</div>;
  },
}));

vi.mock("../../components/LocationBookingSummary", () => ({
  LocationBookingSummary: ({ location }: { location: LocationDetailType }) => (
    <div data-testid="booking-summary">
      hourly:{location.hourlyPrice};nightly:{location.nightlyPrice};minHours:{location.minHours};buffer:{location.bufferMinutes}
    </div>
  ),
}));

vi.mock("../../components/LocationDetail/SimilarLocationsSection", () => ({
  SimilarLocationsSection: () => <div data-testid="similar-locations">Similar</div>,
}));

vi.mock("@/shared/hooks/useAuth", () => ({
  useAuth: () => ({ user: { id: 99 }, isAuthenticated: true }),
}));

const sampleDetail: LocationDetailType = {
  id: 15,
  name: "Villa Ven Biển",
  description: "Không gian nghỉ dưỡng thoáng mát",
  owner: {
    id: 7,
    fullName: "Nguyễn Văn Chủ",
    avatarUrl: "/uploads/owners/host.jpg",
  },
  quantity: 4,
  price: 1500000,
  hourlyPrice: 250000,
  nightlyPrice: 1500000,
  minHours: 2,
  bufferMinutes: 30,
  priceUnit: "VND",
  area: 120,
  maxGuestCount: 8,
  averageRating: 4.9,
  reviewCount: 12,
  isFavourite: false,
  isActive: true,
  isLocked: false,
  createdAt: "2026-12-01T00:00:00.000Z",
  address: { id: 1, fullAddress: "Sơn Trà, Đà Nẵng", lat: 16.08, lng: 108.24 },
  type: { id: 1, name: "Villa", code: "VILLA", typeUnit: "ROOM" },
  media: [
    { id: 1, type: "IMAGE", url: "/uploads/locations/villa-1.jpg", displayOrder: 0 },
    { id: 2, type: "VIDEO", url: "/uploads/locations/villa-tour.mp4", displayOrder: 1 },
  ],
  services: [],
};

type Reviews = Awaited<ReturnType<typeof locationApi.getLocationReviews>>;
const noReviews = { items: [], total: 0, page: 1, limit: 5 } as unknown as Reviews;
type Questions = Awaited<ReturnType<typeof locationApi.getLocationQuestions>>;
const noQuestions = { data: [], meta: { page: 1, limit: 5, total: 0, totalPages: 0 } } as Questions;

describe("LocationDetail page (UC-03.2)", () => {
  beforeEach(() => {
    vi.restoreAllMocks();
    vi.spyOn(locationApi, "getLocationReviews").mockResolvedValue(noReviews);
    vi.spyOn(locationApi, "getLocationQuestions").mockResolvedValue(noQuestions);
  });

  const renderDetailPage = (path = "/locations/15", retry: number | false = false) => {
    const queryClient = new QueryClient({
      defaultOptions: { queries: { retry } },
    });

    return render(
      <QueryClientProvider client={queryClient}>
        <AntdApp>
          <MemoryRouter initialEntries={[path]}>
            <Link to={path}>Mở lại</Link>
            <Routes>
              <Route path="/locations/:id" element={<LocationDetail />} />
              <Route path="/locations" element={<div>Discovery Page</div>} />
            </Routes>
          </MemoryRouter>
        </AntdApp>
      </QueryClientProvider>,
    );
  };

  it("scrolls to the section in the address, and again when opened twice", async () => {
    vi.spyOn(locationApi, "getLocationDetail").mockResolvedValue(sampleDetail);
    vi.spyOn(locationApi, "getRelatedLocations").mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
    });
    const scrolled: string[] = [];
    Element.prototype.scrollIntoView = function () {
      scrolled.push(this.id);
    };

    renderDetailPage("/locations/15#questions");
    await waitFor(() => expect(scrolled).toEqual(["questions"]));
    await userEvent.click(screen.getByRole("link", { name: "Mở lại" }));
    expect(scrolled).toEqual(["questions", "questions"]);
  });

  describe("scrolling to the answers", () => {
    const scrolled: string[] = [];

    beforeEach(() => {
      scrolled.length = 0;
      Element.prototype.scrollIntoView = function () {
        scrolled.push(this.id);
      };
      vi.spyOn(locationApi, "getLocationDetail").mockResolvedValue(sampleDetail);
      // Never answers, and must not hold the scroll back.
      vi.spyOn(locationApi, "getRelatedLocations").mockReturnValue(new Promise(() => {}));
    });

    it("waits for the reviews above them, and for nothing else", async () => {
      let answer: (reviews: Reviews) => void = () => {};
      const reviews = vi
        .spyOn(locationApi, "getLocationReviews")
        .mockReturnValue(new Promise((resolve) => { answer = resolve; }));

      renderDetailPage("/locations/15#questions");
      await waitFor(() => expect(reviews).toHaveBeenCalled());
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(scrolled).toEqual([]);

      answer(noReviews);
      await waitFor(() => expect(scrolled).toEqual(["questions"]));
    });

    it("waits for the questions only when the map below them is asked for", async () => {
      let answer: (questions: Questions) => void = () => {};
      const questions = vi
        .spyOn(locationApi, "getLocationQuestions")
        .mockReturnValue(new Promise((resolve) => { answer = resolve; }));

      const { unmount } = renderDetailPage("/locations/15#questions");
      await waitFor(() => expect(scrolled).toEqual(["questions"]));
      unmount();

      questions.mockClear();
      renderDetailPage("/locations/15#map");
      await waitFor(() => expect(questions).toHaveBeenCalled());
      await new Promise((resolve) => setTimeout(resolve, 50));
      expect(scrolled).toEqual(["questions"]);

      answer(noQuestions);
      await waitFor(() => expect(scrolled).toEqual(["questions", "map"]));
    });

    it("does not wait for failed reviews to be tried again", async () => {
      vi.spyOn(locationApi, "getLocationReviews").mockRejectedValue(new Error("network"));
      renderDetailPage("/locations/15#questions", 3);
      // The first new try comes after a second.
      await waitFor(() => expect(scrolled).toEqual(["questions"]), { timeout: 900 });
    });
  });

  it("normalizes uppercase VIDEO + relative media URLs, renders owner card, room quantity, accented labels, and copies share link", async () => {
    vi.spyOn(locationApi, "getLocationDetail").mockResolvedValue(sampleDetail);
    vi.spyOn(locationApi, "getRelatedLocations").mockResolvedValue({
      data: [],
      meta: { page: 1, limit: 4, total: 0, totalPages: 0 },
    });

    const user = userEvent.setup();
    const writeTextMock = vi
      .spyOn(navigator.clipboard, "writeText")
      .mockResolvedValue(undefined);
    Object.defineProperty(navigator, "share", {
      value: undefined,
      configurable: true,
    });

    const { container } = renderDetailPage();

    expect(await screen.findByRole("heading", { name: "Villa Ven Biển" })).toBeInTheDocument();
    expect(screen.getByText("(12 đánh giá)")).toBeInTheDocument();
    expect(screen.getByText("4 phòng")).toBeInTheDocument();
    expect(screen.getByText("Chủ sở hữu")).toBeInTheDocument();
    expect(screen.getByText("Nguyễn Văn Chủ")).toBeInTheDocument();
    expect(screen.queryByRole("link", { name: /Gọi điện/i })).not.toBeInTheDocument();
    expect(container.querySelector('a[href^="tel:"]')).toBeNull();
    expect(screen.getByRole("link", { name: /Hỏi chủ phòng/ })).toHaveAttribute(
      "href",
      "#questions",
    );
    expect(screen.getByText(/dưới 72 giờ/)).toBeInTheDocument();
    expect(screen.getByRole("link", { name: "Hỏi đáp" })).toHaveAttribute(
      "href",
      "#questions",
    );
    expect(container.querySelector("#questions")).toContainElement(
      screen.getByTestId("questions-section"),
    );
    expect(screen.getByText("Chưa có tiện ích")).toBeInTheDocument();

    const videoEl = container.querySelector("video");
    expect(videoEl).toBeTruthy();
    expect(videoEl?.getAttribute("src")).toContain("/uploads/locations/villa-tour.mp4");
    expect(screen.getByText("Video")).toBeInTheDocument();

    await user.click(screen.getByRole("button", { name: /Chia sẻ/i }));
    await waitFor(() => {
      expect(writeTextMock).toHaveBeenCalledTimes(1);
    });
    expect(await screen.findByText("Đã sao chép liên kết địa điểm!")).toBeInTheDocument();
  });

  it("renders 404 unavailable view when detail API returns 404 and navigates back to /locations", async () => {
    const notFoundError = new AxiosError(
      "Not Found",
      "ERR_BAD_REQUEST",
      undefined,
      undefined,
      {
        status: 404,
        statusText: "Not Found",
        headers: new AxiosHeaders(),
        config: { headers: new AxiosHeaders() },
        data: { message: "Location not found" },
      },
    );
    vi.spyOn(locationApi, "getLocationDetail").mockRejectedValue(notFoundError);

    renderDetailPage();

    expect(
      await screen.findByText("Địa điểm hiện không khả dụng"),
    ).toBeInTheDocument();

    const user = userEvent.setup();
    await user.click(screen.getByRole("button", { name: "Quay lại danh sách" }));
    expect(await screen.findByText("Discovery Page")).toBeInTheDocument();
  });
});
