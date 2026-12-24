import { Badge, Card, Flex, Input, Tag, Typography } from "antd";
import { SearchOutlined } from "@ant-design/icons";
import { BOOKING_FILTERS } from "../../constants";
import { BookingStatus, type BookingSummaryDto } from "../../type";
import "./styles.scss";

const { Text } = Typography;
const { CheckableTag } = Tag;

interface BookingsToolbarProps {
  readonly currentStatus: "all" | BookingStatus;
  readonly searchQuery: string;
  readonly summary?: BookingSummaryDto;
  readonly onFilterChange: (status: "all" | BookingStatus) => void;
  readonly onSearchChange: (val: string) => void;
}

export function BookingsToolbar({
  currentStatus,
  searchQuery,
  summary,
  onFilterChange,
  onSearchChange,
}: BookingsToolbarProps) {
  const getFilterBadgeCount = (
    key: "all" | BookingStatus,
  ): number | undefined => {
    if (!summary) return undefined;
    if (key === "all") return summary.allCount;
    if (key === BookingStatus.CREATED) return summary.createdCount;
    if (key === BookingStatus.PENDING_PAYMENT) return summary.awaitingPaymentCount;
    if (key === BookingStatus.CONFIRMED) return summary.confirmedCount;
    if (key === BookingStatus.CHECKED_IN) return summary.checkedInCount;
    if (key === BookingStatus.COMPLETED) return summary.completedCount;
    if (key === BookingStatus.CANCELLED) return summary.cancelledCount;
    if (key === BookingStatus.NO_SHOW) return summary.noShowCount;
    return undefined;
  };

  return (
    <Card className="bookings-toolbar" bordered={false}>
      <Flex
        align="center"
        justify="space-between"
        wrap="wrap"
        gap={16}
        className="bookings-toolbar__inner"
      >
        <Flex
          align="center"
          gap={10}
          wrap="wrap"
          className="bookings-toolbar__filters"
        >
          <Text strong className="bookings-toolbar__label">
            Trạng thái:
          </Text>

          <Flex gap={8} wrap="wrap" className="bookings-toolbar__tags">
            {BOOKING_FILTERS.map((f) => {
              const count = getFilterBadgeCount(f.key);
              const isActive = currentStatus === f.key;

              return (
                <CheckableTag
                  key={f.key}
                  checked={isActive}
                  onChange={() => onFilterChange(f.key)}
                  className={`bookings-toolbar__tag ${isActive ? "active" : ""}`}
                >
                  <span>{f.label}</span>
                  {typeof count === "number" && count > 0 && (
                    <Badge
                      count={count}
                      className="bookings-toolbar__badge"
                      style={{
                        backgroundColor: isActive ? "#ffffff" : "#e5e7eb",
                        color: isActive ? "#0f2744" : "#4b5563",
                        boxShadow: "none",
                      }}
                    />
                  )}
                </CheckableTag>
              );
            })}
          </Flex>
        </Flex>

        <div className="bookings-toolbar__search">
          <Input
            prefix={<SearchOutlined style={{ color: "#d4a849" }} />}
            placeholder="Tìm khách sạn, mã đặt phòng..."
            value={searchQuery}
            onChange={(e) => onSearchChange(e.target.value)}
            allowClear
            size="middle"
          />
        </div>
      </Flex>
    </Card>
  );
}
