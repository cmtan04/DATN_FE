import { useEffect } from "react";
import { useMap } from "react-leaflet";

export const ChangeMapView = ({ center }: { center: [number, number] }) => {
  const map = useMap();

  useEffect(() => {
    map.setView(center, map.getZoom() || 14);
  }, [center, map]);

  return null;
};
