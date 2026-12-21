import { useMemo } from "react";
import { Dropdown, type MenuProps } from "antd";
import {
  UserOutlined,
  HistoryOutlined,
  HeartOutlined,
  LogoutOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { USER_ROLE, type User } from "@/shared/types/user.types";
import { UserAvatar } from "@/shared/components/UserAvatar";
import { resolveMediaUrl } from "@/shared/utils/media";
import { useAuthModalStore } from "@/shared/stores/authModal.store";
import "./style.scss";

interface NavAccountMenuProps {
  user: User | null;
  signOut: () => Promise<unknown> | void;
}

export function NavAccountMenu({ user, signOut }: NavAccountMenuProps) {
  const navigate = useNavigate();
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);
  const fullName = user?.profile?.fullName ?? "";
  const avatarSrc = user?.profile?.avatarUrl
    ? resolveMediaUrl(user.profile.avatarUrl)
    : undefined;

  const accountMenuItems: MenuProps["items"] = useMemo(() => {
    const items: MenuProps["items"] = [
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
    ];

    if (user?.userRole === USER_ROLE.USER) {
      items.push({
        key: "owner-upgrade",
        icon: <ShopOutlined />,
        label: "Đăng ký làm chủ nhà",
      });
    }

    items.push(
      { type: "divider" },
      {
        key: "sign-out",
        danger: true,
        icon: <LogoutOutlined />,
        label: "Đăng xuất",
      },
    );

    return items;
  }, [fullName, user?.email, user?.userRole]);

  const handleAccountMenuClick: MenuProps["onClick"] = async ({ key }) => {
    if (key === "sign-out") {
      await signOut();
      navigate(ROUTER_PATH.HOME);
      return;
    }

    if (key === "owner-upgrade") {
      openAuthModal("owner-upgrade");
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
        <UserAvatar fullName={fullName} src={avatarSrc} />
      </button>
    </Dropdown>
  );
}
