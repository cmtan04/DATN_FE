import { useEffect, useRef } from "react";
import { useMapEvents } from "react-leaflet";
import type { MapCoordinates } from "../../../types";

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

  useMapEvents({
    click(event) {
      if (isDropdownOpen || isPopupOpen || ignoreNextClickRef.current) {
        return;
      }

      onCoordinateSelect({
        lat: event.latlng.lat,
        lng: event.latlng.lng,
      });
    },
  });

  return null;
};
