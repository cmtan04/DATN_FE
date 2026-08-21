import { Modal, Button } from "antd";
import { EditOutlined, EnvironmentOutlined } from "@ant-design/icons";
import dayjs from "dayjs";
import type { Booking, BookingStatus } from "../../type";
import { statusConfig } from "../../constants";

interface BookingDetailModalProps {
  booking: Booking | null;
  onClose: () => void;
  onModify: (booking: Booking) => void;
}

export function BookingDetailModal({
  booking,
  onClose,
  onModify,
}: BookingDetailModalProps) {
  if (!booking) return null;

  return (
    <Modal
      open={!!booking}
      onCancel={onClose}
      title={
        <span
          style={{ fontFamily: "'Playfair Display', serif", fontWeight: 700 }}
        >
          Chi tiết đặt phòng
        </span>
      }
      width={540}
      footer={[
        <Button key="close" onClick={onClose}>
          Đóng
        </Button>,
        (booking.status === "confirmed" ) && (
          <Button
            key="modify"
            type="primary"
            icon={<EditOutlined />}
            onClick={() => {
              onClose();
              onModify(booking);
            }}
          >
            Chỉnh sửa
          </Button>
        ),
      ].filter(Boolean)}
    >
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div
          style={{
            display: "flex",
            gap: 14,
            padding: 16,
            borderRadius: 14,
            background: "#e8f0f7",
          }}
        >
          <img
            src={booking.hotelImg}
            alt={booking.hotelName}
            style={{
              width: 80,
              height: 64,
              borderRadius: 10,
              objectFit: "cover",
              flexShrink: 0,
            }}
          />
          <div>
            <p
              style={{
                fontFamily: "'Playfair Display', serif",
                fontWeight: 700,
                fontSize: "1rem",
                margin: "0 0 4px",
                color: "#0f1923",
              }}
            >
              {booking.hotelName}
            </p>
            <p
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "0.82rem",
                color: "#6b7280",
                margin: 0,
              }}
            >
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              {booking.hotelLocation}
            </p>
            <p
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "0.82rem",
                color: "#6b7280",
                margin: "2px 0 0",
              }}
            >
              {booking.roomName}
            </p>
          </div>
        </div>

        <div
          style={{
            display: "grid",
            gridTemplateColumns: "1fr 1fr",
            gap: 12,
          }}
        >
          {[
            {
              label: "Mã xác nhận",
              val: booking.confirmationCode,
              highlight: true,
            },
            {
              label: "Trạng thái",
              val: statusConfig[booking?.status]?.label || booking?.status || "Chờ xử lý",
            },
            {
              label: "Nhận phòng",
              val: dayjs(booking.checkIn).format("DD/MM/YYYY"),
            },
            {
              label: "Trả phòng",
              val: dayjs(booking.checkOut).format("DD/MM/YYYY"),
            },
            { label: "Số đêm", val: `${booking.nights} đêm` },
            { label: "Số khách", val: `${booking.guests} người` },
            {
              label: "Giá mỗi đêm",
              val: `$${booking.pricePerNight.toLocaleString()}`,
            },
            {
              label: "Đặt ngày",
              val: dayjs(booking.bookedAt).format("DD/MM/YYYY HH:mm"),
            },
          ].map(({ label, val, highlight }) => (
            <div
              key={label}
              style={{
                padding: "10px 14px",
                borderRadius: 10,
                background: "#f8f7f4",
                border: "1px solid rgba(15,25,35,0.07)",
              }}
            >
              <p
                style={{
                  fontFamily: "Inter, sans-serif",
                  fontSize: "0.7rem",
                  fontWeight: 600,
                  color: "#6b7280",
                  textTransform: "uppercase",
                  letterSpacing: "0.06em",
                  margin: "0 0 4px",
                }}
              >
                {label}
              </p>
              <p
                style={{
                  fontFamily: highlight
                    ? "Courier New, monospace"
                    : "'Playfair Display', serif",
                  fontSize: highlight ? "0.88rem" : "0.95rem",
                  fontWeight: 700,
                  color: highlight ? "#0b3d6b" : "#0f1923",
                  margin: 0,
                }}
              >
                {val}
              </p>
            </div>
          ))}
        </div>

        <div
          style={{
            padding: 16,
            borderRadius: 14,
            background: "#f8f7f4",
            border: "1px solid rgba(15,25,35,0.07)",
          }}
        >
          {[
            [
              `$${booking.pricePerNight} × ${booking.nights} đêm`,
              `$${booking.subtotal.toLocaleString()}`,
            ],
          ].map(([l, v]) => (
            <div
              key={l}
              style={{
                display: "flex",
                justifyContent: "space-between",
                marginBottom: 8,
                fontFamily: "Inter, sans-serif",
                fontSize: "0.85rem",
                color: "#6b7280",
              }}
            >
              <span>{l}</span>
              <strong style={{ color: "#0f1923" }}>{v}</strong>
            </div>
          ))}
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              borderTop: "1px solid rgba(15,25,35,0.1)",
              paddingTop: 10,
              marginTop: 4,
            }}
          >
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "0.9rem",
                color: "#0f1923",
              }}
            >
              Tổng cộng
            </span>
            <strong
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "1.15rem",
                fontWeight: 700,
                color: "#0b3d6b",
              }}
            >
              ${booking.total.toLocaleString()}
            </strong>
          </div>
          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              paddingTop: 8,
              marginTop: 0,
            }}
          >
            <span
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 700,
                fontSize: "0.9rem",
                color: "#1890ff", // Blue color for deposit
              }}
            >
              Đã thanh toán (Cọc 15%)
            </span>
            <strong
              style={{
                fontFamily: "'Playfair Display', serif",
                fontSize: "1.15rem",
                fontWeight: 700,
                color: "#1890ff",
              }}
            >
              ${Math.round(booking.total * 0.15).toLocaleString()}
            </strong>
          </div>
        </div>
      </div>
    </Modal>
  );
}
