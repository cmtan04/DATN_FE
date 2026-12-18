import { isAxiosError } from "axios";
import { useCallback, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import type { LocationListItem, LocationQueryFilter } from "@shared/types/location";
import { DEFAULT_MAP_ERROR_MESSAGE, DEFAULT_RADIUS_KM } from "../constants";
import { useMapAddressPicker } from "./useMapAddressPicker";
import { useNearbyLocations } from "./useNearbyLocations";

type LocationId = LocationListItem["id"];

export const useLocationMap = () => {
  const navigate = useNavigate();

  const { mapData, resolveCoordinates, searchState, locationNotice } =
    useMapAddressPicker({
      hasSearch: true,
    });

  const center = useMemo<[number, number]>(
    () => [mapData.lat, mapData.long],
    [mapData.lat, mapData.long],
  );

  const [sliderRadiusKm, setSliderRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [filter, setFilter] = useState<LocationQueryFilter>({});
  const [isFilterOpen, setIsFilterOpen] = useState(false);

  const [activePopupLocationId, setActivePopupLocationId] =
    useState<LocationId | null>(null);
  const [hoveredLocationId, setHoveredLocationId] =
    useState<LocationId | null>(null);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useNearbyLocations({
      lat: mapData.lat,
      lng: mapData.long,
      radiusKm,
      keyword: filter.searchValue ?? filter.keyword,
      locationTypeId: filter.locationTypeId,
      guestCount: filter.guestCount,
      minPrice: filter.minPrice,
      maxPrice: filter.maxPrice,
      minArea: filter.minArea,
      maxArea: filter.maxArea,
      serviceIds: filter.serviceIds,
      sortBy: filter.sortBy,
      sortOrder: filter.sortOrder,
    });

  const locations = data?.data ?? [];
  const total = data?.meta.total ?? locations.length;

  const isNetworkError = isAxiosError(error) && !error.response;
  const errorMessage = isAxiosError(error)
    ? ((error.response?.data as { message?: string } | undefined)?.message ??
      DEFAULT_MAP_ERROR_MESSAGE)
    : DEFAULT_MAP_ERROR_MESSAGE;

  const handleFilterApply = useCallback((nextFilter: LocationQueryFilter) => {
    setFilter(nextFilter);
  }, []);

  const handleOpenDetail = (locationItem: LocationListItem) => {
    navigate(
      ROUTER_PATH.LOCATION_DETAIL.replace(":id", String(locationItem.id)),
    );
  };

  const handlePopupClose = (id: LocationId) => {
    setActivePopupLocationId((currentId) =>
      currentId === id ? null : currentId,
    );
  };

  const handleHover = (id: LocationId) => {
    setHoveredLocationId(id);
  };

  const handleHoverEnd = () => {
    setHoveredLocationId(null);
  };

  return {
    searchState,
    locationNotice,
    center,
    radiusKm,
    sliderRadiusKm,
    setSliderRadiusKm,
    setRadiusKm,
    filter,
    isFilterOpen,
    setIsFilterOpen,
    handleFilterApply,
    activePopupLocationId,
    setActivePopupLocationId,
    hoveredLocationId,
    locations,
    total,
    isLoading,
    isFetching,
    isError,
    isNetworkError,
    errorMessage,
    resolveCoordinates,
    refetch,
    handleOpenDetail,
    handlePopupClose,
    handleHover,
    handleHoverEnd,
  };
};
