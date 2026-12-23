import haNoiImg from "@shared/assets/image/HaNoi.avif";
import daNangImg from "@shared/assets/image/DaNang.avif";
import hcmImg from "@shared/assets/image/TPHoChiminh.avif";
import hoiAnImg from "@shared/assets/image/HoiAn.avif";
import hueImg from "@shared/assets/image/Hue.avif";
import heroSearchImg from "@shared/assets/image/heroSearch.avif";
import type {
  LocationDetail,
  LocationType,
  ServiceCatalogItem,
} from "@shared/types/location";

export interface MockUserProfile {
  id: number;
  email: string;
  userRole: 0 | 1 | 2;
  ownerRequestStatus: 0 | 1 | 2 | 3;
  status: "ACTIVE" | "BLOCKED";
  profile: {
    fullName: string;
    phoneNumber: string;
    avatarUrl?: string;
  };
  fullName: string;
  phoneNumber: string;
  avatarUrl: string | null;
  role: 0 | 1 | 2;
  isEmailVerified: boolean;
  ownerApplicationStatus?: "NONE" | "PENDING" | "APPROVED" | "REJECTED";
}

export interface MockNotification {
  id: number;
  userId: number;
  type: string;
  title: string;
  message: string;
  isRead: boolean;
  createdAt: string;
  metadata?: Record<string, unknown>;
}

export interface MockReview {
  id: number;
  locationId: number;
  userId: number;
  bookingId?: number;
  userFullName: string;
  userAvatarUrl: string | null;
  rating: number;
  comment: string;
  ownerReply?: string | null;
  ownerRepliedAt?: string | null;
  isHidden?: boolean;
  createdAt: string;
}

export interface MockBooking {
  id: number;
  bookingCode: string;
  locationId: number;
  locationName: string;
  locationAddress: string;
  locationThumbnail: string;
  userId: number;
  bookingType: "HOURLY" | "NIGHTLY";
  checkInDate: string;
  checkOutDate: string;
  startTime: string;
  endTime: string;
  guestCount: number;
  quantity: number;
  totalPrice: number;
  depositAmount: number;
  status:
    | "CREATED"
    | "PENDING_PAYMENT"
    | "CONFIRMED"
    | "CHECKED_IN"
    | "COMPLETED"
    | "CANCELLED";
  paymentStatus: "UNPAID" | "PENDING" | "PAID" | "REFUND_PENDING" | "REFUNDED";
  qrTicketToken?: string;
  createdAt: string;
  canReview?: boolean;
}

export const MOCK_OTP = "123456";

export const MOCK_USERS: Record<string, MockUserProfile> = {
  "customer@stayhub.vn": {
    id: 101,
    email: "customer@stayhub.vn",
    userRole: 2,
    ownerRequestStatus: 0,
    status: "ACTIVE",
    profile: {
      fullName: "Nguyễn Minh Anh",
      phoneNumber: "0912345678",
    },
    fullName: "Nguyễn Minh Anh",
    phoneNumber: "0912345678",
    avatarUrl: null,
    role: 2,
    isEmailVerified: true,
    ownerApplicationStatus: "NONE",
  },
  "owner@stayhub.vn": {
    id: 102,
    email: "owner@stayhub.vn",
    userRole: 1,
    ownerRequestStatus: 2,
    status: "ACTIVE",
    profile: {
      fullName: "Trần Quốc Bảo",
      phoneNumber: "0987654321",
    },
    fullName: "Trần Quốc Bảo",
    phoneNumber: "0987654321",
    avatarUrl: null,
    role: 1,
    isEmailVerified: true,
    ownerApplicationStatus: "APPROVED",
  },
};

export const MOCK_LOCATION_TYPES: LocationType[] = [
  { id: 1, name: "Khách sạn Boutique", code: "HOTEL", typeUnit: "phòng", canHaveMultiRoom: true },
  { id: 2, name: "Căn hộ Studio", code: "STUDIO", typeUnit: "căn", canHaveMultiRoom: true },
  { id: 3, name: "Villa nghỉ dưỡng", code: "VILLA", typeUnit: "căn", canHaveMultiRoom: false },
  { id: 4, name: "Homestay", code: "HOMESTAY", typeUnit: "phòng", canHaveMultiRoom: true },
  { id: 5, name: "Không gian làm việc", code: "WORKSPACE", typeUnit: "chỗ", canHaveMultiRoom: true },
  { id: 6, name: "Loại hình đã tắt", code: "OFF", typeUnit: "phòng", isActive: false },
];

