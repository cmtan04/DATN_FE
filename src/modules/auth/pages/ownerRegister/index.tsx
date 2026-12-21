import { useEffect, useState } from "react";
import {
  Alert,
  App as AntdApp,
  Button,
  Divider,
  Form,
  Input,
  Result,
  Tag,
  Typography,
} from "antd";
import { SafetyCertificateOutlined } from "@ant-design/icons";
import { Link, useNavigate } from "react-router-dom";
import { ROUTER_PATH } from "@app/router/routes";
import { useAuth } from "@/shared/hooks/useAuth";
import { USER_ROLE } from "@/shared/types/user.types";
import { FormInput } from "@shared/components/FormInput/formInput";
import { FormPassword } from "@shared/components/FormPassword/formPassword";
import {
  OTP_REGEX,
  PASSWORD_REGEX,
  PHONE_REGEX,
  isValidHttpUrl,
  trimNormalize,
} from "@/shared/utils/auth-validation";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage } from "../../api/auth.errors";
import { AuthLayout } from "../../components/AuthLayout";
import type { OwnerRegisterResponse } from "../../types";

interface OwnerRegisterFormValues {
  fullName: string;
  email: string;
  phoneNumber: string;
  password: string;
  confirmPassword: string;
  businessName: string;
  businessAddress: string;
  identityDocUrl?: string;
  description?: string;
}

