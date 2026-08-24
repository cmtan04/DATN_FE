import { Button, Popconfirm } from "antd";
import {
  EnvironmentOutlined,
  CalendarOutlined,
  TeamOutlined,
  EyeOutlined,
  EditOutlined,
  CloseCircleOutlined,
  PlusOutlined,
} from "@ant-design/icons";
import dayjs from "dayjs";
import type { Booking } from "../../type";
import { statusConfig } from "../../constants";

interface BookingCardProps {
  booking: Booking;
  onViewDetail: (booking: Booking) => void;
  onModify: (booking: Booking) => void;
  onCancel: (id: string) => void;
  onRebook: (hotelId: number) => void;
}

export function BookingCard({
  booking,
  onViewDetail,
  onModify,
  onCancel,
  onRebook,
}: BookingCardProps) {
  return (
    <div className="booking-card">
      <div className="booking-card__inner">
        {/* Image */}
        <div className="booking-card__img">
          <img src={booking.hotelImg} alt={booking.hotelName} />
          <div className="img-overlay" />
        </div>

        {/* Info */}
        <div className="booking-card__info">
          <div className="booking-card__top-row">
            <div>
              <h3 className="booking-card__hotel-name">{booking?.hotelName || "Khách sạn"}</h3>
              <p className="booking-card__room">
                <EnvironmentOutlined style={{ marginRight: 4, fontSize: 12 }} />
                {booking?.hotelLocation || "Việt Nam"} · {booking?.roomName || "Phòng"}
              </p>
            </div>
            <span className={`status-tag ${booking?.status || "pending"}`}>
              {statusConfig[booking?.status]?.label || booking?.status || "Chờ xử lý"}
            </span>
          </div>

          <div className="booking-card__meta-row">
            <div className="booking-card__meta-item">
              <span className="meta-label">
                <CalendarOutlined style={{ marginRight: 4 }} />
                Nhận phòng
              </span>
              <span className="meta-val">
                {booking?.checkIn ? dayjs(booking.checkIn).format("DD/MM/YYYY") : "—"}
              </span>
            </div>
            <div className="booking-card__meta-item">
              <span className="meta-label">
                <CalendarOutlined style={{ marginRight: 4 }} />
                Trả phòng
              </span>
              <span className="meta-val">
                {booking?.checkOut ? dayjs(booking.checkOut).format("DD/MM/YYYY") : "—"}
              </span>
            </div>
            <div className="booking-card__meta-item">
              <span className="meta-label">Số đêm</span>
              <span className="meta-val">{booking?.nights ?? 1} đêm</span>
            </div>
            <div className="booking-card__meta-item">
              <span className="meta-label">
                <TeamOutlined style={{ marginRight: 4 }} />
                Khách
              </span>
              <span className="meta-val">{booking?.guests ?? 1} người</span>
            </div>
          </div>

          <div style={{ display: "flex", alignItems: "center", gap: 12 }}>
            <span className="booking-card__code">
              {booking?.confirmationCode || ""}
            </span>
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "0.75rem",
                color: "#6b7280",
              }}
            >
              Đặt ngày {booking?.bookedAt ? dayjs(booking.bookedAt).format("DD/MM/YYYY") : "—"}
            </span>
          </div>
        </div>

        {/* Actions panel */}
        <div className="booking-card__actions">
          <div className="booking-card__price">
            <span className="price-total">
              {(booking?.total ?? 0).toLocaleString()}đ
            </span>
            <span className="price-nights">
              {booking?.nights ?? 1} đêm · Đã cọc {Math.round((booking?.total ?? 0) * 0.15).toLocaleString()}đ
            </span>
          </div>

          <div className="booking-card__btn-group">
            <Button icon={<EyeOutlined />} block onClick={() => onViewDetail(booking)}>
              Chi tiết
            </Button>

            {(booking.status === "confirmed" || booking.status === "pending") && (
              <>
                <Button
                  icon={<EditOutlined />}
                  block
                  onClick={() => onModify(booking)}
                >
                  Chỉnh sửa
                </Button>
                <Popconfirm
                  title="Hủy đặt phòng?"
                  description="Bạn sẽ được hoàn tiền 100% nếu hủy trước 48 giờ nhận phòng."
                  okText="Xác nhận hủy"
                  cancelText="Giữ lại"
                  okButtonProps={{ danger: true }}
                  onConfirm={() =>
                    onCancel(booking.confirmationCode || booking.id)
                  }
                  placement="topRight"
                >
                  <Button danger icon={<CloseCircleOutlined />} block>
                    Hủy đặt phòng
                  </Button>
                </Popconfirm>
              </>
            )}

            {booking.status === "completed" && (
              <Button
                type="primary"
                icon={<PlusOutlined />}
                block
                onClick={() => onRebook(booking.hotelId)}
              >
                Đặt lại
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
