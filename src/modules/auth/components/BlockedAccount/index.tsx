import { Alert, Button, Form, Input, Space, Typography } from "antd";
import dayjs from "dayjs";
import { useEffect, useRef, useState } from "react";
import { authApi } from "../../api/auth.api";
import { getAuthErrorMessage, isOutcomeUnknown } from "../../api/auth.errors";
import type { AccountLock, LoginRequest, UnlockRequest } from "../../types";
import "./styles.scss";

const { Text } = Typography;
const timeOf = (value: string) => dayjs(value).format("DD/MM/YYYY HH:mm");

export interface BlockedAccountProps {
  credentials: LoginRequest;
  lock: AccountLock;
  /** The last check found it locked again. */
  isStillLocked: boolean;
  /** Signing in again, which is the only way to learn the present state. */
  isChecking: boolean;
  onAsk: () => void;
  onAsked: (request: UnlockRequest) => void;
  onCheck: () => void;
  onLeave: () => void;
}

/** Why the account is locked, and the way to ask for unlocking it. */
export const BlockedAccount = ({
  credentials,
  lock,
  isStillLocked,
  isChecking,
  onAsk,
  onAsked,
  onCheck,
  onLeave,
}: BlockedAccountProps) => {
  const [form] = Form.useForm<{ message: string }>();
  const [error, setError] = useState("");
  const [isSending, setIsSending] = useState(false);
  const isSent = useRef(false);
  const section = useRef<HTMLElement>(null);

  // It took the place of the form that had the focus.
  useEffect(() => section.current?.focus(), []);

  // Not a mutation: its cache would hold the password after leaving the page.
  const ask = async (message: string) => {
    if (isSent.current) return;
    isSent.current = true;
    setIsSending(true);
    setError("");
    onAsk();
    try {
      const { email, password } = credentials;
      onAsked(await authApi.askUnlock({ email, password, message }));
      form.resetFields();
    } catch (failure) {
      setError(
        isOutcomeUnknown(failure)
          ? "Chưa rõ kết quả. Hãy bấm Kiểm tra lại trước khi gửi lại."
          : getAuthErrorMessage(failure),
      );
    } finally {
      isSent.current = false;
      setIsSending(false);
    }
  };

  const isBusy = isSending || isChecking;
  const request = lock.unlockRequest;

  return (
    <section
      ref={section}
      tabIndex={-1}
      aria-label="Tài khoản bị khóa"
      className="blocked-account"
    >
      <div>
        <Text className="blocked-account__hint">{credentials.email}</Text>
        <div role="status">
          {isStillLocked && !isChecking && "Tài khoản vẫn đang bị khóa."}
        </div>
      </div>
      {error && <Alert type="error" showIcon title={error} />}
      <Alert
        type="error"
        showIcon
        title={
          lock.lockedAt
            ? `Tài khoản bị khóa từ ${timeOf(lock.lockedAt)}`
            : "Tài khoản đang bị khóa"
        }
        description={
          <span className="blocked-account__text">
            Lý do: {lock.reason || "Không có lý do được lưu"}
          </span>
        }
      />
      {request?.status === "PENDING" ? (
        <Alert
          type="info"
          showIcon
          title={`Đang chờ quản trị viên xử lý · gửi ${timeOf(request.createdAt)}`}
          description={<span className="blocked-account__text">{request.message}</span>}
        />
      ) : (
        <>
          {request?.status === "REJECTED" && (
            <Alert
              type="warning"
              showIcon
              title="Yêu cầu trước bị từ chối"
              description={
                <div className="blocked-account__text">
                  <div>Lý do: {request.rejectReason}</div>
                  <Text className="blocked-account__hint">Bạn đã gửi: {request.message}</Text>
                </div>
              }
            />
          )}
          <Form
            form={form}
            layout="vertical"
            requiredMark={false}
            disabled={isSending}
            onFinish={({ message }) => void ask(message.trim())}
          >
            <Form.Item
              name="message"
              preserve={false}
              label="Lời nhắn cho quản trị viên"
              rules={[{ required: true, whitespace: true, message: "Vui lòng nhập lời nhắn." }]}
            >
              <Input.TextArea
                rows={4}
                maxLength={1000}
                showCount
                placeholder="Nêu những gì bạn đã sửa để được mở khóa"
              />
            </Form.Item>
            <Button
              block
              type="primary"
              htmlType="submit"
              size="large"
              loading={isSending}
              disabled={isBusy}
            >
              Gửi yêu cầu mở khóa
            </Button>
          </Form>
        </>
      )}
      <Text className="blocked-account__hint">
        Kết quả được gửi qua email và hiện ở đây khi bạn đăng nhập lại.
      </Text>
      <Space wrap>
        <Button
          loading={isChecking}
          disabled={isBusy}
          onClick={() => {
            setError("");
            onCheck();
          }}
        >
          Kiểm tra lại
        </Button>
        <Button type="link" disabled={isBusy} onClick={onLeave}>
          Dùng tài khoản khác
        </Button>
      </Space>
    </section>
  );
};
