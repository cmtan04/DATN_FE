import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { hasDefaultCoordinates } from "@shared/constants/location";
import { getCurrentCoordinatesResult } from "@shared/utils/geolocation";
import { mapApi } from "../api/map.api";
import type {
  InitialMapAddress,
  LocationSearchResult,
  MapAddressDto,
  MapCoordinates,
} from "../types";
import {
  createEmptyMapAddress,
  createMapAddressFromStructured,
} from "../utils/address";

/**
 * Cấu hình đầu vào cho hook useMapAddressPicker
 */
interface UseMapAddressPickerOptions {
  /** Địa chỉ khởi tạo ban đầu (nếu có, ví dụ khi sửa phòng đã có địa chỉ sẵn) */
  initialAddress?: InitialMapAddress | null;
  /** Bật/tắt tính năng tìm kiếm địa chỉ có autocomplete dropdown */
  hasSearch?: boolean;
  /** Thời gian chờ debounce trước khi gọi API tìm kiếm địa chỉ (mặc định 400ms) */
  debounceMs?: number;
  /** Số lượng kết quả gợi ý tối đa trả về trong dropdown (mặc định 6) */
  resultLimit?: number;
  /** Callback được gọi mỗi khi tọa độ/địa chỉ được giải mã hoặc thay đổi */
  onAddressResolved?: (value: MapAddressDto) => void;
}

/**
 * State & Handlers dành cho UI ô tìm kiếm địa chỉ (Search Bar & Dropdown)
 */
export interface MapAddressSearchState {
  /** Chuỗi văn bản người dùng đang nhập trong ô search */
  input: string;
  /** Danh sách kết quả gợi ý địa điểm từ API autocomplete */
  results: LocationSearchResult[];
  /** Đang trong quá trình gọi API tìm kiếm hoặc giải mã địa chỉ ngược (reverse geocoding) */
  isSearching: boolean;
  /** Trạng thái mở/đóng của dropdown gợi ý */
  isDropdownOpen: boolean;
  /** Handler khi thay đổi text ô search */
  onInputChange: (value: string) => void;
  /** Handler khi focus vào ô search */
  onFocus: () => void;
  /** Handler khi nhấn phím Enter submit tìm kiếm */
  onSubmit: () => Promise<void>;
  /** Handler khi click chọn một địa điểm gợi ý từ dropdown */
  onSelectResult: (result: LocationSearchResult) => void;
  /** Handler khi đóng/mở dropdown (ví dụ click ra ngoài) */
  onOpenChange: (value: boolean) => void;
}

/** Helper khởi tạo MapAddressDto từ InitialMapAddress */
const createMapViewDataFromInitialAddress = (
  address?: InitialMapAddress | null,
): MapAddressDto =>
  createEmptyMapAddress(address?.latitude, address?.longitude);

/**
 * ============================================================================
 * HOOK: useMapAddressPicker (Core Domain Hook - Quản lý Vị trí & Địa chỉ)
 * ============================================================================
 * 
 * [VAI TRÒ TRONG HỆ THỐNG]:
 * Hook này hợp nhất TẤT CẢ các cách chọn vị trí trên bản đồ về một nguồn dữ liệu duy nhất (`mapData`):
 *  1. Tìm kiếm địa chỉ qua ô search (Autocomplete với Debounce & AbortController).
 *  2. Click chuột trực tiếp lên bản đồ (Optimistic update 0ms + Reverse Geocoding ngầm).
 *  3. Tự động xin GPS vị trí hiện tại của trình duyệt (Browser Geolocation).
 *  4. Nhận dữ liệu khởi tạo từ bên ngoài (Form edit địa chỉ).
 * 
 * [ĐƯỢC LỒNG BỞI]:
 * - `useLocationMap`: Lồng hook này với option `hasSearch: true` để điều phối toàn bộ trang `/map`.
 * - Các component Form tạo/chỉnh sửa phòng trọ cần pick địa chỉ.
 */
