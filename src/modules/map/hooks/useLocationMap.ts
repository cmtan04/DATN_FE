import { isAxiosError } from "axios";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { DEFAULT_MAP_ERROR_MESSAGE, DEFAULT_RADIUS_KM } from "../constants";
import { useMapAddressPicker } from "./useMapAddressPicker";
import { useNearbyLocations } from "./useNearbyLocations";
import type { LocationListItem } from "../../location/types";

type LocationId = LocationListItem["id"];

/**
 * ============================================================================
 * HOOK: useLocationMap (Facade / Orchestrator Hook của toàn bộ module Map)
 * ============================================================================
 * 
 * [VAI TRÒ TRONG KIẾN TRÚC]:
 * Đây là Hook trung tâm (tầng cao nhất) quản trị toàn bộ luồng hoạt động của trang
 * Bản đồ tìm kiếm địa điểm/phòng trọ (`/map`).
 * 
 * [SƠ ĐỒ LỒNG NHAU VÀ LUỒNG DỮ LIỆU]:
 * 
 *               ┌────────────────────────────────────────────────────────┐
 *               │                     useLocationMap                     │
 *               │        (Quản lý UI state: Radius, Popup, Hover)        │
 *               └───────────────┬────────────────────────┬───────────────┘
 *                               │                        │
 *             (1) Lồng Hook chọn vị trí / search        │ (2) Lồng Hook gọi API lấy danh sách
 *                               ▼                        ▼
 *               ┌──────────────────────────────┐   ┌──────────────────────────────┐
 *               │     useMapAddressPicker      │   │      useNearbyLocations      │
 *               │  - Quản lý tâm bản đồ [lat,lng]│   │  - TanStack Query data fetch │
 *               │  - Autocomplete search       │   │  - Tự động refetch khi       │
 *               │  - Geolocation (GPS browser) │   │    lat/lng/radius thay đổi   │
 *               │  - Reverse Geocoding         │   └──────────────────────────────┘
 *               └──────────────────────────────┘
 * 
 * [CƠ CHẾ HOẠT ĐỘNG]:
 * 1. Khởi tạo `useMapAddressPicker` để có được tọa độ tâm (`center` [lat, lng]),
 *    bộ state tìm kiếm địa chỉ (`searchState`) và hàm chọn tọa độ (`resolveCoordinates`).
 * 2. Tọa độ tâm `mapData.lat`, `mapData.long` và bán kính `radiusKm` được truyền tiếp
 *    vào `useNearbyLocations` để TanStack Query kích hoạt fetch danh sách phòng gần đó.
 * 3. Đồng thời quản lý các tương tác liên kết 2 chiều giữa Bản đồ (Canvas) và Danh sách (Panel):
 *    - Hover vào Card danh sách -> Highlight Marker trên bản đồ.
 *    - Click vào Marker -> Mở Popup chi tiết trên bản đồ & đồng bộ trạng thái.
 *    - Kéo Slider bán kính -> Cập nhật vòng tròn trực quan và gọi lại API.
 */
