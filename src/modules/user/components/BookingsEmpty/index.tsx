import { Button, Card, Empty, Typography } from "antd";
import { CompassOutlined, SearchOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import "./styles.scss";

const { Title, Paragraph } = Typography;

interface BookingsEmptyProps {
  readonly isFiltering?: boolean;
}

export function BookingsEmpty({ isFiltering }: BookingsEmptyProps) {
  const navigate = useNavigate();

  return (
    <Card className="bookings-empty" bordered={false}>
      <Empty
        image={Empty.PRESENTED_IMAGE_SIMPLE}
        imageStyle={{ height: 60 }}
        description={
          <div className="bookings-empty__content">
            <Title level={4} className="bookings-empty__title">
              {isFiltering
                ? "Không tìm thấy kết quả phù hợp"
                : "Chưa có lịch sử đặt phòng nào"}
            </Title>
            <Paragraph type="secondary" className="bookings-empty__desc">
              {isFiltering
                ? "Thử thay đổi bộ lọc trạng thái hoặc từ khóa tìm kiếm để xem các đặt phòng khác."
                : "Hãy khám phá và đặt phòng nghỉ dưỡng đầu tiên cho chuyến đi tuyệt vời của bạn."}
            </Paragraph>
          </div>
        }
      >
        <Button
          type="primary"
          size="large"
          icon={isFiltering ? <SearchOutlined /> : <CompassOutlined />}
          onClick={() => navigate("/locations")}
          className="bookings-empty__btn"
        >
          Khám phá địa điểm ngay
        </Button>
      </Empty>
    </Card>
  );
}

