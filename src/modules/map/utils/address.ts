import {
  DEFAULT_LOCATION_LATITUDE,
  DEFAULT_LOCATION_LONGITUDE,
} from "@shared/constants/location";
import type {
  GoongGeocodeResult,
  MapAddressDto,
  NominatimAddress,
  StructuredAddress,
} from "../types";

const trimText = (value?: string | null) => value?.trim() ?? "";

/** Build a deduplicated, comma-separated full address from parts. */
export function buildFullAddress(
  parts: Array<string | undefined | null>,
): string {
  const uniqueParts: string[] = [];
  for (const part of parts) {
    const trimmed = trimText(part);
    if (trimmed && !uniqueParts.includes(trimmed)) {
      uniqueParts.push(trimmed);
    }
  }
  return uniqueParts.join(", ");
}

/** Map Goong Geocode result to StructuredAddress */
export function mapGoongResultToStructuredAddress(
  result: GoongGeocodeResult,
): StructuredAddress {
  let province = "";
  let district = "";

  if (result.compound) {
    province = result.compound.province || "";
    district = result.compound.district || result.compound.commune || "";
  }

  if (!province || !district) {
    if (result.address_components) {
      for (const comp of result.address_components) {
        if (comp.types?.includes("administrative_area_level_1")) {
          province = comp.long_name;
        } else if (comp.types?.includes("administrative_area_level_2")) {
          district = comp.long_name;
        } else if (
          !district &&
          comp.types?.includes("administrative_area_level_3")
        ) {
          district = comp.long_name;
        }
      }
    }
  }

  return {
    fullAddress: result.formatted_address || result.name || "",
    province: province,
    district: district,
    country: "Việt Nam",
  };
}

/** Làm sạch và định dạng chuỗi địa chỉ theo thói quen của người Việt Nam (xóa mã bưu điện, gộp số nhà). */
export function cleanVietnameseAddress(text: string): string {
  if (!text) return "";

  // 1. Chuẩn hóa tên địa danh tiếng Việt
  const normalized = text;

  // 2. Tách các thành phần theo dấu phẩy
  const rawParts = normalized
    .split(",")
    .map((p) => p.trim())
    .filter(Boolean);

  const cleanedParts: string[] = [];
  const houseNumberRegex = /^(số\s*)?\d+[a-zA-Z]?(\/\d+[a-zA-Z]?)*$/i;
  const postcodeRegex = /^\d{4,6}$/;

  for (let i = 0; i < rawParts.length; i++) {
    const current = rawParts[i];

    // Bỏ qua mã bưu điện 4-6 chữ số (ví dụ: 11120, 11520, 100000)
    if (postcodeRegex.test(current)) {
      continue;
    }

    // Nếu phần hiện tại là số nhà và phần tiếp theo là tên đường/ngõ/phố
    if (
      houseNumberRegex.test(current) &&
      i + 1 < rawParts.length &&
      !postcodeRegex.test(rawParts[i + 1])
    ) {
      const next = rawParts[i + 1];
      cleanedParts.push(`${current} ${next}`);
      i++; // Bỏ qua phần tiếp theo vì đã gộp
      continue;
    }

    cleanedParts.push(current);
  }

  // 3. Loại bỏ các phần trùng lặp liên tiếp nếu có
  const uniqueParts: string[] = [];
  for (const part of cleanedParts) {
    if (part && !uniqueParts.includes(part)) {
      uniqueParts.push(part);
    }
  }

  return uniqueParts.join(", ");
}

/** Map a Nominatim / LocationIQ address object to a StructuredAddress. */
export function mapNominatimAddress(
  address: NominatimAddress,
  displayName?: string,
): StructuredAddress {
  const province = address.state || address.province || address.city || "";
  const district =
    address.suburb ||
    address.city_district ||
    address.county ||
    address.town ||
    address.neighbourhood ||
    "";
  const country = address.country || "Việt Nam";

  // Lấy tên POI nếu có (trường học, hội sở, cơ quan, tòa nhà...)
  const poi =
    address.amenity ||
    address.building ||
    address.office ||
    address.school ||
    address.shop ||
    address.tourism ||
    address.residential ||
    "";

  const streetPart = address.house_number
    ? `${address.house_number} ${address.road || address.village || ""}`.trim()
    : address.road || address.village || "";

  let fullAddress = "";

  if (displayName) {
    fullAddress = cleanVietnameseAddress(displayName);
  } else {
    fullAddress = cleanVietnameseAddress(
      buildFullAddress([
        poi && poi !== streetPart ? poi : undefined,
        streetPart,
        district,
        address.city || address.municipality,
        province,
        country,
      ]),
    );
  }

  return {
    fullAddress,
    province,
    district,
    country,
  };
}

const normalizeCityName = (value?: string): string =>
  trimText(value)
    .toLowerCase()
    .replace(/ï/g, "i")
    .replace(/ë/g, "e")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/^(thanh\s*pho|tp\.?|tinh)\s+/i, "")
    .replace(/\s+/g, " ");

const CITY_TO_REGION = [
  {
    label: "Mien Bac",
    cities: [
      "Ha Noi",
      "Hai Phong",
      "Tuyen Quang",
      "Lao Cai",
      "Thai Nguyen",
      "Phu Tho",
      "Bac Ninh",
      "Hung Yen",
      "Ninh Binh",
      "Lai Chau",
      "Dien Bien",
      "Son La",
      "Lang Son",
      "Quang Ninh",
      "Cao Bang",
    ],
  },
  {
    label: "Mien Trung",
    cities: [
      "Hue",
      "Da Nang",
      "Thanh Hoa",
      "Nghe An",
      "Ha Tinh",
      "Quang Tri",
      "Quang Ngai",
      "Gia Lai",
      "Khanh Hoa",
      "Lam Dong",
      "Dak Lak",
    ],
  },
  {
    label: "Mien Nam",
    cities: [
      "Thanh Pho Ho Chi Minh",
      "Can Tho",
      "Dong Nai",
      "Tay Ninh",
      "Vinh Long",
      "An Giang",
      "Dong Thap",
      "Ca Mau",
      "Thanh Pho Thu Duc",
    ],
  },
] as const;

export const getRegionByCity = (city?: string): string => {
  const normalizedCity = normalizeCityName(city);

  if (!normalizedCity) {
    return "";
  }

  const matchedRegion = CITY_TO_REGION.find((region) =>
    region.cities.some((cityName) => {
      const normalizedCandidate = normalizeCityName(cityName);

      return (
        normalizedCandidate === normalizedCity ||
        normalizedCandidate.includes(normalizedCity) ||
        normalizedCity.includes(normalizedCandidate)
      );
    }),
  );

  return matchedRegion?.label ?? "";
};

export const createEmptyMapAddress = (
  lat = DEFAULT_LOCATION_LATITUDE,
  lng = DEFAULT_LOCATION_LONGITUDE,
): MapAddressDto => ({
  lat,
  long: lng,
  addressDetail: "",
  fullAddress: "",
  addressWard: "",
  addressCity: "",
  addressCountry: "",
  addressLat: String(lat),
  addressLong: String(lng),
  addressRegion: "",
});

export const createMapAddressFromStructured = (
  structured: StructuredAddress,
  lat: number,
  lng: number,
): MapAddressDto => ({
  lat,
  long: lng,
  addressDetail: structured.fullAddress,
  fullAddress: structured.fullAddress,
  addressWard: structured.district,
  addressCity: structured.province,
  addressCountry: structured.country,
  addressLat: String(lat),
  addressLong: String(lng),
  addressRegion: getRegionByCity(structured.province),
});
