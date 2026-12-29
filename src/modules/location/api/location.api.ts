import { axiosClient } from "@shared/services/axiosClient";
import {
  getAllLocationType,
  getAllServices,
  getLocationsNearCoordinates,
  toLocationQueryParams,
} from "@shared/api/locationCatalog.api";
import type {
  BookingType,
  GetLocationsResponse,
  LocationDetail,
  LocationQueryFilter,
  CreateBookingRequest,
  GetAvailableRoomsRequest,
  GetAvailableRoomsResponse,
  GetLocationReviewsQuery,
  GetLocationReviewsResponse,
  CreateLocationReviewRequest,
  LocationReviewItem,
  CreateLocationQuestionRequest,
  GetLocationQuestionsResponse,
  LocationQuestion,
} from "../types";
import { LocationEndpoint } from "./location.endpoints";
import type { CreateBookingResponse } from "@/shared/types";

export type { LocationQueryFilter };
export {
  getAllLocationType,
  getAllServices,
  getLocationsNearCoordinates,
  toLocationQueryParams,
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

export const getAvailableRoomsDetail = async (
  params: GetAvailableRoomsRequest,
): Promise<GetAvailableRoomsResponse> => {
  const response = await axiosClient.get<GetAvailableRoomsResponse>(
    LocationEndpoint.GET_AVAILABLE_ROOMS,
    { params },
  );
  return response.data;
};

/** Rooms free on each of `count` nights or hours from `from`, in order. */
export const getAvailableRoomsPreview = async (params: {
  locationId: number;
  bookingType: BookingType;
  from: string;
  count: number;
  /** HOURLY only: length of each window, at least the shortest stay. */
  hours?: number;
}): Promise<number[]> => {
  const response = await axiosClient.get<{ availableRooms: number[] }>(
    LocationEndpoint.GET_AVAILABLE_ROOMS_PREVIEW,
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

export const getLocationQuestions = async (
  locationId: number,
  params: { page: number; limit: number },
): Promise<GetLocationQuestionsResponse> => {
  const response = await axiosClient.get<GetLocationQuestionsResponse>(
    LocationEndpoint.GET_LOCATION_QUESTIONS(locationId),
    { params },
  );
  return response.data;
};

export const createLocationQuestion = async (
  payload: CreateLocationQuestionRequest,
): Promise<LocationQuestion> => {
  const response = await axiosClient.post<LocationQuestion>(
    LocationEndpoint.CREATE_LOCATION_QUESTION,
    payload,
  );
  return response.data;
};

export const reportLocationReview = async (
  reviewId: number,
  reason: string,
): Promise<{ id: number; status: string }> => {
  const response = await axiosClient.post<{ id: number; status: string }>(
    LocationEndpoint.REPORT_LOCATION_REVIEW(reviewId),
    { reason },
  );
  return response.data;
};
