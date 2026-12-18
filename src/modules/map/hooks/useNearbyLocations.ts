import { useQuery } from "@tanstack/react-query";
import { getLocationsNearCoordinates } from "@shared/api/locationCatalog.api";
import type { LocationRadiusSearchParam } from "@shared/types/location";

const DEFAULT_LIMIT = 100;

export const MAP_QUERY_KEYS = {
  nearbyLocations: (params: LocationRadiusSearchParam) =>
    [
      "map",
      "nearby-locations",
      params.lat,
      params.lng,
      params.radiusKm,
      params.keyword,
      params.locationTypeId,
      params.guestCount,
      params.minPrice,
      params.maxPrice,
      params.minArea,
      params.maxArea,
      params.serviceIds ? params.serviceIds.join(",") : undefined,
      params.sortBy,
      params.sortOrder,
    ] as const,
};

export const useNearbyLocations = (params: LocationRadiusSearchParam) =>
  useQuery({
    queryKey: MAP_QUERY_KEYS.nearbyLocations(params),
    queryFn: () =>
      getLocationsNearCoordinates({
        ...params,
        page: params.page ?? 1,
        limit: params.limit ?? DEFAULT_LIMIT,
      }),
    enabled: Number.isFinite(params.lat) && Number.isFinite(params.lng),
  });