export const MOCK_BANKS = [
  { bin: "970407", name: "Techcombank" },
  { bin: "970422", name: "MBBank" },
  { bin: "970436", name: "Vietcombank" },
];

export interface MockQuestion {
  id: number;
  locationId: number;
  userId: number;
  userFullName: string;
  content: string;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
}

export const MOCK_QUESTIONS: MockQuestion[] = [
  {
    id: 1,
    locationId: 1,
    userId: 103,
    userFullName: "Trần Quốc Bảo",
    content: "Phòng có chỗ đỗ ô tô không?",
    answer: "Có, bãi đỗ miễn phí ngay trước cửa.",
    answeredAt: "2026-12-11T08:00:00.000Z",
    createdAt: "2026-12-10T08:00:00.000Z",
  },
];

export const MOCK_SERVICES: ServiceCatalogItem[] = [
  { id: 1, name: "Wi-Fi tốc độ cao", icon: "wifi", isActive: true },
  { id: 2, name: "Điều hòa 2 chiều", icon: "snow", isActive: true },
  { id: 3, name: "Bãi đỗ xe miễn phí", icon: "car", isActive: true },
  { id: 4, name: "Bữa sáng tại phòng", icon: "coffee", isActive: true },
  { id: 5, name: "Hồ bơi vô cực", icon: "pool", isActive: true },
  { id: 6, name: "Tự nhận phòng 24/7", icon: "key", isActive: true },
  { id: 7, name: "Bếp riêng đầy đủ", icon: "kitchen", isActive: true },
  { id: 8, name: "Ban công view thành phố", icon: "view", isActive: true },
];

const ownerProfile = {
  id: 102,
  fullName: "Trần Quốc Bảo",
  phoneNumber: "0987654321",
  avatarUrl: null,
};

const serviceItems = [
  { id: 1, name: "Wi-Fi tốc độ cao", icon: "wifi", isFree: true, isActive: true },
  { id: 2, name: "Điều hòa 2 chiều", icon: "snow", isFree: true, isActive: true },
  { id: 3, name: "Bãi đỗ xe miễn phí", icon: "car", isFree: true, isActive: true },
  { id: 4, name: "Bữa sáng tại phòng", icon: "coffee", isFree: false, price: 85000, priceUnit: "phần", isActive: true },
  { id: 6, name: "Tự nhận phòng 24/7", icon: "key", isFree: true, isActive: true },
];

