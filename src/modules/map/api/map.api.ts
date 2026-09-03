import type {
  LocationSearchResult,
  MapCoordinates,
  StructuredAddress,
} from "../types";
import { goongApi } from "./goong";
import { locationIqApi } from "./locationiq";

const REVERSE_CACHE_MAX_SIZE = 100;
const reverseGeocodeCache = new Map<string, StructuredAddress>();

const getReverseCacheKey = (lat: number, lng: number): string =>
  `${lat.toFixed(4)},${lng.toFixed(4)}`;

export const mapApi = {
  /**
   * Reverse geocode a position into a structured address.
   * Priority Chain: LocationIQ -> Goong Maps -> fallback tọa độ thô.
   */
  async reverseGeocode(
    position: MapCoordinates,
    signal?: AbortSignal,
  ): Promise<StructuredAddress> {
    const cacheKey = getReverseCacheKey(position.lat, position.lng);
    const cached = reverseGeocodeCache.get(cacheKey);
    if (cached) {
      return cached;
    }

    const saveToCache = (data: StructuredAddress): StructuredAddress => {
      if (reverseGeocodeCache.size >= REVERSE_CACHE_MAX_SIZE) {
        const firstKey = reverseGeocodeCache.keys().next().value;
        if (firstKey) {
          reverseGeocodeCache.delete(firstKey);
        }
      }
      reverseGeocodeCache.set(cacheKey, data);
      return data;
    };

    // 1. Thử gọi LocationIQ nếu có API Key (Hạ tầng OSM thương mại cực nhanh + tiếng Việt chuẩn)
    if (locationIqApi.hasKey()) {
      try {
        const locationIqResult = await locationIqApi.reverseGeocode(position, signal);
        if (locationIqResult) {
          return saveToCache(locationIqResult);
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError" && signal?.aborted) {
          throw error;
        }
      }
    }

    // 2. Thử gọi Goong Map Reverse Geocoding nếu có API Key (Chuẩn 100% tiếng Việt)
    if (goongApi.hasKey()) {
      try {
        const goongResult = await goongApi.reverseGeocode(position, signal);
        if (goongResult) {
          return saveToCache(goongResult);
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError" && signal?.aborted) {
          throw error;
        }
      }
    }

    // 3. Fallback an toàn cuối cùng — chỉ hiển thị tọa độ thô
    return {
      fullAddress: `${position.lat.toFixed(5)}, ${position.lng.toFixed(5)}`,
      province: "",
      district: "",
      country: "Việt Nam",
    };
  },

  /**
   * Search for locations by keyword.
   * Priority: LocationIQ Autocomplete -> Goong Maps AutoComplete.
   */
  async search(
    keyword: string,
    options?: { signal?: AbortSignal; limit?: number },
  ): Promise<LocationSearchResult[]> {
    // 1. Thử gọi LocationIQ Autocomplete (phạm vi Việt Nam, tiếng Việt chuẩn) nếu có API Key
    if (locationIqApi.hasKey()) {
      try {
        const locationIqResults = await locationIqApi.search(keyword, options);
        if (locationIqResults && locationIqResults.length > 0) {
          return locationIqResults;
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError" && options?.signal?.aborted) {
          throw error;
        }
      }
    }

    // 2. Thử gọi Goong Map AutoComplete & Geocode nếu có API Key
    if (goongApi.hasKey()) {
      try {
        const goongResults = await goongApi.search(keyword, options);
        if (goongResults && goongResults.length > 0) {
          return goongResults;
        }
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError" && options?.signal?.aborted) {
          throw error;
        }
      }
    }

    // 3. Không có kết quả từ cả hai API
    return [];
  },
};

export const searchPlaces = mapApi.search;
export const reverseGeocode = async (
  lat: number,
  lng: number,
  options?: { signal?: AbortSignal },
) => {
  return mapApi.reverseGeocode({ lat, lng }, options?.signal);
};
