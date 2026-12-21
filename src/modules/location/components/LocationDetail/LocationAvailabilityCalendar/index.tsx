import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  DatePicker,
  Flex,
  InputNumber,
  Segmented,
  Spin,
  Tag,
  TimePicker,
  Typography,
} from "antd";
import {
  CalendarOutlined,
  CheckCircleFilled,
  ClockCircleOutlined,
} from "@ant-design/icons";
import { useQueries, useQuery } from "@tanstack/react-query";
import dayjs, { type Dayjs } from "dayjs";
import type { BookingType, LocationDetail } from "../../../types";
import {
  getAvailableRooms,
  getAvailableRoomsDetail,
} from "../../../api/location.api";
import { LOCATION_QUERY_KEYS } from "../../../constants/queryKeys";
import { useBookingStore } from "../../../store/useBookingStore";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import "./style.scss";

const { Text } = Typography;
const { RangePicker } = DatePicker;

interface LocationAvailabilityCalendarProps {
  location: LocationDetail;
}

const HOUR_TICKS = [8, 10, 12, 14, 16, 18, 20, 22] as const;

export const LocationAvailabilityCalendar = ({
  location,
}: LocationAvailabilityCalendarProps) => {
  const {
    bookingType,
    startDate,
    endDate,
    startTime,
    endTime,
    rooms,
    setBookingType,
    setDates,
    setHourlyRange,
    setRooms,
    setBookingParams,
  } = useBookingStore();

  const supportsHourly = Boolean(
    location.hourlyPrice != null && location.hourlyPrice > 0,
  );
  const activeMode: BookingType =
    bookingType === "HOURLY" && supportsHourly ? "HOURLY" : "NIGHTLY";
  const minHours = location.minHours ?? 1;
  const maxRooms = Math.max(1, location.quantity ?? 1);
  const bufferMinutes = location.bufferMinutes ?? 0;

  const [selectedHourlyDate, setSelectedHourlyDate] = useState<Dayjs>(() =>
    startTime ? dayjs(startTime).startOf("day") : dayjs().startOf("day"),
  );
  const [stripAnchor, setStripAnchor] = useState<Dayjs>(() =>
    startDate ? dayjs(startDate).startOf("day") : dayjs().startOf("day"),
  );
  const [hourPickStart, setHourPickStart] = useState<number | null>(null);

  const nightlyRange: [Dayjs | null, Dayjs | null] | null = useMemo(
    () => (startDate && endDate ? [dayjs(startDate), dayjs(endDate)] : null),
    [startDate, endDate],
  );

  const hourlyTimes: [Dayjs | null, Dayjs | null] | null = useMemo(
    () => (startTime && endTime ? [dayjs(startTime), dayjs(endTime)] : null),
    [startTime, endTime],
  );

  const nightlyDays = useMemo(
    () => Array.from({ length: 7 }, (_, idx) => stripAnchor.add(idx, "day")),
    [stripAnchor],
  );

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const diff = dayjs(endTime).diff(dayjs(startTime), "minute");
    return diff > 0 ? Number((diff / 60).toFixed(2)) : 0;
  }, [startTime, endTime]);

  const hasValidNightly =
    activeMode === "NIGHTLY" &&
    Boolean(startDate && endDate && dayjs(endDate).isAfter(dayjs(startDate), "day"));

  const hasValidHourly =
    activeMode === "HOURLY" &&
    Boolean(
      startTime &&
        endTime &&
        durationHours >= minHours &&
        !dayjs(startTime).isBefore(dayjs()),
    );

  const isRangeReady = hasValidNightly || hasValidHourly;

  // Quick 7-day preview counts for NIGHTLY mode
  const nightlyPreviewQueries = useQueries({
    queries:
      activeMode === "NIGHTLY"
        ? nightlyDays.map((day) => {
            const s = day.format("YYYY-MM-DD");
            const e = day.add(1, "day").format("YYYY-MM-DD");
            return {
              queryKey: LOCATION_QUERY_KEYS.availableRooms(
                location.id,
                "NIGHTLY",
                s,
                e,
              ),
              queryFn: () =>
                getAvailableRooms({
                  locationId: location.id,
                  bookingType: "NIGHTLY",
                  startDate: s,
                  endDate: e,
                }),
              staleTime: 60_000,
            };
          })
        : [],
  });

  // Authoritative availability + pricing query for the selected multi-day / multi-hour range
  const detailQuery = useQuery({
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
    enabled: isRangeReady,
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

  useEffect(() => {
    if (!detailQuery.data || !isRangeReady) return;
    setBookingParams({
      availableRooms: detailQuery.data.availableRooms,
      isSearched: true,
      unitPrice: detailQuery.data.unitPrice,
      durationUnits: detailQuery.data.durationUnits,
      totalAmount: detailQuery.data.estimatedTotal,
      deposit: detailQuery.data.depositAmount,
    });
  }, [detailQuery.data, isRangeReady, setBookingParams]);

  const handleDayTileClick = (day: Dayjs) => {
    const normalized = day.startOf("day");
    if (normalized.isBefore(dayjs().startOf("day"))) return;

    if (!startDate || (startDate && endDate && dayjs(endDate).isAfter(dayjs(startDate), "day"))) {
      setDates(normalized.format("YYYY-MM-DD"), normalized.add(1, "day").format("YYYY-MM-DD"));
      return;
    }

    const currentStart = dayjs(startDate).startOf("day");
    if (normalized.isAfter(currentStart, "day")) {
      setDates(currentStart.format("YYYY-MM-DD"), normalized.format("YYYY-MM-DD"));
    } else {
      setDates(normalized.format("YYYY-MM-DD"), normalized.add(1, "day").format("YYYY-MM-DD"));
    }
  };

  const handleHourPillClick = (hour: number) => {
    const clicked = selectedHourlyDate.hour(hour).minute(0).second(0).millisecond(0);
    if (clicked.isBefore(dayjs())) return;

    if (hourPickStart === null || hour <= hourPickStart) {
      setHourPickStart(hour);
      const defaultEndHour = Math.min(22, hour + Math.max(2, minHours));
      if (defaultEndHour > hour) {
        setHourlyRange(
          clicked.toISOString(),
          selectedHourlyDate.hour(defaultEndHour).minute(0).second(0).millisecond(0).toISOString(),
        );
      }
      return;
    }

    if (hour - hourPickStart < minHours) return;

    setHourlyRange(
      selectedHourlyDate.hour(hourPickStart).minute(0).second(0).millisecond(0).toISOString(),
      clicked.toISOString(),
    );
    setHourPickStart(null);
  };

  const isDayInSelectedRange = (day: Dayjs) => {
    if (!startDate || !endDate) return false;
    const s = dayjs(startDate).startOf("day");
    const e = dayjs(endDate).startOf("day");
    return (
      (day.isSame(s, "day") || day.isAfter(s, "day")) &&
      (day.isSame(e, "day") || day.isBefore(e, "day"))
    );
  };

  const isHourInSelectedRange = (hour: number) => {
    if (!startTime || !endTime) return false;
    const sh = dayjs(startTime).hour();
    const eh = dayjs(endTime).hour();
    return hour >= sh && hour <= eh;
  };

  return (
    <div className="availability-card">
      <Flex
        justify="space-between"
        align="center"
        wrap="wrap"
        gap={12}
        className="availability-card__header"
      >
        <div>
          <h2 style={{ margin: 0 }}>
            <CalendarOutlined style={{ marginRight: 8 }} />
            Lịch phòng trống &amp; Chọn thời gian
          </h2>
          <Text type="secondary" style={{ fontSize: 13 }}>
            Chọn nhiều ngày hoặc khung giờ liên tiếp — hệ thống tự động kiểm tra số phòng trống.
          </Text>
        </div>

        {supportsHourly && (
          <Segmented
            value={activeMode}
            onChange={(val) => {
              setHourPickStart(null);
              setBookingType(val as BookingType);
            }}
            options={[
              { label: "Thuê theo đêm", value: "NIGHTLY" },
              { label: "Thuê theo giờ", value: "HOURLY" },
            ]}
          />
        )}
      </Flex>

      <div className="availability-card__controls">
        {activeMode === "NIGHTLY" ? (
          <div className="availability-card__field">
            <Text strong className="availability-card__label">
              Chọn ngày nhận – trả phòng
            </Text>
            <RangePicker
              size="large"
              style={{ width: "100%" }}
              value={nightlyRange}
              format="DD/MM/YYYY"
              placeholder={["Ngày nhận phòng", "Ngày trả phòng"]}
              disabledDate={(current) =>
                Boolean(current && current < dayjs().startOf("day"))
              }
              onChange={(values) => {
                if (values?.[0] && values?.[1]) {
                  setDates(
                    values[0].format("YYYY-MM-DD"),
                    values[1].format("YYYY-MM-DD"),
                  );
                  setStripAnchor(values[0].startOf("day"));
                } else {
                  setDates(null, null);
                }
              }}
            />
          </div>
        ) : (
          <>
            <div className="availability-card__field">
              <Text strong className="availability-card__label">
                Ngày thuê
              </Text>
              <DatePicker
                size="large"
                style={{ width: "100%" }}
                value={selectedHourlyDate}
                format="DD/MM/YYYY"
                disabledDate={(current) =>
                  Boolean(current && current < dayjs().startOf("day"))
                }
                onChange={(nextDate) => {
                  if (!nextDate) return;
                  const normalized = nextDate.startOf("day");
                  setSelectedHourlyDate(normalized);
                  setHourPickStart(null);
                  setHourlyRange(null, null);
                }}
              />
            </div>
            <div className="availability-card__field">
              <Text strong className="availability-card__label">
                Khung giờ (tối thiểu {minHours} giờ)
              </Text>
              <TimePicker.RangePicker
                size="large"
                style={{ width: "100%" }}
                format="HH:mm"
                minuteStep={30}
                value={hourlyTimes}
                placeholder={["Giờ bắt đầu", "Giờ kết thúc"]}
                onChange={(times) => {
                  if (times?.[0] && times?.[1]) {
                    const s = selectedHourlyDate
                      .hour(times[0].hour())
                      .minute(times[0].minute())
                      .second(0)
                      .millisecond(0);
                    const e = selectedHourlyDate
                      .hour(times[1].hour())
                      .minute(times[1].minute())
                      .second(0)
                      .millisecond(0);
                    setHourlyRange(s.toISOString(), e.toISOString());
                  } else {
                    setHourlyRange(null, null);
                  }
                }}
              />
            </div>
          </>
        )}

        <div className="availability-card__field availability-card__field--rooms">
          <Text strong className="availability-card__label">
            Số phòng
          </Text>
          <InputNumber
            size="large"
            min={1}
            max={maxRooms}
            value={rooms}
            aria-label="Số phòng muốn đặt"
            style={{ width: "100%" }}
            onChange={(val) => setRooms(Math.max(1, Number(val) || 1))}
          />
        </div>
      </div>

      {activeMode === "NIGHTLY" ? (
        <div className="availability-card__grid">
          {nightlyDays.map((day, index) => {
            const q = nightlyPreviewQueries[index];
            const available = q?.data ?? Math.max(0, maxRooms - 1);
            const selected = isDayInSelectedRange(day);
            const isPast = day.isBefore(dayjs().startOf("day"));
            return (
              <button
                key={day.format("YYYY-MM-DD")}
                type="button"
                disabled={isPast}
                onClick={() => handleDayTileClick(day)}
                className={`availability-card__day-tile${
                  selected ? " is-selected" : ""
                }${available === 0 ? " is-full" : ""}`}
              >
                <span className="availability-card__day-name">
                  {day.format("ddd")}
                </span>
                <span className="availability-card__day-num tabular-nums">
                  {day.format("DD/MM")}
                </span>
                <span className="availability-card__day-stock tabular-nums">
                  {q?.isLoading ? (
                    <Spin size="small" />
                  ) : available > 0 ? (
                    `Còn ${available}`
                  ) : (
                    "Hết phòng"
                  )}
                </span>
              </button>
            );
          })}
        </div>
      ) : (
        <div className="availability-card__hours">
          <Flex align="center" gap={6} style={{ marginBottom: 10 }}>
            <ClockCircleOutlined style={{ color: "#52525b" }} />
            <Text type="secondary" style={{ fontSize: 13 }}>
              Chọn nhanh mốc giờ bắt đầu và kết thúc (đệm dọn phòng {bufferMinutes} phút)
            </Text>
          </Flex>
          <div className="availability-card__hour-pills">
            {HOUR_TICKS.map((hour) => {
              const tickDate = selectedHourlyDate.hour(hour).minute(0).second(0).millisecond(0);
              const isPast = tickDate.isBefore(dayjs());
              const selected = isHourInSelectedRange(hour);
              const isAnchor = hourPickStart === hour;
              return (
                <button
                  key={hour}
                  type="button"
                  disabled={isPast}
                  onClick={() => handleHourPillClick(hour)}
                  className={`availability-card__hour-pill tabular-nums${
                    selected || isAnchor ? " is-selected" : ""
                  }`}
                >
                  {String(hour).padStart(2, "0")}:00
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* Live availability feedback */}
      <div className="availability-card__status">
        {!isRangeReady && (
          <Text type="secondary">
            {activeMode === "HOURLY"
              ? `Hãy chọn ngày và khung giờ hợp lệ (tối thiểu ${minHours} giờ) để kiểm tra phòng trống.`
              : "Hãy chọn ngày nhận phòng và trả phòng để kiểm tra số lượng còn trống."}
          </Text>
        )}

        {isRangeReady && detailQuery.isFetching && (
          <Flex align="center" gap={8}>
            <Spin size="small" />
            <Text>Đang kiểm tra số lượng phòng trống...</Text>
          </Flex>
        )}

        {isRangeReady && detailQuery.isError && (
          <Alert
            type="error"
            showIcon
            title={extractApiErrorMessage(
              detailQuery.error,
              "Không thể kiểm tra phòng trống lúc này.",
            )}
          />
        )}

        {isRangeReady && detailQuery.data && !detailQuery.isFetching && (
          <Flex align="center" justify="space-between" wrap="wrap" gap={8}>
            {detailQuery.data.availableRooms >= rooms ? (
              <Tag
                icon={<CheckCircleFilled />}
                color="success"
                style={{ fontSize: 13, padding: "4px 10px", margin: 0 }}
              >
                Số lượng còn trống: {detailQuery.data.availableRooms}
              </Tag>
            ) : (
              <Tag
                color="error"
                style={{ fontSize: 13, padding: "4px 10px", margin: 0 }}
              >
                Chỉ còn {detailQuery.data.availableRooms} phòng trống — không đủ cho {rooms} phòng
              </Tag>
            )}
            <Text type="secondary" style={{ fontSize: 12 }}>
              Đã đồng bộ sang khung đặt phòng bên phải
            </Text>
          </Flex>
        )}
      </div>
    </div>
  );
};