export const useLocationMap = () => {
  const navigate = useNavigate();

  // ============================================================================
  // 1. LỒNG HOOK 1: useMapAddressPicker (Quản lý toạ độ trung tâm & tìm kiếm địa chỉ)
  // ============================================================================
  const { mapData, resolveCoordinates, searchState } = useMapAddressPicker({
    hasSearch: true, // Bật chế độ tìm kiếm có dropdown gợi ý cho trang /map
  });

  // Chuyển đổi lat/long từ mapData thành mảng tọa độ [latitude, longitude] chuẩn của Leaflet
  const center = useMemo<[number, number]>(
    () => [mapData.lat, mapData.long],
    [mapData.lat, mapData.long],
  );

  // ============================================================================
  // 2. STATE CỤC BỘ: Quản lý bán kính tìm kiếm (Radius)
  // ============================================================================
  // sliderRadiusKm: Dùng để binding với thanh trượt Slider cho trải nghiệm mượt mà tức thì
  const [sliderRadiusKm, setSliderRadiusKm] = useState(DEFAULT_RADIUS_KM);
  // radiusKm: Bán kính thực tế được áp dụng (sau khi thả tay khỏi slider) để trigger query API
  const [radiusKm, setRadiusKm] = useState(DEFAULT_RADIUS_KM);

  // ============================================================================
  // 3. STATE CỤC BỘ: Quản lý tương tác giữa Bản đồ và Danh sách kết quả
  // ============================================================================
  // activePopupLocationId: ID của địa điểm đang được mở thẻ Popup trên bản đồ
  const [activePopupLocationId, setActivePopupLocationId] =
    useState<LocationId | null>(null);

  // hoveredLocationId: ID của địa điểm đang được di chuột qua (ở danh sách hoặc ở marker)
  const [hoveredLocationId, setHoveredLocationId] =
    useState<LocationId | null>(null);

  // ============================================================================
  // 4. LỒNG HOOK 2: useNearbyLocations (TanStack React Query gọi API lấy danh sách phòng)
  // ============================================================================
  // Hook này tự động lắng nghe [lat, lng, radiusKm], khi bất kỳ giá trị nào đổi sẽ tự động refetch
  const { data, isLoading, isFetching, isError, error, refetch } =
    useNearbyLocations({
      lat: mapData.lat,
      lng: mapData.long,
      radiusKm,
    });

  // Trích xuất danh sách phòng và tổng số lượng từ response API
  const locations = data?.data ?? [];
  const total = data?.meta.total ?? locations.length;

  // Xử lý thông báo lỗi (phân biệt lỗi mất mạng vs lỗi trả về từ server)
  const isNetworkError = isAxiosError(error) && !error.response;
  const errorMessage = isAxiosError(error)
    ? ((error.response?.data as { message?: string } | undefined)?.message ??
      DEFAULT_MAP_ERROR_MESSAGE)
    : DEFAULT_MAP_ERROR_MESSAGE;

  // ============================================================================
  // 5. CÁC HANDLER ĐIỀU HƯỚNG & TƯƠNG TÁC NGƯỜI DÙNG
  // ============================================================================
  /** Điều hướng sang trang chi tiết của phòng/địa điểm được chọn */
  const handleOpenDetail = (locationItem: LocationListItem) => {
    navigate(
      ROUTER_PATH.LOCATION_DETAIL.replace(":id", String(locationItem.id)),
    );
  };

  /** Đóng Popup trên bản đồ khi người dùng bấm nút tắt hoặc click ra ngoài */
  const handlePopupClose = (id: LocationId) => {
    setActivePopupLocationId((currentId) =>
      currentId === id ? null : currentId,
    );
  };

  /** Đánh dấu ID đang hover để highlight tương ứng trên cả Map Marker và List Card */
  const handleHover = (id: LocationId) => {
    setHoveredLocationId(id);
  };

  /** Hủy highlight khi chuột rời khỏi item */
  const handleHoverEnd = () => {
    setHoveredLocationId(null);
  };

  // ============================================================================
  // 6. EXPORT CÁC DỮ LIỆU & HÀM ĐIỀU KHIỂN CHO PAGE / COMPONENT
  // ============================================================================
  return {
    // Luồng tìm kiếm địa chỉ (Search input, suggestions, loading, submit)
    searchState,
    // Tọa độ & bán kính
    center,
    radiusKm,
    sliderRadiusKm,
    setSliderRadiusKm,
    setRadiusKm,
    // Trạng thái tương tác (Popup & Hover)
    activePopupLocationId,
    setActivePopupLocationId,
    hoveredLocationId,
    // Danh sách dữ liệu & trạng thái tải API
    locations,
    total,
    isLoading,
    isFetching,
    isError,
    isNetworkError,
    errorMessage,
    // Hàm chọn tọa độ mới & refetch
    resolveCoordinates,
    refetch,
    // Handlers
    handleOpenDetail,
    handlePopupClose,
    handleHover,
    handleHoverEnd,
  };
};
