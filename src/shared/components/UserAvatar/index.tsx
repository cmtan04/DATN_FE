import { Avatar, type AvatarProps } from "antd";
import { getAvatarText } from "@/shared/utils/user";
import "./styles.scss";

interface UserAvatarProps extends AvatarProps {
  fullName?: string;
}

const AVATAR_COLORS = [
  "#f56a00",
  "#7265e6",
  "#ffbf00",
  "#00a2ae",
  "#1890ff",
  "#eb2f96",
  "#52c41a",
  "#13c2c2",
  "#fa8c16",
  "#a0d911",
];

const getColorByText = (text: string) => {
  if (!text) return AVATAR_COLORS[0];
  const charCode = text.charCodeAt(0);
  return AVATAR_COLORS[charCode % AVATAR_COLORS.length];
};

export function UserAvatar({
  fullName,
  className,
  style,
  ...avatarProps
}: UserAvatarProps) {
  const displayAvatar = fullName ? getAvatarText(fullName) : "";
  const textColor = getColorByText(displayAvatar);

  // Calculate dynamic font size if size is provided as a number
  const customFontSize =
    typeof avatarProps.size === "number" ? avatarProps.size * 0.4 : undefined;

  return (
    <Avatar
      className={className ? `user-avatar ${className}` : "user-avatar"}
      style={{
        backgroundColor: "#e5e7eb", // Đổi thành xám đậm hơn để không bị lẫn thành màu trắng trên nền tối
        color: textColor,
        fontSize: customFontSize,

        ...style,
      }}
      {...avatarProps}
    >
      {displayAvatar}
    </Avatar>
  );
}
