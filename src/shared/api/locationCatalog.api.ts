import { axiosClient } from "@shared/services/axiosClient";
import type {
  GetLocationsResponse,
  LocationQueryFilter,
  LocationRadiusSearchParam,
  LocationRegion,
  LocationType,
  ServiceCatalogItem,
} from "@shared/types/location";

export const LOCATION_CATALOG_ENDPOINTS = {
  LOCATIONS: "/locations",
  LOCATION_TYPES: "/locations/location-types",
  SERVICES: "/services",
} as const;

export const LOCATION_CATALOG_QUERY_KEYS = {
  types: ["locations", "types"] as const,
  services: ["locations", "services"] as const,
};

export const REGION_COORDINATES: Record<
  LocationRegion,
  { lat: number; lng: number; radiusKm: number; label: string }
> = {
  north: {
    lat: 21.0285,
    lng: 105.8542,
    radiusKm: 100,
    label: "Miền Bắc",
  },
  central: {
    lat: 16.0544,
    lng: 108.2022,
    radiusKm: 100,
    label: "Miền Trung",
  },
  south: {
    lat: 10.7769,
    lng: 106.7009,
    radiusKm: 100,
    label: "Miền Nam",
  },
};

export const normalizeServiceIds = (
  serviceIds?: number[] | string,
): number[] | undefined => {
  if (!serviceIds) return undefined;
  const rawList = Array.isArray(serviceIds)
    ? serviceIds
    : String(serviceIds).split(",");
  const uniquePositive = Array.from(
    new Set(
      rawList
        .map((id) => Number(id))
        .filter((id) => Number.isInteger(id) && id > 0),
    ),
  );
  return uniquePositive.length > 0 ? uniquePositive : undefined;
};

export const toLocationQueryParams = (filter: LocationQueryFilter) => {
  const normalizedServiceIds = normalizeServiceIds(filter.serviceIds);
  const regionCoords =
    filter.lat === undefined &&
    filter.lng === undefined &&
    filter.region &&
    filter.region in REGION_COORDINATES
      ? REGION_COORDINATES[filter.region]
      : undefined;

  return {
    keyword: filter.searchValue ?? filter.keyword,
    locationTypeId: filter.locationTypeId,
    guestCount: filter.guestCount,
    minPrice: filter.minPrice,
    maxPrice: filter.maxPrice,
    minArea: filter.minArea,
    maxArea: filter.maxArea,
    serviceIds: normalizedServiceIds
      ? normalizedServiceIds.join(",")
      : undefined,
    page: filter.page,
    limit: filter.limit,
    sortBy: filter.sortBy,
    sortOrder: filter.sortOrder,
    lat: filter.lat ?? regionCoords?.lat,
    lng: filter.lng ?? regionCoords?.lng,
    radiusKm:
      filter.radiusKm ??
      (regionCoords ? regionCoords.radiusKm : undefined),
    isFavourite: filter.isFavourite,
  };
};

export const getAllLocationType = async (): Promise<LocationType[]> => {
  const response = await axiosClient.get<LocationType[]>(
    LOCATION_CATALOG_ENDPOINTS.LOCATION_TYPES,
  );

  return [
    { id: 0, name: "Tất cả", code: "ALL", typeUnit: "" },
    ...response.data.filter((type) => type.isActive !== false),
  ];
};

export const getAllServices = async (): Promise<ServiceCatalogItem[]> => {
  const response = await axiosClient.get<
    ServiceCatalogItem[] | { data?: ServiceCatalogItem[]; items?: ServiceCatalogItem[] }
  >(LOCATION_CATALOG_ENDPOINTS.SERVICES);

  const payload = response.data;
  const items = Array.isArray(payload)
    ? payload
    : Array.isArray(payload?.data)
      ? payload.data
      : Array.isArray(payload?.items)
        ? payload.items
        : [];

  return items.filter((item) => item.isActive !== false);
};

export const getLocationsNearCoordinates = async (
  params: LocationRadiusSearchParam,
): Promise<GetLocationsResponse> => {
  const normalizedServiceIds = normalizeServiceIds(params.serviceIds);
  const response = await axiosClient.get<GetLocationsResponse>(
    LOCATION_CATALOG_ENDPOINTS.LOCATIONS,
    {
      params: {
        lat: params.lat,
        lng: params.lng,
        radiusKm: params.radiusKm,
        page: params.page,
        limit: params.limit,
        keyword: params.keyword,
        locationTypeId: params.locationTypeId,
        guestCount: params.guestCount,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
        minArea: params.minArea,
        maxArea: params.maxArea,
        serviceIds: normalizedServiceIds
          ? normalizedServiceIds.join(",")
          : undefined,
        sortBy: params.sortBy,
        sortOrder: params.sortOrder,
      },
    },
  );

  return response.data;
};
