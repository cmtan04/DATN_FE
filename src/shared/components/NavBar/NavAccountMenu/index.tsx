import { useMemo } from "react";
import { Dropdown, type MenuProps } from "antd";
import { UserOutlined, HistoryOutlined, HeartOutlined, LogoutOutlined } from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { UserAvatar } from "@/shared/components/UserAvatar";
import "./style.scss";

interface NavAccountMenuProps {
  user: any;
  signOut: () => void;
}

export function NavAccountMenu({ user, signOut }: NavAccountMenuProps) {
  const navigate = useNavigate();
  const fullName = user?.profile?.fullName ?? "";

  const accountMenuItems: MenuProps["items"] = useMemo(
    () => [
      {
        key: "profile",
        label: (
          <div style={{ padding: "4px 0" }}>
            <div
              style={{
                fontFamily: "Inter, sans-serif",
                fontWeight: 600,
                fontSize: "0.9rem",
                color: "#0f1923",
              }}
            >
              {fullName}
            </div>
            <div
              style={{
                fontFamily: "Inter, sans-serif",
                fontSize: "0.78rem",
                color: "#6b7280",
              }}
            >
              {user?.email ?? "Email không xác định"}
            </div>
          </div>
        ),
        disabled: true,
      },
      { type: "divider" },
      {
        key: ROUTER_PATH.USER_PROFILE,
        icon: <UserOutlined />,
        label: "Thông tin cá nhân",
      },
      {
        key: ROUTER_PATH.USER_BOOKINGS,
        icon: <HistoryOutlined />,
        label: "Lịch sử đặt phòng",
      },
      {
        key: ROUTER_PATH.USER_FAVORITES,
        icon: <HeartOutlined />,
        label: "Danh sách yêu thích",
      },
      { type: "divider" },
      {
        key: "sign-out",
        danger: true,
        icon: <LogoutOutlined />,
        label: "Đăng xuất",
      },
    ],
    [fullName, user?.email],
  );

  const handleAccountMenuClick: MenuProps["onClick"] = ({ key }) => {
    if (key === "sign-out") {
      signOut();
      navigate(ROUTER_PATH.HOME);
      return;
    }

    navigate(key);
  };

  return (
    <Dropdown
      menu={{ items: accountMenuItems, onClick: handleAccountMenuClick }}
      placement="bottom"
      arrow
      align={{ offset: [0, 20] }}
      trigger={["click"]}
      getPopupContainer={(triggerNode) =>
        triggerNode.parentElement ?? triggerNode
      }
    >
      <button type="button" className="avatarTrigger" aria-label="Tài khoản">
        <UserAvatar fullName={fullName} />
      </button>
    </Dropdown>
  );
}
