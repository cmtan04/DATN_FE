import { useState } from "react";
import { Button } from "antd";
import { UserAvatar } from "@/shared/components/UserAvatar";
import {
  UserOutlined,
  LockOutlined,
  TrophyOutlined,
  HistoryOutlined,
} from "@ant-design/icons";
import { useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import "./style.scss";
import { PersonalInfoForm } from "../../components/PersonalInfoForm";
import { ChangePasswordForm } from "../../components/ChangePasswordForm";

type NavKey = "info" | "password";
const RoleOptions = ["Quản trị viên", "Chủ nhà", "Người dùng"];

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

export function ProfilePage() {
  const [activeNav, setActiveNav] = useState<NavKey>("info");
  const { user } = useAuth();
  const navigate = useNavigate();

  const role = user?.userRole ?? 0;
  const roleName = RoleOptions[role] || "Người dùng";

  return (
    <div className="profile-page">
      {/* Hero */}
      <div className="profile-hero">
        <div className="profile-hero__inner">
          <div className="profile-hero__avatar-wrap">
            <UserAvatar
              fullName={user?.profile?.fullName}
              size={96}
              style={{
                border: "3px solid rgba(255,255,255,0.4)",
              }}
            />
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
              <span className={`tier-badge gold`}>
                <TrophyOutlined /> {roleName}
              </span>
            </div>

            <div className="profile-hero__stats">
              {[
                { val: "5", lbl: "Chuyến đã đặt" },
                { val: "3", lbl: "Hoàn thành" },
              ].map(({ val, lbl }) => (
                <div key={lbl} className="profile-hero__stat">
                  <span className="stat-val">{val}</span>
                  <span className="stat-lbl">{lbl}</span>
                </div>
              ))}
            </div>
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

      {/* Content */}
      <div className="profile-content">
        {/* Side nav */}
        <nav className="profile-sidenav">
          {navItems.map((item, idx) => (
            <div key={item.key}>
              <div
                className={`profile-sidenav__item ${activeNav === item.key ? "active" : ""}`}
                onClick={() => setActiveNav(item.key)}
              >
                <span className="nav-icon">{item.icon}</span>
                {item.label}
              </div>
              {idx === 0 && <div className="profile-sidenav__divider" />}
            </div>
          ))}
        </nav>

        {/* Panel */}
        <div className="profile-panel">
          {activeNav === "info" && <PersonalInfoForm user={user} />}
          {activeNav === "password" && <ChangePasswordForm />}
        </div>
      </div>
    </div>
  );
}
