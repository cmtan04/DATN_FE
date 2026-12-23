export type LocationSortBy = "price" | "area" | "averageRating" | "createdAt";
export type LocationSortOrder = "ASC" | "DESC";
export type LocationRegion = "north" | "central" | "south";

export interface GetLocationsQuery {
  page: number;
  limit: number;
  guestCount?: number;
  quantity?: number;
  startDate?: string;
  endDate?: string;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  locationTypeId?: number;
  serviceIds?: number[] | string;
  region?: LocationRegion;
  keyword?: string;
  sortBy?: LocationSortBy;
  sortOrder?: LocationSortOrder;
  lat?: number;
  lng?: number;
  radiusKm?: number;
  isFavourite?: boolean;
}

export interface LocationAddress {
  id: number;
  fullAddress: string;
  lat: number;
  lng: number;
  province?: string;
  district?: string;
  country?: string;
  region?: string;
  normalFullAddress?: string;
}

export interface LocationType {
  id: number;
  name: string;
  code: string;
  typeUnit: string;
  canHaveMultiRoom?: boolean;
  isActive?: boolean;
}

export interface LocationMedia {
  id: number;
  type: string;
  url: string;
  displayOrder?: number;
}

export interface LocationOwner {
  id: number;
  fullName: string | null;
  avatarUrl?: string | null;
}

export interface ServiceCatalogItem {
  id: number;
  name: string;
  icon?: string | null;
  isActive?: boolean;
}

export interface LocationServiceItem {
  id?: number;
  name: string;
  icon?: string | null;
  isFree: boolean;
  price?: number;
  priceUnit?: string;
  isActive: boolean;
}

export interface LocationListItem {
  id: number;
  name: string;
  description?: string | null;
  price: number;
  priceUnit: string;
  area: number;
  maxGuestCount: number;
  averageRating: number;
  reviewCount?: number;
  isFavourite: boolean;
  isActive?: boolean;
  isLocked?: boolean;
  address: LocationAddress | null;
  type: LocationType | null;
  thumbnailMedia: LocationMedia | null;
}

export interface GetLocationsResponse {
  data: LocationListItem[];
  meta: {
    page: number;
    limit: number;
    total: number;
    totalPages: number;
  };
}

export type BookingType = "HOURLY" | "NIGHTLY";

export interface LocationDetail {
  id: number;
  name: string;
  description?: string | null;
  owner: LocationOwner | null;
  quantity?: number;
  price: number;
  hourlyPrice?: number | null;
  nightlyPrice?: number | null;
  minHours?: number;
  bufferMinutes?: number;
  priceUnit: string;
  area: number;
  maxGuestCount: number;
  averageRating: number;
  reviewCount?: number;
  isFavourite: boolean;
  isActive?: boolean;
  isLocked?: boolean;
  createdAt: string;
  address: LocationAddress | null;
  type: LocationType | null;
  media: LocationMedia[];
  services: LocationServiceItem[];
}

export type GetLocationDetailResponse = LocationDetail | null;

export type BookingStatus =
  | "CREATED"
  | "PENDING_PAYMENT"
  | "CONFIRMED"
  | "CANCELLED"
  | "EXPIRED";

export interface GetAvailableRoomsRequest {
  locationId: number;
  bookingType?: BookingType;
  startDate?: string | Date;
  endDate?: string | Date;
  startTime?: string | Date;
  endTime?: string | Date;
  roomCount?: number;
}

export interface GetAvailableRoomsResponse {
  availableRooms: number;
  bookingType: BookingType;
  unitPrice: number;
  durationUnits: number;
  roomCount: number;
  estimatedTotal: number;
  depositAmount: number;
}

export interface CreateBookingRequest {
  locationId: number;
  bookingType?: BookingType;
  startDate?: string | Date;
  endDate?: string | Date;
  startTime?: string | Date;
  endTime?: string | Date;
  roomNumber: number;
  note?: string;
  totalAmount?: number;
  currency?: string;
}

export interface CreateBookingResponse {
  id?: number;
  bookingCode: string;
  bookingType: BookingType;
  locationId: number;
  startDate: string | Date;
  endDate: string | Date;
  startTime?: string | Date | null;
  endTime?: string | Date | null;
  roomNumber: number;
  note?: string | null;
  status: BookingStatus | number;
  totalAmount: number;
  depositAmount?: number;
  holdExpiresAt?: string | null;
  currency: string;
}

export interface LocationReviewItem {
  id: number;
  userId: number;
  locationId: number;
  bookingId: number;
  rating: number;
  comment: string | null;
  ownerReply: string | null;
  repliedAt?: string | null;
  isHidden: boolean;
  createdAt: string;
  updatedAt: string;
  userFullName: string | null;
  userAvatarUrl: string | null;
}

export interface GetLocationReviewsQuery {
  page?: number;
  limit?: number;
  rating?: number;
  hasReply?: boolean;
}

export interface GetLocationReviewsResponse {
  items: LocationReviewItem[];
  total: number;
  page: number;
  limit: number;
  averageRating: number;
  ratingBreakdown?: Record<string, number>;
}

export interface CreateLocationReviewRequest {
  bookingId: number;
  rating: number;
  comment?: string;
}

export interface LocationQuestion {
  id: number;
  content: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  isMine: boolean;
  asker: { fullName: string | null; avatarUrl: string | null };
}

export interface GetLocationQuestionsResponse {
  data: LocationQuestion[];
  meta: { page: number; limit: number; total: number; totalPages: number };
}

export interface CreateLocationQuestionRequest {
  locationId: number;
  content: string;
}

export interface Booking {
  id: number;
  bookingCode: string;
  locationId: number;
  startDate: string | Date;
  endDate: string | Date;
  roomNumber: number;
  note?: string;
  status: BookingStatus;
  totalAmount: number;
  currency: string;
}

export interface UpdateLocationServicePayload {
  name: string;
  isFree: boolean;
  price?: number;
  priceUnit?: string;
  isActive?: boolean;
}

export interface UpdateLocationContentPayload {
  description?: string;
  services?: UpdateLocationServicePayload[];
}

export interface LocationRadiusSearchParam {
  lat: number;
  lng: number;
  radiusKm: number;
  page?: number;
  limit?: number;
  keyword?: string;
  locationTypeId?: number;
  guestCount?: number;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  serviceIds?: number[];
  sortBy?: LocationSortBy | string;
  sortOrder?: LocationSortOrder;
}

export type LocationQueryFilter = Omit<
  Partial<GetLocationsQuery>,
  "sortBy" | "sortOrder" | "serviceIds"
> & {
  searchValue?: string;
  region?: LocationRegion;
  locationTypeId?: number;
  guestCount?: number;
  hasRent?: number;
  minPrice?: number;
  maxPrice?: number;
  minArea?: number;
  maxArea?: number;
  serviceIds?: number[];
  sortBy?: string;
  sortOrder?: "ASC" | "DESC";
  page?: number;
  limit?: number;
  isFavourite?: boolean;
};
