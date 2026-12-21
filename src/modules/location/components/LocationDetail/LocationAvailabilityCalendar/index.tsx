import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Calendar,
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

const DEFAULT_VISIBLE_DAYS = 14;
const MAX_VISIBLE_DAYS = 60;

// Individual 1-hour slots from 07:00 to 23:00
const ONE_HOUR_SLOTS: ReadonlyArray<{ startHour: number; endHour: number }> =
  Array.from({ length: 16 }, (_, idx) => ({
    startHour: 7 + idx,
    endHour: 8 + idx,
  }));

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
  const [visibleDayCount, setVisibleDayCount] = useState(DEFAULT_VISIBLE_DAYS);
  const [nightlyPickStart, setNightlyPickStart] = useState<string | null>(null);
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
    () =>
      Array.from({ length: visibleDayCount }, (_, idx) =>
        stripAnchor.add(idx, "day"),
      ),
    [stripAnchor, visibleDayCount],
  );

  const durationHours = useMemo(() => {
    if (!startTime || !endTime) return 0;
    const diff = dayjs(endTime).diff(dayjs(startTime), "minute");
    return diff > 0 ? Number((diff / 60).toFixed(2)) : 0;
  }, [startTime, endTime]);

  const hasValidNightly =
    activeMode === "NIGHTLY" &&
    Boolean(
      startDate &&
        endDate &&
        dayjs(endDate).isAfter(dayjs(startDate), "day"),
    );

  const hasValidHourly =
    activeMode === "HOURLY" &&
    Boolean(
      startTime &&
        endTime &&
        durationHours >= minHours &&
        !dayjs(startTime).isBefore(dayjs()),
    );

  const isRangeReady = hasValidNightly || hasValidHourly;

  // Per-day preview counts for NIGHTLY mode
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

  // Per-hour preview counts for HOURLY mode (step = 1 hour)
  const hourlyPreviewQueries = useQueries({
    queries:
      activeMode === "HOURLY"
        ? ONE_HOUR_SLOTS.map((slot) => {
            const slotStart = selectedHourlyDate
              .hour(slot.startHour)
              .minute(0)
              .second(0)
              .millisecond(0);
            const slotEnd = selectedHourlyDate
              .hour(slot.endHour)
              .minute(0)
              .second(0)
              .millisecond(0);
            const isPastSlot = slotStart.isBefore(dayjs());
            const s = slotStart.toISOString();
            const e = slotEnd.toISOString();
            return {
              queryKey: LOCATION_QUERY_KEYS.availableRooms(
                location.id,
                "HOURLY",
                s,
                e,
              ),
              queryFn: () =>
                getAvailableRooms({
                  locationId: location.id,
                  bookingType: "HOURLY",
                  startTime: s,
                  endTime: e,
                }),
              enabled: !isPastSlot,
              staleTime: 60_000,
            };
          })
        : [],
  });

  // Authoritative availability + pricing query (deduped with LocationBookingSummary)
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

  const handleSelectNightlyDay = (day: Dayjs) => {
    const normalized = day.startOf("day");
    if (normalized.isBefore(dayjs().startOf("day"))) return;
    const picked = normalized.format("YYYY-MM-DD");

    if (nightlyPickStart === null) {
      setNightlyPickStart(picked);
      setDates(picked, normalized.add(1, "day").format("YYYY-MM-DD"));
      return;
    }

    if (picked === nightlyPickStart) {
      setDates(picked, normalized.add(1, "day").format("YYYY-MM-DD"));
    } else if (dayjs(picked).isAfter(dayjs(nightlyPickStart), "day")) {
      setDates(nightlyPickStart, picked);
    } else {
      setDates(picked, nightlyPickStart);
    }
    setNightlyPickStart(null);
  };

  const handleSelectHourSlot = (slotStartHour: number, slotEndHour: number) => {
    const slotStart = selectedHourlyDate
      .hour(slotStartHour)
      .minute(0)
      .second(0)
      .millisecond(0);
    if (slotStart.isBefore(dayjs())) return;

    if (hourPickStart === null) {
      setHourPickStart(slotStartHour);
      const endH = Math.min(23, slotStartHour + Math.max(1, minHours));
      setHourlyRange(
        slotStart.toISOString(),
        selectedHourlyDate
          .hour(endH)
          .minute(0)
          .second(0)
          .millisecond(0)
          .toISOString(),
      );
      return;
    }

    const rangeStart = Math.min(hourPickStart, slotStartHour);
    let rangeEnd = Math.max(hourPickStart + 1, slotEndHour);
    if (rangeEnd - rangeStart < minHours) {
      rangeEnd = Math.min(23, rangeStart + minHours);
    }
    setHourlyRange(
      selectedHourlyDate
        .hour(rangeStart)
        .minute(0)
        .second(0)
        .millisecond(0)
        .toISOString(),
      selectedHourlyDate
        .hour(rangeEnd)
        .minute(0)
        .second(0)
        .millisecond(0)
        .toISOString(),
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

  const isHourSlotInRange = (slotStartHour: number, slotEndHour: number) => {
    if (!startTime || !endTime) return false;
    const slotStart = selectedHourlyDate
      .hour(slotStartHour)
      .minute(0)
      .second(0)
      .millisecond(0);
    const slotEnd = selectedHourlyDate
      .hour(slotEndHour)
      .minute(0)
      .second(0)
      .millisecond(0);
    return (
      slotStart.valueOf() >= dayjs(startTime).valueOf() &&
      slotEnd.valueOf() <= dayjs(endTime).valueOf()
    );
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
            Chọn nhiều ngày hoặc khung giờ liên tiếp — tự động đồng bộ sang khung đặt phòng.
          </Text>
        </div>

        {supportsHourly && (
          <Segmented
            value={activeMode}
            onChange={(val) => {
              setNightlyPickStart(null);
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

      {/* Top quick-input controls */}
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
                setNightlyPickStart(null);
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
                  setHourPickStart(null);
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

      {/* Inline selection hint */}
      {activeMode === "NIGHTLY" && nightlyPickStart && (
        <Tag color="processing" style={{ alignSelf: "flex-start", margin: 0 }}>
          Đang chọn từ {dayjs(nightlyPickStart).format("DD/MM")} — nhấn thêm 1 ngày để chọn ngày trả phòng
        </Tag>
      )}
      {activeMode === "HOURLY" && hourPickStart !== null && (
        <Tag color="processing" style={{ alignSelf: "flex-start", margin: 0 }}>
          Đang chọn từ {String(hourPickStart).padStart(2, "0")}:00 — nhấn thêm 1 khung giờ để chọn giờ kết thúc
        </Tag>
      )}

      {/* 2-Column Scrollable Calendar & Slots Layout */}
      <div className="availability-card__two-col">
        <div className="availability-card__calendar-box">
          <Calendar
            fullscreen={false}
            value={activeMode === "HOURLY" ? selectedHourlyDate : stripAnchor}
            disabledDate={(current) =>
              Boolean(current && current < dayjs().startOf("day"))
            }
            fullCellRender={
              activeMode === "NIGHTLY"
                ? (current, info) => {
                    if (info.type !== "date") return info.originNode;
                    const selected = isDayInSelectedRange(current);
                    const isStart =
                      Boolean(startDate) &&
                      current.isSame(dayjs(startDate), "day");
                    const isEnd =
                      Boolean(endDate) &&
                      current.isSame(dayjs(endDate), "day");
                    const isDisabled = current.isBefore(dayjs().startOf("day"));
                    return (
                      <div
                        className={`ant-picker-cell-inner ant-picker-calendar-date${
                          selected ? " availability-card__cal-in-range" : ""
                        }${isStart || isEnd ? " availability-card__cal-edge" : ""}${
                          isDisabled ? " is-disabled" : ""
                        }`}
                      >
                        <div className="ant-picker-calendar-date-value">
                          {current.date()}
                        </div>
                      </div>
                    );
                  }
                : undefined
            }
            onSelect={(date, info) => {
              if (info.source !== "date") return;
              const normalized = date.startOf("day");
              if (normalized.isBefore(dayjs().startOf("day"))) return;
              if (activeMode === "HOURLY") {
                setSelectedHourlyDate(normalized);
                setHourPickStart(null);
                setHourlyRange(null, null);
              } else {
                const stripEnd = stripAnchor.add(visibleDayCount - 1, "day");
                const isInsideStrip =
                  !normalized.isBefore(stripAnchor, "day") &&
                  !normalized.isAfter(stripEnd, "day");
                if (!isInsideStrip) {
                  setStripAnchor(normalized);
                }
                handleSelectNightlyDay(normalized);
              }
            }}
          />
        </div>

        <div className="availability-card__slots-box">
          <Text strong className="availability-card__slots-heading">
            {activeMode === "HOURLY" ? (
              <>
                <ClockCircleOutlined style={{ marginRight: 6 }} />
                Khung từng giờ ngày {selectedHourlyDate.format("DD/MM/YYYY")}
                <span className="availability-card__slots-sub">
                  Đệm dọn phòng {bufferMinutes} phút
                </span>
              </>
            ) : (
              <>
                Tình trạng {visibleDayCount} ngày từ{" "}
                {stripAnchor.format("DD/MM/YYYY")}
              </>
            )}
          </Text>

          <div className="availability-card__slots-list">
            {activeMode === "NIGHTLY"
              ? nightlyDays.map((day, index) => {
                  const q = nightlyPreviewQueries[index];
                  const available = q?.data ?? 0;
                  const isLoading = q?.isLoading;
                  const isSelected = isDayInSelectedRange(day);
                  const isAvailable = available > 0;
                  return (
                    <button
                      key={day.format("YYYY-MM-DD")}
                      type="button"
                      className={`availability-card__slot-row${
                        isSelected ? " is-selected" : ""
                      }${!isLoading && !isAvailable ? " is-full" : ""}`}
                      disabled={isLoading || !isAvailable}
                      onClick={() => handleSelectNightlyDay(day)}
                    >
                      <span className="availability-card__slot-label tabular-nums">
                        {day.format("DD/MM")} ({day.format("ddd")})
                      </span>
                      {isLoading ? (
                        <Spin size="small" />
                      ) : (
                        <Tag
                          color={isAvailable ? "success" : "error"}
                          bordered={false}
                          style={{ margin: 0 }}
                        >
                          {isAvailable ? `Còn ${available} phòng` : "Hết phòng"}
                        </Tag>
                      )}
                    </button>
                  );
                })
              : ONE_HOUR_SLOTS.map((slot, index) => {
                  const q = hourlyPreviewQueries[index];
                  const available = q?.data ?? 0;
                  const isLoading = q?.isLoading;
                  const slotStart = selectedHourlyDate
                    .hour(slot.startHour)
                    .minute(0)
                    .second(0)
                    .millisecond(0);
                  const isPastSlot = slotStart.isBefore(dayjs());
                  const isSelected = isHourSlotInRange(
                    slot.startHour,
                    slot.endHour,
                  );
                  const isAnchor = hourPickStart === slot.startHour;
                  const isAvailable = !isPastSlot && available > 0;

                  return (
                    <button
                      key={`${slot.startHour}-${slot.endHour}`}
                      type="button"
                      className={`availability-card__slot-row${
                        isSelected || isAnchor ? " is-selected" : ""
                      }${!isPastSlot && !isLoading && !isAvailable ? " is-full" : ""}`}
                      disabled={isPastSlot || isLoading || !isAvailable}
                      onClick={() =>
                        handleSelectHourSlot(slot.startHour, slot.endHour)
                      }
                    >
                      <span className="availability-card__slot-label tabular-nums">
                        {String(slot.startHour).padStart(2, "0")}:00 -{" "}
                        {String(slot.endHour).padStart(2, "0")}:00
                      </span>
                      {isPastSlot ? (
                        <Tag bordered={false} style={{ margin: 0 }}>
                          Đã qua
                        </Tag>
                      ) : isLoading ? (
                        <Spin size="small" />
                      ) : (
                        <Tag
                          color={isAvailable ? "success" : "error"}
                          bordered={false}
                          style={{ margin: 0 }}
                        >
                          {isAvailable ? `Còn ${available} phòng` : "Hết phòng"}
                        </Tag>
                      )}
                    </button>
                  );
                })}

            {activeMode === "NIGHTLY" && visibleDayCount < MAX_VISIBLE_DAYS && (
              <Button
                block
                size="small"
                onClick={() =>
                  setVisibleDayCount((prev) =>
                    Math.min(MAX_VISIBLE_DAYS, prev + 14),
                  )
                }
                style={{ marginTop: 4 }}
              >
                Xem thêm 14 ngày
              </Button>
            )}
          </div>
        </div>
      </div>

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
                Chỉ còn {detailQuery.data.availableRooms} phòng trống — không đủ cho{" "}
                {rooms} phòng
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