export const MOCK_LOCATIONS: LocationDetail[] = [
  {
    id: 1,
    createdAt: "2026-11-01T08:00:00.000Z",
    name: "The Coastal Teal Suite — Hồ Tây",
    description:
      "Không gian boutique hướng Hồ Tây tràn ngập ánh sáng tự nhiên. Hỗ trợ đặt linh hoạt theo giờ nghỉ ngơi giữa ngày hoặc theo đêm công tác, tự nhận phòng bằng mã QR ký số.",
    owner: ownerProfile,
    quantity: 6,
    price: 890000,
    hourlyPrice: 220000,
    nightlyPrice: 890000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 42,
    maxGuestCount: 3,
    averageRating: 4.9,
    reviewCount: 18,
    isFavourite: true,
    isActive: true,
    isLocked: false,
    address: {
      id: 1,
      fullAddress: "28 Quảng An, Tây Hồ, Hà Nội",
      lat: 21.0641,
      lng: 105.8256,
      province: "Hà Nội",
      district: "Tây Hồ",
      country: "Việt Nam",
      region: "north",
    },
    type: MOCK_LOCATION_TYPES[0],
    media: [
      { id: 11, type: "image", url: haNoiImg, displayOrder: 1 },
      { id: 12, type: "image", url: heroSearchImg, displayOrder: 2 },
    ],
    services: serviceItems,
  },
  {
    id: 2,
    createdAt: "2026-11-05T08:00:00.000Z",
    name: "Sơn Trà Breeze Studio — Mỹ Khê",
    description:
      "Studio tối giản cách bãi biển Mỹ Khê 3 phút đi bộ, trang bị bếp nhỏ, ban công đón gió biển và bàn làm việc chuẩn công thái học.",
    owner: ownerProfile,
    quantity: 4,
    price: 720000,
    hourlyPrice: 180000,
    nightlyPrice: 720000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 36,
    maxGuestCount: 2,
    averageRating: 4.8,
    reviewCount: 9,
    isFavourite: false,
    isActive: true,
    isLocked: false,
    address: {
      id: 2,
      fullAddress: "112 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
      lat: 16.0605,
      lng: 108.2463,
      province: "Đà Nẵng",
      district: "Sơn Trà",
      country: "Việt Nam",
      region: "central",
    },
    type: MOCK_LOCATION_TYPES[1],
    media: [
      { id: 21, type: "image", url: daNangImg, displayOrder: 1 },
      { id: 22, type: "image", url: hoiAnImg, displayOrder: 2 },
    ],
    services: [
      ...serviceItems,
      { id: 5, name: "Hồ bơi vô cực", icon: "pool", isFree: true, isActive: true },
    ],
  },
  {
    id: 3,
    createdAt: "2026-11-08T08:00:00.000Z",
    name: "Saigon Horizon Loft — Quận 1",
    description:
      "Căn loft phong cách đương đại ngay trung tâm Quận 1, phù hợp cho chuyến công tác ngắn ngày hoặc đặt theo giờ họp nhóm & nghỉ trưa riêng tư.",
    owner: ownerProfile,
    quantity: 5,
    price: 1150000,
    hourlyPrice: 280000,
    nightlyPrice: 1150000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 54,
    maxGuestCount: 4,
    averageRating: 4.7,
    reviewCount: 12,
    isFavourite: true,
    isActive: true,
    isLocked: false,
    address: {
      id: 3,
      fullAddress: "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh",
      lat: 10.7769,
      lng: 106.7009,
      province: "TP. Hồ Chí Minh",
      district: "Quận 1",
      country: "Việt Nam",
      region: "south",
    },
    type: MOCK_LOCATION_TYPES[1],
    media: [
      { id: 31, type: "image", url: hcmImg, displayOrder: 1 },
      { id: 32, type: "image", url: haNoiImg, displayOrder: 2 },
    ],
    services: [
      ...serviceItems,
      { id: 8, name: "Ban công view thành phố", icon: "view", isFree: true, isActive: true },
    ],
  },
  {
    id: 4,
    createdAt: "2026-11-12T08:00:00.000Z",
    name: "Hội An Lantern Courtyard Villa",
    description:
      "Biệt thự sân vườn yên tĩnh cách phố cổ Hội An 5 phút đạp xe, nội thất gỗ ấm cúng và hồ bơi riêng cho gia đình.",
    owner: { id: 201, fullName: "Lê Thu Hà", avatarUrl: null },
    quantity: 2,
    price: 2450000,
    hourlyPrice: 490000,
    nightlyPrice: 2450000,
    minHours: 3,
    bufferMinutes: 45,
    priceUnit: "đêm",
    area: 120,
    maxGuestCount: 8,
    averageRating: 4.95,
    reviewCount: 24,
    isFavourite: false,
    isActive: true,
    isLocked: false,
    address: {
      id: 4,
      fullAddress: "18 Nguyễn Duy Hiệu, Hội An, Quảng Nam",
      lat: 15.8801,
      lng: 108.338,
      province: "Quảng Nam",
      district: "Hội An",
      country: "Việt Nam",
      region: "central",
    },
    type: MOCK_LOCATION_TYPES[2],
    media: [
      { id: 41, type: "image", url: hoiAnImg, displayOrder: 1 },
      { id: 42, type: "image", url: daNangImg, displayOrder: 2 },
    ],
    services: [
      ...serviceItems,
      { id: 5, name: "Hồ bơi vô cực", icon: "pool", isFree: true, isActive: true },
      { id: 7, name: "Bếp riêng đầy đủ", icon: "kitchen", isFree: true, isActive: true },
    ],
  },
  {
    id: 5,
    createdAt: "2026-11-15T08:00:00.000Z",
    name: "Huế Imperial Garden Homestay",
    description:
      "Nhà vườn phong cách xứ Huế tinh tế bên bờ sông Hương, lý tưởng cho kỳ nghỉ chậm rãi và thưởng trà buổi sáng.",
    owner: { id: 201, fullName: "Lê Thu Hà", avatarUrl: null },
    quantity: 3,
    price: 580000,
    hourlyPrice: 150000,
    nightlyPrice: 580000,
    minHours: 2,
    bufferMinutes: 30,
    priceUnit: "đêm",
    area: 32,
    maxGuestCount: 3,
    averageRating: 4.65,
    reviewCount: 7,
    isFavourite: false,
    isActive: true,
    isLocked: false,
    address: {
      id: 5,
      fullAddress: "7 Lê Lợi, TP. Huế, Thừa Thiên Huế",
      lat: 16.4637,
      lng: 107.5909,
      province: "Thừa Thiên Huế",
      district: "TP. Huế",
      country: "Việt Nam",
      region: "central",
    },
    type: MOCK_LOCATION_TYPES[3],
    media: [
      { id: 51, type: "image", url: hueImg, displayOrder: 1 },
      { id: 52, type: "image", url: hoiAnImg, displayOrder: 2 },
    ],
    services: serviceItems.slice(0, 4),
  },
  {
    id: 6,
    createdAt: "2026-11-18T08:00:00.000Z",
    name: "Westlake Quiet Work Pod",
    description:
      "Phòng làm việc cách âm cao cấp thuê theo giờ, màn hình 27 inch, cà phê rang xay miễn phí và ánh sáng dịu mắt.",
    owner: ownerProfile,
    quantity: 8,
    price: 450000,
    hourlyPrice: 120000,
    nightlyPrice: 450000,
    minHours: 1,
    bufferMinutes: 15,
    priceUnit: "đêm",
    area: 22,
    maxGuestCount: 4,
    averageRating: 4.85,
    reviewCount: 15,
    isFavourite: false,
    isActive: true,
    isLocked: false,
    address: {
      id: 6,
      fullAddress: "92 Xuân Diệu, Tây Hồ, Hà Nội",
      lat: 21.0615,
      lng: 105.8294,
      province: "Hà Nội",
      district: "Tây Hồ",
      country: "Việt Nam",
      region: "north",
    },
    type: MOCK_LOCATION_TYPES[4],
    media: [
      { id: 61, type: "image", url: heroSearchImg, displayOrder: 1 },
      { id: 62, type: "image", url: haNoiImg, displayOrder: 2 },
    ],
    services: serviceItems.slice(0, 3),
  },
];

