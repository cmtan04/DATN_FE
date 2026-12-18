import type { LocationListItem } from "@shared/types/location";

const EARTH_RADIUS_KM = 6_371;

const toRad = (deg: number) => (deg * Math.PI) / 180;

/**
 * Haversine formula – khoảng cách đường chim bay giữa 2 toạ độ (km).
 */
export const calculateDistanceKm = (
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number,
): number => {
  const dLat = toRad(lat2 - lat1);
  const dLng = toRad(lng2 - lng1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLng / 2) ** 2;

  return EARTH_RADIUS_KM * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

export const formatDistance = (distanceKm: number): string => {
  if (distanceKm < 1) {
    return `${Math.round(distanceKm * 1000)} m`;
  }

  return `${distanceKm.toFixed(1)} km`;
};

export const parseCoordinate = (value?: string | number | null) => {
  const parsed =
    typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));

  return Number.isFinite(parsed) ? parsed : undefined;
};

export const formatLocationMapPrice = (price: number, unit?: string) =>
  `${price.toLocaleString("vi-VN")} VND${unit ? `/${unit}` : ""}`;

export const formatRadius = (radiusKm: number) =>
  `${Number.isInteger(radiusKm) ? radiusKm : radiusKm.toFixed(1)} km`;

export const getLocationMapPosition = (
  location: LocationListItem,
): [number, number] | null => {
  const lat = parseCoordinate(location.address?.lat);
  const lng = parseCoordinate(location.address?.lng);

  if (lat === undefined || lng === undefined) {
    return null;
  }

  return [lat, lng];
};
