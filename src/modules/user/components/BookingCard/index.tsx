import { useState } from "react";
import {
  Button,
  Card,
  Col,
  Flex,
  Image,
  Row,
  Tag,
  Tooltip,
  Typography,
} from "antd";
import {
  CalendarOutlined,
  CloseCircleOutlined,
  EnvironmentOutlined,
  EyeOutlined,
  QrcodeOutlined,
  ReloadOutlined,
  StarOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { DigitalQrTicketModal } from "../DigitalQrTicketModal";
import { BookingStatus, type UserBookingItem } from "../../type";
import { statusConfig } from "../../constants";
import {
  calculateHours,
  calculateNights,
  formatCurrency,
  formatDate,
  formatDateTime,
  isHoldActive,
} from "../../utils/booking.utils";
import { resolveMediaUrl } from "@shared/utils/media";
import "./styles.scss";

const { Title, Text } = Typography;

interface BookingCardProps {
  readonly booking: UserBookingItem;
  readonly isReviewed?: boolean;
  readonly onViewDetail: (booking: UserBookingItem) => void;
  readonly onCancel: (booking: UserBookingItem) => void;
  readonly onRebook: (locationId: number) => void;
  readonly onReview?: (booking: UserBookingItem) => void;
  readonly onResumePayment?: (bookingCode: string) => void;
}

export function BookingCard({
  booking,
  isReviewed = false,
  onViewDetail,
  onCancel,
  onRebook,
  onReview,
  onResumePayment,
}: BookingCardProps) {
  const statusInfo = statusConfig[booking?.status] || {
    label: "Chờ xử lý",
    color: "orange",
    class: "pending",
  };

  const isHourly = booking.bookingType === "HOURLY";
  const nights = calculateNights(booking?.startDate, booking?.endDate);
  const hours = calculateHours(booking?.startTime, booking?.endTime);

  const [isQrOpen, setIsQrOpen] = useState(false);

  const isUnpaidPending =
    booking.status === BookingStatus.CREATED ||
    booking.status === BookingStatus.PENDING_PAYMENT;
  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const isCompleted = booking.status === BookingStatus.COMPLETED;
  const isCancelled = booking.status === BookingStatus.CANCELLED;
  const canResumePayment = isUnpaidPending && isHoldActive(booking.holdExpiresAt);

  const hotelName = booking.location?.name || "Khách sạn / Homestay";
  const address = booking.location?.address || "Việt Nam";
  const imageUrl = booking.location?.thumbnailUrl
    ? resolveMediaUrl(booking.location.thumbnailUrl)
    : "";

  return (
    <Card hoverable className="booking-card">
      <Row>
        {/* Thumbnail Image */}
        <Col span={6} className="booking-card__img">
          <Image
            src={imageUrl}
            alt={hotelName}
            preview={false}
            className="booking-card__img-element"
          />
          <div className="img-overlay" />
        </Col>

        {/* Booking Details */}
        <Col span={14} className="booking-card__info">
          <div >
            <div className="booking-card__top-row">
              <Flex
                justify="space-between"
                align="center"
                className="booking-card__heading"
              >
                <Tooltip title={hotelName}>
                  <Title level={4} className="booking-card__hotel-name">
                    {hotelName}
                  </Title>
                </Tooltip>
                <Flex gap={6} align="center">
                  <Tag color={isHourly ? "blue" : "purple"} bordered={false}>
                    {isHourly ? "Theo giờ" : "Theo đêm"}
                  </Tag>
                  <Tag
                    color={statusInfo.color}
                    bordered={false}
                    className="status-tag"
                  >
                    {statusInfo.label}
                  </Tag>
                </Flex>
              </Flex>
            </div>
            <Text type="secondary" className="meta-label">
              <EnvironmentOutlined style={{ marginRight: 4, fontSize: 12 }} />
              {address}
            </Text>
          </div>

          <div className="booking-card__meta-row">
            

            <div className="booking-card__meta-item">
              <Text type="secondary" className="meta-label">
                <CalendarOutlined style={{ marginRight: 4 }} />
                {isHourly ? "Bắt đầu" : "Nhận phòng"}
              </Text>
              <Text strong className="meta-val">
                {isHourly
                  ? formatDateTime(booking.startTime ?? booking.startDate)
                  : formatDate(booking.startDate)}
              </Text>
            </div>
            <div className="booking-card__meta-item">
              <Text type="secondary" className="meta-label">
                <CalendarOutlined style={{ marginRight: 4 }} />
                {isHourly ? "Kết thúc" : "Trả phòng"}
              </Text>
              <Text strong className="meta-val">
                {isHourly
                  ? formatDateTime(booking.endTime ?? booking.endDate)
                  : formatDate(booking.endDate)}
              </Text>
            </div>
            <div className="booking-card__meta-item">
              <Text type="secondary" className="meta-label">
                {isHourly ? "Số giờ" : "Số đêm"}
              </Text>
              <Text strong className="meta-val">
                {isHourly ? `${hours} giờ` : `${nights} đêm`}
              </Text>
            </div>
            <div className="booking-card__meta-item">
              <Text type="secondary" className="meta-label">
                <TeamOutlined style={{ marginRight: 4 }} />
                Số phòng
              </Text>
              <Text strong className="meta-val">
                {booking.roomNumber || 1} phòng
              </Text>
            </div>
          </div>

          <div className="booking-card__footer-row">
            <Text className="booking-card__code">
              Mã đặt phòng: {booking.bookingCode || "—"}
            </Text>
          </div>
        </Col>

        {/* Actions & Price Panel */}
        <Col span={4} className="booking-card__actions">
          <div className="booking-card__price">
            <Text className="price-total">
              {formatCurrency(booking.totalAmount)}
            </Text>
          </div>

          <Flex vertical gap={8} className="booking-card__btn-group">
            <Button
              icon={<EyeOutlined />}
              block
              onClick={() => onViewDetail(booking)}
            >
              Chi tiết
            </Button>

            {canResumePayment && onResumePayment && (
              <Button
                type="primary"
                block
                onClick={() => onResumePayment(booking.bookingCode)}
              >
                Thanh toán tiếp
              </Button>
            )}

            {isUnpaidPending && (
              <Button
                danger
                icon={<CloseCircleOutlined />}
                block
                onClick={() => onCancel(booking)}
              >
                Hủy đặt phòng
              </Button>
            )}

            {isConfirmed && (
              <>
                <Button
                  type="primary"
                  icon={<QrcodeOutlined />}
                  block
                  onClick={() => setIsQrOpen(true)}
                >
                  Xem vé QR
                </Button>
                <Button
                  danger
                  icon={<CloseCircleOutlined />}
                  block
                  onClick={() => onCancel(booking)}
                >
                  Hủy đặt phòng
                </Button>
              </>
            )}

            {isCompleted && !isReviewed && onReview && (
              <Button
                icon={<StarOutlined />}
                block
                onClick={() => onReview(booking)}
              >
                Đánh giá
              </Button>
            )}

            {(isCompleted || isCancelled) && (
              <Button
                type="primary"
                icon={<ReloadOutlined />}
                block
                onClick={() => onRebook(booking.location.id)}
              >
                Đặt lại
              </Button>
            )}
          </Flex>
        </Col>
      </Row>
      <DigitalQrTicketModal
        open={isQrOpen}
        onClose={() => setIsQrOpen(false)}
        ticket={{
          bookingCode: booking.bookingCode || `SHB-${booking.id}`,
          locationName: hotelName,
          locationAddress: address,
          checkInDate: isHourly
            ? formatDateTime(booking.startTime ?? booking.startDate)
            : formatDate(booking.startDate),
          checkOutDate: isHourly
            ? formatDateTime(booking.endTime ?? booking.endDate)
            : formatDate(booking.endDate),
          guestCount: booking.roomNumber || 1,
          status: statusInfo.label,
          qrToken: `STH-QR.${booking.bookingCode || booking.id}`,
        }}
      />
    </Card>
  );
}
