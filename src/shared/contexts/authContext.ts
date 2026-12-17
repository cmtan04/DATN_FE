import { createContext } from "react";
import type {
  AuthMessageResponse,
  AuthRedirectLocation,
  AuthResponse,
  LoginRequest,
  LoginRequiredSource,
  LogoutRequest,
  RegisterRequest,
} from "@modules/auth/types";
import type { User } from "@/shared/types/user.types";

export interface AuthContextValue {
  user: User | null;
  isAuthenticated: boolean;
  isBootstrapping: boolean;
  isSigningIn: boolean;
  isSigningUp: boolean;
  authError: string;
  isLoginRequiredOpen: boolean;
  loginRequiredRoute: AuthRedirectLocation | null;
  loginRequiredSource: LoginRequiredSource | null;
  suppressedLoginRequiredRoute: AuthRedirectLocation | null;
  isSessionExpiredOpen: boolean;
  closeSessionExpiredModal: () => void;
  setUser: (user: User | null) => void;
  signIn: (values: LoginRequest) => Promise<AuthResponse>;
  signUp: (values: RegisterRequest) => Promise<AuthMessageResponse>;
  signOut: (values?: LogoutRequest) => Promise<AuthMessageResponse>;
  openLoginRequired: (
    location: AuthRedirectLocation,
    source?: LoginRequiredSource,
  ) => void;
  closeLoginRequired: () => void;
  resolveBackFromProtected: () => void;
  clearSuppressedLoginRequired: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined,
);
