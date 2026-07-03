import { CheckCircleFilled } from "@ant-design/icons";
import {
  Button,
  Card,
  DatePicker,
  Flex,
  InputNumber,
  Row,
  Col,
  Space,
  Tooltip,
  Typography,
} from "antd";
import type { Dayjs } from "dayjs";
import dayjs from "dayjs";
import { useEffect, useMemo, useState } from "react";
import type { LocationDetail } from "../../types";
import { getAvailableRooms } from "../../api/location.api";
import "./styles.scss";
import { ROUTER_PATH } from "@/app/router/routes";
import { useProtectedNavigation } from "@shared/hooks/useProtectedNavigation";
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
  const navigateToProtectedRoute = useProtectedNavigation();

  const {
    locationId,
    startDate,
    endDate,
    rooms,
    availableRooms,
    isSearched,
    setDates: setStoreDates,
    setRooms,
    setAvailableRooms,
    setIsSearched,
    setBookingParams,
    setLocationId,
  } = useBookingStore();

  useEffect(() => {
    if (locationId !== location.id) {
      setLocationId(location.id);
      setStoreDates(null, null);
    }
  }, [location.id, locationId, setLocationId, setStoreDates]);

  const dates: BookingDateRange = useMemo(() => {
    return startDate && endDate ? [dayjs(startDate), dayjs(endDate)] : null;
  }, [startDate, endDate]);

  const [loading, setLoading] = useState(false);

  const pricing = useMemo(() => {
    const [start, end] = dates ?? [];
    const nights = start && end ? Math.max(end.diff(start, "day"), 1) : 0;
    const subtotal = location.price * nights * rooms;
    const tax = Math.round(subtotal * 0.1);

    return {
      nights,
      subtotal,
      tax,
      total: subtotal + tax,
    };
  }, [dates, location.price, rooms]);

  const canBook = Boolean(
    !isOwner && dates?.[0] && dates?.[1] && isSearched && availableRooms > 0,
  );
  const priceUnit = location.priceUnit.split("/").at(1);
  const moneyUnit = location.priceUnit.split("/").at(0) || "VND";
  const formatMoney = (value: number) =>
    `${value.toLocaleString()} ${moneyUnit}`;

  const handleCheckAvailability = async () => {
    if (!dates?.[0] || !dates?.[1]) return;

    setLoading(true);
    try {
      const params = {
        locationId: location.id,
        startDate: dates[0].format("YYYY-MM-DD"),
        endDate: dates[1].format("YYYY-MM-DD"),
      };

      const roomsResult = await getAvailableRooms(params);
      setAvailableRooms(roomsResult);
      setIsSearched(true);
      if (roomsResult > 0) {
        setRooms(1);
      }
    } catch (error) {
      console.error("Lỗi kiểm tra số lượng trống:", error);
    } finally {
      setLoading(false);
    }
  };

  const handleCreateBooking = () => {
    if (!canBook) return;

    setBookingParams({
      locationId: location.id,
      startDate: dates?.[0]?.format("YYYY-MM-DD") || null,
      endDate: dates?.[1]?.format("YYYY-MM-DD") || null,
      totalAmount: pricing.total,
      rooms,
      currency: location.priceUnit || "VND",
    });

    navigateToProtectedRoute(
      `/${ROUTER_PATH.LOCATION_BOOKING.replace(":id", String(location.id))}`,
    );
  };

  return (
    <Card className="widget">
      <Flex vertical className="widgetBody">
        <div className="widgetPrice">
          <Text className="main" strong>
            {location.price.toLocaleString()}
          </Text>
          <Text className="per" type="secondary">
            <span> </span>
            {location.priceUnit}
          </Text>
        </div>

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
        </div>

        <Button
          className="checkAvailabilityBtn"
          type="primary"
          block
          loading={loading}
          onClick={handleCheckAvailability}
          disabled={!dates?.[0] || !dates?.[1]}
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

            {availableRooms > 0 && (
              <>
                <Row gutter={16}>
                  <Col span={24}>
                    <div className="widgetField">
                      <label htmlFor="location-booking-rooms">
                        Số lượng muốn đặt:
                      </label>
                      <InputNumber
                        id="location-booking-rooms"
                        min={1}
                        max={availableRooms}
                        precision={0}
                        value={rooms}
                        onChange={(value) => setRooms(Number(value) || 1)}
                      />
                    </div>
                  </Col>
                </Row>

                <div className="widgetSummary">
                  <div className="row">
                    <span>Giá</span>
                    <strong>{formatMoney(pricing.subtotal)}</strong>
                  </div>

                  <div className="row">
                    <span>Thuế (10%)</span>
                    <strong>{formatMoney(pricing.tax)}</strong>
                  </div>

                  <div className="total">
                    <span>Tổng cộng</span>
                    <strong>{formatMoney(pricing.total)}</strong>
                  </div>
                </div>
              </>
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
            Miễn phí hủy phòng trước <strong>48 giờ</strong> nhận phòng - hoàn
            tiền 100%.
          </p>
        </Space>
      </Flex>
    </Card>
  );
};
