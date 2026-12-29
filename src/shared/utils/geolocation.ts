import {
  DEFAULT_LOCATION_LATITUDE,
  DEFAULT_LOCATION_LONGITUDE,
} from "@shared/constants/location";

export interface CurrentCoordinates {
  lat: number;
  lng: number;
}

export interface CurrentCoordinatesResult extends CurrentCoordinates {
  denied: boolean;
  unsupported: boolean;
}

export const getCurrentCoordinatesResult =
  async (): Promise<CurrentCoordinatesResult> => {
    if (typeof window === "undefined" || !navigator.geolocation) {
      return {
        lat: DEFAULT_LOCATION_LATITUDE,
        lng: DEFAULT_LOCATION_LONGITUDE,
        denied: false,
        unsupported: true,
      };
    }

    return new Promise((resolve) => {
      navigator.geolocation.getCurrentPosition(
        (position) => {
          resolve({
            lat: position.coords.latitude,
            lng: position.coords.longitude,
            denied: false,
            unsupported: false,
          });
        },
        (error) => {
          resolve({
            lat: DEFAULT_LOCATION_LATITUDE,
            lng: DEFAULT_LOCATION_LONGITUDE,
            denied: error?.code === 1,
            unsupported: false,
          });
        },
        {
          enableHighAccuracy: true,
          timeout: 10000,
          maximumAge: 60000,
        },
      );
    });
  };

export const getCurrentCoordinates = async (): Promise<CurrentCoordinates> => {
  const result = await getCurrentCoordinatesResult();
  return { lat: result.lat, lng: result.lng };
};
