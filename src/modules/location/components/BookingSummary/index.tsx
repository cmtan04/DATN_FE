import { CheckCircleFilled, EnvironmentOutlined } from "@ant-design/icons";
import type { BookingType, LocationDetail } from "@/shared/types/location.ts";
import { resolveMediaUrl } from "@shared/utils/media";
import { useMemo } from "react";
import dayjs from "dayjs";
import "./style.scss";

export interface BookingSummaryData {
  bookingType?: BookingType;
  startDate: string | Date;
  endDate: string | Date;
  startTime?: string | Date | null;
  endTime?: string | Date | null;
  roomNumber: number;
  totalAmount?: number;
  deposit?: number;
  holdExpiresAt?: string | null;
  currency: string;
  bookingCode?: string | null;
}

interface BookingSummaryProps {
  location: LocationDetail;
  booking: BookingSummaryData;
}

export const BookingSummary = ({ location, booking }: BookingSummaryProps) => {
  const pricing = useMemo(() => {
    if (booking.totalAmount && booking.totalAmount > 0) {
      return {
        total: booking.totalAmount,
        deposit:
          booking.deposit && booking.deposit > 0
            ? booking.deposit
            : Math.round(booking.totalAmount * 0.15),
      };
    }

    if (booking.bookingType === "HOURLY" && booking.startTime && booking.endTime) {
      const hours = Math.max(
        dayjs(booking.endTime).diff(dayjs(booking.startTime), "minute") / 60,
        location.minHours ?? 1,
      );
      const unitPrice = location.hourlyPrice ?? location.price;
      const total = Math.round(unitPrice * hours * booking.roomNumber);
      return {
        total,
        deposit: Math.round(total * 0.15),
      };
    }

    const [startDate, endDate] = [booking?.startDate, booking?.endDate];
    const nights =
      startDate && endDate
        ? Math.max(dayjs(endDate).diff(dayjs(startDate), "day"), 1)
        : 0;
    const unitPrice = location.nightlyPrice ?? location.price;
    const subtotal = unitPrice * nights * booking.roomNumber;

    return {
      total: subtotal,
      deposit: Math.round(subtotal * 0.15),
    };
  }, [booking, location]);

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
            location.media?.[0]?.url
              ? resolveMediaUrl(location.media[0].url)
              : "https://via.placeholder.com/400x200?text=No+Image"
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
          {booking.holdExpiresAt && (
            <div className="pTotal">
              <span>Giữ chỗ đến</span>
              <strong>{dayjs(booking.holdExpiresAt).format("HH:mm DD/MM/YYYY")}</strong>
            </div>
          )}
        </div>

        <div className="cancelTag">
          <CheckCircleFilled className="icon" />
          <p>
            Cọc trước <strong>15%</strong> - Hoàn tiền <strong>100%</strong> khi
            hủy trước <strong>72 giờ</strong> nhận phòng, <strong>50%</strong> từ{" "}
            <strong>24–72 giờ</strong>.
          </p>
        </div>
      </div>
    </div>
  );
};
