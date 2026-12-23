import { MessageOutlined } from "@ant-design/icons";
import { Avatar, Button, Typography } from "antd";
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
  <div className="location-detail__owner-strip">
    <div className="location-detail__owner-strip-info">
      <Avatar
        size={48}
        src={owner?.avatarUrl ? resolveMediaUrl(owner.avatarUrl) : undefined}
        style={{ backgroundColor: "#18181b", color: "#ffffff", flexShrink: 0 }}
      >
        {owner?.fullName?.charAt(0)}
      </Avatar>
      <div>
        <Typography.Text
          type="secondary"
          style={{ fontSize: 12, display: "block" }}
        >
          Chủ sở hữu
        </Typography.Text>
        <Typography.Text
          strong
          style={{ fontSize: 16, color: "#09090b", display: "block" }}
        >
          {owner?.fullName || "Chưa cập nhật"}
        </Typography.Text>
      </div>
    </div>

    {!isOwner && (
      <>
        <Button
          icon={<MessageOutlined />}
          href="#questions"
          style={{ borderRadius: 10, fontWeight: 600 }}
        >
          Hỏi chủ phòng
        </Button>
        <Typography.Text type="secondary" style={{ flexBasis: "100%", fontSize: 13 }}>
          Số điện thoại chủ phòng hiện trên vé khi bạn đã cọc và còn dưới 72 giờ
          tới giờ nhận phòng.
        </Typography.Text>
      </>
    )}
  </div>
);
