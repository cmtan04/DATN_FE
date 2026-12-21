import { create } from "zustand";

export type AuthModalMode =
  | "signin"
  | "signup"
  | "owner-register"
  | "owner-upgrade"
  | "forgot-password";

interface AuthModalState {
  mode: AuthModalMode | null;
  prefilledEmail?: string;
  openAuthModal: (mode: AuthModalMode, prefilledEmail?: string) => void;
  closeAuthModal: () => void;
}

export const useAuthModalStore = create<AuthModalState>((set) => ({
  mode: null,
  prefilledEmail: undefined,
  openAuthModal: (mode, prefilledEmail) => set({ mode, prefilledEmail }),
  closeAuthModal: () => set({ mode: null, prefilledEmail: undefined }),
}));
