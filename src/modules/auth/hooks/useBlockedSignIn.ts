import { App as AntdApp, type FormInstance } from "antd";
import { useEffect, useRef, useState } from "react";
import { useAuth } from "@shared/hooks/useAuth";
import {
  getAccountLock,
  getAuthErrorMessage,
  isUnanswered,
} from "../api/auth.errors";
import type { BlockedAccountProps } from "../components/BlockedAccount";
import type { AccountLock, LoginRequest } from "../types";

interface Options {
  /** The sign-in form, which keeps its values while it is not shown. */
  form: FormInstance;
  onSignedIn: () => void;
  onFailed?: (errorText: string) => void;
}

/** Signing in, and what to show instead of the form when the account is locked. */
export const useBlockedSignIn = ({ form, onSignedIn, onFailed }: Options) => {
  const { message } = AntdApp.useApp();
  const { signIn, isSigningIn } = useAuth();
  const [error, setError] = useState("");
  // In memory only: asking for unlocking needs the password again.
  const [blocked, setBlocked] = useState<{
    credentials: LoginRequest;
    lock: AccountLock;
    isStillLocked: boolean;
  }>();
  const wasBlocked = useRef(false);

  useEffect(() => {
    if (wasBlocked.current && !blocked) form.focusField("email");
    wasBlocked.current = Boolean(blocked);
  }, [blocked, form]);

  const submit = async (values: LoginRequest) => {
    const credentials: LoginRequest = {
      email: values.email.trim(),
      password: values.password,
      rememberMe: Boolean(values.rememberMe),
    };
    setError("");
    try {
      await signIn(credentials);
    } catch (failure) {
      const lock = getAccountLock(failure);
      if (lock) {
        form.setFieldValue("password", undefined);
        setBlocked({ credentials, lock, isStillLocked: Boolean(blocked) });
        return;
      }
      if (!isUnanswered(failure)) setBlocked(undefined);
      const errorText = getAuthErrorMessage(failure);
      setError(errorText);
      onFailed?.(errorText);
      return;
    }
    message.success("Đăng nhập thành công.");
    onSignedIn();
  };

  const blockedProps: BlockedAccountProps | undefined = blocked && {
    ...blocked,
    isChecking: isSigningIn,
    onAsk: () => {
      setError("");
      setBlocked({ ...blocked, isStillLocked: false });
    },
    onAsked: (unlockRequest) =>
      setBlocked({
        ...blocked,
        lock: { ...blocked.lock, unlockRequest },
        isStillLocked: false,
      }),
    onCheck: () => void submit(blocked.credentials),
    onLeave: () => {
      setError("");
      form.setFieldsValue({ email: "", password: "" });
      setBlocked(undefined);
    },
  };

  return { submit, error, isSigningIn, blockedProps };
};