export const OwnerRegister = () => {
  const [form] = Form.useForm<OwnerRegisterFormValues>();
  const navigate = useNavigate();
  const { message } = AntdApp.useApp();
  const { isAuthenticated, isBootstrapping, user } = useAuth();

  const [otpCode, setOtpCode] = useState("");
  const [verificationToken, setVerificationToken] = useState("");
  const [verifiedEmail, setVerifiedEmail] = useState("");
  const [otpSentEmail, setOtpSentEmail] = useState("");
  const [countdown, setCountdown] = useState(0);
  const [isSendingOtp, setIsSendingOtp] = useState(false);
  const [isVerifyingOtp, setIsVerifyingOtp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [submittedResult, setSubmittedResult] =
    useState<OwnerRegisterResponse | null>(null);

  useEffect(() => {
    if (isBootstrapping || !isAuthenticated || !user) {
      return;
    }

    if (user.userRole === USER_ROLE.OWNER) {
      navigate(ROUTER_PATH.USER_PROFILE, { replace: true });
      return;
    }

    navigate(`${ROUTER_PATH.USER_PROFILE}#owner-upgrade`, { replace: true });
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

  const handleEmailFieldChange = (nextRawEmail: string) => {
    const trimmed = nextRawEmail.trim();
    if (otpSentEmail && trimmed !== otpSentEmail) {
      setCountdown(0);
      setOtpCode("");
      setOtpSentEmail("");
    }
    if (verifiedEmail && trimmed !== verifiedEmail) {
      setVerificationToken("");
      setVerifiedEmail("");
    }
  };

  const handleSendOtp = async () => {
    const email = (form.getFieldValue("email") || "").trim();
    if (!email) {
      setErrorMessage("Vui lòng nhập email trước khi gửi mã OTP.");
      return;
    }

    setErrorMessage("");
    setIsSendingOtp(true);
    try {
      await authApi.getOtp({ email, purpose: "OWN" });
      setOtpSentEmail(email);
      setCountdown(60);
      setVerificationToken("");
      setVerifiedEmail("");
      message.success(`Mã OTP xác thực Chủ nhà đã được gửi đến ${email}.`);
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      setErrorMessage(msg);
      message.error(msg);
    } finally {
      setIsSendingOtp(false);
    }
  };

  const handleVerifyOtp = async () => {
    const email = (form.getFieldValue("email") || "").trim();
    const trimmedOtp = otpCode.trim();
    if (!email) {
      setErrorMessage("Vui lòng nhập email hợp lệ.");
      return;
    }
    if (!OTP_REGEX.test(trimmedOtp)) {
      setErrorMessage("Vui lòng nhập đủ 6 chữ số OTP.");
      return;
    }

    setErrorMessage("");
    setIsVerifyingOtp(true);
    try {
      const res = await authApi.verifyOtp({
        email,
        otp: trimmedOtp,
        purpose: "OWN",
      });
      if (!res.resetToken) {
        throw new Error("Không nhận được mã xác nhận OTP.");
      }
      setVerificationToken(res.resetToken);
      setVerifiedEmail(email);
      message.success("Xác thực Email OTP thành công.");
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      setErrorMessage(msg);
      message.error(msg);
    } finally {
      setIsVerifyingOtp(false);
    }
  };

  const handleSubmit = async (values: OwnerRegisterFormValues) => {
    const trimmedEmail = values.email.trim();
    if (!verificationToken || verifiedEmail !== trimmedEmail) {
      const msg =
        "Vui lòng xác thực Email OTP cho email hiện tại trước khi gửi hồ sơ.";
      setErrorMessage(msg);
      message.error(msg);
      return;
    }

    setErrorMessage("");
    setIsSubmitting(true);
    try {
      const response = await authApi.ownerRegister({
        fullName: values.fullName.trim(),
        email: trimmedEmail,
        phoneNumber: values.phoneNumber.trim(),
        password: values.password,
        businessName: values.businessName.trim(),
        businessAddress: values.businessAddress.trim(),
        identityDocUrl: values.identityDocUrl?.trim() || undefined,
        description: values.description?.trim() || undefined,
        verificationToken,
      });

      setSubmittedResult(response);
      message.success("Đã gửi hồ sơ đăng ký Chủ nhà.");
    } catch (error) {
      const msg = getAuthErrorMessage(error);
      setVerificationToken("");
      setVerifiedEmail("");
      setCountdown(0);
      setOtpCode("");
      setErrorMessage(msg);
      message.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submittedResult) {
    return (
      <AuthLayout>
        <Result
          status="success"
          title="Hồ sơ Chủ nhà đang chờ duyệt"
          subTitle={
            <>
              Mã hồ sơ #{submittedResult.applicationId} đã được ghi nhận ở trạng
              thái <Tag color="gold">Đang chờ duyệt</Tag>. Bạn có thể đăng nhập
              tài khoản để theo dõi trạng thái.
            </>
          }
          extra={[
            <Button
              key="signin"
              type="primary"
              onClick={() => navigate(ROUTER_PATH.SIGNIN, { replace: true })}
            >
              Đến trang đăng nhập
            </Button>,
          ]}
        />
      </AuthLayout>
    );
  }

  return (
    <AuthLayout>
      <Typography.Title level={1} className="auth-page__title">
        Đăng ký Chủ nhà
      </Typography.Title>
      <Typography.Paragraph className="auth-page__subtitle">
        Tạo tài khoản và nộp hồ sơ xét duyệt đối tác cho thuê địa điểm.
      </Typography.Paragraph>

      {errorMessage ? (
        <Alert
          className="auth-page__alert"
          title={errorMessage}
          type="error"
          showIcon
        />
      ) : null}

      <Form
        form={form}
        layout="vertical"
        requiredMark={false}
        onFinish={handleSubmit}
        onValuesChange={(changedValues) => {
          if (typeof changedValues.email === "string") {
            handleEmailFieldChange(changedValues.email);
          }
        }}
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
          inputProps={{
            onChange: (event) => handleEmailFieldChange(event.target.value),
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

        <div
          style={{
            marginBottom: 16,
            padding: 12,
            borderRadius: 8,
            background: "#f9fafb",
            border: "1px solid #e5e7eb",
          }}
        >
          <Typography.Text strong style={{ display: "block", marginBottom: 8 }}>
            Xác thực Email OTP (mục đích đăng ký Chủ nhà)
          </Typography.Text>
          <div style={{ display: "flex", gap: 8, flexWrap: "wrap" }}>
            <Button
              onClick={handleSendOtp}
              loading={isSendingOtp}
              disabled={countdown > 0 || isSendingOtp}
            >
              {countdown > 0 ? `Gửi lại OTP (${countdown}s)` : "Gửi mã OTP"}
            </Button>
            <Input
              value={otpCode}
              onChange={(e) =>
                setOtpCode(e.target.value.replace(/\D/g, "").slice(0, 6))
              }
              placeholder="Nhập 6 số OTP"
              style={{ width: 140 }}
            />
            <Button
              icon={<SafetyCertificateOutlined />}
              loading={isVerifyingOtp}
              disabled={otpCode.trim().length !== 6 || Boolean(verificationToken)}
              onClick={handleVerifyOtp}
            >
              {verificationToken ? "Đã xác thực OTP" : "Xác thực OTP"}
            </Button>
          </div>
        </div>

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

        <Divider />

        <FormInput
          label="Tên cơ sở kinh doanh"
          name="businessName"
          size="large"
          vertical
          placeholder="Nhập tên cơ sở kinh doanh"
          formItemProps={{
            validateFirst: true,
            rules: [
              {
                required: true,
                message: "Vui lòng nhập tên cơ sở kinh doanh.",
              },
              {
                whitespace: true,
                message: "Tên cơ sở không được chỉ chứa khoảng trắng.",
              },
              { max: 255, message: "Tên cơ sở tối đa 255 ký tự." },
            ],
          }}
        />

        <FormInput
          label="Địa chỉ kinh doanh"
          name="businessAddress"
          size="large"
          vertical
          placeholder="Nhập địa chỉ kinh doanh"
          formItemProps={{
            validateFirst: true,
            rules: [
              {
                required: true,
                message: "Vui lòng nhập địa chỉ kinh doanh.",
              },
              {
                whitespace: true,
                message: "Địa chỉ kinh doanh không được chỉ chứa khoảng trắng.",
              },
              { max: 500, message: "Địa chỉ tối đa 500 ký tự." },
            ],
          }}
        />

        <FormInput
          label="URL giấy tờ định danh (tùy chọn)"
          name="identityDocUrl"
          size="large"
          vertical
          placeholder="https://..."
          formItemProps={{
            normalize: trimNormalize,
            validateFirst: true,
            rules: [
              { max: 500, message: "URL giấy tờ tối đa 500 ký tự." },
              {
                validator: (_, value: string | undefined) => {
                  if (!value || isValidHttpUrl(value)) {
                    return Promise.resolve();
                  }
                  return Promise.reject(
                    new Error("URL phải bắt đầu bằng http:// hoặc https://"),
                  );
                },
              },
            ],
          }}
        />

        <Form.Item
          label="Mô tả (tùy chọn)"
          name="description"
          rules={[{ max: 2000, message: "Mô tả tối đa 2000 ký tự." }]}
        >
          <Input.TextArea
            rows={3}
            placeholder="Giới thiệu ngắn về mô hình lưu trú của bạn"
          />
        </Form.Item>

        <Button
          block
          size="large"
          type="primary"
          htmlType="submit"
          loading={isSubmitting}
          disabled={isSubmitting}
          className="auth-page__submit"
        >
          Hoàn tất đăng ký chủ nhà
        </Button>
      </Form>

      <Typography.Paragraph className="auth-page__switch">
        Đã có tài khoản? <Link to={ROUTER_PATH.SIGNIN}>Đăng nhập</Link>
      </Typography.Paragraph>
    </AuthLayout>
  );
};

export default OwnerRegister;
