import { useCallback, useEffect, useMemo, useState, type ReactNode } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { isAxiosError } from "axios";
import { authApi } from "@modules/auth/api/auth.api";
import { getAuthErrorMessage } from "@modules/auth/api/auth.errors";
import {
  clearAuthToken,
  getRefreshToken,
  persistAuthToken,
} from "@/shared/services/auth.storage";
import { ROUTER_PATH } from "@app/router/routes";
import { userApi } from "@modules/user/api/user.api";
import { HOME_QUERY_KEYS } from "@/shared/constants/queryKeys";
import { LOCATION_QUERY_KEYS } from "@modules/location/constants/queryKeys";
import { AUTH_SESSION_EXPIRED_EVENT } from "@/shared/services/axiosClient";
import {
  ADMIN_PORTAL_BLOCKED_MESSAGE,
  isClientPortalUser,
} from "@/shared/utils/auth-validation";
import type {
  AuthMessageResponse,
  AuthRedirectLocation,
  AuthResponse,
  LoginRequest,
  LoginRequiredSource,
  LogoutRequest,
  RegisterRequest,
} from "@modules/auth/types";
import { AuthContext } from "@/shared/contexts/authContext";
import type { User } from "@/shared/types/user.types";

const currentUserQueryKey = ["auth", "current-user"] as const;

interface AuthProviderProps {
  children: ReactNode;
}

