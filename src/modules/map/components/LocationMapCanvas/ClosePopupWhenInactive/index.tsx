import { useEffect } from "react";
import { useMap } from "react-leaflet";
import type { LocationListItem } from "../../../../location/types";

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
