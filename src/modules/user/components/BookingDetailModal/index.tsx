import {
  Button,
  Col,
  Divider,
  Flex,
  Image,
  Modal,
  Row,
  Tag,
  Typography,
} from "antd";
import {
  CloseCircleOutlined,
  EnvironmentOutlined,
  ReloadOutlined,
} from "@ant-design/icons";
import { BookingStatus, type UserBookingItem } from "../../type";
import { statusConfig } from "../../constants";
import {
  calculateDeposit,
  calculateNights,
  formatCurrency,
  formatDate,
  formatDateTime,
} from "../../utils/booking.utils";
import { resolveMediaUrl } from "@shared/utils/media";
import "./styles.scss";

const { Title, Text } = Typography;

interface BookingDetailModalProps {
  readonly booking: UserBookingItem | null;
  readonly onClose: () => void;
  readonly onCancel?: (booking: UserBookingItem) => void;
  readonly onRebook?: (locationId: number) => void;
}

export function BookingDetailModal({
  booking,
  onClose,
  onCancel,
  onRebook,
}: BookingDetailModalProps) {
  if (!booking) return null;

  const nights = calculateNights(booking.startDate, booking.endDate);
  const deposit = calculateDeposit(booking.totalAmount);
  const statusInfo = statusConfig[booking.status] || {
    label: "Chờ xử lý",
    color: "orange",
    class: "pending",
  };

  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const isCompleted = booking.status === BookingStatus.COMPLETED;
  const isCancelled = booking.status === BookingStatus.CANCELLED;

  const hotelName = booking.location?.name || "Khách sạn / Homestay";
  const address = booking.location?.address || "Việt Nam";
  const imageUrl = booking.location?.thumbnailUrl
    ? resolveMediaUrl(booking.location.thumbnailUrl)
    : "";

  const metaItems = [
    // Row 1 (4 columns)
    {
      label: "Mã đặt phòng",
      content: (
        <Text strong copyable className="booking-code-text">
          {booking.bookingCode || "—"}
        </Text>
      ),
    },
    {
      label: "Trạng thái",
      content: (
        <Tag color={statusInfo.color} bordered={false} className="status-tag">
          {statusInfo.label}
        </Tag>
      ),
    },
    {
      label: "Nhận phòng",
      content: <Text strong>{formatDate(booking.startDate)}</Text>,
    },
    {
      label: "Trả phòng",
      content: <Text strong>{formatDate(booking.endDate)}</Text>,
    },
    // Row 2 (4 columns)
    {
      label: "Số đêm",
      content: <Text strong>{nights} đêm</Text>,
    },
    {
      label: "Số phòng",
      content: <Text strong>{booking.roomNumber || 1} phòng</Text>,
    },
    {
      label: "Giá mỗi đêm",
      content: <Text strong>{formatCurrency(booking.location?.price)}</Text>,
    },
    {
      label: "Thời gian đặt",
      content: <Text strong>{formatDateTime(booking.createdAt)}</Text>,
    },
  ];

  const renderFooter = () => {
    const buttons = [
      <Button key="close" onClick={onClose}>
        Đóng
      </Button>,
    ];

    if (isConfirmed && onCancel) {
      buttons.push(
        <Button
          key="cancel"
          danger
          icon={<CloseCircleOutlined />}
          onClick={() => {
            onClose();
            onCancel(booking);
          }}
        >
          Hủy đặt phòng
        </Button>,
      );
    }

    if ((isCompleted || isCancelled) && onRebook) {
      buttons.push(
        <Button
          key="rebook"
          type="primary"
          icon={<ReloadOutlined />}
          onClick={() => {
            onClose();
            onRebook(booking.location.id);
          }}
        >
          Đặt lại
        </Button>,
      );
    }

    return buttons;
  };

  return (
    <Modal
      open={!!booking}
      onCancel={onClose}
      className="booking-detail-modal"
      title="Chi tiết đặt phòng"
      width={720}
      footer={renderFooter()}
    >
      <div className="booking-detail-modal__content">
        {/* Hotel info summary */}
        <div className="booking-detail-modal__hotel-card">
          <Image
            src={imageUrl}
            alt={hotelName}
            width={96}
            height={72}
            preview={Boolean(imageUrl)}
            className="booking-detail-modal__hotel-img"
          />
          <div className="booking-detail-modal__hotel-info">
            <Title level={5} className="hotel-title">
              {hotelName}
            </Title>
            <Text type="secondary" className="hotel-address">
              <EnvironmentOutlined style={{ marginRight: 4 }} />
              {address}
            </Text>
          </div>
        </div>

        {/* Details 4x2 Grid using Antd Row and Col */}
        <Row gutter={[12, 12]} className="booking-detail-modal__grid">
          {metaItems.map((item) => (
            <Col key={item.label} xs={24} sm={12} md={6}>
              <div className="booking-detail-modal__meta-item">
                <Text type="secondary" className="meta-label">
                  {item.label}
                </Text>
                <div className="meta-value">{item.content}</div>
              </div>
            </Col>
          ))}

          <Col span={24}>
            <div className="booking-detail-modal__meta-item">
              <Text type="secondary" className="meta-label">
                Ghi chú {isCancelled ? " hủy" : "đặt phòng"}
              </Text>
              <div className="meta-value">
                <Text italic>{booking.note || "Không có ghi chú"}</Text>
              </div>
            </div>
          </Col>
        </Row>

        {/* Price Breakdown */}
        <div className="booking-detail-modal__price-summary">
          <Flex justify="space-between" align="center" className="total-row">
            <Text strong className="total-label">
              Tổng thanh toán
            </Text>
            <Text strong className="total-value">
              {formatCurrency(booking.totalAmount)}
            </Text>
          </Flex>

          <Flex justify="space-between" align="center" className="deposit-row">
            <Text className="deposit-label">Đã cọc (15%)</Text>
            <Text strong className="deposit-value">
              {formatCurrency(deposit)}
            </Text>
          </Flex>
        </div>
      </div>
    </Modal>
  );
}
