import type { AxiosAdapter, AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { AxiosError } from "axios";
import * as authStorage from "@shared/services/auth.storage";
import { emitMockSseEvent } from "./mockConfig";
import {
  MOCK_BANKS,
  MOCK_BOOKINGS,
  MOCK_LOCATIONS,
  MOCK_LOCATION_TYPES,
  MOCK_NOTIFICATIONS,
  MOCK_OTP,
  MOCK_QUESTIONS,
  MOCK_REVIEWS,
  MOCK_SERVICES,
  MOCK_USERS,
  type MockBooking,
  type MockNotification,
  type MockQuestion,
  type MockReview,
  type MockUserProfile,
} from "./fixtures";
import type { UnlockRequest } from "@modules/auth/types";
import type { LocationDetail, LocationListItem } from "@shared/types/location";

const STORAGE_KEY = "stayhub-fe-mock-state-v1";

interface MockState {
  favourites: number[];
  bookings: MockBooking[];
  reviews: MockReview[];
  /** Absent in states saved before questions existed. */
  questions?: MockQuestion[];
  reports: Array<{ id: number; reviewId: number; reason: string; note?: string; createdAt: string }>;
  notifications: MockNotification[];
  currentUser: MockUserProfile | null;
  /** Of the locked sample account. */
  unlockRequest?: UnlockRequest;
}

/** Signing in with this email shows the locked state. */
const LOCKED_EMAIL = "locked@stayhub.vn";

const createInitialState = (): MockState => ({
  favourites: MOCK_LOCATIONS.filter((l) => l.isFavourite).map((l) => l.id),
  bookings: MOCK_BOOKINGS.map((b) => ({ ...b })),
  reviews: MOCK_REVIEWS.map((r) => ({ ...r })),
  reports: [],
  notifications: MOCK_NOTIFICATIONS.map((n) => ({ ...n })),
  currentUser: MOCK_USERS["customer@stayhub.vn"],
});

const readState = (): MockState => {
  if (typeof window === "undefined") return createInitialState();
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) {
      const initial = createInitialState();
      window.localStorage.setItem(STORAGE_KEY, JSON.stringify(initial));
      return initial;
    }
    return JSON.parse(raw) as MockState;
  } catch {
    return createInitialState();
  }
};

const writeState = (state: MockState) => {
  if (typeof window === "undefined") return;
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch {
    // ignore quota errors
  }
};

export const resetPortalMockData = () => {
  const initial = createInitialState();
  writeState(initial);
  return initial;
};

export const pushMockNotification = (title?: string, message?: string) => {
  const state = readState();
  const userId = state.currentUser?.id ?? 101;
  const item: MockNotification = {
    id: Date.now(),
    userId,
    type: "SYSTEM_UPDATE",
    title: title || "Thông báo demo thời gian thực",
    message:
      message ||
      "Sự kiện SSE giả lập vừa được đẩy xuống StayHub Portal (không cần Backend).",
    isRead: false,
    createdAt: new Date().toISOString(),
  };
  state.notifications = [item, ...state.notifications];
  writeState(state);
  emitMockSseEvent({ channel: "notification", data: item });
  return item;
};

export const triggerMockPaymentSuccess = (bookingCode?: string) => {
  const state = readState();
  const target = bookingCode
    ? state.bookings.find((b) => b.bookingCode === bookingCode)
    : state.bookings.find((b) => b.status === "PENDING_PAYMENT") ?? state.bookings[0];

  if (target) {
    target.status = "CONFIRMED";
    target.paymentStatus = "PAID";
    target.qrTicketToken =
      target.qrTicketToken ||
      `STH1.${btoa(JSON.stringify({ v: 1, bid: target.id, code: target.bookingCode })).replace(/=/g, "")}.MOCKSIG`;
    writeState(state);
  }

  emitMockSseEvent({
    channel: "payment",
    data: {
      paymentId: Date.now(),
      bookingId: target?.id ?? 503,
      paymentStatus: 1,
      bookingStatus: "CONFIRMED",
    },
  });
};

