import { CheckCircleFilled, CalendarOutlined } from "@ant-design/icons";
import {
  App as AntdApp,
  Button,
  Card,
  DatePicker,
  Flex,
  InputNumber,
  Row,
  Col,
  Segmented,
  Space,
  TimePicker,
  Tooltip,
  Typography,
} from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import type { BookingType, LocationDetail } from "../../types";
import { getAvailableRoomsDetail } from "../../api/location.api";
import { useLocationBooking } from "../../hooks/useLocationBooking";
import "./styles.scss";
import { useLocation, useNavigate } from "react-router-dom";
import { isAxiosError } from "axios";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@shared/hooks/useAuth";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import { useBookingStore } from "../../store/useBookingStore";

interface LocationBookingSummaryProps {
  isOwner: boolean;
  location: LocationDetail;
}

type BookingDateRange = [Dayjs | null, Dayjs | null] | null;

const { Text } = Typography;
const { RangePicker } = DatePicker;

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
    setDates: setStoreDates,
    setHourlyRange,
    setRooms,
    setBookingParams,
    setLocationId,
  } = useBookingStore();

  const supportsHourly = Boolean(
    location.hourlyPrice != null && location.hourlyPrice > 0,
  );
  const minHours = location.minHours ?? 1;
  const bufferMinutes = location.bufferMinutes ?? 0;
  const effectiveNightlyPrice = location.nightlyPrice ?? location.price;

  useEffect(() => {
    if (locationId !== location.id) {
      setLocationId(location.id);
      setBookingType("NIGHTLY");
      setStoreDates(null, null);
      setHourlyRange(null, null);
      setRooms(1);
    }
  }, [
    location.id,
    locationId,
    setBookingType,
    setHourlyRange,
    setLocationId,
    setRooms,
    setStoreDates,
  ]);

  useEffect(() => {
    if (bookingType === "HOURLY" && !supportsHourly) {
      setBookingType("NIGHTLY");
    }
  }, [bookingType, supportsHourly, setBookingType]);

  const dates: BookingDateRange = useMemo(() => {
    return startDate && endDate ? [dayjs(startDate), dayjs(endDate)] : null;
  }, [startDate, endDate]);

  const hourlyDate = useMemo(
    () => (startTime ? dayjs(startTime).startOf("day") : null),
    [startTime],
  );

  const hourlyTimes: [Dayjs | null, Dayjs | null] | null = useMemo(() => {
    return startTime && endTime ? [dayjs(startTime), dayjs(endTime)] : null;
  }, [startTime, endTime]);

  const [loading, setLoading] = useState(false);

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const diffMinutes = dayjs(endTime).diff(dayjs(startTime), "minute");
    return diffMinutes > 0 ? Number((diffMinutes / 60).toFixed(2)) : 0;
  }, [startTime, endTime]);

  const isHourlyDurationValid =
    bookingType !== "HOURLY" || durationHours >= minHours;

  const isHourlyNotPast =
    bookingType !== "HOURLY" ||
    !startTime ||
    !dayjs(startTime).isBefore(dayjs());

  const isNightlyRangeValid =
    bookingType !== "NIGHTLY" ||
    Boolean(dates?.[0] && dates?.[1] && dates[1].isAfter(dates[0], "day"));

  const pricing = useMemo(() => {
    if (bookingType === "HOURLY") {
      const unitPrice = location.hourlyPrice ?? 0;
      const subtotal = Math.round(unitPrice * durationHours * rooms);
      return {
        nights: 0,
        hours: durationHours,
        subtotal,
        total: subtotal,
      };
    }

    const [start, end] = dates ?? [];
    const nights =
      start && end && end.isAfter(start, "day")
        ? end.diff(start, "day")
        : 0;
    const subtotal = effectiveNightlyPrice * nights * rooms;

    return {
      nights,
      hours: 0,
      subtotal,
      total: subtotal,
    };
  }, [
    bookingType,
    dates,
    durationHours,
    effectiveNightlyPrice,
    location.hourlyPrice,
    rooms,
  ]);

  const hasValidInput =
    bookingType === "HOURLY"
      ? Boolean(startTime && endTime && isHourlyDurationValid && isHourlyNotPast)
      : Boolean(dates?.[0] && dates?.[1] && isNightlyRangeValid);

  const canBook = Boolean(
    !isOwner && hasValidInput && isSearched && availableRooms > 0,
  );
  const moneyUnit = location.priceUnit.split("/").at(0) || "VND";
  const formatMoney = (value: number) =>
    `${value.toLocaleString()} ${moneyUnit}`;

  const handleHourlyDateChange = (date: Dayjs | null) => {
    if (!date) {
      setHourlyRange(null, null);
      return;
    }
    const baseStart = startTime ? dayjs(startTime) : date.hour(9).minute(0);
    const baseEnd = endTime
      ? dayjs(endTime)
      : date.hour(9 + minHours).minute(0);
    const nextStart = date
      .hour(baseStart.hour())
      .minute(baseStart.minute())
      .second(0)
      .millisecond(0);
    const nextEnd = date
      .hour(baseEnd.hour())
      .minute(baseEnd.minute())
      .second(0)
      .millisecond(0);
    setHourlyRange(nextStart.toISOString(), nextEnd.toISOString());
  };

  const handleHourlyTimeChange = (
    values: [Dayjs | null, Dayjs | null] | null,
  ) => {
    if (!values?.[0] || !values?.[1]) {
      setHourlyRange(null, null);
      return;
    }
    const baseDate = hourlyDate ?? dayjs().startOf("day");
    const nextStart = baseDate
      .hour(values[0].hour())
      .minute(values[0].minute())
      .second(0)
      .millisecond(0);
    const nextEnd = baseDate
      .hour(values[1].hour())
      .minute(values[1].minute())
      .second(0)
      .millisecond(0);
    setHourlyRange(nextStart.toISOString(), nextEnd.toISOString());
  };

  const handleCheckAvailability = async (overrideRoomCount?: number) => {
    if (!hasValidInput) return;

    const targetRooms = Math.max(1, overrideRoomCount ?? rooms);
    setLoading(true);
    try {
      const params =
        bookingType === "HOURLY"
          ? {
              locationId: location.id,
              bookingType: "HOURLY" as BookingType,
              startTime: startTime!,
              endTime: endTime!,
              roomCount: targetRooms,
            }
          : {
              locationId: location.id,
              bookingType: "NIGHTLY" as BookingType,
              startDate: dates![0]!.format("YYYY-MM-DD"),
              endDate: dates![1]!.format("YYYY-MM-DD"),
              roomCount: targetRooms,
            };

      const initialDetail = await getAvailableRoomsDetail(params);
      const detail =
        initialDetail.availableRooms > 0 &&
        targetRooms > initialDetail.availableRooms
          ? await getAvailableRoomsDetail({
              ...params,
              roomCount: initialDetail.availableRooms,
            })
          : initialDetail;
      const nextRooms =
        detail.availableRooms > 0
          ? Math.min(targetRooms, detail.availableRooms)
          : targetRooms;
      setBookingParams({
        availableRooms: detail.availableRooms,
        unitPrice: detail.unitPrice,
        durationUnits: detail.durationUnits,
        totalAmount: detail.estimatedTotal,
        deposit: detail.depositAmount,
        rooms: nextRooms,
        isSearched: true,
      });
    } catch (error) {
      message.error(
        extractApiErrorMessage(
          error,
          "Không thể kiểm tra số lượng phòng trống. Vui lòng thử lại.",
        ),
      );
    } finally {
      setLoading(false);
    }
  };

  const handleRoomsChange = (value: number | null) => {
    const normalized = Math.max(1, Number(value) || 1);
    setRooms(normalized);
    if (isSearched && hasValidInput && normalized !== rooms) {
      void handleCheckAvailability(normalized);
    }
  };

  const handleCreateBooking = async () => {
    if (!canBook) return;

    if (!isAuthenticated) {
      openLoginRequired(
        {
          pathname: routerLocation.pathname,
          search: routerLocation.search,
          hash: routerLocation.hash,
        },
        "intercept",
      );
      return;
    }

    try {
      const payload =
        bookingType === "HOURLY"
          ? {
              locationId: location.id,
              bookingType: "HOURLY" as BookingType,
              startTime: startTime!,
              endTime: endTime!,
              roomNumber: rooms,
              totalAmount: displayEstimatedTotal,
              currency: "vnd",
            }
          : {
              locationId: location.id,
              bookingType: "NIGHTLY" as BookingType,
              startDate: dates![0]!.format("YYYY-MM-DD"),
              endDate: dates![1]!.format("YYYY-MM-DD"),
              roomNumber: rooms,
              totalAmount: displayEstimatedTotal,
              currency: "vnd",
            };

      const res = await createBooking(payload);

      const finalTotal = res.totalAmount || displayEstimatedTotal;
      setBookingParams({
        locationId: location.id,
        bookingCode: res.bookingCode,
        bookingType,
        startDate:
          bookingType === "NIGHTLY"
            ? dates![0]!.format("YYYY-MM-DD")
            : dayjs(startTime!).format("YYYY-MM-DD"),
        endDate:
          bookingType === "NIGHTLY"
            ? dates![1]!.format("YYYY-MM-DD")
            : dayjs(endTime!).format("YYYY-MM-DD"),
        startTime: bookingType === "HOURLY" ? startTime : null,
        endTime: bookingType === "HOURLY" ? endTime : null,
        totalAmount: finalTotal,
        deposit: checkedDepositAmount > 0 ? checkedDepositAmount : Math.round(finalTotal * 0.15),
        rooms,
        currency: res.currency || "VND",
      });

      navigate(
        `/${ROUTER_PATH.LOCATION_BOOKING.replace(":id", String(location.id))}?bookingCode=${res.bookingCode}`,
      );
    } catch (error: unknown) {
      console.error("Lỗi tạo booking:", error);
      if (isAxiosError(error) && error.response?.status === 401) {
        openLoginRequired(
          {
            pathname: routerLocation.pathname,
            search: routerLocation.search,
            hash: routerLocation.hash,
          },
          "intercept",
        );
        return;
      }
      const errMsg =
        (isAxiosError(error) && error.response?.data?.message) ||
        "Có lỗi xảy ra khi tạo đặt phòng. Vui lòng thử lại.";
      message.error(errMsg);
    }
  };

  const displayUnitPrice =
    bookingType === "HOURLY"
      ? (location.hourlyPrice ?? 0)
      : effectiveNightlyPrice;

  const displayBreakdownUnitPrice =
    checkedUnitPrice > 0 ? checkedUnitPrice : displayUnitPrice;
  const displayDurationUnits =
    checkedDurationUnits > 0
      ? checkedDurationUnits
      : bookingType === "HOURLY"
        ? pricing.hours
        : pricing.nights;
  const displayEstimatedTotal =
    checkedTotalAmount > 0 ? checkedTotalAmount : pricing.total;
  const displayDepositAmount =
    checkedDepositAmount > 0
      ? checkedDepositAmount
      : Math.round(displayEstimatedTotal * 0.15);

  const maxSelectableRooms =
    isSearched && availableRooms > 0
      ? availableRooms
      : location.quantity && location.quantity > 0
        ? location.quantity
        : undefined;

  return (
    <Card className="widget">
      <Flex vertical className="widgetBody">
        <Typography.Title
          level={4}
          style={{ marginTop: 0, marginBottom: 4, fontWeight: 700 }}
        >
          <CalendarOutlined style={{ marginRight: 8 }} />
          Đặt phòng ngay
        </Typography.Title>

        <Segmented<BookingType>
          block
          value={bookingType}
          onChange={(val) => setBookingType(val)}
          options={[
            { label: "Thuê theo đêm", value: "NIGHTLY" },
            {
              label: supportsHourly ? (
                "Thuê theo giờ"
              ) : (
                <Tooltip title="Địa điểm này chưa hỗ trợ thuê theo giờ">
                  <span>Theo giờ</span>
                </Tooltip>
              ),
              value: "HOURLY",
              disabled: !supportsHourly,
            },
          ]}
        />

        <div>
          <div className="widgetPrice">
            <Text className="per" type="secondary">
              {bookingType === "HOURLY"
                ? "Giá mỗi giờ đã bao gồm thuế:"
                : "Giá mỗi đêm đã bao gồm thuế:"}
            </Text>
          </div>
          <div className="widgetPrice">
            <Text className="main" strong>
              {displayUnitPrice.toLocaleString()} {moneyUnit}
            </Text>
          </div>
        </div>

        {bookingType === "NIGHTLY" ? (
          <div className="dateField">
            <label htmlFor="location-booking-dates">Ngày lưu trú</label>
            <RangePicker
              id="location-booking-dates"
              placeholder={["Nhận phòng", "Trả phòng"]}
              format="DD/MM/YYYY"
              value={dates}
              onChange={(value) => {
                setStoreDates(
                  value?.[0]?.toISOString() || null,
                  value?.[1]?.toISOString() || null,
                );
              }}
              disabledDate={(current) =>
                Boolean(current && current < dayjs().startOf("day"))
              }
            />
            {dates?.[0] && dates?.[1] && !isNightlyRangeValid && (
              <Text
                type="danger"
                style={{ fontSize: 12, display: "block", marginTop: 6 }}
              >
                Ngày trả phòng phải sau ngày nhận phòng
              </Text>
            )}
          </div>
        ) : (
          <Flex vertical gap={12}>
            <div className="dateField">
              <label htmlFor="location-booking-hourly-date">Ngày thuê</label>
              <DatePicker
                id="location-booking-hourly-date"
                placeholder="Chọn ngày"
                format="DD/MM/YYYY"
                value={hourlyDate}
                onChange={handleHourlyDateChange}
                disabledDate={(current) =>
                  Boolean(current && current < dayjs().startOf("day"))
                }
              />
            </div>
            <div className="dateField">
              <label htmlFor="location-booking-hourly-time">Khung giờ</label>
              <TimePicker.RangePicker
                id="location-booking-hourly-time"
                format="HH:mm"
                minuteStep={30}
                needConfirm={false}
                placeholder={["Giờ bắt đầu", "Giờ kết thúc"]}
                value={hourlyTimes}
                onChange={handleHourlyTimeChange}
                disabledTime={(_date, type) => {
                  const targetDate = hourlyDate ?? dayjs().startOf("day");
                  if (!targetDate.isSame(dayjs(), "day") || type !== "start") {
                    return {};
                  }
                  const now = dayjs();
                  return {
                    disabledHours: () =>
                      Array.from({ length: now.hour() }, (_, i) => i),
                    disabledMinutes: (selectedHour: number) =>
                      selectedHour === now.hour()
                        ? Array.from({ length: now.minute() }, (_, i) => i)
                        : [],
                  };
                }}
              />
              <Text
                type={
                  isHourlyDurationValid && isHourlyNotPast
                    ? "secondary"
                    : "danger"
                }
                style={{ fontSize: 12, display: "block", marginTop: 6 }}
              >
                {!isHourlyNotPast
                  ? "Khung giờ bắt đầu không được ở trong quá khứ"
                  : `Tối thiểu ${minHours} giờ${bufferMinutes > 0 ? ` • Thời gian dọn phòng đệm ${bufferMinutes} phút` : ""}`}
              </Text>
            </div>
          </Flex>
        )}

        <Row gutter={16}>
          <Col span={24}>
            <div className="widgetField">
              <label htmlFor="location-booking-rooms">
                Số {location.type?.typeUnit || "phòng"} muốn đặt:
              </label>
              <InputNumber
                id="location-booking-rooms"
                min={1}
                max={maxSelectableRooms}
                precision={0}
                value={rooms}
                onChange={handleRoomsChange}
              />
            </div>
          </Col>
        </Row>

        <Button
          className="checkAvailabilityBtn"
          type="primary"
          block
          loading={loading}
          onClick={() => void handleCheckAvailability()}
          disabled={!hasValidInput}
        >
          Kiểm tra số lượng trống
        </Button>

        {isSearched && (
          <>
            <Text
              type={availableRooms > 0 ? "success" : "danger"}
              className="availableRooms"
              style={{ marginTop: 8 }}
            >
              Số lượng còn trống: {availableRooms}
            </Text>

            {availableRooms === 0 ? (
              <Text type="danger" style={{ fontSize: 13 }}>
                Không còn phòng trống trong khoảng thời gian đã chọn.
              </Text>
            ) : (
              <div className="widgetSummary">
                <div className="row">
                  <span>Đơn giá:</span>
                  <strong>{formatMoney(displayBreakdownUnitPrice)}</strong>
                </div>

                <div className="row">
                  <span>Thời gian:</span>
                  <strong>
                    {displayDurationUnits}{" "}
                    {bookingType === "HOURLY" ? "giờ" : "đêm"}
                  </strong>
                </div>

                <div className="row">
                  <span>Số lượng:</span>
                  <strong>
                    {rooms} {location.type?.typeUnit || "phòng"}
                  </strong>
                </div>

                <div className="total">
                  <span>Tổng cộng</span>
                  <strong>{formatMoney(displayEstimatedTotal)}</strong>
                </div>

                <div className="row">
                  <span>Đặt cọc (15%):</span>
                  <strong>{formatMoney(displayDepositAmount)}</strong>
                </div>
              </div>
            )}
            <Tooltip
              title={
                isOwner
                  ? "Chủ phòng không thể đặt phòng của mình"
                  : isSearched && availableRooms === 0
                    ? "Không còn phòng trống để đặt"
                    : ""
              }
            >
              <Button
                type="primary"
                block
                size="large"
                style={{ marginTop: 12 }}
                disabled={!canBook}
                loading={isCreatingBooking}
                onClick={handleCreateBooking}
              >
                Đặt ngay
              </Button>
            </Tooltip>
          </>
        )}

        <Space align="start" className="cancelNote" style={{ marginTop: 12 }}>
          <CheckCircleFilled className="icon" />
          <p>
            Cọc trước <strong>15%</strong> - Miễn phí hủy phòng trước{" "}
            <strong>48 giờ</strong> nhận phòng - hoàn tiền <strong>100%</strong>
            .
          </p>
        </Space>
      </Flex>
    </Card>
  );
};
