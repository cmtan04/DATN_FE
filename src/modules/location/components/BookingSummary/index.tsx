import { CheckCircleFilled, EnvironmentOutlined } from "@ant-design/icons";
import { Rate } from "antd";
import type { Booking, LocationDetail } from "@/shared/types/location.ts";
import { useMemo } from "react";
import dayjs from "dayjs";
import "./style.scss";

interface BookingSummaryProps {
  location: LocationDetail;
  booking: Booking;
}

export const BookingSummary = ({ location, booking }: BookingSummaryProps) => {
  const pricing = useMemo(() => {
    const [startDate, endDate] = [booking?.startDate, booking?.endDate];
    const nights =
      startDate && endDate
        ? Math.max(dayjs(endDate).diff(dayjs(startDate), "day"), 1)
        : 0;
    const subtotal = location.price * nights * booking.roomNumber;
    const tax = Math.round(subtotal * 0.1);

    return {
      nights,
      subtotal,
      tax,
      total: subtotal + tax,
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
          <div style={{ display: "flex", alignItems: "center", gap: "6px" }}>
            <Rate
              disabled
              defaultValue={1}
              count={1}
              style={{ color: "#eab308", fontSize: "14px" }}
            />
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "0.85rem",
                color: "#6b7280",
              }}
            >
              {Number(location.averageRating).toFixed(1)}
            </span>
          </div>
        </div>

        <div className="priceBreakdown">
          <div className="pRow">
            <span>
              {booking.currency === "USD" ? "$" : ""}
              {location.price.toLocaleString()}
              {booking.currency !== "USD" ? ` ${booking.currency}` : ""} x{" "}
              {pricing.nights} đêm
            </span>
            <strong>{formatMoney(pricing.subtotal)}</strong>
          </div>

          <div className="pRow">
            <span>Thuế & phí (10%)</span>
            <strong>{formatMoney(pricing.tax)}</strong>
          </div>

          <div className="pTotal">
            <span>Tổng cộng</span>
            <strong>{formatMoney(pricing.total)}</strong>
          </div>
        </div>

        <div className="cancelTag">
          <CheckCircleFilled className="icon" />
          <p>
            Miễn phí hủy phòng trước <strong>48 giờ</strong> nhận phòng — hoàn
            tiền 100%.
          </p>
        </div>
      </div>
    </div>
  );
};
