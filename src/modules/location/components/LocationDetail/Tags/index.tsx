import { Tag } from "antd";
import { HomeOutlined, TeamOutlined } from "@ant-design/icons";
import "./styles.scss";

export const LocationDetailTags = ({
  typeName,
  area,
  maxGuestCount,
  quantity,
}: {
  typeName?: string;
  area?: number;
  maxGuestCount?: number;
  quantity?: number;
}) => {
  return (
    <div className="detail_tag">
      {typeName && <Tag color="blue">{typeName}</Tag>}
      <Tag color="green">{area} m²</Tag>
      {maxGuestCount !== undefined && maxGuestCount > 0 && (
        <Tag color="default" icon={<TeamOutlined />}>
          Tối đa {maxGuestCount} khách
        </Tag>
      )}
      {quantity !== undefined && quantity > 0 && (
        <Tag color="purple" icon={<HomeOutlined />}>
          {quantity} phòng
        </Tag>
      )}
    </div>
  );
};
