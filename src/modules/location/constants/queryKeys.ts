import type { LocationQueryFilter } from "../api/location.api";

export const LOCATION_QUERY_KEYS = {
  all: ["locations"] as const,
  list: (filter: LocationQueryFilter) =>
    [
      "locations",
      "list",
      filter.searchValue ?? filter.keyword,
      filter.locationTypeId,
      filter.guestCount,
      filter.minPrice,
      filter.maxPrice,
      filter.minArea,
      filter.maxArea,
      filter.sortBy,
      filter.sortOrder,
      filter.isFavourite,
    ] as const,
  map: (filter: LocationQueryFilter, total: number) =>
    [
      "locations",
      "map",
      filter.searchValue ?? filter.keyword,
      filter.locationTypeId,
      filter.guestCount,
      filter.minPrice,
      filter.maxPrice,
      filter.minArea,
      filter.maxArea,
      filter.sortBy,
      filter.sortOrder,
      total,
    ] as const,
  detail: (id: string | number) => ["locations", "detail", id] as const,
  related: (id: string | number) => ["locations", "related", id] as const,
  types: ["locations", "types"] as const,
  bookings: (id: string | number) => ["locations", "bookings", id] as const,
  availableRooms: (
    id: string | number,
    bookingType: string,
    start: string,
    end: string,
  ) => ["locations", "available-rooms", id, bookingType, start, end] as const,
  reviews: (id: string | number, page?: number, limit?: number) =>
    ["locations", "reviews", id, page ?? 1, limit ?? 10] as const,
};
