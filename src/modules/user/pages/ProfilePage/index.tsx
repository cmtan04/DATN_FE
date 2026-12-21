import { useEffect, useState, type ChangeEvent } from "react";
import { App as AntdApp, Button, Tag } from "antd";
import { UserAvatar } from "@/shared/components/UserAvatar";
import {
  UserOutlined,
  LockOutlined,
  HistoryOutlined,
  CameraOutlined,
  ShopOutlined,
} from "@ant-design/icons";
import { useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { useAuthModalStore } from "@/shared/stores/authModal.store";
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
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);
  const { updateCurrentUser } = useUpdateCurrentUser();
  const { message } = AntdApp.useApp();
  const navigate = useNavigate();
  const location = useLocation();

  useEffect(() => {
    if (location.hash === "#owner-upgrade") {
      openAuthModal("owner-upgrade");
    }
  }, [location.hash, openAuthModal]);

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
      <header className="profile-hero">
        <div className="profile-hero__inner">
          <div className="profile-hero__avatar-wrap">
            <UserAvatar
              fullName={user?.profile?.fullName}
              src={avatarSrc}
              size={84}
              style={{
                border: "2px solid #e4e4e7",
              }}
            />
            <label
              className={`profile-hero__avatar-upload${
                isUploadingAvatar ? " is-loading" : ""
              }`}
            >
              <CameraOutlined />
              <span>{isUploadingAvatar ? "Đang tải..." : "Đổi ảnh"}</span>
              <input
                type="file"
                aria-label="Tải ảnh đại diện"
                accept="image/jpeg,image/png,image/webp"
                hidden
                disabled={isUploadingAvatar}
                onChange={(e) => void handleAvatarChange(e)}
              />
            </label>
          </div>

          <div className="profile-hero__info">
            <h1>{user?.profile?.fullName || "Tài khoản của bạn"}</h1>
            <p className="profile-hero__email">{user?.email}</p>
            <div className="profile-hero__tags">
              <Tag color="default" style={{ margin: 0, fontWeight: 600 }}>
                {roleName}
              </Tag>
              {ownerStatusLabel && (
                <Tag
                  color={
                    user?.ownerRequestStatus === OWNER_REQUEST_STATUS.PENDING
                      ? "processing"
                      : "error"
                  }
                  style={{ margin: 0, fontWeight: 600 }}
                >
                  {ownerStatusLabel}
                </Tag>
              )}
            </div>
          </div>

          <div className="profile-hero__actions">
            <Button
              icon={<HistoryOutlined />}
              onClick={() => navigate(ROUTER_PATH.USER_BOOKINGS)}
            >
              Lịch sử đặt phòng
            </Button>
          </div>
        </div>
      </header>

      <div className="profile-content">
        <aside className="profile-sidenav">
          {navItems.map((item) => (
            <button
              key={item.key}
              type="button"
              className={`profile-sidenav__item${
                activeNav === item.key ? " is-active" : ""
              }`}
              onClick={() => setActiveNav(item.key)}
            >
              {item.icon}
              <span>{item.label}</span>
            </button>
          ))}

          {user?.userRole === USER_ROLE.USER && (
            <div className="profile-sidenav__upgrade">
              <Button
                block
                icon={<ShopOutlined />}
                onClick={() => openAuthModal("owner-upgrade")}
              >
                Đăng ký làm chủ nhà
              </Button>
            </div>
          )}
        </aside>

        <main className="profile-panel">
          {activeNav === "info" ? (
            <PersonalInfoForm user={user} />
          ) : (
            <ChangePasswordForm />
          )}
        </main>
      </div>
    </div>
  );
}
