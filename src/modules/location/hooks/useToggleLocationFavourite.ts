import {
  useMutation,
  useQueryClient,
  type InfiniteData,
} from "@tanstack/react-query";
import { App as AntdApp } from "antd";
import { useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { HOME_QUERY_KEYS } from "@/shared/constants/queryKeys";
import { useAuth } from "@/shared/hooks/useAuth";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import { toggleFavoriteLocation } from "../api/location.api";
import { LOCATION_QUERY_KEYS } from "../constants/queryKeys";
import type {
  GetLocationsResponse,
  LocationDetail,
  LocationListItem,
} from "../types";

const isInfiniteLocationsData = (
  value: unknown,
): value is InfiniteData<GetLocationsResponse> =>
  Boolean(value && typeof value === "object" && "pages" in value);

export const useToggleLocationFavourite = (
  id: string | number,
  initialLiked: boolean,
) => {
  const { message } = AntdApp.useApp();
  const queryClient = useQueryClient();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const { isAuthenticated } = useAuth();

  const baseLiked = isAuthenticated ? initialLiked : false;
  const [optimisticOverride, setOptimisticOverride] = useState<{
    base: boolean;
    value: boolean;
  } | null>(null);

  const effectiveLiked =
    isAuthenticated &&
    optimisticOverride &&
    optimisticOverride.base === baseLiked
      ? optimisticOverride.value
      : baseLiked;

  const toggleFavouriteMutation = useMutation({
    mutationFn: () => toggleFavoriteLocation(id),
    onSuccess: (response) => {
      setOptimisticOverride({ base: baseLiked, value: response.isFavourite });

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

      const updateLocationCache = (
        oldData:
          | GetLocationsResponse
          | InfiniteData<GetLocationsResponse>
          | undefined,
      ) => {
        if (!oldData) return oldData;
        if (isInfiniteLocationsData(oldData)) {
          return {
            ...oldData,
            pages: oldData.pages.map((page) => ({
              ...page,
              data: page.data.map(updateListItem),
            })),
          };
        }
        if ("data" in oldData && Array.isArray(oldData.data)) {
          return {
            ...oldData,
            data: oldData.data.map(updateListItem),
          };
        }
        return oldData;
      };

      queryClient.setQueriesData<
        GetLocationsResponse | InfiniteData<GetLocationsResponse>
      >({ queryKey: ["locations", "list"] }, updateLocationCache);

      queryClient.setQueriesData<
        GetLocationsResponse | InfiniteData<GetLocationsResponse>
      >({ queryKey: ["locations", "map"] }, updateLocationCache);

      void queryClient.invalidateQueries({ queryKey: ["locations", "list"] });
      void queryClient.invalidateQueries({ queryKey: ["locations", "map"] });
      void queryClient.invalidateQueries({ queryKey: ["locations", "related"] });
      void queryClient.invalidateQueries({ queryKey: ["map"] });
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
      navigate(ROUTER_PATH.SIGNIN, {
        state: {
          from: {
            pathname: routerLocation.pathname,
            search: routerLocation.search,
            hash: routerLocation.hash,
          },
        },
      });
      return;
    }

    const previousLiked = effectiveLiked;
    setOptimisticOverride({ base: baseLiked, value: !previousLiked });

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
        setOptimisticOverride(null);
        message.error(
          extractApiErrorMessage(
            error,
            "Đã có lỗi xảy ra. Vui lòng thử lại!",
          ),
        );
      });
  };

  return {
    handleToggleFavourite,
    isTogglingFavourite: toggleFavouriteMutation.isPending,
    liked: effectiveLiked,
  };
};
