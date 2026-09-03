export interface MapCoordinates {
  lat: number;
  lng: number;
}

export interface InitialMapAddress {
  fullAddress?: string;
  addressDetail?: string;
  ward?: string;
  city?: string;
  country?: string;
  region?: string;
  latitude?: number;
  longitude?: number;
}

export interface MapAddressDto {
  lat: number;
  long: number;
  fullAddress: string;
  addressDetail?: string;
  addressWard?: string;
  addressCity?: string;
  addressCountry?: string;
  addressLat?: string;
  addressLong?: string;
  addressRegion?: string;
}

export interface LocationSearchResult {
  id: string;
  displayName: string;
  position: MapCoordinates;
}

export interface StructuredAddress {
  fullAddress: string;
  province: string;
  district: string;
  country: string;
}

export interface NominatimAddress {
  house_number?: string;
  road?: string;
  neighbourhood?: string;
  suburb?: string;
  city_district?: string;
  village?: string;
  town?: string;
  city?: string;
  municipality?: string;
  county?: string;
  state?: string;
  province?: string;
  country?: string;
  country_code?: string;
  postcode?: string;
  tourism?: string;
  office?: string;
  residential?: string;
  amenity?: string;
  shop?: string;
  building?: string;
  school?: string;
  pedestrian?: string;
  hamlet?: string;
  quarter?: string;
  region?: string;
  state_district?: string;
  [key: string]: string | undefined;
}

export interface NominatimReverseResponse {
  display_name?: string;
  address?: NominatimAddress;
}

export interface NominatimSearchItem {
  display_name?: string;
  lat?: string;
  lon?: string;
  osm_id?: number;
  place_id?: number;
}

export interface GoongAddressComponent {
  long_name: string;
  short_name: string;
  types?: string[];
}

export interface GoongGeocodeResult {
  place_id: string;
  formatted_address: string;
  name?: string;
  address_components?: GoongAddressComponent[];
  geometry?: {
    location?: {
      lat: number;
      lng: number;
    };
  };
  compound?: {
    district?: string;
    commune?: string;
    province?: string;
  };
}

export interface GoongGeocodeResponse {
  results: GoongGeocodeResult[];
  status: string;
}

export interface GoongPrediction {
  place_id: string;
  description: string;
  structured_formatting?: {
    main_text?: string;
    secondary_text?: string;
  };
}

export interface GoongAutoCompleteResponse {
  predictions: GoongPrediction[];
  status: string;
}

export interface GoongPlaceDetailResponse {
  result?: {
    place_id?: string;
    formatted_address?: string;
    name?: string;
    geometry?: {
      location?: {
        lat: number;
        lng: number;
      };
    };
    address_components?: GoongAddressComponent[];
    compound?: {
      district?: string;
      commune?: string;
      province?: string;
    };
  };
  status: string;
}

