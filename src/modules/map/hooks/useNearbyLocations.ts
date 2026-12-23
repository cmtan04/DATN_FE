import { useQuery } from "@tanstack/react-query";
import { getLocationsNearCoordinates } from "@shared/api/locationCatalog.api";
import type { LocationRadiusSearchParam } from "@shared/types/location";

/** The most the server sends at once. */
const PAGE_SIZE = 100;
// ponytail: 500 markers at most, so the map stays smooth; cluster them to show more.
const MAX_PAGES = 5;

const getNearbyLocations = async (params: LocationRadiusSearchParam) => {
  const getPage = (page: number) =>
    getLocationsNearCoordinates({ ...params, page, limit: PAGE_SIZE });

  const first = await getPage(1);
  const pages = Math.min(Math.ceil(first.meta.total / PAGE_SIZE), MAX_PAGES);
  if (pages <= 1) return first;

  // Some places are better than none, so a failed page is left out.
  const rest = await Promise.allSettled(
    Array.from({ length: pages - 1 }, (_, index) => getPage(index + 2)),
  );
  // A place added in between moves others to the next page, so ids can repeat.
  const byId = new Map(
    [first, ...rest.flatMap((r) => (r.status === "fulfilled" ? [r.value] : []))]
      .flatMap(({ data }) => data)
      .map((item) => [item.id, item]),
  );
  return { ...first, data: [...byId.values()] };
};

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
    queryFn: () => getNearbyLocations(params),
    enabled: Number.isFinite(params.lat) && Number.isFinite(params.lng),
  });

