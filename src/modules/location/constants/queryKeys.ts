import type { LocationQueryFilter } from "@shared/types/location";
import { LOCATION_CATALOG_QUERY_KEYS } from "@shared/api/locationCatalog.api";

export const LOCATION_QUERY_KEYS = {
  all: ["locations"] as const,
  list: (filter: LocationQueryFilter) =>
    [
      "locations",
      "list",
      filter.searchValue ?? filter.keyword,
      filter.region,
      filter.locationTypeId,
      filter.guestCount,
      filter.minPrice,
      filter.maxPrice,
      filter.minArea,
      filter.maxArea,
      filter.serviceIds ? filter.serviceIds.join(",") : undefined,
      filter.sortBy,
      filter.sortOrder,
      filter.isFavourite,
    ] as const,
  map: (filter: LocationQueryFilter, total: number) =>
    [
      "locations",
      "map",
      filter.searchValue ?? filter.keyword,
      filter.region,
      filter.locationTypeId,
      filter.guestCount,
      filter.minPrice,
      filter.maxPrice,
      filter.minArea,
      filter.maxArea,
      filter.serviceIds ? filter.serviceIds.join(",") : undefined,
      filter.sortBy,
      filter.sortOrder,
      total,
    ] as const,
  // The address has it as text, the data as a number.
  detail: (id: string | number) => ["locations", "detail", String(id)] as const,
  related: (id: string | number) => ["locations", "related", id] as const,
  types: LOCATION_CATALOG_QUERY_KEYS.types,
  services: LOCATION_CATALOG_QUERY_KEYS.services,
  bookings: (id: string | number) => ["locations", "bookings", id] as const,
  availableRoomsPreview: (
    id: string | number,
    bookingType: string,
    from: string,
    hours: number,
    count: number,
  ) =>
    [
      "locations",
      "available-rooms",
      id,
      bookingType,
      from,
      hours,
      count,
    ] as const,
  reviews: (
    id: string | number,
    page?: number,
    limit?: number,
    rating?: number,
  ) =>
    ["locations", "reviews", id, page ?? 1, limit ?? 10, rating ?? "all"] as const,
  locationQuestions: (id: number) => ["locations", "questions", id] as const,
  // The viewer is part of the key: the answer includes their own waiting questions.
  questions: (id: number, viewerId: number | null, page: number) =>
    ["locations", "questions", id, viewerId, page] as const,
};
