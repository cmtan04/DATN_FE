import { App as AntdApp } from "antd";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import type { LocationDetail } from "../../../types";
import { LocationReviewsSection } from "./index";

const getLocationReviewsMock = vi.fn();
const reportLocationReviewMock = vi.fn();
let isAuthenticatedMock = true;

vi.mock("../../../api/location.api", () => ({
  getLocationReviews: (...args: unknown[]) => getLocationReviewsMock(...args),
  createLocationReview: vi.fn(),
  reportLocationReview: (...args: unknown[]) => reportLocationReviewMock(...args),
}));

vi.mock("@shared/hooks/useAuth", () => ({
  useAuth: () => ({ isAuthenticated: isAuthenticatedMock }),
}));

vi.mock("@/modules/user/api/user.api", () => ({
  userApi: {
    getUserBookings: vi.fn().mockResolvedValue({ data: [] }),
  },
}));

const renderSection = () => {
  const qc = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return render(
    <QueryClientProvider client={qc}>
      <AntdApp>
        <LocationReviewsSection
          location={{ id: 10, name: "StayHub Villa", averageRating: 4.5 } as LocationDetail}
        />
      </AntdApp>
    </QueryClientProvider>,
  );
};

describe("LocationReviewsSection (UC-06)", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    isAuthenticatedMock = true;
    getLocationReviewsMock.mockResolvedValue({
      items: [
        {
          id: 1,
          userId: 5,
          locationId: 10,
          bookingId: 99,
          rating: 5,
          comment: "Sạch sẽ, thoải mái",
          ownerReply: "Cảm ơn bạn",
          repliedAt: "2026-12-21T08:00:00.000Z",
          isHidden: false,
          createdAt: "2026-12-20T08:00:00.000Z",
          updatedAt: "2026-12-21T08:00:00.000Z",
          userFullName: "Nguyen Van A",
          userAvatarUrl: null,
        },
      ],
      total: 1,
      page: 1,
      limit: 5,
      averageRating: 5,
      ratingBreakdown: { 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 },
    });
  });

  it("renders breakdown, repliedAt, star filter, and submits report when authenticated", async () => {
    reportLocationReviewMock.mockResolvedValueOnce({ id: 3, status: "PENDING" });
    renderSection();

    expect(await screen.findByText("Sạch sẽ, thoải mái")).toBeInTheDocument();
    expect(screen.getByText(/Phản hồi của chủ cơ sở ·/i)).toBeInTheDocument();
    expect(screen.getByText("5★")).toBeInTheDocument();

    fireEvent.click(screen.getByText("5 sao"));
    await waitFor(() => {
      expect(getLocationReviewsMock).toHaveBeenCalledWith(10, {
        page: 1,
        limit: 5,
        rating: 5,
      });
    });

    fireEvent.click(await screen.findByRole("button", { name: /Báo cáo/i }));
    fireEvent.click(await screen.findByRole("button", { name: /Gửi báo cáo/i }));
    await waitFor(() => {
      expect(reportLocationReviewMock).toHaveBeenCalledWith(
        1,
        "Nội dung spam hoặc quảng cáo",
      );
    });
  });

  it("blocks guest from opening report modal", async () => {
    isAuthenticatedMock = false;
    renderSection();

    expect(await screen.findByText("Sạch sẽ, thoải mái")).toBeInTheDocument();
    fireEvent.click(await screen.findByRole("button", { name: /Báo cáo/i }));
    expect(screen.queryByText("Báo cáo đánh giá vi phạm")).not.toBeInTheDocument();
  });
});
