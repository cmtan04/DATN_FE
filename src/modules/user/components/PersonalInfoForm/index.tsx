import { useEffect, useState } from "react";
import { App as AntdApp, Button, Form } from "antd";
import { EditOutlined, CheckCircleOutlined } from "@ant-design/icons";
import { FormInput } from "@/shared/components/FormInput/formInput";
import type { User } from "@/shared/types/user.types";
import { PHONE_REGEX, trimNormalize } from "@/shared/utils/auth-validation";
import { useUpdateCurrentUser } from "../../hooks/useUpdateCurrentUser";

interface PersonalInfoFormProps {
  user: User | null;
}

interface PersonalInfoValues {
  fullName: string;
  email: string;
  phoneNumber: string;
}

export function PersonalInfoForm({ user }: PersonalInfoFormProps) {
  const [editing, setEditing] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [infoForm] = Form.useForm<PersonalInfoValues>();
  const { message } = AntdApp.useApp();
  const { updateCurrentUser } = useUpdateCurrentUser();

  useEffect(() => {
    if (user) {
      infoForm.setFieldsValue({
        fullName: user.profile?.fullName ?? "",
        email: user.email,
        phoneNumber: user.profile?.phoneNumber ?? "",
      });
    }
  }, [user, infoForm]);

  const handleCancelEdit = () => {
    if (user) {
      infoForm.setFieldsValue({
        fullName: user.profile?.fullName ?? "",
        email: user.email,
        phoneNumber: user.profile?.phoneNumber ?? "",
      });
    }
    setEditing(false);
  };

  const handleSaveInfo = async () => {
    try {
      const values = await infoForm.validateFields();
      const fullName = values.fullName.trim();
      const phoneNumber = values.phoneNumber.trim();

      const currentName = (user?.profile?.fullName ?? "").trim();
      const currentPhone = (user?.profile?.phoneNumber ?? "").trim();

      if (fullName === currentName && phoneNumber === currentPhone) {
        message.info("Không có thay đổi nào để cập nhật.");
        setEditing(false);
        return;
      }

      setIsSaving(true);
      await updateCurrentUser({ fullName, phoneNumber });
      setEditing(false);
    } catch {
      // Form validation or mutation error hook handles user feedback.
    } finally {
      setIsSaving(false);
    }
  };

  return (
    <>
      <div className="profile-panel__header">
        <div
          style={{
            display: "flex",
            alignItems: "flex-start",
            justifyContent: "space-between",
          }}
        >
          <div>
            <h2>Thông tin cá nhân</h2>
            <p>Quản lý thông tin hồ sơ của bạn</p>
          </div>
          {!editing && (
            <Button icon={<EditOutlined />} onClick={() => setEditing(true)}>
              Chỉnh sửa
            </Button>
          )}
        </div>
      </div>

      <div className="profile-panel__body">
        <Form form={infoForm} layout="vertical" className="profile-form">
          <div className="form-row-2">
            <FormInput
              label="Họ và tên"
              name="fullName"
              disabled={!editing}
              formItemProps={{
                validateFirst: true,
                rules: [
                  {
                    required: true,
                    message: "Vui lòng nhập họ và tên.",
                  },
                  {
                    whitespace: true,
                    message: "Họ và tên không được chỉ chứa khoảng trắng.",
                  },
                  { max: 255, message: "Họ và tên tối đa 255 ký tự." },
                ],
              }}
            />
          </div>

          <div className="form-row-2">
            <FormInput
              label="Email"
              name="email"
              disabled
              readOnly
              formItemProps={{
                rules: [{ required: true }],
              }}
            />
            <FormInput
              label="Số điện thoại"
              name="phoneNumber"
              disabled={!editing}
              formItemProps={{
                normalize: trimNormalize,
                validateFirst: true,
                rules: [
                  {
                    required: true,
                    message: "Vui lòng nhập số điện thoại.",
                  },
                  { max: 50, message: "Số điện thoại tối đa 50 ký tự." },
                  {
                    pattern: PHONE_REGEX,
                    message:
                      "Số điện thoại Việt Nam không hợp lệ (0 hoặc +84, 9–11 số).",
                  },
                ],
              }}
            />
          </div>
        </Form>
      </div>

      {editing && (
        <div className="profile-action-bar">
          <Button disabled={isSaving} onClick={handleCancelEdit}>
            Hủy
          </Button>
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            loading={isSaving}
            disabled={isSaving}
            onClick={handleSaveInfo}
          >
            Lưu thay đổi
          </Button>
        </div>
      )}
    </>
  );
}
