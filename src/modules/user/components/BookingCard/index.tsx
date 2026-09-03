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
  ReloadOutlined,
  TeamOutlined,
} from "@ant-design/icons";
import { BookingStatus, type UserBookingItem } from "../../type";
import { statusConfig } from "../../constants";
import {
  calculateDeposit,
  calculateNights,
  formatCurrency,
  formatDate,
} from "../../utils/booking.utils";
import { resolveMediaUrl } from "@shared/utils/media";
import "./styles.scss";

const { Title, Text } = Typography;

interface BookingCardProps {
  readonly booking: UserBookingItem;
  readonly onViewDetail: (booking: UserBookingItem) => void;
  readonly onCancel: (booking: UserBookingItem) => void;
  readonly onRebook: (locationId: number) => void;
}

export function BookingCard({
  booking,
  onViewDetail,
  onCancel,
  onRebook,
}: BookingCardProps) {
  const statusInfo = statusConfig[booking?.status] || {
    label: "Chờ xử lý",
    color: "orange",
    class: "pending",
  };

  const nights = calculateNights(booking?.startDate, booking?.endDate);
  const deposit = calculateDeposit(booking?.totalAmount);

  const isConfirmed = booking.status === BookingStatus.CONFIRMED;
  const isCompleted = booking.status === BookingStatus.COMPLETED;
  const isCancelled = booking.status === BookingStatus.CANCELLED;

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
                <Tag
                  color={statusInfo.color}
                  bordered={false}
                  className="status-tag"
                >
                  {statusInfo.label}
                </Tag>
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
                Nhận phòng
              </Text>
              <Text strong className="meta-val">
                {formatDate(booking.startDate)}
              </Text>
            </div>
            <div className="booking-card__meta-item">
              <Text type="secondary" className="meta-label">
                <CalendarOutlined style={{ marginRight: 4 }} />
                Trả phòng
              </Text>
              <Text strong className="meta-val">
                {formatDate(booking.endDate)}
              </Text>
            </div>
            <div className="booking-card__meta-item">
              <Text type="secondary" className="meta-label">
                Số đêm
              </Text>
              <Text strong className="meta-val">
                {nights} đêm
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

            {isConfirmed && (
              <Button
                danger
                icon={<CloseCircleOutlined />}
                block
                onClick={() => onCancel(booking)}
              >
                Hủy đặt phòng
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
    </Card>
  );
}
