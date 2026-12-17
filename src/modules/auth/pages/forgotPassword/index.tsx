import {
  Alert,
  App as AntdApp,
  Button,
  Form,
  Input,
  Steps,
  Typography,
} from "antd";
import { Link, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { FormInput } from "@shared/components/FormInput/formInput";
import { FormPassword } from "@shared/components/FormPassword/formPassword";
import {
  OTP_REGEX,
  PASSWORD_REGEX,
  trimNormalize,
} from "@/shared/utils/auth-validation";
import { AuthLayout } from "../../components/AuthLayout";
import { useForgotPasswordFlow } from "../../hooks/useForgotPasswordFlow";
import type {
  GetOtpRequest,
  ResetPasswordRequest,
  VerifyOtpRequest,
} from "../../types";

const InputOtp = Input.OTP;

export const ForgotPassword = () => {
  const [emailForm] = Form.useForm<{ email: string }>();
  const [otpForm] = Form.useForm<{ otp: string }>();
  const [resetForm] = Form.useForm<{
    password: string;
    confirmPassword: string;
  }>();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const {
    currentStep,
    email,
    resetToken,
    errorMessage,
    countdown,
    canResendOtp,
    isSendingOtp,
    isVerifyingOtp,
    isResettingPassword,
    sendOtp,
    resendOtp,
    verifyOtp,
    resetPassword,
    resetToEmailStep,
    invalidateTokenOnEmailChange,
    step,
  } = useForgotPasswordFlow();

  const handleSendOtp = async (values: GetOtpRequest) => {
    try {
      await sendOtp({ email: values.email.trim(), purpose: "RESET" });
      message.success("Mã OTP đã được gửi đến email.");
    } catch {
      // The hook normalizes API errors for the Alert.
    }
  };

  const handleResendOtp = async () => {
    try {
      await resendOtp();
      message.success("Mã OTP mới đã được gửi đến email.");
    } catch {
      // The hook normalizes API errors for the Alert.
    }
  };

  const handleVerifyOtp = async (values: VerifyOtpRequest) => {
    try {
      const response = await verifyOtp({
        email,
        otp: values.otp.trim(),
        purpose: "RESET",
      });
      message.success(response.message || "Xác thực OTP thành công.");
    } catch {
      // The hook normalizes API errors for the Alert.
    }
  };

  const handleResetPassword = async (values: ResetPasswordRequest) => {
    try {
      const response = await resetPassword(values);
      message.success(response.message || "Đặt lại mật khẩu thành công.");
      navigate(ROUTER_PATH.SIGNIN, { state: { email }, replace: true });
    } catch {
      // The hook normalizes API errors for the Alert.
    }
  };

  const renderForm = () => {
    if (step === "otp") {
      return (
        <Form
          form={otpForm}
          layout="vertical"
          requiredMark={false}
          onFinish={(values) =>
            handleVerifyOtp({ email, otp: values.otp, purpose: "RESET" })
          }
        >
          <Typography.Paragraph className="auth-page__subtitle">
            Nhập mã OTP 6 chữ số đã được gửi đến {email}.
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
            disabled={isSendingOtp || isVerifyingOtp}
            className="auth-page__submit"
          >
            Xác thực OTP
          </Button>

          <div style={{ display: "flex", justifyContent: "space-between", marginTop: 8 }}>
            <Button
              type="link"
              className="auth-page__resend-button"
              loading={isSendingOtp}
              disabled={!canResendOtp || isVerifyingOtp}
              onClick={handleResendOtp}
            >
              {countdown > 0 ? `Gửi lại OTP (${countdown}s)` : "Gửi lại OTP"}
            </Button>
            <Button
              type="link"
              disabled={isVerifyingOtp}
              onClick={() => {
                otpForm.resetFields();
                resetToEmailStep();
              }}
            >
              Đổi email
            </Button>
          </div>
        </Form>
      );
    }

    if (step === "reset") {
      return (
        <Form
          form={resetForm}
          layout="vertical"
          requiredMark={false}
          onFinish={(values) =>
            handleResetPassword({
              password: values.password,
              resetToken,
            })
          }
        >
          <Typography.Paragraph className="auth-page__subtitle">
            Tạo mật khẩu mới cho tài khoản {email}.
          </Typography.Paragraph>

          <FormPassword
            label="Mật khẩu mới"
            name="password"
            size="large"
            vertical
            placeholder="Nhập mật khẩu mới"
            formItemProps={{
              validateFirst: true,
              rules: [
                { required: true, message: "Vui lòng nhập mật khẩu mới." },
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
            placeholder="Nhập lại mật khẩu mới"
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

          <Button
            block
            size="large"
            type="primary"
            htmlType="submit"
            loading={isResettingPassword}
            disabled={isResettingPassword}
            className="auth-page__submit"
          >
            Đặt lại mật khẩu
          </Button>
        </Form>
      );
    }

    return (
      <Form
        form={emailForm}
        layout="vertical"
        requiredMark={false}
        onFinish={(values) => handleSendOtp(values)}
        onValuesChange={(changedValues) => {
          if (typeof changedValues.email === "string") {
            invalidateTokenOnEmailChange(changedValues.email);
          }
        }}
      >
        <Typography.Paragraph className="auth-page__subtitle">
          Nhập email đã đăng ký để nhận mã OTP đặt lại mật khẩu.
        </Typography.Paragraph>

        <FormInput
          label="Email"
          name="email"
          type="email"
          size="large"
          vertical
          placeholder="Nhập email"
          inputProps={{
            onChange: (event) =>
              invalidateTokenOnEmailChange(event.target.value),
          }}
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

        <Button
          block
          size="large"
          type="primary"
          htmlType="submit"
          loading={isSendingOtp}
          disabled={isSendingOtp}
          className="auth-page__submit"
        >
          Gửi OTP
        </Button>
      </Form>
    );
  };

  return (
    <AuthLayout>
      <Typography.Title level={1} className="auth-page__title">
        Quên mật khẩu
      </Typography.Title>

      <Steps
        className="auth-page__steps"
        current={currentStep}
        size="small"
        items={[{ title: "Email" }, { title: "OTP" }, { title: "Mật khẩu" }]}
      />

      {errorMessage ? (
        <Alert
          className="auth-page__alert"
          title={errorMessage}
          type="error"
          showIcon
        />
      ) : null}

      {renderForm()}

      <Typography.Paragraph className="auth-page__switch">
        Đã nhớ mật khẩu? <Link to={ROUTER_PATH.SIGNIN}>Đăng nhập</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
};

export default ForgotPassword;
