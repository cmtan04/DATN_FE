import { useState, useEffect } from "react";
import { Button, Form } from "antd";
import { EditOutlined, CheckCircleOutlined } from "@ant-design/icons";
import { FormInput } from "@/shared/components";
import { useUpdateCurrentUser } from "../../hooks/useUpdateCurrentUser";

interface PersonalInfoFormProps {
  user: any;
}

export function PersonalInfoForm({ user }: PersonalInfoFormProps) {
  const [editing, setEditing] = useState(false);
  const [infoForm] = Form.useForm();
  const { updateCurrentUser } = useUpdateCurrentUser();

  useEffect(() => {
    if (user) {
      infoForm.setFieldsValue({
        fullName: user?.profile?.fullName,
        email: user?.email,
        phoneNumber: user?.profile?.phoneNumber,
      });
    }
  }, [user, infoForm]);

  const handleSaveInfo = () => {
    infoForm.validateFields().then(() => {
      const { fullName, phoneNumber } = infoForm.getFieldsValue();
      updateCurrentUser({ fullName, phoneNumber }).then(() => {
        setEditing(false);
      });
    });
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
                rules: [
                  {
                    required: true,
                    message: "Vui lòng nhập họ và tên",
                  },
                ],
              }}
            ></FormInput>
          </div>

          <div className="form-row-2">
            <FormInput
              label="Email"
              name="email"
              disabled={!editing}
              formItemProps={{
                rules: [
                  {
                    type: "email",
                    message: "Email không hợp lệ",
                  },
                  { required: true },
                ],
              }}
            ></FormInput>
            <FormInput
              label="Số điện thoại"
              name="phoneNumber"
              disabled={!editing}
              formItemProps={{
                rules: [
                  {
                    required: true,
                    message: "Vui lòng nhập số điện thoại",
                  },
                ],
              }}
            ></FormInput>
          </div>
        </Form>
      </div>

      {editing && (
        <div className="profile-action-bar">
          <Button onClick={() => setEditing(false)}>Hủy</Button>
          <Button
            type="primary"
            icon={<CheckCircleOutlined />}
            onClick={handleSaveInfo}
          >
            Lưu thay đổi
          </Button>
        </div>
      )}
    </>
  );
}
