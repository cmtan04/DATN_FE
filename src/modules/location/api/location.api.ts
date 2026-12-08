import { axiosClient } from "@shared/services/axiosClient";
import type {
  GetLocationsQuery,
  GetLocationsResponse,
  LocationDetail,
  LocationType,
  LocationRadiusSearchParam,
  CreateBookingRequest,
  GetAvailableRoomsRequest,
  GetLocationReviewsQuery,
  GetLocationReviewsResponse,
  CreateLocationReviewRequest,
  LocationReviewItem,
} from "../types";
import { LocationEndpoint } from "./location.endpoints";
import type { CreateBookingResponse } from "@/shared/types";

export type LocationQueryFilter = Omit<
  Partial<GetLocationsQuery>,
  "sortBy" | "sortOrder"
> & {
  searchValue?: string;
  locationTypeId?: number;
  guestCount?: number;
  hasRent?: number;
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
};

const toLocationQueryParams = (filter: LocationQueryFilter) => ({
  keyword: filter.searchValue ?? filter.keyword,
  locationTypeId: filter.locationTypeId,
  guestCount: filter.guestCount,
  minPrice: filter.minPrice,
  maxPrice: filter.maxPrice,
  minArea: filter.minArea,
  maxArea: filter.maxArea,
  page: filter.page,
  limit: filter.limit,
  sortBy: filter.sortBy,
  sortOrder: filter.sortOrder,
  isFavourite: filter.isFavourite,
});

export const getAllLocationType = async (): Promise<LocationType[]> => {
  const response = await axiosClient.get<LocationType[]>(
    LocationEndpoint.GET_ALL_LOCATION_TYPE,
  );

  return [
    { id: 0, name: "Tất cả", code: "ALL", typeUnit: "" },
    ...response.data,
  ];
};

export const getLocationByFilter = async (
  filter: LocationQueryFilter,
): Promise<GetLocationsResponse> => {
  const response = await axiosClient.get<GetLocationsResponse>(
    LocationEndpoint.GET_LOCATIONS,
    { params: toLocationQueryParams(filter) },
  );

  return response.data;
};

export const getLocationsNearCoordinates = async (
  params: LocationRadiusSearchParam,
): Promise<GetLocationsResponse> => {
  const response = await axiosClient.get<GetLocationsResponse>(
    LocationEndpoint.GET_LOCATIONS,
    { params },
  );

  return response.data;
};

export const getLocationDetail = async (
  id: string | number,
): Promise<LocationDetail | null> => {
  const response = await axiosClient.get<unknown>(
    `${LocationEndpoint.GET_LOCATION_BY_CODE}/${id}`,
  );

  return response.data as LocationDetail;
};

export const getRelatedLocations = async (
  id: string | number,
): Promise<GetLocationsResponse> => {
  const response = await axiosClient.get<GetLocationsResponse>(
    `${LocationEndpoint.GET_RELATED_LOCATIONS}`.replace(":id", String(id)),
  );

  return response.data;
};

export const toggleFavoriteLocation = async (
  id: string | number,
): Promise<{ isFavourite: boolean }> => {
  const response = await axiosClient.post<{ isFavourite: boolean }>(
    LocationEndpoint.TOGGLE_FAVORITE_LOCATION(id),
  );
  return { isFavourite: response.data.isFavourite };
};

export const getAvailableRooms = async (
  params: GetAvailableRoomsRequest,
): Promise<number> => {
  const response = await axiosClient.get<{ availableRooms: number }>(
    LocationEndpoint.GET_AVAILABLE_ROOMS,
    { params },
  );
  return response.data.availableRooms;
};

export const createBooking = async (
  params: CreateBookingRequest,
): Promise<CreateBookingResponse> => {
  const response = await axiosClient.post(
    LocationEndpoint.CREATE_BOOKING,
    params,
  );
  return response.data;
};

export const getLocationReviews = async (
  locationId: string | number,
  query?: GetLocationReviewsQuery,
): Promise<GetLocationReviewsResponse> => {
  const response = await axiosClient.get<GetLocationReviewsResponse>(
    LocationEndpoint.GET_LOCATION_REVIEWS(locationId),
    { params: query },
  );
  return response.data;
};

export const createLocationReview = async (
  payload: CreateLocationReviewRequest,
): Promise<LocationReviewItem> => {
  const response = await axiosClient.post<LocationReviewItem>(
    LocationEndpoint.CREATE_LOCATION_REVIEW,
    payload,
  );
  return response.data;
};
