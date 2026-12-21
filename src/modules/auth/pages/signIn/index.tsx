import { useEffect, useState } from "react";
import { Alert, App as AntdApp, Button, Checkbox, Form, Typography } from "antd";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { FormInput } from "@shared/components/FormInput/formInput";
import { FormPassword } from "@shared/components/FormPassword/formPassword";
import { trimNormalize } from "@/shared/utils/auth-validation";
import { getAuthErrorMessage } from "../../api/auth.errors";
import { AuthLayout } from "../../components/AuthLayout";
import type { LoginRequest, SignInLocationState } from "../../types";

const isAuthPath = (pathname?: string): boolean => {
  if (!pathname) {
    return true;
  }

  return (
    pathname === ROUTER_PATH.SIGNIN ||
    pathname === ROUTER_PATH.SIGNUP ||
    pathname === ROUTER_PATH.FORGOT_PASSWORD ||
    pathname === ROUTER_PATH.OWNER_REGISTER ||
    pathname.startsWith("/auth")
  );
};

export const SignIn = () => {
  const [form] = Form.useForm<LoginRequest>();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();
  const { isAuthenticated, isBootstrapping, isSigningIn, signIn, user } =
    useAuth();
  const [submitError, setSubmitError] = useState("");
  const locationState = location.state as SignInLocationState | null;

  useEffect(() => {
    if (locationState?.email) {
      form.setFieldsValue({ email: locationState.email });
    }
  }, [form, locationState?.email]);

  useEffect(() => {
    if (!isBootstrapping && isAuthenticated && user) {
      const redirectTarget = locationState?.from;
      if (redirectTarget?.pathname && !isAuthPath(redirectTarget.pathname)) {
        const destination = `${redirectTarget.pathname}${redirectTarget.search ?? ""}${redirectTarget.hash ?? ""}`;
        navigate(destination, { replace: true });
      } else {
        navigate(ROUTER_PATH.HOME, { replace: true });
      }
    }
  }, [isAuthenticated, isBootstrapping, locationState?.from, navigate, user]);

  const handleSubmit = async (values: LoginRequest) => {
    setSubmitError("");
    try {
      await signIn({
        email: values.email.trim(),
        password: values.password,
        rememberMe: Boolean(values.rememberMe),
      });
      message.success("Đăng nhập thành công.");

      const redirectTarget = locationState?.from;
      if (redirectTarget?.pathname && !isAuthPath(redirectTarget.pathname)) {
        const destination = `${redirectTarget.pathname}${redirectTarget.search ?? ""}${redirectTarget.hash ?? ""}`;
        navigate(destination, { replace: true });
      } else {
        navigate(ROUTER_PATH.HOME, { replace: true });
      }
    } catch (error) {
      const errorText = getAuthErrorMessage(error);
      setSubmitError(errorText);
      message.error(errorText);
    }
  };

  return (
    <AuthLayout>
      <Typography.Title level={1} className="auth-page__title">
        Đăng nhập
      </Typography.Title>

      {submitError ? (
        <Alert
          className="auth-page__alert"
          title={submitError}
          type="error"
          showIcon
        />
      ) : null}

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={handleSubmit}
        initialValues={{ rememberMe: false }}
      >
        <FormInput
          label="Email"
          name="email"
          type="email"
          size="large"
          vertical
          placeholder="Nhập email"
          formItemProps={{
            normalize: trimNormalize,
            rules: [
              { required: true, message: "Vui lòng nhập email." },
              { type: "email", message: "Email không hợp lệ." },
              { max: 255, message: "Email tối đa 255 ký tự." },
            ],
          }}
        />

        <FormPassword
          label="Mật khẩu"
          name="password"
          size="large"
          vertical
          placeholder="Nhập mật khẩu"
          formItemProps={{
            rules: [
              { required: true, message: "Vui lòng nhập mật khẩu." },
              { min: 6, message: "Mật khẩu cần tối thiểu 6 ký tự." },
              { max: 255, message: "Mật khẩu tối đa 255 ký tự." },
            ],
          }}
        />

        <div className="auth-page__form-row">
          <Form.Item name="rememberMe" valuePropName="checked" noStyle>
            <Checkbox>Ghi nhớ đăng nhập</Checkbox>
          </Form.Item>
          <Link
            className="auth-page__link-button"
            to={ROUTER_PATH.FORGOT_PASSWORD}
          >
            Quên mật khẩu?
          </Link>
        </div>

        <Button
          block
          size="large"
          type="primary"
          htmlType="submit"
          aria-label="Đăng nhập"
          loading={isSigningIn}
          disabled={isSigningIn}
          className="auth-page__submit"
        >
          Đăng nhập
        </Button>
      </Form>

      <Typography.Paragraph className="auth-page__switch">
        Chưa có tài khoản?{" "}
        <Link to={ROUTER_PATH.SIGNUP} state={locationState} replace>
          Đăng ký ngay
        </Link>
      </Typography.Paragraph>

      <Typography.Paragraph className="auth-page__switch">
        Muốn cho thuê địa điểm?{" "}
        <Link to={ROUTER_PATH.OWNER_REGISTER}>Đăng ký làm chủ nhà</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
};

export default SignIn;
