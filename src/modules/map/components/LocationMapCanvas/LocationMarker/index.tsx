import L from "leaflet";
import { useEffect, useRef } from "react";
import { Marker, Popup, useMap } from "react-leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
import type { LocationListItem } from "../../../../location/types";
import { PopupLocationCard } from "../PopupLocationCard";

type LocationId = LocationListItem["id"];

const createLocationIcon = (highlighted: boolean) =>
  L.icon({
    iconUrl: icon,
    shadowUrl: iconShadow,
    iconSize: [25, 41],
    iconAnchor: [12, 41],
    popupAnchor: [1, -34],
    className: highlighted
      ? "location-map-canvas__location-marker location-map-canvas__location-marker--highlighted"
      : "location-map-canvas__location-marker",
  });

const LocationIcon = createLocationIcon(false);
const LocationIconHighlighted = createLocationIcon(true);

export const LocationMarker = ({
  location,
  position,
  isHighlighted,
  isActivePopup,
  onOpenDetail,
  onPopupOpen,
  onPopupClose,
  onHover,
  onHoverEnd,
}: {
  location: LocationListItem;
  position: [number, number];
  isHighlighted: boolean;
  isActivePopup: boolean;
  onOpenDetail: (location: LocationListItem) => void;
  onPopupOpen: (id: LocationId) => void;
  onPopupClose: (id: LocationId) => void;
  onHover: (id: LocationId) => void;
  onHoverEnd: () => void;
}) => {
  const markerIcon = isHighlighted ? LocationIconHighlighted : LocationIcon;
  const markerRef = useRef<L.Marker>(null);
  const map = useMap();

  useEffect(() => {
    if (isActivePopup && markerRef.current) {
      markerRef.current.openPopup();
    }
  }, [isActivePopup, map, position]);

  return (
    <Marker
      ref={markerRef}
      position={position}
      icon={markerIcon}
      zIndexOffset={isHighlighted ? 1000 : 0}
      eventHandlers={{
        popupopen: () => onPopupOpen(location.id),
        popupclose: () => onPopupClose(location.id),
        mouseover: () => onHover(location.id),
        mouseout: () => onHoverEnd(),
      }}
    >
      <Popup className="location-map-canvas__popup-wrapper">
        <PopupLocationCard location={location} onOpenDetail={onOpenDetail} />
      </Popup>
    </Marker>
  );
};
