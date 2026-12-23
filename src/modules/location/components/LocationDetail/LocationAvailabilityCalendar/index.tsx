import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Calendar,
  DatePicker,
  Flex,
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
  LeftOutlined,
  RightOutlined,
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
import { getRentalModes } from "../../../utils/rentalModes";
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

// The list starts today unless the date falls outside the default window
const getStripAnchor = (date: string | null): Dayjs => {
  const today = dayjs().startOf("day");
  if (!date) return today;
  const day = dayjs(date).startOf("day");
  return day.isBefore(today.add(DEFAULT_VISIBLE_DAYS, "day")) ? today : day;
};

export const LocationAvailabilityCalendar = ({
  location,
}: LocationAvailabilityCalendarProps) => {
  const {
    locationId,
    bookingType,
    startDate,
    endDate,
    startTime,
    endTime,
    rooms,
    setBookingType,
    setDates,
    setHourlyRange,
    setBookingParams,
  } = useBookingStore();

  const rentalModes = getRentalModes(location);
  const activeMode = rentalModes.resolve(bookingType);
  const minHours = location.minHours ?? 1;
  const bufferMinutes = location.bufferMinutes ?? 0;

  const [selectedHourlyDate, setSelectedHourlyDate] = useState<Dayjs>(() =>
    startTime ? dayjs(startTime).startOf("day") : dayjs().startOf("day"),
  );
  // Saved dates of another location are cleared by LocationBookingSummary after mount
  const [stripAnchor, setStripAnchor] = useState<Dayjs>(() =>
    getStripAnchor(
      locationId === null || locationId === location.id ? startDate : null,
    ),
  );
  const [panelMonth, setPanelMonth] = useState<Dayjs>(() =>
    (activeMode === "HOURLY" ? selectedHourlyDate : stripAnchor).startOf("month"),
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

  // The API refuses windows below minHours, so preview windows of that length,
  // one starting at each hour. An hour is free if any window over it is.
  const windowHours = Math.max(1, Math.ceil(minHours));
  const hourlyPreviewQueries = useQueries({
    queries:
      activeMode === "HOURLY"
        ? ONE_HOUR_SLOTS.filter(
            (slot) => slot.startHour + windowHours <= 23,
          ).map((slot) => {
            const slotStart = selectedHourlyDate
              .hour(slot.startHour)
              .minute(0)
              .second(0)
              .millisecond(0);
            const slotEnd = slotStart.add(windowHours, "hour");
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

  /** Rooms free in the shortest window from this hour; 0 once it has begun. */
  const roomsFrom = (startHour: number) =>
    selectedHourlyDate.hour(startHour).startOf("hour").isBefore(dayjs())
      ? 0
      : (hourlyPreviewQueries[startHour - ONE_HOUR_SLOTS[0].startHour]?.data ??
        0);

  /** Start of the free shortest window over this hour, the latest one first. */
  const freeWindowStart = (hour: number) => {
    for (let start = hour; start > hour - windowHours; start -= 1) {
      if (roomsFrom(start) > 0) return start;
    }
    return hour;
  };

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

  const fullNights = new Set(
    nightlyDays
      .filter((_, index) => nightlyPreviewQueries[index]?.data === 0)
      .map((day) => day.format("YYYY-MM-DD")),
  );

  const isFullNight = (day: Dayjs) => fullNights.has(day.format("YYYY-MM-DD"));

  // While picking the second day only the nights in between matter,
  // so a sold-out day is still a valid check-out
  const isBlockedNight = (day: Dayjs) => {
    if (!nightlyPickStart) return isFullNight(day);
    const [from, to] = [nightlyPickStart, day.format("YYYY-MM-DD")].sort();
    return [...fullNights].some((night) => night >= from && night < to);
  };

  const showDay = (day: Dayjs) => {
    setPanelMonth(day.startOf("month"));
    if (
      day.isBefore(stripAnchor, "day") ||
      day.isAfter(stripAnchor.add(visibleDayCount - 1, "day"), "day")
    ) {
      setStripAnchor(getStripAnchor(day.format("YYYY-MM-DD")));
    }
  };

  const handleSelectNightlyDay = (day: Dayjs) => {
    const normalized = day.startOf("day");
    if (normalized.isBefore(dayjs().startOf("day"))) return;
    if (isBlockedNight(normalized)) return;
    showDay(normalized);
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
      const startH = freeWindowStart(slotStartHour);
      const endH = Math.min(23, startH + windowHours);
      setHourlyRange(
        selectedHourlyDate.hour(startH).startOf("hour").toISOString(),
        selectedHourlyDate
          .hour(endH)
          .minute(0)
          .second(0)
          .millisecond(0)
          .toISOString(),
      );
      return;
    }

    let rangeStart = Math.min(hourPickStart, slotStartHour);
    let rangeEnd = Math.max(hourPickStart + 1, slotEndHour);
    if (rangeEnd - rangeStart < minHours) {
      rangeStart = freeWindowStart(rangeStart);
      rangeEnd = Math.min(23, rangeStart + windowHours);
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

  const selectionHint =
    activeMode === "HOURLY"
      ? hourPickStart !== null
        ? `Đang chọn từ ${String(hourPickStart).padStart(2, "0")}:00 — nhấn thêm 1 khung giờ để chọn giờ kết thúc`
        : "Chọn ngày, sau đó chọn khung giờ bắt đầu."
      : nightlyPickStart
        ? `Nhận phòng ${dayjs(nightlyPickStart).format("DD/MM")}. Chọn ngày trả phòng (mặc định 1 đêm).`
        : hasValidNightly
          ? `Nhận phòng ${dayjs(startDate).format("DD/MM")}, trả phòng ${dayjs(endDate).format("DD/MM")} (${dayjs(endDate).diff(dayjs(startDate), "day")} đêm). Nhấn một ngày để chọn lại.`
          : "Chọn ngày nhận phòng.";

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

        {rentalModes.hourly && rentalModes.nightly && (
          <Segmented
            value={activeMode}
            onChange={(val) => {
              setNightlyPickStart(null);
              setHourPickStart(null);
              setPanelMonth(
                (val === "HOURLY"
                  ? selectedHourlyDate
                  : startDate
                    ? dayjs(startDate)
                    : stripAnchor
                ).startOf("month"),
              );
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
                  showDay(values[0].startOf("day"));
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
                  setPanelMonth(normalized.startOf("month"));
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
      </div>

      <div className="availability-card__hint" aria-live="polite">
        {selectionHint}
      </div>

      {/* 2-Column Scrollable Calendar & Slots Layout */}
      <div className="availability-card__two-col">
        <div className="availability-card__calendar-box">
          <Calendar
            fullscreen={false}
            value={panelMonth}
            headerRender={() => (
              <Flex
                align="center"
                justify="space-between"
                className="availability-card__cal-header"
              >
                <Button
                  type="text"
                  icon={<LeftOutlined />}
                  aria-label="Tháng trước"
                  disabled={!panelMonth.isAfter(dayjs(), "month")}
                  onClick={() => setPanelMonth(panelMonth.subtract(1, "month"))}
                />
                <Text strong aria-live="polite" className="tabular-nums">
                  Tháng {panelMonth.month() + 1}, {panelMonth.year()}
                </Text>
                <Button
                  type="text"
                  icon={<RightOutlined />}
                  aria-label="Tháng sau"
                  onClick={() => setPanelMonth(panelMonth.add(1, "month"))}
                />
              </Flex>
            )}
            disabledDate={(current) =>
              current.isBefore(dayjs().startOf("day")) ||
              (activeMode === "NIGHTLY" && isBlockedNight(current))
            }
            fullCellRender={(current, info) => {
              if (info.type !== "date") return info.originNode;
              const nightly = activeMode === "NIGHTLY";
              const isStart = nightly
                ? Boolean(startDate) && current.isSame(dayjs(startDate), "day")
                : current.isSame(selectedHourlyDate, "day");
              const isEnd =
                nightly &&
                Boolean(endDate) &&
                current.isSame(dayjs(endDate), "day");
              const isFull = nightly && isFullNight(current);
              const className = [
                "ant-picker-cell-inner ant-picker-calendar-date",
                "availability-card__cal-cell",
                nightly && isDayInSelectedRange(current) && "is-in-range",
                isStart && "is-start",
                isEnd && !isStart && "is-end",
                isFull && "is-full",
              ]
                .filter(Boolean)
                .join(" ");
              return (
                <div className={className} title={isFull ? "Hết phòng" : undefined}>
                  <div className="ant-picker-calendar-date-value">
                    {current.date()}
                  </div>
                </div>
              );
            }}
            onSelect={(date, info) => {
              if (info.source !== "date") return;
              const normalized = date.startOf("day");
              if (normalized.isBefore(dayjs().startOf("day"))) return;
              if (activeMode === "HOURLY") {
                setSelectedHourlyDate(normalized);
                setPanelMonth(normalized.startOf("month"));
                setHourPickStart(null);
                setHourlyRange(null, null);
              } else {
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
                  const isLoading = q?.isFetching && q.data === undefined;
                  const isError = !isLoading && q?.isError;
                  const isSelected = isDayInSelectedRange(day);
                  const isAvailable = available > 0;
                  const isCheckIn =
                    Boolean(startDate) && day.isSame(dayjs(startDate), "day");
                  const isCheckOut =
                    !isCheckIn &&
                    Boolean(endDate) &&
                    day.isSame(dayjs(endDate), "day");
                  return (
                    <button
                      key={day.format("YYYY-MM-DD")}
                      type="button"
                      className={`availability-card__slot-row${
                        isSelected ? " is-selected" : ""
                      }${isCheckOut ? " is-checkout" : ""}`}
                      disabled={isLoading || (!isError && isBlockedNight(day))}
                      onClick={() =>
                        isError ? void q.refetch() : handleSelectNightlyDay(day)
                      }
                    >
                      <span className="availability-card__slot-label tabular-nums">
                        {day.format("DD/MM")} ({day.format("ddd")})
                        {(isCheckIn || isCheckOut) && (
                          <span className="availability-card__slot-role">
                            {isCheckIn ? "Nhận phòng" : "Trả phòng"}
                          </span>
                        )}
                      </span>
                      {isLoading ? (
                        <Spin size="small" />
                      ) : isError ? (
                        <Tag color="warning" bordered={false} style={{ margin: 0 }}>
                          Không tải được · Thử lại
                        </Tag>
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
                  const windows = hourlyPreviewQueries.slice(
                    Math.max(0, index - windowHours + 1),
                    index + 1,
                  );
                  const available = roomsFrom(freeWindowStart(slot.startHour));
                  const isLoading =
                    available === 0 &&
                    windows.some((q) => q.isFetching && q.data === undefined);
                  const slotStart = selectedHourlyDate
                    .hour(slot.startHour)
                    .minute(0)
                    .second(0)
                    .millisecond(0);
                  const isPastSlot = slotStart.isBefore(dayjs());
                  const failed = windows.filter((q) => q.isError);
                  const isError =
                    !isPastSlot &&
                    !isLoading &&
                    available === 0 &&
                    failed.length > 0;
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
                      }`}
                      disabled={
                        isPastSlot || isLoading || (!isError && !isAvailable)
                      }
                      onClick={() =>
                        isError
                          ? failed.forEach((q) => void q.refetch())
                          : handleSelectHourSlot(slot.startHour, slot.endHour)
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
                      ) : isError ? (
                        <Tag color="warning" bordered={false} style={{ margin: 0 }}>
                          Không tải được · Thử lại
                        </Tag>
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
        {!isRangeReady ? (
          <Text type="secondary">
            {activeMode === "HOURLY"
              ? `Hãy chọn ngày và khung giờ hợp lệ (tối thiểu ${minHours} giờ) để kiểm tra phòng trống.`
              : "Hãy chọn ngày nhận phòng và trả phòng để kiểm tra số lượng còn trống."}
          </Text>
        ) : detailQuery.isFetching ? (
          <Flex align="center" gap={8}>
            <Spin size="small" />
            <Text>Đang kiểm tra số lượng phòng trống...</Text>
          </Flex>
        ) : detailQuery.isError ? (
          <Alert
            type="error"
            showIcon
            title={extractApiErrorMessage(
              detailQuery.error,
              "Không thể kiểm tra phòng trống lúc này.",
            )}
          />
        ) : detailQuery.data ? (
          <Flex align="center" justify="space-between" wrap="wrap" gap={8} style={{ width: "100%" }}>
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
        ) : null}
      </div>
    </div>
  );
};
