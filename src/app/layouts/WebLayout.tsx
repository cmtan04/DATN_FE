import { Layout } from "antd";
import { Outlet } from "react-router-dom";
import { LoginRequiredModal } from "@/shared/components/LogInRequiredModal/LoginRequiredModal";
import { Footer, NavBar, SessionExpiredModal } from "@shared/components";
import "./webLayout.scss";

export const WebLayout = () => (
  <Layout className="web-layout">
    <NavBar />
    <Layout.Content className="web-layout__content">
      <Outlet />
    </Layout.Content>
    <Footer />
    <LoginRequiredModal />
    <SessionExpiredModal />
  </Layout>
);
