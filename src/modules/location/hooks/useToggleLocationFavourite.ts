import { useMutation, useQueryClient } from "@tanstack/react-query";
import { HOME_QUERY_KEYS } from "@/shared/constants/queryKeys";
import { toggleFavoriteLocation } from "../api/location.api";
import { LOCATION_QUERY_KEYS } from "../constants/queryKeys";
import type { LocationDetail, GetLocationsResponse, LocationListItem } from "../types";
import { useAuth } from "@/shared/hooks/useAuth";
import { message } from "antd";

export const useToggleLocationFavourite = (
  id: string | number,
  initialLiked: boolean,
) => {
  const queryClient = useQueryClient();
  const { isAuthenticated } = useAuth();
  const toggleFavouriteMutation = useMutation({
    mutationFn: () => toggleFavoriteLocation(id),
    onSuccess: (response) => {
      queryClient.setQueryData<LocationDetail | null>(
        LOCATION_QUERY_KEYS.detail(id),
        (currentLocation) =>
          currentLocation
            ? { ...currentLocation, isFavourite: response.isFavourite }
            : currentLocation,
      );

      const updateListItem = (loc: LocationListItem) =>
        loc.id === id ? { ...loc, isFavourite: response.isFavourite } : loc;

      queryClient.setQueriesData<LocationListItem[]>(
        { queryKey: HOME_QUERY_KEYS.featuredLocations },
        (oldData) => oldData?.map(updateListItem),
      );

      queryClient.setQueriesData<LocationListItem[]>(
        { queryKey: HOME_QUERY_KEYS.newLocations },
        (oldData) => oldData?.map(updateListItem),
      );

      const updatePaginatedList = (
        oldData: GetLocationsResponse | undefined,
      ) => {
        if (!oldData || !oldData.data) return oldData;
        return {
          ...oldData,
          data: oldData.data.map(updateListItem),
        };
      };

      queryClient.setQueriesData<GetLocationsResponse>(
        { queryKey: ["locations", "list"] },
        updatePaginatedList,
      );

      queryClient.setQueriesData<GetLocationsResponse>(
        { queryKey: ["locations", "map"] },
        updatePaginatedList,
      );
    },
  });

  const handleToggleFavourite = (
    event: React.MouseEvent<HTMLButtonElement>,
  ) => {
    event.stopPropagation();
    if (!isAuthenticated) {
      message.info(
        "Vui lòng đăng nhập để thêm địa điểm vào danh sách yêu thích!",
      );
      return;
    }
    toggleFavouriteMutation
      .mutateAsync()
      .then((response) => {
        message.success(
          response.isFavourite
            ? "Đã thêm địa điểm vào yêu thích!"
            : "Đã bỏ yêu thích địa điểm!",
        );
      })
      .catch((error) => {
        message.error(`Đã có lỗi xảy ra. Vui lòng thử lại!`);
        console.error("Toggle favorite error:", error);
      });
  };

  return {
    handleToggleFavourite,
    isTogglingFavourite: toggleFavouriteMutation.isPending,
    liked: toggleFavouriteMutation.data?.isFavourite ?? initialLiked,
  };
};