export const MOCK_REVIEWS: MockReview[] = [
  {
    id: 1,
    locationId: 1,
    userId: 101,
    userFullName: "Nguyễn Minh Anh",
    userAvatarUrl: null,
    rating: 5,
    comment: "Phòng sạch sẽ, view Hồ Tây rất chill. Quy trình check-in bằng mã QR cực nhanh không phải chờ đợi.",
    ownerReply: "Cảm ơn Minh Anh đã chọn StayHub! Rất mong được đón bạn quay lại.",
    ownerRepliedAt: "2026-12-10T09:15:00.000Z",
    createdAt: "2026-12-09T14:20:00.000Z",
  },
  {
    id: 2,
    locationId: 1,
    userId: 305,
    userFullName: "Phạm Gia Huy",
    userAvatarUrl: null,
    rating: 4,
    comment: "Đặt theo giờ rất tiện để nghỉ trưa giữa lịch họp. Wi-Fi mạnh, điều hòa mát sâu.",
    createdAt: "2026-12-12T08:00:00.000Z",
  },
  {
    id: 3,
    locationId: 2,
    userId: 306,
    userFullName: "Vũ Khánh Linh",
    userAvatarUrl: null,
    rating: 5,
    comment: "Gần biển Mỹ Khê, ban công thoáng mát. Chủ nhà hỗ trợ nhiệt tình.",
    createdAt: "2026-12-11T16:45:00.000Z",
  },
  {
    id: 4,
    locationId: 3,
    userId: 307,
    userFullName: "Đặng Đức Anh",
    userAvatarUrl: null,
    rating: 5,
    comment: "Vị trí trung tâm Quận 1 quá thuận tiện, không gian đúng như ảnh.",
    createdAt: "2026-12-14T11:10:00.000Z",
  },
];