export const useMapAddressPicker = ({
  initialAddress,
  hasSearch = false,
  debounceMs = 400,
  resultLimit = 6,
  onAddressResolved,
}: UseMapAddressPickerOptions) => {
  // ============================================================================
  // 1. KIỂM TRA ĐỊA CHỈ KHỞI TẠO
  // ============================================================================
  // initialAddress được xem là "đã có địa chỉ thật" nếu có bất kỳ chuỗi địa chỉ nào
  // hoặc tọa độ khác tọa độ mặc định (Hà Nội). Nếu không có, hook sẽ tự động
  // định vị vị trí hiện tại của người dùng để bản đồ mở đúng khu vực của họ.
  const hasResolvedInitialAddress = Boolean(
    initialAddress &&
      (initialAddress.fullAddress?.trim() ||
        initialAddress.addressDetail?.trim() ||
        initialAddress.ward?.trim() ||
        initialAddress.city?.trim() ||
        initialAddress.country?.trim() ||
        (initialAddress.latitude != null &&
          initialAddress.longitude != null &&
          !hasDefaultCoordinates(
            initialAddress.latitude,
            initialAddress.longitude,
          ))),
  );

  // ============================================================================
  // 2. STATE CHÍNH: mapData (Single Source of Truth cho lat/lng & địa chỉ)
  // ============================================================================
  const [mapData, setMapData] = useState(() =>
    hasResolvedInitialAddress && initialAddress
      ? createMapViewDataFromInitialAddress(initialAddress)
      : createEmptyMapAddress(),
  );

  // ============================================================================
  // 3. STATE TÌM KIẾM ĐỊA CHỈ (Search Bar & Dropdown Suggestions)
  // ============================================================================
  // searchInput tách riêng khỏi mapData vì người dùng có thể đang gõ từ khóa tạm thời,
  // chưa chắc đã chọn địa điểm để di chuyển tâm bản đồ.
  const [searchInput, setSearchInput] = useState(
    hasResolvedInitialAddress ? (initialAddress?.fullAddress ?? "") : "",
  );
  // Danh sách địa điểm gợi ý trả về từ API
  const [searchResults, setSearchResults] = useState<LocationSearchResult[]>(
    [],
  );
  // Đang gọi API search
  const [isSearching, setIsSearching] = useState(false);
  // Đang gọi API Reverse Geocode giải mã tọa độ ra chuỗi địa chỉ
  const [isResolvingAddress, setIsResolvingAddress] = useState(false);
  // Đang mở dropdown gợi ý kết quả
  const [isDropdownOpen, setIsDropdownOpen] = useState(false);
  const [locationNotice, setLocationNotice] = useState<string | null>(null);

  // ============================================================================
  // 4. REFS QUẢN LÝ RACE CONDITION & CHỐNG VÒNG LẶP RENDER
  // ============================================================================
  // Khi user click chọn suggestion hoặc click map, hook sẽ setSearchInput bằng địa chỉ mới.
  // Lần set input đó chỉ để đồng bộ hiển thị text, KHÔNG phải lệnh search mới,
  // nên ref này giúp bỏ qua đúng 1 chu kỳ effect tìm kiếm tiếp theo.
  const skipNextSearchRef = useRef(false);

  // React StrictMode (trong môi trường dev) chạy effect 2 lần. Ref này đảm bảo
  // việc gọi navigator.geolocation chỉ chạy duy nhất 1 lần khi component mount.
  const hasRequestedCurrentLocationRef = useRef(false);

  // AbortController để hủy request reverse geocoding trước đó nếu user click map liên tiếp nhiều lần.
  const resolveAbortControllerRef = useRef<AbortController | null>(null);

  // Cleanup abort controller khi component unmount
  useEffect(() => {
    return () => {
      if (resolveAbortControllerRef.current) {
        resolveAbortControllerRef.current.abort();
      }
    };
  }, []);

  // ============================================================================
  // 5. EFFECT: TÌM KIẾM AUTOCOMPLETE (DEBOUNCED SEARCH)
  // ============================================================================
  useEffect(() => {
    const keyword = searchInput.trim();

    // Bỏ qua nếu việc thay đổi searchInput do hệ thống tự điền (chọn từ suggestion/click map)
    if (skipNextSearchRef.current) {
      skipNextSearchRef.current = false;
      return;
    }

    // Tắt search hoặc từ khóa ngắn hơn 2 ký tự thì xóa suggestion và đóng dropdown.
    if (!hasSearch || keyword.length < 2) {
      const timeoutId = globalThis.setTimeout(() => {
        setSearchResults([]);
        setIsSearching(false);
        setIsDropdownOpen(false);
      }, 0);

      return () => globalThis.clearTimeout(timeoutId);
    }

    // Debounce: Chờ người dùng dừng gõ phím `debounceMs` rồi mới gửi request API
    const controller = new AbortController();
    const timeoutId = globalThis.setTimeout(async () => {
      try {
        setIsSearching(true);
        const results = await mapApi.search(keyword, {
          signal: controller.signal,
          limit: resultLimit,
        });
        setSearchResults(results);
        setIsDropdownOpen(true);
      } catch (error) {
        // AbortError là do người dùng tiếp tục gõ làm hủy request cũ, không tính là lỗi
        if (!(error instanceof DOMException && error.name === "AbortError")) {
          setSearchResults([]);
          setIsDropdownOpen(true);
        }
      } finally {
        setIsSearching(false);
      }
    }, debounceMs);

    return () => {
      controller.abort();
      globalThis.clearTimeout(timeoutId);
    };
  }, [debounceMs, hasSearch, resultLimit, searchInput]);

  // ============================================================================
  // 6. HÀM: ÁP DỤNG ĐỊA ĐIỂM ĐÃ CHỌN TỪ GỢI Ý (Suggestion Select)
  // ============================================================================
  const applyResolvedResult = useCallback(
    (result: LocationSearchResult) => {
      const lat = result.position.lat;
      const lng = result.position.lng;
      const nextMapData: MapAddressDto = {
        lat,
        long: lng,
        fullAddress: result.displayName,
        addressDetail: result.displayName,
        addressLat: String(lat),
        addressLong: String(lng),
      };

      setMapData(nextMapData);
      setSearchResults([]);
      setIsDropdownOpen(false);

      // Đặt cờ bỏ qua chu kỳ search kế tiếp để không bị tìm kiếm lại theo chuỗi địa chỉ vừa điền
      skipNextSearchRef.current = true;
      setSearchInput(result.displayName);
      onAddressResolved?.(nextMapData);
    },
    [onAddressResolved],
  );

  // ============================================================================
  // 7. HÀM: XỬ LÝ CHỌN TỌA ĐỘ TRỰC TIẾP (Optimistic Update + Reverse Geocoding)
  // ============================================================================
  const resolveCoordinates = useCallback(
    async ({ lat, lng }: MapCoordinates) => {
      // BƯỚC 1: OPTIMISTIC UPDATE (0ms Latency)
      // Cập nhật tọa độ ngay lập tức để Marker trung tâm và Circle bán kính
      // trên Leaflet Map di chuyển tức thì theo cú click chuột của người dùng.
      const optimisticMapData: MapAddressDto = {
        lat,
        long: lng,
        fullAddress: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        addressDetail: `${lat.toFixed(5)}, ${lng.toFixed(5)}`,
        addressLat: String(lat),
        addressLong: String(lng),
        addressWard: "",
        addressCity: "",
        addressCountry: "Việt Nam",
        addressRegion: "",
      };

      setMapData(optimisticMapData);
      onAddressResolved?.(optimisticMapData);

      // BƯỚC 2: HỦY REQUEST REVERSE GEOCODE CŨ NẾU CLICK LIÊN TIẾP
      if (resolveAbortControllerRef.current) {
        resolveAbortControllerRef.current.abort();
      }
      const controller = new AbortController();
      resolveAbortControllerRef.current = controller;

      try {
        setIsResolvingAddress(true);
        // BƯỚC 3: GỌI REVERSE GEOCODING NGẦM ĐỂ LẤY TÊN ĐỊA CHỈ ĐẦY ĐỦ
        const result = await mapApi.reverseGeocode(
          { lat, lng },
          controller.signal,
        );

        const nextMapData = createMapAddressFromStructured(result, lat, lng);
        setMapData(nextMapData);
        skipNextSearchRef.current = true;
        setSearchInput(nextMapData.fullAddress);
        onAddressResolved?.(nextMapData);
      } catch (error) {
        if (error instanceof DOMException && error.name === "AbortError") {
          return;
        }
        // Nếu API lỗi, vẫn giữ tọa độ [lat, lng] đã click để danh sách phòng vẫn query được
        const nextMapData = createEmptyMapAddress(lat, lng);
        setMapData(nextMapData);
        onAddressResolved?.(nextMapData);
      } finally {
        if (resolveAbortControllerRef.current === controller) {
          setIsResolvingAddress(false);
          resolveAbortControllerRef.current = null;
        }
      }
    },
    [onAddressResolved],
  );

  // ============================================================================
  // 8. EFFECT: TỰ ĐỘNG LẤY TỌA ĐỘ GPS HIỆN TẠI KHI MOUNT (Browser Geolocation)
  // ============================================================================
  useEffect(() => {
    // Nếu đã có initialAddress hợp lệ hoặc đã từng xin GPS rồi thì không xin lại nữa
    if (hasResolvedInitialAddress || hasRequestedCurrentLocationRef.current) {
      return;
    }

    hasRequestedCurrentLocationRef.current = true;

    void (async () => {
      // Lấy tọa độ GPS từ navigator.geolocation (hoặc fallback mặc định nếu người dùng từ chối)
      const currentCoordinates = await getCurrentCoordinatesResult();
      if (currentCoordinates.denied) {
        setLocationNotice(
          "Trình duyệt đã chặn quyền truy cập vị trí. Đang hiển thị khu vực mặc định — bạn có thể tìm địa chỉ hoặc chọn trực tiếp trên bản đồ.",
        );
      } else {
        setLocationNotice(null);
      }
      await resolveCoordinates({
        lat: currentCoordinates.lat,
        lng: currentCoordinates.lng,
      });
    })();
  }, [hasResolvedInitialAddress, resolveCoordinates]);

  // ============================================================================
  // 9. HÀM: XỬ LÝ SUBMIT Ô SEARCH (Khi nhấn Enter)
  // ============================================================================
  const handleSearchSubmit = useCallback(async () => {
    // Nếu dropdown đang có sẵn kết quả gợi ý, ưu tiên chọn ngay kết quả đầu tiên
    if (searchResults.length > 0) {
      applyResolvedResult(searchResults[0]);
      return;
    }

    const keyword = searchInput.trim();
    if (!keyword) {
      return;
    }

    try {
      // Nếu chưa có gợi ý, thực hiện tìm kiếm nhanh 1 kết quả phù hợp nhất
      const results = await mapApi.search(keyword, { limit: 1 });
      if (results[0]) {
        applyResolvedResult(results[0]);
      }
    } catch {
      setSearchResults([]);
      setIsDropdownOpen(true);
    }
  }, [applyResolvedResult, searchInput, searchResults]);

  // ============================================================================
  // 10. ĐÓNG GÓI searchState CUNG CẤP CHO GIAO DIỆN Ô TÌM KIẾM
  // ============================================================================
  const searchState = useMemo<MapAddressSearchState | undefined>(
    () =>
      // searchState chỉ được tạo khi hasSearch = true. Các màn hình chỉ cần click map
      // (không cần ô search) sẽ nhận undefined để tiết kiệm tài nguyên.
      hasSearch
        ? {
            input: searchInput,
            results: searchResults,
            isSearching: isSearching || isResolvingAddress,
            isDropdownOpen,
            onInputChange: setSearchInput,
            onFocus: () => {
              if (searchResults.length > 0) {
                setIsDropdownOpen(true);
              }
            },
            onSubmit: handleSearchSubmit,
            onSelectResult: applyResolvedResult,
            onOpenChange: setIsDropdownOpen,
          }
        : undefined,
    [
      applyResolvedResult,
      handleSearchSubmit,
      hasSearch,
      isDropdownOpen,
      isResolvingAddress,
      isSearching,
      searchInput,
      searchResults,
    ],
  );

  // ============================================================================
  // 11. EXPORT KẾT QUẢ CỦA HOOK
  // ============================================================================
  return {
    /** Dữ liệu vị trí và địa chỉ hiện tại (Source of truth) */
    mapData,
    /** Hàm cập nhật thủ công mapData */
    setMapData,
    /** Hàm chọn tọa độ trực tiếp (click map) */
    resolveCoordinates,
    /** Toàn bộ state & handlers cho ô tìm kiếm địa chỉ */
    searchState,
    /** Cảnh báo khi người dùng từ chối quyền GPS */
    locationNotice,
  };
};


