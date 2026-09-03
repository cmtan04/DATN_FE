import { Typography } from "antd";
import type { BookingSummaryDto } from "../../type";
import "./styles.scss";

const { Title, Paragraph } = Typography;

interface BookingsHeaderProps {
  readonly totalBookings: number;
  readonly summary?: BookingSummaryDto;
}

export function BookingsHeader({
  totalBookings,
  summary,
}: BookingsHeaderProps) {
  return (
    <header className="bookings-header">
      <div className="bookings-header__inner">
        <div className="bookings-header__title">
          <Title level={1} className="bookings-header__heading">
            Lịch sử đặt phòng
          </Title>
          <Paragraph className="bookings-header__subheading">
            Quản lý và theo dõi tất cả các chuyến đi và trải nghiệm lưu trú của
            bạn
          </Paragraph>
        </div>
      </div>
    </header>
  );
}
