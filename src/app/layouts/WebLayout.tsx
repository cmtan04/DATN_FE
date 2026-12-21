import { Layout } from "antd";
import { Outlet } from "react-router-dom";
import {
  Footer,
  LoginRequiredModal,
  NavBar,
  SessionExpiredModal,
} from "@shared/components";
import { AuthModal } from "@modules/auth/components/AuthModal";
import { MockModeBanner } from "@shared/components/MockModeBanner";
import "./webLayout.scss";

export const WebLayout = () => (
  <Layout className="web-layout">
    <NavBar />
    <Layout.Content className="web-layout__content">
      <Outlet />
    </Layout.Content>
    <Footer />
    <AuthModal />
    <LoginRequiredModal />
    <SessionExpiredModal />
    <MockModeBanner />
  </Layout>
);
