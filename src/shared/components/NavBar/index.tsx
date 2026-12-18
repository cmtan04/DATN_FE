import { useMemo } from "react";
import { Button, Space } from "antd";
import {
  GlobalOutlined,
  ShopOutlined,
  UserOutlined,
  UserAddOutlined,
} from "@ant-design/icons";
import { NavLink, useNavigate } from "react-router-dom";
import "./style.scss";
import { ROUTER_PATH } from "@/app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { scrollToTop } from "@/shared/components/ScrollToTop";
import { NavNotifications } from "./NavNotifications";
import { NavAccountMenu } from "./NavAccountMenu";

export function NavBar() {
  const navigate = useNavigate();
  const { user, isAuthenticated, signOut } = useAuth();

  const navLinks = useMemo(
    () => [
      { key: ROUTER_PATH.LOCATIONS, label: "Khám phá" },
      { key: ROUTER_PATH.MAP, label: "Bản đồ" },
      { key: ROUTER_PATH.SUPPORT, label: "Hỗ trợ" },
    ],
    [],
  );

  const handleNavigate = (path: string) => {
    navigate(path);
  };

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
                onClick={() => handleNavigate(ROUTER_PATH.OWNER_REGISTER)}
                icon={<ShopOutlined />}
              >
                Trở thành chủ nhà
              </Button>
              <Button
                block
                type="primary"
                onClick={() => handleNavigate(ROUTER_PATH.SIGNIN)}
                icon={<UserOutlined />}
              >
                Đăng nhập
              </Button>
              <Button
                onClick={() => handleNavigate(ROUTER_PATH.SIGNUP)}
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
