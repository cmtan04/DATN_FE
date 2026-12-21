import { useMemo } from "react";
import { Button, Space } from "antd";
import {
  GlobalOutlined,
  ShopOutlined,
  UserOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { NavLink } from "react-router-dom";
import "./style.scss";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { useAuthModalStore } from "@/shared/stores/authModal.store";
import { scrollToTop } from "@/shared/components/ScrollToTop";
import { NavNotifications } from "./NavNotifications";
import { NavAccountMenu } from "./NavAccountMenu";

export function NavBar() {
  const { user, isAuthenticated, signOut } = useAuth();
  const openAuthModal = useAuthModalStore((s) => s.openAuthModal);

  const navLinks = useMemo(
    () => [
      { key: ROUTER_PATH.LOCATIONS, label: "Khám phá" },
      { key: ROUTER_PATH.MAP, label: "Bản đồ" },
      { key: ROUTER_PATH.SUPPORT, label: "Hỗ trợ" },
    ],
    [],
  );

  const authenticatedActions = (
    <>
      <NavNotifications isAuthenticated={isAuthenticated} userId={user?.id} />
      <NavAccountMenu user={user} signOut={signOut} />
    </>
  );

  return (
    <header className="navbar">
      <div className="inner">
        <NavLink to={ROUTER_PATH.HOME} className="logo" onClick={scrollToTop}>
          <div className="logoIcon">
            <GlobalOutlined />
          </div>
          <span className="logoText">Hostings</span>
        </NavLink>

        <nav>
          <ul className="navMenu">
            {navLinks.map((link) => (
              <li key={link.key}>
                <NavLink to={link.key} end onClick={scrollToTop}>
                  {link.label}
                </NavLink>
              </li>
            ))}
          </ul>
        </nav>

        <Space className="actions" size={8}>
          {isAuthenticated ? (
            authenticatedActions
          ) : (
            <>
              <Button
                onClick={() => openAuthModal("owner-register")}
                icon={<ShopOutlined />}
              >
                Trở thành chủ nhà
              </Button>
              <Button
                block
                type="primary"
                onClick={() => openAuthModal("signin")}
                icon={<UserOutlined />}
              >
                Đăng nhập
              </Button>
              <Button
                onClick={() => openAuthModal("signup")}
                icon={<UserAddOutlined />}
              >
                Đăng ký
              </Button>
            </>
          )}
        </Space>
      </div>
    </header>
  );
}
