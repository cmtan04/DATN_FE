import { PhoneOutlined } from "@ant-design/icons";
import { Avatar, Button, Card, Space, Typography } from "antd";
import { resolveMediaUrl } from "@shared/utils/media";
import type { LocationOwner } from "../../../types";
import "./style.scss";

interface LocationOwnerCardProps {
  isOwner: boolean;
  owner: LocationOwner | null;
}

export const LocationOwnerCard = ({
  isOwner,
  owner,
}: LocationOwnerCardProps) => (
  <Card title="Chủ sở hữu" className="location-detail__card">
    <Space align="start" className="location-detail__owner">
      <Avatar
        size={56}
        src={owner?.avatarUrl ? resolveMediaUrl(owner.avatarUrl) : undefined}
      >
        {owner?.fullName?.charAt(0)}
      </Avatar>
      <div>
        <Typography.Title level={4}>
          {owner?.fullName || "Chưa cập nhật"}
        </Typography.Title>
      </div>
    </Space>

    <Space orientation="vertical" className="location-detail__contact">
      {!isOwner && owner?.phoneNumber && (
        <Button
          block
          type="primary"
          icon={<PhoneOutlined />}
          href={`tel:${owner.phoneNumber}`}
        >
          Gọi điện
        </Button>
      )}
    </Space>
  </Card>
);
