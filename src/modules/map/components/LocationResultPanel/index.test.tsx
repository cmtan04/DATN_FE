import { render, screen } from "@testing-library/react";
import { expect, it, vi } from "vitest";
import type { LocationListItem } from "@shared/types/location";
import { LocationResultPanel } from "./index";

const place = (id: number, reviewCount: number) =>
  ({ id, name: `Villa ${id}`, price: 500000, averageRating: 4.7, reviewCount }) as LocationListItem;

it("shows the review count only when there are reviews", () => {
  render(
    <LocationResultPanel
      locations={[place(1, 12), place(2, 0)]}
      center={[21, 105]}
      radiusKm={5}
      total={2}
      isLoading={false}
      isFetching={false}
      isError={false}
      isNetworkError={false}
      errorMessage=""
      hoveredLocationId={null}
      onRetry={vi.fn()}
      onOpenDetail={vi.fn()}
      onHover={vi.fn()}
      onHoverEnd={vi.fn()}
    />,
  );
  expect(screen.getByText("4.7 (12 đánh giá)")).toBeInTheDocument();
  expect(screen.getByText("4.7")).toBeInTheDocument();
});
