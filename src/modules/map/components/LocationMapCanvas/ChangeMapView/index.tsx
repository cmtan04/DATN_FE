import { useEffect } from "react";
import { useMap } from "react-leaflet";

/**
 * ============================================================================
 * COMPONENT / HOOK: ChangeMapView (Đồng bộ Viewport Bản đồ)
 * ============================================================================
 * 
 * [VAI TRÒ]:
 * Sử dụng hook `useMap` của `react-leaflet` để lấy trực tiếp đối tượng Leaflet Map instance.
 * Mỗi khi tọa độ `center` [lat, lng] từ hook cha `useLocationMap` thay đổi
 * (do người dùng click bản đồ, chọn gợi ý search, hoặc nhận GPS mới),
 * component này gọi `map.setView(center)` để di chuyển khung nhìn camera tới tâm mới.
 */
export const ChangeMapView = ({ center }: { center: [number, number] }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, map.getZoom() || 14);
  }, [center, map]);

  return null;
};

