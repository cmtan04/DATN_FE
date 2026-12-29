import { useState } from "react";
import {
  Button,
  Col,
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
  QrcodeOutlined,
  ReloadOutlined,
  StarOutlined,
} from "@ant-design/icons";
import { BookingNotice } from "../BookingNotice";
import { DigitalQrTicketModal } from "../DigitalQrTicketModal";
import { BookingStatus, type UserBookingItem } from "../../type";
import {
  getRefundStatusLabel,
  PAYMENT_STATUS_LABELS,
  statusConfig,
} from "../../constants";
import {
  calculateDeposit,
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

interface BookingDetailModalProps {
  readonly booking: UserBookingItem | null;
  readonly isReviewed?: boolean;
  readonly onClose: () => void;
  readonly onCancel?: (booking: UserBookingItem) => void;
  readonly onRebook?: (locationId: number) => void;
  readonly onReview?: (booking: UserBookingItem) => void;
  readonly onResumePayment?: (bookingCode: string) => void;
  readonly onUpdateRefundAccount?: (booking: UserBookingItem) => void;
  readonly onClaimArrival?: (booking: UserBookingItem) => void;
}

export function BookingDetailModal({
  booking,
  isReviewed = false,
  onClose,
  onCancel,
  onRebook,
  onReview,
  onResumePayment,
  onUpdateRefundAccount,
  onClaimArrival,
}: BookingDetailModalProps) {
  const [isQrOpen, setIsQrOpen] = useState(false);

  if (!booking) return null;

  const isHourly = booking.bookingType === "HOURLY";
  const nights = calculateNights(booking.startDate, booking.endDate);
  const hours = calculateHours(booking.startTime, booking.endTime);
  const deposit =
    typeof booking.depositAmount === "number"
      ? booking.depositAmount
      : calculateDeposit(booking.totalAmount);
  const paymentStatusLabel =
    typeof booking.paymentStatus === "number"
      ? (PAYMENT_STATUS_LABELS[booking.paymentStatus] ?? "Chưa xác định")
      : "Chưa có thông tin thanh toán";
  const statusInfo = statusConfig[booking.status] || {
    label: "Chờ xử lý",
    color: "orange",
    class: "pending",
  };

  const isUnpaidPending =
    booking.status === BookingStatus.CREATED ||
    booking.status === BookingStatus.PENDING_PAYMENT;
  const canResumePayment = isUnpaidPending && isHoldActive(booking.holdExpiresAt);
  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const isCheckedIn = booking.status === BookingStatus.CHECKED_IN;
  const canViewQrTicket = isConfirmed || isCheckedIn;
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
        <Flex gap={6} wrap="wrap">
          <Tag color={isHourly ? "blue" : "purple"} bordered={false}>
            {isHourly ? "Theo giờ" : "Theo đêm"}
          </Tag>
          <Tag color={statusInfo.color} bordered={false} className="status-tag">
            {statusInfo.label}
          </Tag>
        </Flex>
      ),
    },
    {
      label: isHourly ? "Bắt đầu" : "Nhận phòng",
      content: (
        <Text strong>
          {isHourly
            ? formatDateTime(booking.startTime ?? booking.startDate)
            : formatDate(booking.startDate)}
        </Text>
      ),
    },
    {
      label: isHourly ? "Kết thúc" : "Trả phòng",
      content: (
        <Text strong>
          {isHourly
            ? formatDateTime(booking.endTime ?? booking.endDate)
            : formatDate(booking.endDate)}
        </Text>
      ),
    },
    // Row 2 (4 columns)
    {
      label: isHourly ? "Số giờ" : "Số đêm",
      content: (
        <Text strong>{isHourly ? `${hours} giờ` : `${nights} đêm`}</Text>
      ),
    },
    {
      label: "Số phòng",
      content: <Text strong>{booking.roomNumber || 1} phòng</Text>,
    },
    {
      label: isHourly ? "Giá mỗi giờ" : "Giá mỗi đêm",
      content: (
        <Text strong>
          {formatCurrency(
            isHourly
              ? (booking.location?.hourlyPrice ?? booking.location?.price)
              : (booking.location?.nightlyPrice ?? booking.location?.price),
          )}
        </Text>
      ),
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

    if (canResumePayment && onResumePayment) {
      buttons.push(
        <Button
          key="resume-payment"
          type="primary"
          onClick={() => {
            onClose();
            onResumePayment(booking.bookingCode);
          }}
        >
          Thanh toán tiếp
        </Button>,
      );
    }

    if (canViewQrTicket) {
      buttons.push(
        <Button
          key="qr-ticket"
          type="primary"
          icon={<QrcodeOutlined />}
          onClick={() => setIsQrOpen(true)}
        >
          Xem vé QR
        </Button>,
      );
    }

    if ((isConfirmed || isUnpaidPending) && onCancel) {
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

    if (isCompleted && !isReviewed && onReview) {
      buttons.push(
        <Button
          key="review"
          icon={<StarOutlined />}
          onClick={() => {
            onClose();
            onReview(booking);
          }}
        >
          Đánh giá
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

        <BookingNotice
          booking={booking}
          onUpdateRefundAccount={
            onUpdateRefundAccount &&
            ((target) => {
              onClose();
              onUpdateRefundAccount(target);
            })
          }
          onClaimArrival={
            onClaimArrival &&
            ((target) => {
              onClose();
              onClaimArrival(target);
            })
          }
        />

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

          {isCancelled && (booking.cancelledByAdmin || booking.cancelReason) && (
            <Col span={24}>
              <div className="booking-detail-modal__meta-item">
                <Text type="secondary" className="meta-label">
                  {booking.cancelledByAdmin
                    ? "Quản trị viên đã hủy đơn này"
                    : "Lý do hủy"}
                </Text>
                {booking.cancelReason && (
                  <div className="meta-value">
                    <Text>{booking.cancelReason}</Text>
                  </div>
                )}
              </div>
            </Col>
          )}

          <Col span={24}>
            <div className="booking-detail-modal__meta-item">
              <Text type="secondary" className="meta-label">
                Ghi chú đặt phòng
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
            <Text className="deposit-label">{paymentStatusLabel}</Text>
            <Text strong className="deposit-value">
              {formatCurrency(deposit)}
            </Text>
          </Flex>

          {booking.refundStatus && (
            <Flex justify="space-between" align="center" className="deposit-row">
              <Text className="deposit-label">
                Hoàn tiền: <span>{getRefundStatusLabel(booking.refundStatus)}</span>
              </Text>
              <Text strong className="deposit-value">
                {formatCurrency(booking.refundAmount ?? 0)}
              </Text>
            </Flex>
          )}
        </div>
      </div>
      <DigitalQrTicketModal
        open={isQrOpen}
        bookingCode={booking.bookingCode}
        onClose={() => setIsQrOpen(false)}
      />
    </Modal>
  );
}
