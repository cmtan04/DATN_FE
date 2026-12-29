import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { App as AntdApp, ConfigProvider } from "antd";
import type { ThemeConfig } from "antd";
import viVN from "antd/es/locale/vi_VN";
import dayjs from "dayjs";
import "dayjs/locale/vi";
import { AuthProvider } from "./AuthProvider";
import { NotificationStream } from "./NotificationStream";
import type { ReactNode } from "react";

dayjs.locale("vi");

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      // Going back to a page or filter seen a moment ago shows it as it was.
      staleTime: 30_000,
    },
  },
});

const appTheme: ThemeConfig = {
  token: {
    colorPrimary: "#e11d48",
    colorPrimaryActive: "#9f1239",
    colorPrimaryHover: "#be123c",
    colorInfo: "#2563eb",
    colorSuccess: "#16a34a",
    colorWarning: "#f59e0b",
    colorError: "#dc2626",
    colorBgBase: "#ffffff",
    colorBgContainer: "#ffffff",
    colorBgLayout: "#fafafa",
    colorTextBase: "#09090b",
    colorTextSecondary: "#52525b",
    colorBorder: "#e4e4e7",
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
      <ConfigProvider theme={appTheme} locale={viVN}>
        <AntdApp>{children}</AntdApp>
      </ConfigProvider>
    </AuthProvider>
  </QueryClientProvider>
);
