import { isAxiosError } from "axios";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { DEFAULT_MAP_ERROR_MESSAGE, DEFAULT_RADIUS_KM } from "../constants";
import { useMapAddressPicker } from "./useMapAddressPicker";
import { useNearbyLocations } from "./useNearbyLocations";
import type { LocationListItem } from "../../location/types";

type LocationId = LocationListItem["id"];

export const useLocationMap = () => {
  const navigate = useNavigate();
  const { mapData, resolveCoordinates, searchState } = useMapAddressPicker({
    hasSearch: true,
  });
  const center = useMemo<[number, number]>(
    () => [mapData.lat, mapData.long],
    [mapData.lat, mapData.long],
  );

  const [sliderRadiusKm, setSliderRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);
  const [activePopupLocationId, setActivePopupLocationId] =
    useState<LocationId | null>(null);
  const [hoveredLocationId, setHoveredLocationId] =
    useState<LocationId | null>(null);

  const { data, isLoading, isFetching, isError, error, refetch } =
    useNearbyLocations({
      lat: mapData.lat,
      lng: mapData.long,
      radiusKm,
    });

  const locations = data?.data ?? [];
  const total = data?.meta.total ?? locations.length;
  const isNetworkError = isAxiosError(error) && !error.response;
  const errorMessage = isAxiosError(error)
    ? ((error.response?.data as { message?: string } | undefined)?.message ??
      DEFAULT_MAP_ERROR_MESSAGE)
    : DEFAULT_MAP_ERROR_MESSAGE;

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
    center,
    radiusKm,
    sliderRadiusKm,
    setSliderRadiusKm,
    setRadiusKm,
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
