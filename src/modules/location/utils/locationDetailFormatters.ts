import type {
  LocationAddress,
  LocationDetail,
  LocationMedia,
} from "../types";
import { resolveMediaUrl } from "./media";

const LOCATION_GALLERY_MEDIA_TYPES = ["image", "video", "image360"];

const isGalleryMedia = (
  media?: LocationMedia | null,
): media is LocationMedia =>
  Boolean(
    media?.url &&
      LOCATION_GALLERY_MEDIA_TYPES.includes(
        media.type?.trim().toLowerCase() ?? "",
      ),
  );

const sortLocationMediaByDisplayOrder = (
  mediaItems: LocationMedia[],
): LocationMedia[] =>
  [...mediaItems].sort(
    (firstMedia, secondMedia) =>
      Number(firstMedia.displayOrder ?? Number.MAX_SAFE_INTEGER) -
      Number(secondMedia.displayOrder ?? Number.MAX_SAFE_INTEGER),
  );

export const formatLocationPrice = (price?: number, unit?: string) => {
  const value = Number(price ?? 0);
  if (!value) return "Liên hệ";

  return `${value.toLocaleString()} VND${unit ? `/${unit}` : ""}`;
};

export const formatLocationArea = (area?: number | null) =>
  typeof area === "number" && area > 0 ? `${area} m²` : "Chưa cập nhật";

export const formatLocationDate = (value?: string | Date) => {
  if (!value) return "Chưa cập nhật";

  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return date.toLocaleDateString("vi-VN");
};

export const getLocationGalleryItems = (
  location: LocationDetail,
): LocationMedia[] => {
  const galleryMedia = sortLocationMediaByDisplayOrder(
    location.media?.filter(isGalleryMedia) ?? [],
  );

  return galleryMedia.map((media) => ({
    ...media,
    url: resolveMediaUrl(media.url),
  }));
};

export const getLocationDescriptionMediaItems = (
  location: LocationDetail,
): LocationMedia[] => {
  return (
    location.media?.filter((media: LocationMedia) =>
      LOCATION_GALLERY_MEDIA_TYPES.includes(
        media.type?.trim().toLowerCase() ?? "",
      ),
    ) ?? []
  );
};

export const getLocationDisplayAddresses = (
  location: LocationDetail,
): LocationAddress[] => {
  return location.address ? [location.address] : [];
};

export const hasValidLocationCoordinates = (
  address?: LocationAddress,
): address is LocationAddress & { lat: number; lng: number } =>
  typeof address?.lat === "number" &&
  Number.isFinite(address.lat) &&
  typeof address.lng === "number" &&
  Number.isFinite(address.lng);
