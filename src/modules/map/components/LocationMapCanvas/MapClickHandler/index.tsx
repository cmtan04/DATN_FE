import { useEffect, useRef } from "react";
import { useMapEvents } from "react-leaflet";
import type { MapCoordinates } from "../../../types";

/**
 * ============================================================================
 * COMPONENT / HOOK: MapClickHandler (React-Leaflet Event Listener)
 * ============================================================================
 * 
 * [VAI TRÒ]:
 * Sử dụng hook `useMapEvents` của `react-leaflet` để lắng nghe sự kiện click
 * trực tiếp trên nền bản đồ và gửi tọa độ `[lat, lng]` lên `resolveCoordinates`
 * của hook cha `useLocationMap` -> `useMapAddressPicker`.
 * 
 * [CƠ CHẾ CHỐNG CLICK NHẦM (MISCLICK PROTECTION)]:
 * Khi người dùng click ra ngoài để đóng Popup hoặc đóng Dropdown tìm kiếm,
 * Leaflet map cũng có thể nhận sự kiện click đó. Ref `ignoreNextClickRef`
 * và bộ timer 300ms đảm bảo khi Popup/Dropdown vừa đóng lại thì cú click đầu tiên
 * không bị tính là thao tác chọn tọa độ mới.
 */
export const MapClickHandler = ({
  isPopupOpen,
  isDropdownOpen,
  onCoordinateSelect,
}: {
  isPopupOpen: boolean;
  isDropdownOpen: boolean;
  onCoordinateSelect: (value: MapCoordinates) => void;
}) => {
  const ignoreNextClickRef = useRef(false);

  // Khi đang mở popup hoặc dropdown -> kích hoạt cờ bỏ qua click.
  // Khi đóng lại -> chờ 300ms sau mới cho phép click chọn tọa độ tiếp.
  useEffect(() => {
    if (isPopupOpen || isDropdownOpen) {
      ignoreNextClickRef.current = true;
    } else {
      const timer = setTimeout(() => {
        ignoreNextClickRef.current = false;
      }, 300);
      return () => clearTimeout(timer);
    }
  }, [isPopupOpen, isDropdownOpen]);

  // Hook của react-leaflet đăng ký lắng nghe sự kiện trên Map instance
  useMapEvents({
    click(event) {
      // Bỏ qua sự kiện click nếu dropdown/popup đang mở hoặc đang trong thời gian chờ
      if (isDropdownOpen || isPopupOpen || ignoreNextClickRef.current) {
        return;
      }

      // Gửi tọa độ đã click về hàm resolveCoordinates ở hook cha
      onCoordinateSelect({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      });
    },
  });

  return null;
};