export const MOCK_NOTIFICATIONS: MockNotification[] = [
  {
    id: 1,
    userId: 101,
    type: "BOOKING_CONFIRMED",
    title: "Xác nhận đặt phòng thành công",
    message: "Đơn SHB-20261221-01 tại The Coastal Teal Suite đã được xác nhận. Vé QR đã sẵn sàng.",
    isRead: false,
    createdAt: "2026-12-21T07:30:00.000Z",
  },
  {
    id: 2,
    userId: 101,
    type: "PAYMENT_SUCCEEDED",
    title: "Thanh toán VietQR hoàn tất",
    message: "Giao dịch cọc 133.500đ qua PayOS cho đơn SHB-20261221-01 đã được ghi nhận.",
    isRead: false,
    createdAt: "2026-12-21T07:28:00.000Z",
  },
  {
    id: 3,
    userId: 101,
    type: "REVIEW_REMINDER",
    title: "Mời bạn đánh giá kỳ nghỉ",
    message: "Chia sẻ trải nghiệm tại Sơn Trà Breeze Studio để nhận ưu đãi lần đặt tới.",
    isRead: true,
    createdAt: "2026-12-15T10:00:00.000Z",
  },
];

export const MOCK_BOOKINGS: MockBooking[] = [
  {
    id: 501,
    bookingCode: "SHB-20261221-01",
    locationId: 1,
    locationName: "The Coastal Teal Suite — Hồ Tây",
    locationAddress: "28 Quảng An, Tây Hồ, Hà Nội",
    locationThumbnail: haNoiImg,
    userId: 101,
    bookingType: "NIGHTLY",
    checkInDate: "2026-12-23",
    checkOutDate: "2026-12-24",
    startTime: "2026-12-23T14:00:00.000Z",
    endTime: "2026-12-24T12:00:00.000Z",
    guestCount: 2,
    quantity: 1,
    totalPrice: 890000,
    depositAmount: 133500,
    status: "CONFIRMED",
    paymentStatus: "PAID",
    qrTicketToken: "STH1.eyJ2IjoxLCJiaWQiOjUwMSwiY29kZSI6IlNIQi0yMDI2MTIyMS0wMSJ9.MOCKSIG2026",
    createdAt: "2026-12-21T07:25:00.000Z",
  },
  {
    id: 502,
    bookingCode: "SHB-20261215-02",
    locationId: 2,
    locationName: "Sơn Trà Breeze Studio — Mỹ Khê",
    locationAddress: "112 Võ Nguyên Giáp, Sơn Trà, Đà Nẵng",
    locationThumbnail: daNangImg,
    userId: 101,
    bookingType: "HOURLY",
    checkInDate: "2026-12-15",
    checkOutDate: "2026-12-15",
    startTime: "2026-12-15T06:00:00.000Z",
    endTime: "2026-12-15T09:00:00.000Z",
    guestCount: 2,
    quantity: 1,
    totalPrice: 540000,
    depositAmount: 81000,
    status: "COMPLETED",
    paymentStatus: "PAID",
    qrTicketToken: "STH1.eyJ2IjoxLCJiaWQiOjUwMiwiY29kZSI6IlNIQi0yMDI2MTIxNS0wMiJ9.MOCKSIG2026",
    createdAt: "2026-12-14T10:15:00.000Z",
    canReview: true,
  },
  {
    id: 503,
    bookingCode: "SHB-20261221-03",
    locationId: 3,
    locationName: "Saigon Horizon Loft — Quận 1",
    locationAddress: "45 Lý Tự Trọng, Quận 1, TP. Hồ Chí Minh",
    locationThumbnail: hcmImg,
    userId: 101,
    bookingType: "HOURLY",
    checkInDate: "2026-12-22",
    checkOutDate: "2026-12-22",
    startTime: "2026-12-22T07:00:00.000Z",
    endTime: "2026-12-22T10:00:00.000Z",
    guestCount: 2,
    quantity: 1,
    totalPrice: 840000,
    depositAmount: 126000,
    status: "PENDING_PAYMENT",
    paymentStatus: "PENDING",
    createdAt: "2026-12-21T08:05:00.000Z",
  },
];
