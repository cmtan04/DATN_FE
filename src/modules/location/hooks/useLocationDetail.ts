import { useQuery } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { useProtectedNavigation } from "@shared/hooks/useProtectedNavigation";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import { getLocationDetail, getRelatedLocations } from "../api/location.api";
import { LOCATION_QUERY_KEYS } from "../constants/queryKeys";

const DEFAULT_MESSAGE = "Đã có lỗi xảy ra. Vui lòng thử lại!";

interface UseLocationDetailOptions {
  includeSimilar?: boolean;
}

export const useLocationDetail = (
  id?: string,
  { includeSimilar = true }: UseLocationDetailOptions = {},
) => {
  const navigate = useNavigate();
  const { user } = useAuth();
  const navigateToProtectedRoute = useProtectedNavigation();

  const locationDetailQuery = useQuery({
    queryKey: LOCATION_QUERY_KEYS.detail(id ?? ""),
    queryFn: () => getLocationDetail(id as string),
    enabled: Boolean(id),
    retry: (failureCount, err) =>
      !(isAxiosError(err) && err.response?.status === 404) &&
      failureCount < 1,
  });

  const location = locationDetailQuery.data;
  const isNotFound =
    (isAxiosError(locationDetailQuery.error) &&
      locationDetailQuery.error.response?.status === 404) ||
    Boolean(
      location && (location.isActive === false || location.isLocked === true),
    );

  const relatedLocationsQuery = useQuery({
    queryKey: LOCATION_QUERY_KEYS.related(id ?? ""),
    queryFn: () => getRelatedLocations(id as string),
    enabled: Boolean(includeSimilar && id && location?.id),
  });

  const isOwner = Boolean(user?.id && location?.owner?.id === user.id);

  const handleBackToList = () => {
    navigate(ROUTER_PATH.LOCATIONS);
  };

  const handleOpenRelatedLocation = (locationId: string | number) => {
    navigate(
      `/${ROUTER_PATH.LOCATION_DETAIL.replace(":id", String(locationId))}`,
    );
  };

  const handleOpenBooking = () => {
    if (!location?.id) return;

    navigateToProtectedRoute(
      `/${ROUTER_PATH.LOCATION_BOOKING.replace(":id", String(location.id))}`,
    );
  };

  return {
    location,
    isLoading: locationDetailQuery.isLoading,
    isError: locationDetailQuery.isError,
    isNotFound,
    isFetching: locationDetailQuery.isFetching,
    errorMessage: extractApiErrorMessage(
      locationDetailQuery.error,
      DEFAULT_MESSAGE,
    ),
    isOwner,
    isRelatedLocationLoading: relatedLocationsQuery.isLoading,
    relatedLocations: relatedLocationsQuery.data?.data ?? [],
    refetch: locationDetailQuery.refetch,
    handleBackToList,
    handleOpenBooking,
    handleOpenRelatedLocation,
  };
};
