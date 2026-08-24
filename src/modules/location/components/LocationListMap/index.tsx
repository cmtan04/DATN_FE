import { EnvironmentOutlined, TagOutlined } from "@ant-design/icons";
import { Button } from "antd";
import L from "leaflet";
import "leaflet/dist/leaflet.css";
import { useEffect, useMemo } from "react";
import { MapContainer, Marker, Popup, TileLayer, useMap } from "react-leaflet";
import icon from "leaflet/dist/images/marker-icon.png";
import iconShadow from "leaflet/dist/images/marker-shadow.png";
import {
  DEFAULT_LOCATION_LATITUDE,
  DEFAULT_LOCATION_LONGITUDE,
} from "@shared/constants/location";
import {
  MAP_TILE_ATTRIBUTION,
  MAP_TILE_SUBDOMAINS,
  MAP_TILE_URL,
} from "@shared/constants/map";
import { LocationCard } from "@shared/components/LocationCard";
import type { LocationListItem } from "../../types";
import "./style.scss";

const DefaultIcon = L.icon({
  iconUrl: icon,
  shadowUrl: iconShadow,
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
});

L.Marker.prototype.options.icon = DefaultIcon;

interface LocationListMapProps {
  locations: LocationListItem[];
  onOpenDetail: (id: string | number) => void;
}

interface MappedLocation {
  id: string | number;
  position: [number, number];
  original: LocationListItem;
}

const parseCoordinate = (value?: string | number | null) => {
  const parsed =
    typeof value === "number" ? value : Number.parseFloat(String(value ?? ""));

  return Number.isFinite(parsed) ? parsed : undefined;
};

const FitMapToLocations = ({
  positions,
}: {
  positions: Array<[number, number]>;
}) => {
  const map = useMap();

  useEffect(() => {
    if (positions.length === 0) {
      map.setView([DEFAULT_LOCATION_LATITUDE, DEFAULT_LOCATION_LONGITUDE], 12);
      return;
    }

    if (positions.length === 1) {
      map.setView(positions[0], 15);
      return;
    }

    map.fitBounds(L.latLngBounds(positions), {
      padding: [40, 40],
      maxZoom: 15,
    });
  }, [map, positions]);

  return null;
};

export const LocationListMap = ({
  locations,
  onOpenDetail,
}: LocationListMapProps) => {
  const mappedLocations = useMemo<MappedLocation[]>(
    () =>
      locations
        .map<MappedLocation | undefined>((location) => {
          const lat = parseCoordinate(location.address?.lat);
          const lng = parseCoordinate(location.address?.lng);

          if (lat === undefined || lng === undefined) {
            return undefined;
          }

          return {
            id: location.id,
            position: [lat, lng],
            original: location,
          };
        })
        .filter(
          (location): location is MappedLocation => location !== undefined,
        ),
    [locations],
  );

  const positions = useMemo(
    () => mappedLocations.map((location) => location.position),
    [mappedLocations],
  );

  if (mappedLocations.length === 0) {
    return (
      <div className="location-list-map__empty">
        <p className="location-list-map__empty-title">
          Chưa có địa điểm nào có tọa độ để hiển thị trên bản đồ
        </p>
        <p className="location-list-map__empty-description">
          Hãy thử bộ lọc khác hoặc kiểm tra dữ liệu địa chỉ của phòng.
        </p>
      </div>
    );
  }

  return (
    <div className="location-list-map">
      <MapContainer
        center={[DEFAULT_LOCATION_LATITUDE, DEFAULT_LOCATION_LONGITUDE]}
        zoom={12}
        className="location-list-map__canvas"
      >
        <FitMapToLocations positions={positions} />
        <TileLayer
          attribution={MAP_TILE_ATTRIBUTION}
          url={MAP_TILE_URL}
          subdomains={MAP_TILE_SUBDOMAINS}
        />

        {mappedLocations.map((location) => (
          <Marker key={location.id} position={location.position}>
            <Popup className="location-list-map__popup-wrapper">
              <LocationCard
                location={location.original}
                onClick={onOpenDetail}
              />
            </Popup>
          </Marker>
        ))}
      </MapContainer>
    </div>
  );
};
