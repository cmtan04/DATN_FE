import { useEffect, useState, type ChangeEvent } from "react";
import { App as AntdApp, Button, Tag } from "antd";
import { UserAvatar } from "@/shared/components/UserAvatar";
import {
  UserOutlined,
  LockOutlined,
  TrophyOutlined,
  HistoryOutlined,
  CameraOutlined,
} from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { uploadImageWithSignature } from "@/shared/services/upload.service";
import { extractApiErrorMessage } from "@/shared/utils/api-error";
import { resolveMediaUrl } from "@/shared/utils/media";
import {
  OWNER_REQUEST_STATUS,
  USER_ROLE,
} from "@/shared/types/user.types";
import "./style.scss";
import { PersonalInfoForm } from "../../components/PersonalInfoForm";
import { ChangePasswordForm } from "../../components/ChangePasswordForm";
import { OwnerUpgradeSection } from "../../components/OwnerUpgradeSection";
import { useUpdateCurrentUser } from "../../hooks/useUpdateCurrentUser";

type NavKey = "info" | "password";

const navItems: {
  key: NavKey;
  icon: React.ReactNode;
  label: string;
}[] = [
  {
    key: "info",
    icon: <UserOutlined />,
    label: "Thông tin cá nhân",
  },
  {
    key: "password",
    icon: <LockOutlined />,
    label: "Đổi mật khẩu",
  },
];

const getRoleLabel = (userRole?: number): string => {
  if (userRole === USER_ROLE.OWNER) {
    return "Chủ nhà";
  }
  return "Người dùng";
};

const getOwnerStatusLabel = (status?: number): string | null => {
  if (status === OWNER_REQUEST_STATUS.PENDING) {
    return "Hồ sơ Chủ nhà: Đang chờ duyệt";
  }
  if (status === OWNER_REQUEST_STATUS.REJECTED) {
    return "Hồ sơ Chủ nhà: Bị từ chối";
  }
  return null;
};

export function ProfilePage() {
  const [activeNav, setActiveNav] = useState<NavKey>("info");
  const [isUploadingAvatar, setIsUploadingAvatar] = useState(false);
  const { user } = useAuth();
  const { updateCurrentUser } = useUpdateCurrentUser();
  const { message } = AntdApp.useApp();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.hash === "#owner-upgrade") {
      document.getElementById("owner-upgrade")?.scrollIntoView?.({
        behavior: "smooth",
      });
    }
  }, [location.hash]);

  const effectiveNav: NavKey =
    location.hash === "#owner-upgrade" ? "info" : activeNav;

  const roleName = getRoleLabel(user?.userRole);
  const ownerStatusLabel = getOwnerStatusLabel(user?.ownerRequestStatus);
  const avatarSrc = user?.profile?.avatarUrl
    ? resolveMediaUrl(user.profile.avatarUrl)
    : undefined;

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) {
      return;
    }

    setIsUploadingAvatar(true);
    let uploadedUrl: string;
    try {
      uploadedUrl = await uploadImageWithSignature(file);
    } catch (error) {
      message.error(
        extractApiErrorMessage(
          error,
          "Không thể cập nhật ảnh đại diện. Vui lòng thử lại.",
        ),
      );
      setIsUploadingAvatar(false);
      return;
    }

    try {
      await updateCurrentUser({ avatarUrl: uploadedUrl });
    } catch {
      // useUpdateCurrentUser onError already displays the extracted backend error toast.
    } finally {
      setIsUploadingAvatar(false);
    }
  };

  return (
    <div className="profile-page">
      <div className="profile-hero">
        <div className="profile-hero__inner">
          <div className="profile-hero__avatar-wrap">
            <UserAvatar
              fullName={user?.profile?.fullName}
              src={avatarSrc}
              size={96}
              style={{
                border: "3px solid rgba(255,255,255,0.4)",
              }}
            />
            <label
              style={{
                display: "inline-flex",
                alignItems: "center",
                gap: 4,
                marginTop: 8,
                fontSize: 12,
                color: "#fff",
                cursor: isUploadingAvatar ? "not-allowed" : "pointer",
                opacity: isUploadingAvatar ? 0.65 : 1,
              }}
            >
              <CameraOutlined />
              <span>{isUploadingAvatar ? "Đang tải..." : "Đổi ảnh"}</span>
              <input
                type="file"
                aria-label="Tải ảnh đại diện"
                accept="image/jpeg,image/png,image/webp"
                disabled={isUploadingAvatar}
                onChange={handleAvatarChange}
                style={{ display: "none" }}
              />
            </label>
          </div>

          <div className="profile-hero__info">
            <div
              style={{
                display: "flex",
                alignItems: "center",
                gap: 12,
                flexWrap: "wrap",
              }}
            >
              <h1>{user?.profile?.fullName}</h1>
              {user ? (
                <span className="tier-badge gold">
                  <TrophyOutlined /> {roleName}
                </span>
              ) : null}
              {ownerStatusLabel ? <Tag color="gold">{ownerStatusLabel}</Tag> : null}
            </div>

            {user?.email ? (
              <div style={{ color: "rgba(255,255,255,0.85)", marginTop: 6 }}>
                {user.email}
              </div>
            ) : null}
          </div>

          <div
            style={{
              marginLeft: "auto",
              display: "flex",
              gap: 10,
              flexShrink: 0,
            }}
          >
            <Button
              icon={<HistoryOutlined />}
              ghost
              onClick={() => navigate(ROUTER_PATH.USER_BOOKINGS)}
            >
              Lịch sử đặt phòng
            </Button>
          </div>
        </div>
      </div>

      <div className="profile-content">
        <nav className="profile-sidenav">
          {navItems.map((item, idx) => (
            <div key={item.key}>
              <div
                className={`profile-sidenav__item ${effectiveNav === item.key ? "active" : ""}`}
                onClick={() => {
                  setActiveNav(item.key);
                  if (location.hash) {
                    navigate(location.pathname, { replace: true });
                  }
                }}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </div>
              {idx === 0 && <div className="profile-sidenav__divider" />}
            </div>
          ))}
        </nav>

        <div className="profile-panel">
          {effectiveNav === "info" && (
            <>
              <PersonalInfoForm user={user} />
              <OwnerUpgradeSection user={user} />
            </>
          )}
          {effectiveNav === "password" && <ChangePasswordForm />}
        </div>
      </div>
    </div>
  );
}
