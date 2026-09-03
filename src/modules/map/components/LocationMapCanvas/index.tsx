import L from "leaflet";
import "leaflet/dist/leaflet.css";
import {
  Circle,
  MapContainer,
  Marker,
  TileLayer,
  ZoomControl,
} from "react-leaflet";
import {
  MAP_TILE_ATTRIBUTION,
  MAP_TILE_SUBDOMAINS,
  MAP_TILE_URL,
} from "@shared/constants/map";
import type { LocationListItem } from "../../../location/types";
import type { MapCoordinates } from "../../types";
import { getLocationMapPosition } from "../../utils/locationMap";
import { ChangeMapView } from "./ChangeMapView";
import { ClosePopupWhenInactive } from "./ClosePopupWhenInactive";
import { MapClickHandler } from "./MapClickHandler";
import { LocationMarker } from "./LocationMarker";
import "./style.scss";

type LocationId = LocationListItem["id"];

interface LocationMapCanvasProps {
  center: [number, number];
  radiusKm: number;
  visualRadiusKm: number;
  locations: LocationListItem[];
  activePopupLocationId: LocationId | null;
  hoveredLocationId: LocationId | null;
  isDropdownOpen: boolean;
  onCoordinateSelect: (value: MapCoordinates) => void;
  onOpenDetail: (location: LocationListItem) => void;
  onPopupOpen: (id: LocationId) => void;
  onPopupClose: (id: LocationId) => void;
  onHover: (id: LocationId) => void;
  onHoverEnd: () => void;
}

const SearchIcon = L.divIcon({
  className: "location-map-canvas__search-marker",
  html: "<div class='circle'></div><div class='pulse'></div>",
  iconSize: [30, 30],
  iconAnchor: [15, 15],
});

export const LocationMapCanvas = ({
  center,
  radiusKm,
  visualRadiusKm,
  locations,
  activePopupLocationId,
  hoveredLocationId,
  isDropdownOpen,
  onCoordinateSelect,
  onOpenDetail,
  onPopupOpen,
  onPopupClose,
  onHover,
  onHoverEnd,
}: LocationMapCanvasProps) => (
  <MapContainer
    center={center}
    zoom={14}
    zoomControl={false}
    className="location-map-canvas"
  >
    <ChangeMapView center={center} />
    <ClosePopupWhenInactive activePopupLocationId={activePopupLocationId} />
    <MapClickHandler
      isPopupOpen={activePopupLocationId !== null}
      isDropdownOpen={isDropdownOpen}
      onCoordinateSelect={onCoordinateSelect}
    />
    <TileLayer
      attribution={MAP_TILE_ATTRIBUTION}
      url={MAP_TILE_URL}
      subdomains={MAP_TILE_SUBDOMAINS}
    />
    <Circle
      center={center}
      radius={visualRadiusKm * 1000}
      interactive={false}
      pathOptions={{
        color: "#1677ff",
        fillColor: "#1677ff",
        fillOpacity: 0.08,
      }}
    />
    <Marker position={center} icon={SearchIcon} interactive={false} />

    {locations.map((location) => {
      const position = getLocationMapPosition(location);

      if (!position) {
        return null;
      }

      return (
        <LocationMarker
          key={location.id}
          location={location}
          position={position}
          isHighlighted={hoveredLocationId === location.id}
          isActivePopup={activePopupLocationId === location.id}
          onOpenDetail={onOpenDetail}
          onPopupOpen={onPopupOpen}
          onPopupClose={onPopupClose}
          onHover={onHover}
          onHoverEnd={onHoverEnd}
        />
      );
    })}
    <ZoomControl position="bottomleft" />
  </MapContainer>
);
