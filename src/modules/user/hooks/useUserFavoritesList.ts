import { useInfiniteQuery } from "@tanstack/react-query";
import { useCallback } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { getLocationByFilter } from "@modules/location/api/location.api";
import { LOCATION_QUERY_KEYS } from "@modules/location/constants/queryKeys";

export const useUserFavoritesList = () => {
  const navigate = useNavigate();

  const filter = { isFavourite: true, limit: 10 };

  const {
    data,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    error,
    refetch,
  } = useInfiniteQuery({
    queryKey: LOCATION_QUERY_KEYS.list(filter),
    queryFn: ({ pageParam = 1 }) =>
      getLocationByFilter({ ...filter, page: pageParam }),
    initialPageParam: 1,
    getNextPageParam: (lastPage) => {
      const currentPage = Number(lastPage.meta.page) || 1;
      const totalPages = Number(lastPage.meta.totalPages) || 1;
      return currentPage < totalPages ? currentPage + 1 : undefined;
    },
  });

  const favorites = data?.pages.flatMap((page) => page.data) ?? [];
  const total = data?.pages[0]?.meta.total ?? 0;

  const openLocationDetail = useCallback(
    (id: string | number) => {
      navigate(`/locations/${id}`);
    },
    [navigate],
  );

  return {
    favorites,
    total,
    isLoading,
    isFetching,
    isFetchingNextPage,
    hasNextPage,
    fetchNextPage,
    isError,
    error,
    refetch,
    openLocationDetail,
  };
};
