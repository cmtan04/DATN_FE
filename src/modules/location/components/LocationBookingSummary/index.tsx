import {
  CalendarOutlined,
  CheckCircleFilled,
  CloseCircleFilled,
  StarFilled,
} from "@ant-design/icons";
import {
  Alert,
  App as AntdApp,
  Button,
  Card,
  Divider,
  Flex,
  InputNumber,
  Spin,
  Typography,
} from "antd";
import { useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { useEffect, useMemo } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import type { LocationDetail } from "../../types";
import { getAvailableRoomsDetail } from "../../api/location.api";
import { useLocationBooking } from "../../hooks/useLocationBooking";
import { useBookingStore } from "../../store/useBookingStore";
import { getRentalModes } from "../../utils/rentalModes";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@shared/hooks/useAuth";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import "./styles.scss";

interface LocationBookingSummaryProps {
  isOwner: boolean;
  location: LocationDetail;
}

const { Text } = Typography;

const formatVnd = (amount: number) =>
  new Intl.NumberFormat("vi-VN", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);

export const LocationBookingSummary = ({
  isOwner,
  location,
}: LocationBookingSummaryProps) => {
  const { message } = AntdApp.useApp();
  const navigate = useNavigate();
  const routerLocation = useLocation();
  const { isAuthenticated, openLoginRequired } = useAuth();
  const { createBooking, isCreatingBooking } = useLocationBooking();

  const {
    locationId,
    bookingType,
    startDate,
    endDate,
    startTime,
    endTime,
    rooms,
    availableRooms,
    isSearched,
    unitPrice: checkedUnitPrice,
    durationUnits: checkedDurationUnits,
    totalAmount: checkedTotalAmount,
    deposit: checkedDepositAmount,
    setBookingType,
    setDates,
    setHourlyRange,
    setRooms,
    setBookingParams,
    setLocationId,
  } = useBookingStore();

  const rentalModes = getRentalModes(location);
  const activeMode = rentalModes.resolve(bookingType);
  const maxRooms = Math.max(1, location.quantity ?? 1);
  const minHours = location.minHours ?? 1;

  useEffect(() => {
    if (locationId !== location.id) {
      setLocationId(location.id);
      setBookingType("NIGHTLY");
      setDates(null, null);
      setHourlyRange(null, null);
      setRooms(1);
    }
  }, [
    location.id,
    locationId,
    setBookingType,
    setDates,
    setHourlyRange,
    setLocationId,
    setRooms,
  ]);

  // The booking page reads the mode from the store, so keep it to what is sold.
  useEffect(() => {
    if (bookingType !== activeMode) setBookingType(activeMode);
  }, [activeMode, bookingType, setBookingType]);

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const diff = dayjs(endTime).diff(dayjs(startTime), "minute");
    return diff > 0 ? Number((diff / 60).toFixed(2)) : 0;
  }, [startTime, endTime]);

  const nights = useMemo(() => {
    if (!startDate || !endDate) return 0;
    const s = dayjs(startDate).startOf("day");
    const e = dayjs(endDate).startOf("day");
    return e.isAfter(s, "day") ? e.diff(s, "day") : 0;
  }, [startDate, endDate]);

  const hasValidRange =
    activeMode === "NIGHTLY"
      ? nights > 0
      : Boolean(
          startTime &&
            endTime &&
            durationHours >= minHours &&
            !dayjs(startTime).isBefore(dayjs()),
        );

  // Automatically sync availability & authoritative pricing via TanStack Query
  const availabilityQuery = useQuery({
    queryKey: [
      "location-availability-detail",
      location.id,
      activeMode,
      startDate,
      endDate,
      startTime,
      endTime,
      rooms,
    ],
    enabled: hasValidRange,
    queryFn: () =>
      activeMode === "NIGHTLY"
        ? getAvailableRoomsDetail({
            locationId: location.id,
            bookingType: "NIGHTLY",
            startDate: dayjs(startDate!).format("YYYY-MM-DD"),
            endDate: dayjs(endDate!).format("YYYY-MM-DD"),
            roomCount: rooms,
          })
        : getAvailableRoomsDetail({
            locationId: location.id,
            bookingType: "HOURLY",
            startTime: startTime!,
            endTime: endTime!,
            roomCount: rooms,
          }),
    retry: false,
    staleTime: 30_000,
  });

  const checking = hasValidRange && availabilityQuery.isFetching;
  const checkError =
    hasValidRange && availabilityQuery.isError
      ? extractApiErrorMessage(
          availabilityQuery.error,
          "Không thể kiểm tra phòng trống cho khoảng thời gian này.",
        )
      : null;

  useEffect(() => {
    if (!availabilityQuery.data || !hasValidRange) return;
    setBookingParams({
      availableRooms: availabilityQuery.data.availableRooms,
      isSearched: true,
      unitPrice: availabilityQuery.data.unitPrice,
      durationUnits: availabilityQuery.data.durationUnits,
      totalAmount: availabilityQuery.data.estimatedTotal,
      deposit: availabilityQuery.data.depositAmount,
    });
  }, [availabilityQuery.data, hasValidRange, setBookingParams]);

  const displayUnitPrice =
    checkedUnitPrice > 0
      ? checkedUnitPrice
      : activeMode === "HOURLY"
        ? location.hourlyPrice ?? 0
        : rentalModes.nightlyRate;

  const displayUnits =
    checkedDurationUnits > 0
      ? checkedDurationUnits
      : activeMode === "HOURLY"
        ? durationHours
        : nights;

  const displayTotal =
    checkedTotalAmount > 0
      ? checkedTotalAmount
      : Math.round(displayUnitPrice * displayUnits * rooms);

  const displayDeposit =
    checkedDepositAmount > 0
      ? checkedDepositAmount
      : Math.round(displayTotal * 0.15);

  const effectiveAvailableRooms =
    availabilityQuery.data?.availableRooms ?? availableRooms;
  const effectiveIsSearched = Boolean(availabilityQuery.data) || isSearched;

  const isBookable =
    !isOwner &&
    hasValidRange &&
    effectiveIsSearched &&
    !checking &&
    !checkError &&
    effectiveAvailableRooms >= rooms;

  const handleBookNow = async () => {
    if (!isAuthenticated) {
      openLoginRequired(routerLocation);
      return;
    }

    if (!isBookable) return;

    try {
      const bookingRes = await createBooking(
        activeMode === "NIGHTLY"
          ? {
              locationId: location.id,
              bookingType: "NIGHTLY",
              startDate: dayjs(startDate!).format("YYYY-MM-DD"),
              endDate: dayjs(endDate!).format("YYYY-MM-DD"),
              roomNumber: rooms,
              totalAmount: displayTotal,
              currency: "VND",
            }
          : {
              locationId: location.id,
              bookingType: "HOURLY",
              startTime: startTime!,
              endTime: endTime!,
              roomNumber: rooms,
              totalAmount: displayTotal,
              currency: "VND",
            },
      );

      setBookingParams({
        bookingCode: bookingRes.bookingCode,
        totalAmount: bookingRes.totalAmount ?? displayTotal,
        deposit: bookingRes.depositAmount ?? displayDeposit,
        holdExpiresAt: bookingRes.holdExpiresAt ?? null,
      });

      navigate(
        ROUTER_PATH.LOCATION_BOOKING.replace(":id", String(location.id)),
      );
    } catch (error) {
      if (isAxiosError(error) && error.response?.status === 401) {
        openLoginRequired(routerLocation);
        return;
      }
      message.error(
        extractApiErrorMessage(error, "Không thể tạo đơn đặt phòng lúc này."),
      );
    }
  };

  const scrollToCalendar = () => {
    const el = document.getElementById("availability");
    el?.scrollIntoView({ behavior: "smooth", block: "start" });
  };

  return (
    <Card className="booking-summary-card" variant="outlined">
      {/* Header: price + rating */}
      <Flex justify="space-between" align="baseline" wrap="wrap" gap={8}>
        <div>
          <span className="booking-summary-card__price tabular-nums">
            {formatVnd(displayUnitPrice)}
          </span>
          <span className="booking-summary-card__unit">
            {" "}
            / {activeMode === "HOURLY" ? "giờ" : "đêm"}
          </span>
        </div>

        <Flex align="center" gap={4}>
          <StarFilled style={{ color: "#09090b", fontSize: 13 }} />
          <Text strong className="tabular-nums">
            {Number(location.averageRating).toFixed(1)}
          </Text>
        </Flex>
      </Flex>

      {/* Selected schedule summary (synced from #availability calendar) */}
      <div className="booking-summary-card__schedule">
        {hasValidRange ? (
          <>
            <Flex justify="space-between" align="center" style={{ marginBottom: 8 }}>
              <Text strong style={{ fontSize: 13 }}>
                {activeMode === "HOURLY" ? "Thuê theo giờ" : "Thuê theo đêm"}
              </Text>
              <Button type="link" size="small" onClick={scrollToCalendar} style={{ padding: 0 }}>
                Thay đổi
              </Button>
            </Flex>
            <div className="booking-summary-card__schedule-row">
              <div>
                <span className="booking-summary-card__micro">
                  {activeMode === "HOURLY" ? "Bắt đầu" : "Nhận phòng"}
                </span>
                <strong className="tabular-nums">
                  {activeMode === "HOURLY"
                    ? dayjs(startTime).format("DD/MM HH:mm")
                    : dayjs(startDate).format("DD/MM/YYYY")}
                </strong>
              </div>
              <div className="booking-summary-card__schedule-divider" />
              <div>
                <span className="booking-summary-card__micro">
                  {activeMode === "HOURLY" ? "Kết thúc" : "Trả phòng"}
                </span>
                <strong className="tabular-nums">
                  {activeMode === "HOURLY"
                    ? dayjs(endTime).format("DD/MM HH:mm")
                    : dayjs(endDate).format("DD/MM/YYYY")}
                </strong>
              </div>
            </div>
          </>
        ) : (
          <Flex vertical gap={8} align="center" style={{ padding: "8px 0" }}>
            <CalendarOutlined style={{ fontSize: 20, color: "#52525b" }} />
            <Text type="secondary" style={{ fontSize: 13, textAlign: "center" }}>
              Chọn ngày hoặc khung giờ ở <strong>Lịch phòng trống</strong> bên trái để xem giá và đặt phòng.
            </Text>
            <Button size="small" onClick={scrollToCalendar}>
              Chọn thời gian ngay
            </Button>
          </Flex>
        )}
      </div>

      {/* Room count synced with calendar */}
      <Flex
        justify="space-between"
        align="center"
        className="booking-summary-card__rooms"
      >
        <Text strong style={{ fontSize: 13 }}>
          Số phòng muốn đặt
        </Text>
        <InputNumber
          min={1}
          max={maxRooms}
          value={rooms}
          aria-label="Số lượng phòng muốn đặt"
          onChange={(val) => setRooms(Math.max(1, Number(val) || 1))}
        />
      </Flex>

      {/* Availability state */}
      {checking && (
        <Flex align="center" gap={8} style={{ marginBottom: 12 }}>
          <Spin size="small" />
          <Text type="secondary" style={{ fontSize: 13 }}>
            Đang cập nhật tình trạng phòng...
          </Text>
        </Flex>
      )}

      {checkError && (
        <Alert
          type="error"
          showIcon
          title={checkError}
          style={{ marginBottom: 12 }}
        />
      )}

      {!checking && !checkError && hasValidRange && effectiveIsSearched && (
        <div
          className={`booking-summary-card__availability ${
            effectiveAvailableRooms >= rooms ? "is-ok" : "is-full"
          }`}
        >
          {effectiveAvailableRooms >= rooms ? (
            <>
              <CheckCircleFilled />
              <span>Số lượng còn trống: {effectiveAvailableRooms}</span>
            </>
          ) : (
            <>
              <CloseCircleFilled />
              <span>
                {effectiveAvailableRooms === 0
                  ? "Đã hết phòng trong khung thời gian này"
                  : `Chỉ còn ${effectiveAvailableRooms} phòng trống`}
              </span>
            </>
          )}
        </div>
      )}

      {/* Primary Rose CTA */}
      <Button
        type="primary"
        size="large"
        block
        loading={isCreatingBooking}
        disabled={!isBookable}
        onClick={() => void handleBookNow()}
        className="booking-summary-card__cta"
      >
        {isOwner ? "Không thể tự đặt cơ sở của mình" : "Đặt ngay"}
      </Button>

      <Text
        type="secondary"
        style={{ display: "block", textAlign: "center", fontSize: 12, marginTop: 8 }}
      >
        Bạn chưa bị tính phí ngay — giữ chỗ an toàn trong 10 phút
      </Text>

      {/* Price Breakdown */}
      {hasValidRange && (
        <>
          <Divider style={{ margin: "16px 0" }} />
          <Flex vertical gap={10}>
            <Flex justify="space-between">
              <Text type="secondary">
                {formatVnd(displayUnitPrice)} × {displayUnits}{" "}
                {activeMode === "HOURLY" ? "giờ" : "đêm"} × {rooms} phòng
              </Text>
              <Text className="tabular-nums">{formatVnd(displayTotal)}</Text>
            </Flex>
            <Flex justify="space-between">
              <Text strong>Tổng tiền</Text>
              <Text strong className="tabular-nums" style={{ fontSize: 16 }}>
                {formatVnd(displayTotal)}
              </Text>
            </Flex>
            <Flex justify="space-between" className="booking-summary-card__deposit">
              <Text strong style={{ color: "#e11d48" }}>
                Đặt cọc giữ chỗ (15%)
              </Text>
              <Text strong className="tabular-nums" style={{ color: "#e11d48" }}>
                {formatVnd(displayDeposit)}
              </Text>
            </Flex>
          </Flex>
        </>
      )}
    </Card>
  );
};
