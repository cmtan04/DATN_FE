import { useQuery } from "@tanstack/react-query";
import { getLocationsNearCoordinates } from "../../location/api/location.api";

/** Giới hạn số lượng địa điểm tối đa lấy về trong bán kính xung quanh */
const DEFAULT_LIMIT = 100;

/**
 * Quản lý query key chuẩn hóa cho TanStack Query.
 * Key bao gồm: domain 'map', feature 'nearby-locations', lat, lng, radiusKm.
 * Bất cứ khi nào lat, lng hoặc radiusKm thay đổi, TanStack Query sẽ coi đây là
 * một cache key mới và tự động kích hoạt gọi API hoặc lấy dữ liệu từ cache có sẵn.
 */
export const MAP_QUERY_KEYS = {
  nearbyLocations: (lat: number, lng: number, radiusKm: number) =>
    ["map", "nearby-locations", lat, lng, radiusKm] as const,
};

/**
 * ============================================================================
 * HOOK: useNearbyLocations (Tầng Data Fetching - React Query)
 * ============================================================================
 * 
 * [VAI TRÒ]:
 * Gọi API backend `GET /locations/near` để lấy danh sách các địa điểm/phòng trọ
 * nằm trong hình tròn bán kính `radiusKm` xung quanh tâm `[lat, lng]`.
 * 
 * [ĐẶC ĐIỂM HOẠT ĐỘNG]:
 * - Được `useLocationMap` gọi trực tiếp bên trong.
 * - Tự động cache kết quả theo `[lat, lng, radiusKm]`.
 * - `enabled`: Chỉ kích hoạt request khi cả `lat` và `lng` là số thực hợp lệ
 *   (tránh spam request khi tọa độ chưa được khởi tạo hoặc là NaN/undefined).
 */
export const useNearbyLocations = ({
  lat,
  lng,
  radiusKm,
}: {
  lat: number;
  lng: number;
  radiusKm: number;
}) =>
  useQuery({
    // Danh sách phòng gần đây phụ thuộc trực tiếp vào tọa độ tâm và bán kính tìm kiếm.
    queryKey: MAP_QUERY_KEYS.nearbyLocations(lat, lng, radiusKm),
    queryFn: () =>
      getLocationsNearCoordinates({
        lat,
        lng,
        radiusKm,
        page: 1,
        limit: DEFAULT_LIMIT,
      }),
    // Chỉ kích hoạt query khi tọa độ hợp lệ
    enabled: Number.isFinite(lat) && Number.isFinite(lng),
  });

