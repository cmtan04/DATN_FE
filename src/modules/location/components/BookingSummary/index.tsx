import { CheckCircleFilled, EnvironmentOutlined } from "@ant-design/icons";
import { Rate } from "antd";
import type { Booking, LocationDetail } from "@/shared/types/location.ts";
import { useMemo } from "react";
import dayjs from "dayjs";
import "./style.scss";

export interface BookingSummaryData {
  startDate: string | Date;
  endDate: string | Date;
  roomNumber: number;
  totalAmount?: number;
  deposit?: number;
  currency: string;
  bookingCode?: string | null;
}

interface BookingSummaryProps {
  location: LocationDetail;
  booking: BookingSummaryData;
}

export const BookingSummary = ({ location, booking }: BookingSummaryProps) => {
  const pricing = useMemo(() => {
    const [startDate, endDate] = [booking?.startDate, booking?.endDate];
    const nights =
      startDate && endDate
        ? Math.max(dayjs(endDate).diff(dayjs(startDate), "day"), 1)
        : 0;
    const subtotal = location.price * nights * booking.roomNumber;

    return {
      nights,
      subtotal,
      total: subtotal,
      deposit: subtotal * 0.15,
    };
  }, [booking, location.price]);

  const formatMoney = (value: number) => {
    // If currency is USD, prefix with $, if VND, suffix with VNĐ, etc.
    if (booking.currency === "USD") return `$${value.toLocaleString()}`;
    return `${value.toLocaleString()} ${booking.currency}`;
  };

  return (
    <div className="summary">
      <div className="summaryImg">
        <img
          src={
            location.media?.[0]?.url ||
            "https://via.placeholder.com/400x200?text=No+Image"
          }
          alt={location.name}
        />
      </div>
      <div className="summaryBody">
        <div className="summaryHotel">
          <h3>{location.name}</h3>
          <p className="sMeta">
            <EnvironmentOutlined />{" "}
            {location.address?.fullAddress || "Chưa cập nhật địa chỉ"}
          </p>
        </div>

        <div className="priceBreakdown">
          <div className="pTotal">
            <span>Tổng cộng</span>
            <strong>{formatMoney(pricing.total)}</strong>
          </div>

          <div className="pTotal">
            <span>Cọc trước</span>
            <strong>{formatMoney(pricing.deposit)}</strong>
          </div>
        </div>

        <div className="cancelTag">
          <CheckCircleFilled className="icon" />
          <p>
            Cọc trước <strong>15%</strong> - Miễn phí hủy phòng trước{" "}
            <strong>48 giờ</strong> nhận phòng - hoàn tiền <strong>100%</strong>
            .
          </p>
        </div>
      </div>
    </div>
  );
};