export const demoLoginAsCustomer = () => {
  const user = MOCK_USERS["customer@stayhub.vn"];
  const state = readState();
  state.currentUser = user;
  writeState(state);
  authStorage.persistAuthToken({
    accessToken: `mock-client-token-${user.id}`,
    refreshToken: `mock-refresh-token-${user.id}`,
  });
  return user;
};

const toListItem = (loc: LocationDetail, favIds: number[]): LocationListItem => ({
  id: loc.id,
  name: loc.name,
  description: loc.description,
  price: loc.price,
  priceUnit: loc.priceUnit,
  area: loc.area,
  maxGuestCount: loc.maxGuestCount,
  averageRating: loc.averageRating,
  reviewCount: loc.reviewCount,
  isFavourite: favIds.includes(loc.id),
  isActive: loc.isActive,
  isLocked: loc.isLocked,
  address: loc.address,
  type: loc.type,
  thumbnailMedia: loc.media?.[0] ?? null,
});

const parseBody = (data: unknown): Record<string, unknown> => {
  if (!data) return {};
  if (typeof data === "string") {
    try {
      return JSON.parse(data) as Record<string, unknown>;
    } catch {
      return {};
    }
  }
  return data as Record<string, unknown>;
};

const makeResponse = <T>(
  config: InternalAxiosRequestConfig,
  data: T,
  status = 200,
): AxiosResponse<T> => ({
  data,
  status,
  statusText: status >= 200 && status < 300 ? "OK" : "Error",
  headers: {},
  config,
});

const makeError = (
  config: InternalAxiosRequestConfig,
  status: number,
  message: string,
  extra: object = {},
) =>
  new AxiosError(message, "ERR_BAD_REQUEST", config, undefined, {
    data: { message, statusCode: status, ...extra },
    status,
    statusText: message,
    headers: {},
    config,
  });

const delay = (ms = 120) => new Promise((resolve) => setTimeout(resolve, ms));

const getPathname = (url?: string): string => {
  if (!url) return "/";
  const clean = url.replace(/^https?:\/\/[^/]+/, "").split("?")[0];
  return clean.startsWith("/") ? clean : `/${clean}`;
};

const getQueryParams = (config: InternalAxiosRequestConfig): URLSearchParams => {
  const params = new URLSearchParams();
  if (config.url && config.url.includes("?")) {
    const queryStr = config.url.split("?")[1];
    new URLSearchParams(queryStr).forEach((v, k) => params.append(k, v));
  }
  if (config.params && typeof config.params === "object") {
    Object.entries(config.params as Record<string, unknown>).forEach(([k, v]) => {
      if (v !== undefined && v !== null && v !== "") {
        params.set(k, String(v));
      }
    });
  }
  return params;
};

