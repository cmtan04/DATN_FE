import { normalizeServiceIds } from "@shared/api/locationCatalog.api";
import type { LocationQueryFilter, LocationRegion } from "@shared/types/location";

export const DEFAULT_PAGE = 1;
export const DEFAULT_LIMIT = 6;

const VALID_REGIONS = new Set<LocationRegion>(["north", "central", "south"]);

const cleanString = (value?: string | null): string | undefined =>
  value?.trim() || undefined;

const parsePositiveInt = (value?: string | null): number | undefined => {
  if (!value) return undefined;
  const n = Number.parseInt(value, 10);
  return Number.isInteger(n) && n > 0 ? n : undefined;
};

const parseRegion = (value?: string | null): LocationRegion | undefined => {
  if (!value) return undefined;
  const normalized = value.trim().toLowerCase() as LocationRegion;
  return VALID_REGIONS.has(normalized) ? normalized : undefined;
};

export const parseFilterFromURL = (
  searchParams: URLSearchParams,
): LocationQueryFilter => ({
  searchValue: cleanString(searchParams.get("q")),
  region: parseRegion(searchParams.get("region")),
  locationTypeId: parsePositiveInt(searchParams.get("locationTypeId")),
  guestCount: parsePositiveInt(searchParams.get("guestCount")),
  minPrice: parsePositiveInt(searchParams.get("minPrice")),
  maxPrice: parsePositiveInt(searchParams.get("maxPrice")),
  minArea: parsePositiveInt(searchParams.get("minArea")),
  maxArea: parsePositiveInt(searchParams.get("maxArea")),
  serviceIds: normalizeServiceIds(searchParams.get("serviceIds") ?? undefined),
  page: parsePositiveInt(searchParams.get("page")) ?? DEFAULT_PAGE,
  limit: parsePositiveInt(searchParams.get("limit")) ?? DEFAULT_LIMIT,
  sortBy: cleanString(searchParams.get("sortBy")),
  sortOrder: (searchParams.get("sortOrder") as "ASC" | "DESC") || undefined,
});

export const buildURLFromFilter = (
  filter: LocationQueryFilter,
): URLSearchParams => {
  const params = new URLSearchParams();
  const normalizedServiceIds = normalizeServiceIds(filter.serviceIds);

  if (filter.searchValue) params.set("q", filter.searchValue);
  if (filter.region && VALID_REGIONS.has(filter.region)) {
    params.set("region", filter.region);
  }
  if (filter.locationTypeId) {
    params.set("locationTypeId", String(filter.locationTypeId));
  }
  if (filter.guestCount) {
    params.set("guestCount", String(filter.guestCount));
  }
  if (filter.minPrice !== undefined) {
    params.set("minPrice", String(filter.minPrice));
  }
  if (filter.maxPrice !== undefined) {
    params.set("maxPrice", String(filter.maxPrice));
  }
  if (filter.minArea !== undefined) {
    params.set("minArea", String(filter.minArea));
  }
  if (filter.maxArea !== undefined) {
    params.set("maxArea", String(filter.maxArea));
  }
  if (normalizedServiceIds) {
    params.set("serviceIds", normalizedServiceIds.join(","));
  }
  if (filter.sortBy) params.set("sortBy", filter.sortBy);
  if (filter.sortOrder) params.set("sortOrder", filter.sortOrder);
  if ((filter.page ?? DEFAULT_PAGE) > DEFAULT_PAGE) {
    params.set("page", String(filter.page));
  }
  if ((filter.limit ?? DEFAULT_LIMIT) !== DEFAULT_LIMIT) {
    params.set("limit", String(filter.limit));
  }

  return params;
};
