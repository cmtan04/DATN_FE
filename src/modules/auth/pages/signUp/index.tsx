import { useEffect, useState } from "react";
import {
  Alert,
  App as AntdApp,
  Button,
  Checkbox,
  Form,
  Input,
  Steps,
  Typography,
} from "antd";
import { Link, useLocation, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { FormInput } from "@shared/components/FormInput/formInput";
import { FormPassword } from "@shared/components/FormPassword/formPassword";
import {
  OTP_REGEX,
  PASSWORD_REGEX,
  PHONE_REGEX,
  trimNormalize,
} from "@/shared/utils/auth-validation";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage } from "../../api/auth.errors";
import { AuthLayout } from "../../components/AuthLayout";
import type { SignInLocationState, SignUpFormValues } from "../../types";

const InputOtp = Input.OTP;

type SignUpStep = "register" | "otp";

export const SignUp = () => {
  const [form] = Form.useForm<SignUpFormValues>();
  const [otpForm] = Form.useForm<{ otp: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { message } = AntdApp.useApp();
  const { isAuthenticated, isBootstrapping, isSigningUp, signUp, user } =
    useAuth();
  const locationState = location.state as SignInLocationState | null;

  const [step, setStep] = useState<SignUpStep>("register");
  const [registeredEmail, setRegisteredEmail] = useState("");
  const [errorMessage, setErrorMessage] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isResendingOtp, setIsResendingOtp] = useState(false);

  useEffect(() => {
    if (!isBootstrapping && isAuthenticated && user) {
      navigate(ROUTER_PATH.HOME, { replace: true });
    }
  }, [isAuthenticated, isBootstrapping, navigate, user]);

  useEffect(() => {
    if (countdown <= 0) {
      return;
    }

    const timer = window.setInterval(() => {
      setCountdown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);

    return () => window.clearInterval(timer);
  }, [countdown]);

  const handleSubmitRegister = async (values: SignUpFormValues) => {
    setErrorMessage("");
    const email = values.email.trim();
    try {
      const response = await signUp({
        fullName: values.fullName.trim(),
        email,
        phoneNumber: values.phoneNumber.trim(),
        password: values.password,
      });

      setRegisteredEmail(email);
      setStep("otp");
      setCountdown(60);
      otpForm.resetFields();
      message.success(
        response?.message ||
          "Đăng ký thành công. Vui lòng nhập mã OTP gửi về email để kích hoạt tài khoản.",
      );
    } catch (error) {
      const errText = getAuthErrorMessage(error);
      setErrorMessage(errText);
      message.error(errText);
    }
  };

  const handleVerifyEmail = async (values: { otp: string }) => {
    setErrorMessage("");
    setIsVerifyingOtp(true);
    try {
      const response = await authApi.verifyEmail({
        email: registeredEmail,
        otp: values.otp.trim(),
      });

      message.success(
        response?.message ||
          "Xác thực email thành công. Bạn có thể đăng nhập ngay bây giờ.",
      );
      navigate(ROUTER_PATH.SIGNIN, {
        state: { email: registeredEmail, from: locationState?.from },
        replace: true,
      });
    } catch (error) {
      const errText = getAuthErrorMessage(error);
      setErrorMessage(errText);
      message.error(errText);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleResendOtp = async () => {
    if (!registeredEmail || countdown > 0) {
      return;
    }

    setErrorMessage("");
    setIsResendingOtp(true);
    try {
      await authApi.getOtp({ email: registeredEmail, purpose: "REG" });
      setCountdown(60);
      message.success("Mã OTP mới đã được gửi đến email.");
    } catch (error) {
      const errText = getAuthErrorMessage(error);
      setErrorMessage(errText);
      message.error(errText);
    } finally {
      setIsResendingOtp(false);
    }
  };

  const handleBackToEdit = () => {
    setErrorMessage("");
    setRegisteredEmail("");
    setCountdown(0);
    otpForm.resetFields();
    setStep("register");
  };

  return (
    <AuthLayout>
      <Typography.Title level={1} className="auth-page__title">
        Đăng ký
      </Typography.Title>

      <Steps
        className="auth-page__steps"
        current={step === "register" ? 0 : 1}
        size="small"
        items={[{ title: "Thông tin" }, { title: "Xác thực OTP" }]}
      />

      {errorMessage ? (
        <Alert
          className="auth-page__alert"
          title={errorMessage}
          type="error"
          showIcon
        />
      ) : null}

      {step === "otp" ? (
        <Form
          form={otpForm}
          layout="vertical"
          requiredMark={false}
          onFinish={handleVerifyEmail}
        >
          <Typography.Paragraph className="auth-page__subtitle">
            Nhập mã OTP 6 chữ số đã gửi đến <strong>{registeredEmail}</strong> để
            kích hoạt tài khoản.
          </Typography.Paragraph>

          <Form.Item
            label="Mã xác thực OTP"
            name="otp"
            normalize={trimNormalize}
            validateFirst
            rules={[
              { required: true, message: "Vui lòng nhập đủ 6 số OTP." },
              {
                pattern: OTP_REGEX,
                message: "Mã OTP phải bao gồm đúng 6 chữ số.",
              },
            ]}
          >
            <InputOtp
              length={6}
              size="large"
              formatter={(value) => value.replace(/\D/g, "")}
              style={{ width: "100%", justifyContent: "center" }}
            />
          </Form.Item>

          <Button
            block
            size="large"
            type="primary"
            htmlType="submit"
            loading={isVerifyingOtp}
            disabled={isVerifyingOtp || isResendingOtp}
            className="auth-page__submit"
          >
            Xác thực email
          </Button>

          <div
            style={{
              display: "flex",
              justifyContent: "space-between",
              marginTop: 8,
            }}
          >
            <Button
              type="link"
              loading={isResendingOtp}
              disabled={countdown > 0 || isVerifyingOtp || isResendingOtp}
              onClick={handleResendOtp}
            >
              {countdown > 0 ? `Gửi lại OTP (${countdown}s)` : "Gửi lại OTP"}
            </Button>

            <Button
              type="link"
              disabled={isVerifyingOtp}
              onClick={handleBackToEdit}
            >
              Quay lại chỉnh sửa email
            </Button>
          </div>
        </Form>
      ) : (
        <Form
          form={form}
          layout="vertical"
          requiredMark={false}
          onFinish={handleSubmitRegister}
        >
          <FormInput
            label="Họ tên"
            name="fullName"
            size="large"
            vertical
            placeholder="Nhập họ tên"
            formItemProps={{
              validateFirst: true,
              rules: [
                { required: true, message: "Vui lòng nhập họ tên." },
                {
                  whitespace: true,
                  message: "Họ tên không được chỉ chứa khoảng trắng.",
                },
                { max: 255, message: "Họ tên tối đa 255 ký tự." },
              ],
            }}
          />

          <FormInput
            label="Email"
            name="email"
            type="email"
            size="large"
            vertical
            placeholder="Nhập email"
            formItemProps={{
              normalize: trimNormalize,
              validateFirst: true,
              rules: [
                { required: true, message: "Vui lòng nhập email." },
                { type: "email", message: "Email không hợp lệ." },
                { max: 255, message: "Email tối đa 255 ký tự." },
              ],
            }}
          />

          <FormInput
            label="Số điện thoại"
            name="phoneNumber"
            type="tel"
            size="large"
            vertical
            placeholder="Nhập số điện thoại"
            formItemProps={{
              normalize: trimNormalize,
              validateFirst: true,
              rules: [
                { required: true, message: "Vui lòng nhập số điện thoại." },
                { max: 50, message: "Số điện thoại tối đa 50 ký tự." },
                {
                  pattern: PHONE_REGEX,
                  message:
                    "Số điện thoại Việt Nam phải bắt đầu bằng 0 hoặc +84 (9–11 số).",
                },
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
              validateFirst: true,
              rules: [
                { required: true, message: "Vui lòng nhập mật khẩu." },
                { min: 6, message: "Mật khẩu cần tối thiểu 6 ký tự." },
                { max: 255, message: "Mật khẩu tối đa 255 ký tự." },
                {
                  pattern: PASSWORD_REGEX,
                  message:
                    "Mật khẩu phải chứa ít nhất 1 chữ cái và 1 chữ số.",
                },
              ],
            }}
          />

          <FormPassword
            label="Xác nhận mật khẩu"
            name="confirmPassword"
            size="large"
            vertical
            placeholder="Nhập lại mật khẩu"
            formItemProps={{
              dependencies: ["password"],
              rules: [
                { required: true, message: "Vui lòng xác nhận mật khẩu." },
                ({ getFieldValue }) => ({
                  validator(_, value: string | undefined) {
                    if (!value || getFieldValue("password") === value) {
                      return Promise.resolve();
                    }

                    return Promise.reject(
                      new Error("Mật khẩu xác nhận không khớp."),
                    );
                  },
                }),
              ],
            }}
          />

          <Form.Item
            name="termsAccepted"
            valuePropName="checked"
            rules={[
              {
                validator: (_, value: boolean | undefined) =>
                  value
                    ? Promise.resolve()
                    : Promise.reject(
                        new Error("Vui lòng đồng ý với điều khoản."),
                      ),
              },
            ]}
          >
            <Checkbox>Tôi đồng ý với điều khoản sử dụng</Checkbox>
          </Form.Item>

          <Button
            block
            size="large"
            type="primary"
            htmlType="submit"
            loading={isSigningUp}
            disabled={isSigningUp}
            className="auth-page__submit"
          >
            Đăng ký
          </Button>
        </Form>
      )}

      <Typography.Paragraph className="auth-page__switch">
        Đã có tài khoản?{" "}
        <Link to={ROUTER_PATH.SIGNIN} state={locationState} replace>
          Đăng nhập
        </Link>
      </Typography.Paragraph>

      <Typography.Paragraph className="auth-page__switch">
        Muốn cho thuê địa điểm?{" "}
        <Link to={ROUTER_PATH.OWNER_REGISTER}>Đăng ký làm chủ nhà</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
};

export default SignUp;
