import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, ConfigProvider } from "antd";
import type { ThemeConfig } from "antd";
import { AuthProvider } from "./AuthProvider";
import { NotificationStream } from "./NotificationStream";
import { MockModeBanner } from "@shared/components/MockModeBanner";
import type { ReactNode } from "react";

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
    },
  },
});

const appTheme: ThemeConfig = {
  token: {
    colorPrimary: "#0f766e",
    colorPrimaryActive: "#115e59",
    colorPrimaryHover: "#14b8a6",
    colorInfo: "#0284c7",
    colorSuccess: "#16a34a",
    colorWarning: "#f59e0b",
    colorError: "#dc2626",
    colorBgBase: "#fafaf9",
    colorBgContainer: "#ffffff",
    colorBgLayout: "#fafaf9",
    colorTextBase: "#0f172a",
    colorTextSecondary: "#475569",
    colorBorder: "#e2e8f0",
    borderRadius: 10,
    borderRadiusLG: 16,
    fontFamily: '"Inter", system-ui, -apple-system, sans-serif',
  },
  components: {
    Button: {
      fontWeight: 600,
      controlHeight: 40,
    },
    Card: {
      borderRadiusLG: 16,
    },
  },
};

interface AppProviderProps {
  children: ReactNode;
}

export const AppProvider = ({ children }: AppProviderProps) => (
  <QueryClientProvider client={queryClient}>
    <AuthProvider>
      <NotificationStream />
      <ConfigProvider theme={appTheme}>
        <AntdApp>
          <MockModeBanner />
          {children}
        </AntdApp>
      </ConfigProvider>
    </AuthProvider>
  </QueryClientProvider>
);
