import { Typography } from "antd";
import type { BookingSummaryDto } from "../../type";
import "./styles.scss";

const { Title, Paragraph } = Typography;

interface BookingsHeaderProps {
  readonly totalBookings: number;
  readonly summary?: BookingSummaryDto;
}

export function BookingsHeader({ totalBookings, summary }: BookingsHeaderProps) {
  const stats = [
    { label: "Tất cả", value: summary?.allCount ?? totalBookings },
    { label: "Chờ thanh toán", value: summary?.pendingCount ?? 0 },
    { label: "Đã cọc", value: summary?.confirmedCount ?? 0 },
    { label: "Hoàn thành", value: summary?.completedCount ?? 0 },
    { label: "Đã hủy", value: summary?.cancelledCount ?? 0 },
    { label: "Khách không đến", value: summary?.noShowCount ?? 0 },
  ];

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
        <div className="bookings-header__stats" aria-label="Thống kê đơn đặt phòng">
          {stats.map((stat) => (
            <div key={stat.label} className="bookings-header__stat-item">
              <span className="bookings-header__stat-value tabular-nums">
                {stat.value}
              </span>
              <span className="bookings-header__stat-label">{stat.label}</span>
            </div>
          ))}
        </div>
      </div>
    </header>
  );
}
