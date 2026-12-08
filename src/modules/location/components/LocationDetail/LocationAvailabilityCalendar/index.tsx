import { useMemo, useState } from "react";
import { Calendar, Flex, Spin, Tag, Typography } from "antd";
import { CalendarOutlined, ClockCircleOutlined } from "@ant-design/icons";
import { useQueries } from "@tanstack/react-query";
import dayjs, { type Dayjs } from "dayjs";
import type { LocationDetail } from "../../../types";
import { getAvailableRooms } from "../../../api/location.api";
import { LOCATION_QUERY_KEYS } from "../../../constants/queryKeys";
import { useBookingStore } from "../../../store/useBookingStore";
import "./style.scss";

const { Text } = Typography;

interface LocationAvailabilityCalendarProps {
  location: LocationDetail;
}

const HOURLY_SLOTS: ReadonlyArray<{ startHour: number; endHour: number }> = [
  { startHour: 8, endHour: 10 },
  { startHour: 10, endHour: 12 },
  { startHour: 13, endHour: 15 },
  { startHour: 15, endHour: 17 },
  { startHour: 18, endHour: 20 },
  { startHour: 20, endHour: 22 },
];

export const LocationAvailabilityCalendar = ({
  location,
}: LocationAvailabilityCalendarProps) => {
  const {
    bookingType,
    startDate,
    startTime,
    endTime,
    setDates,
    setHourlyRange,
    setBookingParams,
  } = useBookingStore();

  const supportsHourly = Boolean(
    location.hourlyPrice != null && location.hourlyPrice > 0,
  );
  const activeMode =
    bookingType === "HOURLY" && supportsHourly ? "HOURLY" : "NIGHTLY";
  const minHours = location.minHours ?? 1;

  const storeKey = `${activeMode}|${startDate ?? ""}|${startTime ?? ""}`;
  const [manualSelection, setManualSelection] = useState<{
    storeKey: string;
    date: Dayjs;
  } | null>(null);

  const selectedDate = useMemo(() => {
    if (manualSelection && manualSelection.storeKey === storeKey) {
      return manualSelection.date;
    }
    if (activeMode === "HOURLY" && startTime) {
      return dayjs(startTime).startOf("day");
    }
    if (activeMode === "NIGHTLY" && startDate) {
      return dayjs(startDate).startOf("day");
    }
    return dayjs().startOf("day");
  }, [activeMode, manualSelection, startDate, startTime, storeKey]);

  const nightlyDays = useMemo(
    () => Array.from({ length: 7 }, (_, idx) => selectedDate.add(idx, "day")),
    [selectedDate],
  );

  const hourlySlots = useMemo(() => {
    const step = Math.max(2, minHours);
    if (step === 2) return HOURLY_SLOTS;
    const slots: Array<{ startHour: number; endHour: number }> = [];
    for (let h = 8; h + step <= 22; h += step) {
      slots.push({ startHour: h, endHour: h + step });
    }
    return slots.length > 0 ? slots : [{ startHour: 8, endHour: 8 + minHours }];
  }, [minHours]);

  const nightlyQueries = useQueries({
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

  const hourlyQueries = useQueries({
    queries:
      activeMode === "HOURLY"
        ? hourlySlots.map((slot) => {
            const slotStart = selectedDate
              .hour(slot.startHour)
              .minute(0)
              .second(0)
              .millisecond(0);
            const isPastSlot =
              selectedDate.isSame(dayjs(), "day") &&
              slotStart.isBefore(dayjs());
            const s = slotStart.toISOString();
            const e = selectedDate
              .hour(slot.endHour)
              .minute(0)
              .second(0)
              .millisecond(0)
              .toISOString();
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

  const handleSelectDate = (date: Dayjs) => {
    const normalized = date.startOf("day");
    if (normalized.isBefore(dayjs().startOf("day"))) return;
    setManualSelection({ storeKey, date: normalized });
    if (activeMode === "NIGHTLY") {
      setDates(
        normalized.toISOString(),
        normalized.add(1, "day").toISOString(),
      );
    }
  };

  const handleSelectNightlySlot = (day: Dayjs, available: number) => {
    handleSelectDate(day);
    if (available > 0) {
      setBookingParams({
        availableRooms: available,
        isSearched: true,
        rooms: 1,
      });
    }
  };

  return (
    <div className="contentSection availabilitySection">
      <Flex justify="space-between" align="center" wrap="wrap" gap={8}>
        <h2 style={{ margin: 0 }}>
          <CalendarOutlined style={{ marginRight: 8 }} />
          Lịch phòng trống (
          {activeMode === "HOURLY" ? "Theo giờ" : "Theo đêm"})
        </h2>
        <Text type="secondary">
          Chọn ngày hoặc khung giờ để điền nhanh vào bảng đặt phòng
        </Text>
      </Flex>

      <div className="availabilityGrid">
        <div className="availabilityCalendarBox">
          <Calendar
            fullscreen={false}
            value={selectedDate}
            onSelect={handleSelectDate}
            disabledDate={(current) =>
              Boolean(current && current < dayjs().startOf("day"))
            }
          />
        </div>

        <div className="availabilitySlotsBox">
          {activeMode === "NIGHTLY" ? (
            <>
              <Text strong className="slotsHeading">
                Tình trạng 7 ngày từ {selectedDate.format("DD/MM/YYYY")}
              </Text>
              <div className="slotsList">
                {nightlyDays.map((day, index) => {
                  const q = nightlyQueries[index];
                  const available = q?.data ?? 0;
                  const isLoading = q?.isLoading;
                  const isActive =
                    startDate &&
                    dayjs(startDate).isSame(day, "day");
                  const isAvailable = available > 0;

                  return (
                    <button
                      key={day.format("YYYY-MM-DD")}
                      type="button"
                      className={`slotCard ${isActive ? "slotCard--active" : ""} ${!isLoading && !isAvailable ? "slotCard--full" : ""}`}
                      disabled={isLoading || !isAvailable}
                      onClick={() => handleSelectNightlySlot(day, available)}
                    >
                      <span className="slotLabel">
                        {day.format("DD/MM")} ({day.format("dd")})
                      </span>
                      {isLoading ? (
                        <Spin size="small" />
                      ) : (
                        <Tag
                          color={isAvailable ? "green" : "red"}
                          bordered={false}
                        >
                          {isAvailable ? `Còn ${available} phòng` : "Hết phòng"}
                        </Tag>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          ) : (
            <>
              <Text strong className="slotsHeading">
                <ClockCircleOutlined style={{ marginRight: 6 }} />
                Khung giờ trống ngày {selectedDate.format("DD/MM/YYYY")}
              </Text>
              <div className="slotsList">
                {hourlySlots.map((slot, index) => {
                  const q = hourlyQueries[index];
                  const available = q?.data ?? 0;
                  const isLoading = q?.isLoading;
                  const slotStart = selectedDate
                    .hour(slot.startHour)
                    .minute(0)
                    .second(0)
                    .millisecond(0);
                  const slotEnd = selectedDate
                    .hour(slot.endHour)
                    .minute(0)
                    .second(0)
                    .millisecond(0);
                  const isPastSlot =
                    selectedDate.isSame(dayjs(), "day") &&
                    slotStart.isBefore(dayjs());
                  const isActive =
                    Boolean(startTime && endTime) &&
                    dayjs(startTime).isSame(slotStart) &&
                    dayjs(endTime).isSame(slotEnd);
                  const isAvailable = !isPastSlot && available > 0;

                  return (
                    <button
                      key={`${slot.startHour}-${slot.endHour}`}
                      type="button"
                      className={`slotCard ${isActive ? "slotCard--active" : ""} ${!isLoading && !isAvailable ? "slotCard--full" : ""}`}
                      disabled={isLoading || !isAvailable}
                      onClick={() => {
                        setHourlyRange(
                          slotStart.toISOString(),
                          slotEnd.toISOString(),
                        );
                        setBookingParams({
                          availableRooms: available,
                          isSearched: true,
                          rooms: 1,
                        });
                      }}
                    >
                      <span className="slotLabel">
                        {String(slot.startHour).padStart(2, "0")}:00 -{" "}
                        {String(slot.endHour).padStart(2, "0")}:00
                      </span>
                      {isPastSlot ? (
                        <Tag bordered={false}>Đã qua</Tag>
                      ) : isLoading ? (
                        <Spin size="small" />
                      ) : (
                        <Tag
                          color={isAvailable ? "green" : "red"}
                          bordered={false}
                        >
                          {isAvailable ? `Còn ${available} phòng` : "Hết phòng"}
                        </Tag>
                      )}
                    </button>
                  );
                })}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
};