export const portalMockAdapter: AxiosAdapter = async (config) => {
  await delay(90);
  const method = (config.method || "get").toLowerCase();
  const path = getPathname(config.url);
  const params = getQueryParams(config);
  const body = parseBody(config.data);
  const state = readState();

  // --- AUTH & OTP ---
  if (method === "post" && path === "/auth/sign-in") {
    const email = String(body.email || "customer@stayhub.vn").toLowerCase();
    if (email.includes("admin")) {
      throw makeError(config, 403, "Tài khoản Admin không được đăng nhập cổng Khách hàng.");
    }
    if (email === LOCKED_EMAIL) {
      throw makeError(config, 401, "Tài khoản đã bị khóa", {
        code: "AUTH_ACCOUNT_BLOCKED",
        lock: {
          reason: "Tài khoản mẫu để xem màn bị khóa",
          lockedAt: "2026-12-23T03:00:00.000Z",
          unlockRequest: state.unlockRequest ?? null,
        },
      });
    }
    const user = MOCK_USERS[email] ?? MOCK_USERS["customer@stayhub.vn"];
    state.currentUser = user;
    writeState(state);
    return makeResponse(config, {
      accessToken: `mock-client-token-${user.id}`,
      refreshToken: `mock-refresh-token-${user.id}`,
      user,
    });
  }

  if (method === "post" && path === "/auth/unlock-requests") {
    if (String(body.email).toLowerCase() !== LOCKED_EMAIL) {
      throw makeError(config, 409, "Tài khoản này không bị khóa");
    }
    if (state.unlockRequest) {
      throw makeError(config, 409, "Bạn đã gửi yêu cầu mở khóa. Vui lòng đợi Quản trị viên xử lý.");
    }
    state.unlockRequest = {
      id: 1,
      message: String(body.message),
      status: "PENDING",
      rejectReason: null,
      createdAt: new Date().toISOString(),
      decidedAt: null,
    };
    writeState(state);
    return makeResponse(config, state.unlockRequest, 201);
  }

  if (method === "post" && (path === "/auth/sign-up" || path === "/auth/owner-register")) {
    return makeResponse(config, {
      message: `Đăng ký mock thành công. Mã OTP demo là ${MOCK_OTP}.`,
      email: body.email,
    }, 201);
  }

  if (method === "post" && (path === "/auth/verify-email" || path === "/otp/verify")) {
    const code = String(body.otp || body.otpCode || "");
    if (code && code !== MOCK_OTP) {
      throw makeError(config, 400, `Mã OTP demo là ${MOCK_OTP}.`);
    }
    return makeResponse(config, { message: "Xác thực OTP thành công", verified: true, resetToken: "mock-reset-token" });
  }

  if (method === "post" && path === "/otp/send") {
    return makeResponse(config, { message: `Đã gửi OTP demo: ${MOCK_OTP}` });
  }

  if (method === "post" && path === "/auth/reset-password") {
    return makeResponse(config, { message: "Đặt lại mật khẩu thành công (Mock)." });
  }

  if (method === "post" && path === "/auth/refresh-token") {
    return makeResponse(config, {
      accessToken: "mock-client-token-refreshed",
      refreshToken: "mock-refresh-token-refreshed",
    });
  }

  if (method === "post" && path === "/auth/logout") {
    return makeResponse(config, { message: "Đăng xuất thành công" });
  }

  // --- USER ---
  if (path === "/users/me" && method === "get") {
    return makeResponse(config, state.currentUser ?? MOCK_USERS["customer@stayhub.vn"]);
  }

  if (path === "/users/me" && method === "patch") {
    const base = state.currentUser ?? MOCK_USERS["customer@stayhub.vn"];
    const nextFullName = String(body.fullName ?? base.profile.fullName);
    const nextPhone = String(body.phoneNumber ?? base.profile.phoneNumber);
    const nextAvatar = (body.avatarUrl as string | undefined) ?? base.profile.avatarUrl;
    const updated: MockUserProfile = {
      ...base,
      fullName: nextFullName,
      phoneNumber: nextPhone,
      avatarUrl: nextAvatar ?? null,
      profile: {
        fullName: nextFullName,
        phoneNumber: nextPhone,
        avatarUrl: nextAvatar,
      },
    };
    state.currentUser = updated;
    writeState(state);
    return makeResponse(config, updated);
  }

  if (path === "/users/me/change-password" && method === "post") {
    return makeResponse(config, { message: "Đổi mật khẩu thành công (Mock)." });
  }

  if (path === "/users/me/owner-request" && method === "post") {
    if (state.currentUser) {
      state.currentUser.ownerApplicationStatus = "PENDING";
      writeState(state);
    }
    return makeResponse(config, { message: "Hồ sơ đăng ký Chủ cơ sở đã gửi chờ duyệt (Mock)." }, 201);
  }

  // --- NOTIFICATIONS ---
  if (path === "/notifications/me" && method === "get") {
    const items = state.notifications;
    const unreadCount = items.filter((n) => !n.isRead).length;
    return makeResponse(config, { items, unreadCount });
  }

  if (path === "/notifications/read-all" && method === "patch") {
    const updated = state.notifications.filter((n) => !n.isRead).length;
    state.notifications = state.notifications.map((n) => ({ ...n, isRead: true }));
    writeState(state);
    return makeResponse(config, { updated });
  }

  const readNotifMatch = path.match(/^\/notifications\/(\d+)\/read$/);
  if (readNotifMatch && method === "patch") {
    const id = Number(readNotifMatch[1]);
    state.notifications = state.notifications.map((n) =>
      n.id === id ? { ...n, isRead: true } : n,
    );
    writeState(state);
    return makeResponse(config, { success: true });
  }

  // --- LOCATIONS CATALOG ---
  if (path === "/locations/location-types" && method === "get") {
    return makeResponse(config, MOCK_LOCATION_TYPES);
  }

  if (path === "/services" && method === "get") {
    return makeResponse(config, MOCK_SERVICES);
  }

  if (path === "/locations" && method === "get") {
    const keyword = (params.get("keyword") || "").trim().toLowerCase();
    const region = params.get("region");
    const typeId = params.get("locationTypeId");
    const onlyFav = params.get("isFavourite") === "true";
    const minPrice = Number(params.get("minPrice") || 0);
    const maxPrice = Number(params.get("maxPrice") || 0);
    const guestCount = Number(params.get("guestCount") || 0);
    const page = Math.max(1, Number(params.get("page") || 1));
    const limit = Math.max(1, Number(params.get("limit") || 12));

    let items = MOCK_LOCATIONS.map((loc) => toListItem(loc, state.favourites));

    if (keyword) {
      items = items.filter(
        (l) =>
          l.name.toLowerCase().includes(keyword) ||
          (l.address?.fullAddress || "").toLowerCase().includes(keyword) ||
          (l.address?.province || "").toLowerCase().includes(keyword),
      );
    }
    if (region) items = items.filter((l) => l.address?.region === region);
    if (typeId) items = items.filter((l) => l.type?.id === Number(typeId));
    if (onlyFav) items = items.filter((l) => l.isFavourite);
    if (minPrice > 0) items = items.filter((l) => l.price >= minPrice);
    if (maxPrice > 0) items = items.filter((l) => l.price <= maxPrice);
    if (guestCount > 0) items = items.filter((l) => l.maxGuestCount >= guestCount);

    const total = items.length;
    const totalPages = Math.max(1, Math.ceil(total / limit));
    const paged = items.slice((page - 1) * limit, page * limit);
    return makeResponse(config, {
      data: paged,
      meta: { page, limit, total, totalPages },
    });
  }

  const toggleFavMatch = path.match(/^\/locations\/(\d+)\/toggle-favourite$/);
  if (toggleFavMatch && method === "post") {
    const id = Number(toggleFavMatch[1]);
    const exists = state.favourites.includes(id);
    state.favourites = exists
      ? state.favourites.filter((f) => f !== id)
      : [...state.favourites, id];
    writeState(state);
    return makeResponse(config, { isFavourite: !exists, message: "OK" });
  }

  const relatedMatch = path.match(/^\/locations\/(\d+)\/related$/);
  if (relatedMatch && method === "get") {
    const id = Number(relatedMatch[1]);
    const related = MOCK_LOCATIONS.filter((l) => l.id !== id)
      .slice(0, 4)
      .map((l) => toListItem(l, state.favourites));
    return makeResponse(config, related);
  }

  const detailMatch = path.match(/^\/locations\/(\d+)$/);
  if (detailMatch && method === "get") {
    const id = Number(detailMatch[1]);
    const loc = MOCK_LOCATIONS.find((l) => l.id === id);
    if (!loc) throw makeError(config, 404, "Không tìm thấy địa điểm.");
    return makeResponse(config, {
      ...loc,
      isFavourite: state.favourites.includes(loc.id),
    });
  }

  // --- AVAILABILITY & BOOKING ---
  if (path === "/booking/available-rooms/preview" && method === "get") {
    const loc = MOCK_LOCATIONS.find(
      (l) => l.id === Number(params.get("locationId")),
    );
    return makeResponse(config, {
      availableRooms: Array(Number(params.get("count"))).fill(
        Math.max(1, (loc?.quantity ?? 4) - 1),
      ),
    });
  }

  if (path === "/booking/available-rooms" && method === "get") {
    const locId = Number(params.get("locationId") || 1);
    const loc = MOCK_LOCATIONS.find((l) => l.id === locId);
    const maxRooms = loc?.quantity ?? 4;
    const availableRooms = Math.max(1, maxRooms - 1);
    const bookingType =
      params.get("bookingType") === "HOURLY" ? "HOURLY" : "NIGHTLY";
    const roomCount = Math.max(1, Number(params.get("roomCount") || 1));

    let durationUnits = 1;
    let unitPrice = loc?.nightlyPrice ?? loc?.price ?? 800000;

    if (bookingType === "HOURLY") {
      unitPrice = loc?.hourlyPrice ?? 200000;
      const startTime = params.get("startTime");
      const endTime = params.get("endTime");
      if (startTime && endTime) {
        const diffMs = Date.parse(endTime) - Date.parse(startTime);
        if (Number.isFinite(diffMs) && diffMs > 0) {
          durationUnits = Math.max(1, Number((diffMs / 3600000).toFixed(2)));
        }
      }
    } else {
      const startDate = params.get("startDate");
      const endDate = params.get("endDate");
      if (startDate && endDate) {
        const diffDays = Math.round(
          (Date.parse(endDate) - Date.parse(startDate)) / 86400000,
        );
        if (Number.isFinite(diffDays) && diffDays > 0) {
          durationUnits = diffDays;
        }
      }
    }

    const estimatedTotal = Math.round(unitPrice * durationUnits * roomCount);
    const depositAmount = Math.round(estimatedTotal * 0.15);

    return makeResponse(config, {
      availableRooms,
      maxQuantity: maxRooms,
      locationId: locId,
      bookingType,
      unitPrice,
      durationUnits,
      roomCount,
      estimatedTotal,
      depositAmount,
    });
  }

  if (path === "/booking/me" && method === "get") {
    return makeResponse(config, { data: state.bookings, items: state.bookings });
  }

  if (path === "/booking" && method === "post") {
    const locId = Number(body.locationId || 1);
    const loc = MOCK_LOCATIONS.find((l) => l.id === locId) ?? MOCK_LOCATIONS[0];
    const quantity = Number(body.quantity || 1);
    const bookingType = (body.bookingType as "HOURLY" | "NIGHTLY") || "NIGHTLY";
    const totalPrice =
      Number(body.totalPrice) ||
      (bookingType === "HOURLY"
        ? (loc.hourlyPrice ?? 200000) * 3 * quantity
        : (loc.nightlyPrice ?? loc.price) * quantity);
    const depositAmount = Math.round(totalPrice * 0.15);
    const code = `SHB-${new Date().toISOString().slice(0, 10).replace(/-/g, "")}-${Math.floor(10 + Math.random() * 89)}`;
    const booking: MockBooking = {
      id: Date.now(),
      bookingCode: code,
      locationId: loc.id,
      locationName: loc.name,
      locationAddress: loc.address?.fullAddress ?? "",
      locationThumbnail: loc.media?.[0]?.url ?? "",
      userId: state.currentUser?.id ?? 101,
      bookingType,
      checkInDate: String(body.checkInDate || new Date().toISOString().slice(0, 10)),
      checkOutDate: String(body.checkOutDate || new Date().toISOString().slice(0, 10)),
      startTime: String(body.startTime || new Date().toISOString()),
      endTime: String(body.endTime || new Date(Date.now() + 3600000 * 3).toISOString()),
      guestCount: Number(body.guestCount || 2),
      quantity,
      totalPrice,
      depositAmount,
      status: "CREATED",
      paymentStatus: "UNPAID",
      createdAt: new Date().toISOString(),
    };
    state.bookings = [booking, ...state.bookings];
    writeState(state);
    return makeResponse(config, booking, 201);
  }

  const ticketMatch = path.match(/^\/booking\/([^/]+)\/ticket$/);
  if (ticketMatch && method === "get") {
    const code = decodeURIComponent(ticketMatch[1]);
    const found = state.bookings.find((b) => b.bookingCode === code);
    if (!found) throw makeError(config, 404, "Không tìm thấy vé điện tử.");
    const statusMap: Record<string, number> = {
      CREATED: 0,
      PENDING_PAYMENT: 1,
      CONFIRMED: 2,
      CANCELLED: 3,
      COMPLETED: 4,
      CHECKED_IN: 5,
    };
    const numericStatus = statusMap[found.status] ?? 2;
    if (numericStatus !== 2 && numericStatus !== 5) {
      throw makeError(config, 400, "Đơn đặt phòng chưa đủ điều kiện xuất vé QR.");
    }
    return makeResponse(config, {
      bookingId: found.id,
      bookingCode: found.bookingCode,
      qrTicketToken:
        found.qrTicketToken ||
        `STH1.${btoa(JSON.stringify({ v: 1, bid: found.id, code: found.bookingCode })).replace(/=/g, "")}.MOCKSIG`,
      status: numericStatus,
      bookingType: found.bookingType === "HOURLY" ? "HOURLY" : "NIGHTLY",
      startDate: found.checkInDate ?? null,
      endDate: found.checkOutDate ?? null,
      startTime: found.startTime ?? null,
      endTime: found.endTime ?? null,
      roomNumber: found.quantity ?? 1,
      totalAmount: found.totalPrice ?? 0,
      depositAmount: found.depositAmount ?? 0,
      checkedInAt: null,
      checkedOutAt: null,
      location: {
        id: found.locationId,
        name: found.locationName,
        address: found.locationAddress,
      },
      guest: {
        id: found.userId ?? 1,
        fullName: "Khách StayHub",
        phoneNumber: "0900000000",
        email: "guest@stayhub.vn",
      },
      owner: { fullName: "Lê Thu Hà", phoneNumber: null },
      contactOpensAt: new Date(
        Date.parse(found.checkInDate) - 72 * 3600000,
      ).toISOString(),
    });
  }

  const arrivalClaimMatch = path.match(/^\/booking\/([^/]+)\/arrival-claim$/);
  if (arrivalClaimMatch && method === "post") {
    return makeResponse(config, {
      bookingCode: decodeURIComponent(arrivalClaimMatch[1]),
      status: 6,
      noShowState: "DISPUTED",
    });
  }

  // --- TRANSACTIONS ---
  if (path === "/banks" && method === "get") {
    return makeResponse(config, MOCK_BANKS);
  }

  if (path === "/transactions/refund-account" && method === "put") {
    return makeResponse(config, {
      bookingCode: String(body.bookingCode || ""),
      refundStatus: "PENDING",
    });
  }

  if (path === "/transactions/checkout" && method === "post") {
    const bookingCode = String(body.bookingCode || "");
    const target = state.bookings.find((b) => b.bookingCode === bookingCode);
    const amount = target?.depositAmount ?? 150000;
    if (target) {
      target.status = "PENDING_PAYMENT";
      target.paymentStatus = "PENDING";
      writeState(state);
    }
    return makeResponse(config, {
      orderCode: Math.floor(100000 + Math.random() * 899999),
      bookingCode,
      amount,
      currency: "VND",
      qrCode: `00020101021238570010A000000727012700069704220113STAYHUB${bookingCode}53037045406${amount}5802VN6304MOCK`,
      checkoutUrl: "#mock-payos-checkout",
      expiresAt: new Date(Date.now() + 10 * 60 * 1000).toISOString(),
    });
  }

  if (path === "/transactions/cancel-booking" && method === "post") {
    const bookingCode = String(body.bookingCode || "");
    const target = state.bookings.find((b) => b.bookingCode === bookingCode);
    if (target) {
      target.status = "CANCELLED";
      target.paymentStatus = target.paymentStatus === "PAID" ? "REFUND_PENDING" : "UNPAID";
      writeState(state);
    }
    return makeResponse(config, {
      message: "Đã hủy đặt phòng thành công (Mock).",
      bookingCode,
    });
  }

  // --- QUESTIONS ---
  const questions = state.questions ?? MOCK_QUESTIONS;
  const viewerId = state.currentUser?.id;
  const toQuestion = (question: MockQuestion) => ({
    id: question.id,
    content: question.content,
    answer: question.answer,
    answeredAt: question.answeredAt,
    createdAt: question.createdAt,
    isMine: question.userId === viewerId,
    asker: { fullName: question.userFullName, avatarUrl: null },
  });

  const questionsMatch = path.match(/^\/location-questions\/location\/(\d+)$/);
  if (questionsMatch && method === "get") {
    const page = Math.max(1, Number(params.get("page") || 1));
    const limit = Math.max(1, Number(params.get("limit") || 10));
    const visible = questions.filter(
      (q) =>
        q.locationId === Number(questionsMatch[1]) &&
        (q.answer !== null || q.userId === viewerId),
    );
    return makeResponse(config, {
      data: visible.slice((page - 1) * limit, page * limit).map(toQuestion),
      meta: {
        page,
        limit,
        total: visible.length,
        totalPages: Math.ceil(visible.length / limit),
      },
    });
  }

  if (path === "/location-questions" && method === "post") {
    const created: MockQuestion = {
      id: Date.now(),
      locationId: Number(body.locationId),
      userId: viewerId ?? 101,
      userFullName: state.currentUser?.fullName ?? "Nguyễn Minh Anh",
      content: String(body.content || ""),
      answer: null,
      answeredAt: null,
      createdAt: new Date().toISOString(),
    };
    state.questions = [created, ...questions];
    writeState(state);
    return makeResponse(config, toQuestion(created), 201);
  }

  // --- REVIEWS ---
  const reviewsMatch = path.match(/^\/location-reviews\/location\/(\d+)$/);
  if (reviewsMatch && method === "get") {
    const locId = Number(reviewsMatch[1]);
    const list = state.reviews.filter((r) => r.locationId === locId && !r.isHidden);
    return makeResponse(config, {
      data: list,
      items: list,
      meta: { total: list.length, page: 1, limit: 20 },
    });
  }

  if (path === "/location-reviews" && method === "post") {
    const newReview: MockReview = {
      id: Date.now(),
      locationId: Number(body.locationId || 1),
      userId: state.currentUser?.id ?? 101,
      bookingId: body.bookingId ? Number(body.bookingId) : undefined,
      userFullName: state.currentUser?.fullName ?? "Nguyễn Minh Anh",
      userAvatarUrl: null,
      rating: Number(body.rating || 5),
      comment: String(body.comment || ""),
      createdAt: new Date().toISOString(),
    };
    state.reviews = [newReview, ...state.reviews];
    writeState(state);
    return makeResponse(config, newReview, 201);
  }

  const reportMatch = path.match(/^\/location-reviews\/(\d+)\/report$/);
  if (reportMatch && method === "post") {
    const reviewId = Number(reportMatch[1]);
    state.reports.push({
      id: Date.now(),
      reviewId,
      reason: String(body.reason || "SPAM"),
      note: body.note ? String(body.note) : undefined,
      createdAt: new Date().toISOString(),
    });
    writeState(state);
    return makeResponse(config, { message: "Đã gửi báo cáo đánh giá vi phạm (Mock)." }, 201);
  }

  if (path === "/support/contact" && method === "post") {
    return makeResponse(
      config,
      {
        success: true,
        message: "Đã gửi yêu cầu hỗ trợ thành công (Mock).",
      },
      200,
    );
  }

  // Fallback for upload / misc
  if (path.startsWith("/upload/")) {
    return makeResponse(config, { url: MOCK_LOCATIONS[0].media?.[0]?.url ?? "" });
  }

  throw makeError(config, 404, `[MOCK] Endpoint chưa được cấu hình: ${method.toUpperCase()} ${path}`);
};
