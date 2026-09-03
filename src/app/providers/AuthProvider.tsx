import { useCallback, useEffect, useMemo, useState } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { authApi } from "@modules/auth/api/auth.api";
import { getAuthErrorMessage } from "@modules/auth/api/auth.errors";
import {
  clearAuthToken,
  persistAuthToken,
} from "@/shared/services/auth.storage";
import { ROUTER_PATH } from "@app/router";
import { userApi } from "@modules/user/api/user.api";
import { HOME_QUERY_KEYS } from "@/shared/constants/queryKeys";
import { LOCATION_QUERY_KEYS } from "@modules/location/constants/queryKeys";
import { AUTH_SESSION_EXPIRED_EVENT } from "@/shared/services/axiosClient";
import type {
  AuthRedirectLocation,
  AuthResponse,
  LoginRequest,
  LoginRequiredSource,
  RegisterRequest,
  LogoutRequest,
} from "@modules/auth/types";
import { AuthContext } from "@/shared/contexts/authContext";
import type { User } from "@/shared/types/user.types";
import type { ReactNode } from "react";

const currentUserQueryKey = ["auth", "current-user"] as const;

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const queryClient = useQueryClient();

  // -------------------------------------------------------------
  // 1. STATE QUẢN LÝ THÔNG TIN PHIÊN VÀ USER
  // -------------------------------------------------------------
  const [user, setUser] = useState<User | null>(null);
  const [hasToken, setHasToken] = useState(() => authApi.hasAccessToken());
  const [authError, setAuthError] = useState("");

  // -------------------------------------------------------------
  // 2. STATE QUẢN LÝ MODAL & ĐIỀU HƯỚNG
  // -------------------------------------------------------------
  const [isSessionExpiredOpen, setIsSessionExpiredOpen] = useState(false);
  const [loginRequiredRoute, setLoginRequiredRoute] =
    useState<AuthRedirectLocation | null>(null);
  const [loginRequiredSource, setLoginRequiredSource] =
    useState<LoginRequiredSource | null>(null);
  const [suppressedLoginRequiredRoute, setSuppressedLoginRequiredRoute] =
    useState<AuthRedirectLocation | null>(null);

  // -------------------------------------------------------------
  // 3. BOOTSTRAP USER TỪ ACCESS TOKEN ĐÃ LƯU
  // -------------------------------------------------------------
  // Khi khởi động hoặc F5, nếu có token nhưng chưa có user trong memory,
  // query này sẽ gọi API lấy profile. Nếu token hết hạn (401), chủ động xóa token.
  const currentUserQuery = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: async () => {
      try {
        return await userApi.getCurrentUser();
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          clearAuthToken();
          setHasToken(false);
          setUser(null);
        }
        throw error;
      }
    },
    enabled: hasToken && !user,
    retry: false,
  });

  // Đồng bộ user state khi query trả về dữ liệu profile thành công
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setUser(currentUserQuery.data ?? null);
  }, [currentUserQuery.data]);

  // -------------------------------------------------------------
  // 4. CÁC HÀM TIỆN ÍCH XỬ LÝ PHIÊN & CACHE (SESSION HELPERS)
  // -------------------------------------------------------------

  /** Lưu access/refresh token vào localStorage và cập nhật cờ hasToken */
  const saveSession = useCallback((response: AuthResponse) => {
    persistAuthToken(response);
    setHasToken(authApi.hasAccessToken());
  }, []);

  /** Vô hiệu hóa các query danh sách địa điểm để cập nhật trạng thái yêu thích theo user */
  const refreshLocationCache = useCallback(() => {
    void queryClient.invalidateQueries({
      queryKey: HOME_QUERY_KEYS.featuredLocations,
    });
    void queryClient.invalidateQueries({
      queryKey: HOME_QUERY_KEYS.newLocations,
    });
    void queryClient.invalidateQueries({
      queryKey: LOCATION_QUERY_KEYS.all,
    });
  }, [queryClient]);

  /** Dọn dẹp toàn bộ dữ liệu phiên khi đăng xuất hoặc hết hạn phiên */
  const clearSessionState = useCallback(() => {
    clearAuthToken();
    setHasToken(false);
    setUser(null);
    setAuthError("");
    setLoginRequiredRoute(null);
    setLoginRequiredSource(null);
    setSuppressedLoginRequiredRoute(null);
    queryClient.removeQueries({ queryKey: currentUserQueryKey });
  }, [queryClient]);

  /**
   * Xử lý sau khi đăng nhập / đăng ký thành công:
   * 1. Lưu token vào storage
   * 2. Vô hiệu hóa cache các query phụ thuộc auth (địa điểm, yêu thích)
   * 3. Lưu thông tin user vào state và query cache
   */
  const handleAuthSuccess = useCallback(
    (response: AuthResponse) => {
      saveSession(response);
      refreshLocationCache();

      if (response.user) {
        setUser(response.user);
        queryClient.setQueryData(currentUserQueryKey, response.user);
      } else {
        void queryClient.invalidateQueries({ queryKey: currentUserQueryKey });
      }
    },
    [queryClient, refreshLocationCache, saveSession],
  );

  // -------------------------------------------------------------
  // 5. CÁC MUTATION XÁC THỰC (MUTATIONS & ACTIONS)
  // -------------------------------------------------------------

  // Đăng nhập
  const signInMutation = useMutation({
    mutationFn: (values: LoginRequest) => authApi.signIn(values),
    onMutate: () => setAuthError(""),
    onSuccess: handleAuthSuccess,
    onError: (error) => setAuthError(getAuthErrorMessage(error)),
  });

  // Đăng ký tài khoản
  const signUpMutation = useMutation({
    mutationFn: (values: RegisterRequest) => authApi.signUp(values),
    onMutate: () => setAuthError(""),
    onSuccess: handleAuthSuccess,
    onError: (error) => setAuthError(getAuthErrorMessage(error)),
  });

  // Đăng xuất
  const logoutMutation = useMutation({
    mutationFn: (values?: LogoutRequest) => authApi.logout(values || {}),
    onMutate: () => setAuthError(""),
    onSuccess: clearSessionState,
    onError: (error) => setAuthError(getAuthErrorMessage(error)),
  });

  // Action methods gọi từ UI
  const signIn = useCallback(
    (values: LoginRequest) => signInMutation.mutateAsync(values),
    [signInMutation],
  );

  const signUp = useCallback(
    (values: RegisterRequest) => signUpMutation.mutateAsync(values),
    [signUpMutation],
  );

  const signOut = useCallback(
    (values?: LogoutRequest) => logoutMutation.mutateAsync(values || {}),
    [logoutMutation],
  );

  // -------------------------------------------------------------
  // 6. QUẢN LÝ MODAL YÊU CẦU ĐĂNG NHẬP (LOGIN REQUIRED MODAL)
  // -------------------------------------------------------------

  /** Mở modal yêu cầu đăng nhập khi người dùng cố truy cập route hoặc tính năng cần auth */
  const openLoginModal = useCallback(
    (
      location: AuthRedirectLocation,
      source: LoginRequiredSource = "protected-route",
    ) => {
      if (
        location.pathname === ROUTER_PATH.SIGNIN ||
        location.pathname === ROUTER_PATH.SIGNUP
      ) {
        return;
      }

      setLoginRequiredSource(source);
      setLoginRequiredRoute((currentRoute) => {
        if (
          currentRoute?.pathname === location.pathname &&
          currentRoute?.search === location.search &&
          currentRoute?.hash === location.hash
        ) {
          return currentRoute;
        }

        return location;
      });
    },
    [],
  );

  /** Đóng modal yêu cầu đăng nhập */
  const closeLoginModal = useCallback(() => {
    setLoginRequiredRoute(null);
    setLoginRequiredSource(null);
  }, []);

  /** Xử lý khi người dùng hủy / bấm quay lại từ modal yêu cầu đăng nhập */
  const dismissLoginModal = useCallback(() => {
    if (loginRequiredSource === "protected-route") {
      setSuppressedLoginRequiredRoute(loginRequiredRoute);
    }

    setLoginRequiredRoute(null);
    setLoginRequiredSource(null);
  }, [loginRequiredRoute, loginRequiredSource]);

  /** Xóa cờ chặn modal yêu cầu đăng nhập */
  const clearSuppressedLoginRequired = useCallback(() => {
    setSuppressedLoginRequiredRoute(null);
  }, []);

  // -------------------------------------------------------------
  // 7. QUẢN LÝ MODAL HẾT HẠN PHIÊN (SESSION EXPIRED)
  // -------------------------------------------------------------

  // Lắng nghe sự kiện hết hạn phiên từ axiosClient (khi refresh token thất bại)
  useEffect(() => {
    const handleSessionExpired = () => {
      setUser(null);
      setHasToken(false);
      setIsSessionExpiredOpen(true);
      queryClient.removeQueries({ queryKey: currentUserQueryKey });
    };

    window.addEventListener(
      AUTH_SESSION_EXPIRED_EVENT,
      handleSessionExpired,
    );
    return () => {
      window.removeEventListener(
        AUTH_SESSION_EXPIRED_EVENT,
        handleSessionExpired,
      );
    };
  }, [queryClient]);

  /** Đóng modal thông báo hết hạn phiên làm việc */
  const closeExpiredModal = useCallback(() => {
    setIsSessionExpiredOpen(false);
  }, []);

  // -------------------------------------------------------------
  // 8. TỔNG HỢP CONTEXT VALUE
  // -------------------------------------------------------------
  const contextValue = useMemo(
    () => ({
      // State người dùng & phiên
      user: user as User | null,
      isAuthenticated: Boolean(user || hasToken),
      isBootstrapping: currentUserQuery.isFetching,
      setUser,

      // Trạng thái mutation & lỗi
      isSigningIn: signInMutation.isPending,
      isSigningUp: signUpMutation.isPending,
      authError,

      // Modal yêu cầu đăng nhập
      isLoginRequiredOpen: Boolean(loginRequiredRoute),
      loginRequiredRoute,
      loginRequiredSource,
      suppressedLoginRequiredRoute,
      openLoginRequired: openLoginModal,
      closeLoginRequired: closeLoginModal,
      resolveBackFromProtected: dismissLoginModal,
      clearSuppressedLoginRequired,

      // Modal hết hạn phiên
      isSessionExpiredOpen,
      closeSessionExpiredModal: closeExpiredModal,

      // Các thao tác xác thực
      signIn,
      signUp,
      signOut,
    }),
    [
      user,
      hasToken,
      currentUserQuery.isFetching,
      signInMutation.isPending,
      signUpMutation.isPending,
      authError,
      loginRequiredRoute,
      loginRequiredSource,
      suppressedLoginRequiredRoute,
      openLoginModal,
      closeLoginModal,
      dismissLoginModal,
      clearSuppressedLoginRequired,
      isSessionExpiredOpen,
      closeExpiredModal,
      signIn,
      signUp,
      signOut,
    ],
  );

  return (
    <AuthContext.Provider value={contextValue}>{children}</AuthContext.Provider>
  );
};