export const AuthProvider = ({ children }: AuthProviderProps) => {
  const queryClient = useQueryClient();

  const [hasToken, setHasToken] = useState(() => authApi.hasAccessToken());
  const [authError, setAuthError] = useState("");
  const [isSessionExpiredOpen, setIsSessionExpiredOpen] = useState(false);
  const [loginRequiredRoute, setLoginRequiredRoute] =
    useState<AuthRedirectLocation | null>(null);
  const [loginRequiredSource, setLoginRequiredSource] =
    useState<LoginRequiredSource | null>(null);
  const [suppressedLoginRequiredRoute, setSuppressedLoginRequiredRoute] =
    useState<AuthRedirectLocation | null>(null);

  const currentUserQuery = useQuery({
    queryKey: currentUserQueryKey,
    queryFn: async () => {
      try {
        const fetchedUser = await userApi.getCurrentUser();
        if (!isClientPortalUser(fetchedUser)) {
          clearAuthToken();
          setHasToken(false);
          queryClient.removeQueries({ queryKey: currentUserQueryKey });
          throw new Error(ADMIN_PORTAL_BLOCKED_MESSAGE);
        }
        return fetchedUser;
      } catch (error) {
        if (isAxiosError(error) && error.response?.status === 401) {
          clearAuthToken();
          setHasToken(false);
        }
        throw error;
      }
    },
    enabled: hasToken,
    staleTime: 5 * 60 * 1000,
    retry: false,
  });

  const user = hasToken ? (currentUserQuery.data ?? null) : null;

  const setUser = useCallback(
    (nextUser: User | null) => {
      if (!nextUser) {
        queryClient.setQueryData(currentUserQueryKey, null);
        return;
      }
      queryClient.setQueryData(currentUserQueryKey, nextUser);
    },
    [queryClient],
  );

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
    void queryClient.invalidateQueries({ queryKey: ["map"] });
  }, [queryClient]);

  const clearSessionState = useCallback(() => {
    clearAuthToken();
    setHasToken(false);
    setAuthError("");
    setLoginRequiredRoute(null);
    setLoginRequiredSource(null);
    setSuppressedLoginRequiredRoute(null);
    queryClient.setQueryData(currentUserQueryKey, null);
    queryClient.clear();
  }, [queryClient]);

  const handleAuthSuccess = useCallback(
    (response: AuthResponse) => {
      persistAuthToken(response);
      setHasToken(authApi.hasAccessToken());
      refreshLocationCache();

      if (response.user) {
        queryClient.setQueryData(currentUserQueryKey, response.user);
      } else {
        void queryClient.invalidateQueries({ queryKey: currentUserQueryKey });
      }
    },
    [queryClient, refreshLocationCache],
  );

  const signInMutation = useMutation({
    mutationFn: async (values: LoginRequest): Promise<AuthResponse> => {
      const response = await authApi.signIn(values);

      if (response.user) {
        if (!isClientPortalUser(response.user)) {
          clearAuthToken();
          throw new Error(ADMIN_PORTAL_BLOCKED_MESSAGE);
        }
        return response;
      }

      if (response.accessToken) {
        persistAuthToken(response);
      }

      try {
        const fetchedUser = await userApi.getCurrentUser();
        if (!isClientPortalUser(fetchedUser)) {
          clearAuthToken();
          throw new Error(ADMIN_PORTAL_BLOCKED_MESSAGE);
        }
        return { ...response, user: fetchedUser };
      } catch (error) {
        clearAuthToken();
        setHasToken(false);
        queryClient.setQueryData(currentUserQueryKey, null);
        throw error;
      }
    },
    // Its variables hold the password.
    gcTime: 0,
    onMutate: () => setAuthError(""),
    onSuccess: handleAuthSuccess,
    onError: (error) => {
      clearAuthToken();
      setHasToken(false);
      setAuthError(getAuthErrorMessage(error));
    },
  });

  const signUpMutation = useMutation({
    mutationFn: (values: RegisterRequest) => authApi.signUp(values),
    onMutate: () => setAuthError(""),
    onError: (error) => setAuthError(getAuthErrorMessage(error)),
  });

  const logoutMutation = useMutation({
    mutationFn: (values?: LogoutRequest) =>
      authApi.logout({
        refreshToken: values?.refreshToken ?? getRefreshToken() ?? undefined,
      }),
    onMutate: () => setAuthError(""),
    onSettled: clearSessionState,
  });

  const signIn = useCallback(
    (values: LoginRequest) =>
      signInMutation.mutateAsync(values).finally(() => signInMutation.reset()),
    [signInMutation],
  );

  const signUp = useCallback(
    (values: RegisterRequest) => signUpMutation.mutateAsync(values),
    [signUpMutation],
  );

  const signOut = useCallback(
    async (values?: LogoutRequest): Promise<AuthMessageResponse> => {
      try {
        return await logoutMutation.mutateAsync(values);
      } catch {
        clearSessionState();
        return { message: "Đã đăng xuất." };
      }
    },
    [clearSessionState, logoutMutation],
  );

  const openLoginModal = useCallback(
    (
      location: AuthRedirectLocation,
      source: LoginRequiredSource = "protected-route",
    ) => {
      if (
        location.pathname === ROUTER_PATH.SIGNIN ||
        location.pathname === ROUTER_PATH.SIGNUP ||
        location.pathname === ROUTER_PATH.OWNER_REGISTER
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

  const closeLoginModal = useCallback(() => {
    setLoginRequiredRoute(null);
    setLoginRequiredSource(null);
  }, []);

  const dismissLoginModal = useCallback(() => {
    if (loginRequiredSource === "protected-route") {
      setSuppressedLoginRequiredRoute(loginRequiredRoute);
    }

    setLoginRequiredRoute(null);
    setLoginRequiredSource(null);
  }, [loginRequiredRoute, loginRequiredSource]);

  const clearSuppressedLoginRequired = useCallback(() => {
    setSuppressedLoginRequiredRoute(null);
  }, []);

  useEffect(() => {
    const handleSessionExpired = () => {
      setHasToken(false);
      setIsSessionExpiredOpen(true);
      queryClient.setQueryData(currentUserQueryKey, null);
      queryClient.clear();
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

  const closeExpiredModal = useCallback(() => {
    setIsSessionExpiredOpen(false);
  }, []);

  const contextValue = useMemo(
    () => ({
      user: user as User | null,
      isAuthenticated: Boolean(user || hasToken),
      isBootstrapping: currentUserQuery.isFetching && !currentUserQuery.data,
      setUser,

      isSigningIn: signInMutation.isPending,
      isSigningUp: signUpMutation.isPending,
      authError,

      isLoginRequiredOpen: Boolean(loginRequiredRoute),
      loginRequiredRoute,
      loginRequiredSource,
      suppressedLoginRequiredRoute,
      openLoginRequired: openLoginModal,
      closeLoginRequired: closeLoginModal,
      resolveBackFromProtected: dismissLoginModal,
      clearSuppressedLoginRequired,

      isSessionExpiredOpen,
      closeSessionExpiredModal: closeExpiredModal,

      signIn,
      signUp,
      signOut,
    }),
    [
      user,
      hasToken,
      currentUserQuery.isFetching,
      currentUserQuery.data,
      setUser,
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
