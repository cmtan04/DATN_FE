import { useEffect } from "react";
import { useMap } from "react-leaflet";
import type { LocationListItem } from "../../../../location/types";

/**
 * ============================================================================
 * COMPONENT / HOOK: ClosePopupWhenInactive (Đồng bộ Đóng Popup)
 * ============================================================================
 * 
 * [VAI TRÒ]:
 * Sử dụng hook `useMap` của `react-leaflet` để theo dõi `activePopupLocationId`
 * từ hook cha `useLocationMap`. Khi `activePopupLocationId` chuyển về `null`
 * (do người dùng click ra ngoài, đổi trang, hoặc chọn địa điểm khác),
 * component này gọi `map.closePopup()` để dọn dẹp popup đang mở trên bản đồ.
 */
export const ClosePopupWhenInactive = ({
  activePopupLocationId,
}: {
  activePopupLocationId: LocationListItem["id"] | null;
}) => {
  const map = useMap();

  useEffect(() => {
    if (activePopupLocationId === null) {
      map.closePopup();
    }
  }, [activePopupLocationId, map]);

  return null;
};

