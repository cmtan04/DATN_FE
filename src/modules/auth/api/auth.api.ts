import { axiosClient } from "@shared/services/axiosClient";
import { getAccessToken } from "../../../shared/services/auth.storage";
import { AUTH_ENDPOINT } from "./auth.endpoints";
import type {
  AskUnlockInput,
  AuthMessageResponse,
  AuthResponse,
  GetOtpRequest,
  LoginRequest,
  OwnerRegisterRequest,
  OwnerRegisterResponse,
  RegisterRequest,
  ResetPasswordRequest,
  UnlockRequest,
  VerifyEmailRequest,
  VerifyOtpRequest,
} from "../types";

export const authApi = {
  async signIn(payload: LoginRequest) {
    const { data } = await axiosClient.post<AuthResponse>(
      AUTH_ENDPOINT.signIn,
      {
        ...payload,
        audience: "client",
      },
    );
    return data;
  },

  async askUnlock(payload: AskUnlockInput) {
    const { data } = await axiosClient.post<UnlockRequest>(
      AUTH_ENDPOINT.unlockRequests,
      payload,
    );
    return data;
  },

  async signUp(payload: RegisterRequest) {
    const { data } = await axiosClient.post<AuthMessageResponse>(
      AUTH_ENDPOINT.signUp,
      payload,
    );
    return data;
  },

  async verifyEmail(payload: VerifyEmailRequest) {
    const { data } = await axiosClient.post<AuthMessageResponse>(
      AUTH_ENDPOINT.verifyEmail,
      payload,
    );
    return data;
  },

  async ownerRegister(payload: OwnerRegisterRequest) {
    const { data } = await axiosClient.post<OwnerRegisterResponse>(
      AUTH_ENDPOINT.ownerRegister,
      payload,
    );
    return data;
  },

  async getOtp(payload: GetOtpRequest) {
    const { data } = await axiosClient.post<AuthMessageResponse>(
      AUTH_ENDPOINT.getOtp,
      payload,
    );
    return data;
  },

  async verifyOtp(payload: VerifyOtpRequest) {
    const { data } = await axiosClient.post<AuthMessageResponse>(
      AUTH_ENDPOINT.verifyOtp,
      payload,
    );
    return data;
  },

  async resetPassword(payload: ResetPasswordRequest) {
    const { data } = await axiosClient.post<AuthMessageResponse>(
      AUTH_ENDPOINT.resetPassword,
      payload,
    );
    return data;
  },

  async logout(payload: { refreshToken?: string }) {
    const { data } = await axiosClient.post<AuthMessageResponse>(
      AUTH_ENDPOINT.logout,
      payload,
    );
    return data;
  },

  hasAccessToken() {
    return Boolean(getAccessToken());
  },
};
