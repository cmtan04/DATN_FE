import { Alert, Button, Col, Form, Input, Row, Select } from "antd";
import type { useBanks } from "../../hooks/useBanks";

interface RefundAccountFieldsProps {
  readonly banks: ReturnType<typeof useBanks>;
  /** Cancelling must not wait for the bank list: the refund rate drops with time. */
  readonly allowTypedBank?: boolean;
}

export function RefundAccountFields({
  banks,
  allowTypedBank = false,
}: RefundAccountFieldsProps) {
  const isListMissing = banks.isError || banks.data?.length === 0;

  const renderBankField = () => {
    if (!isListMissing) {
      return (
        <Form.Item
          name="bankBin"
          label="Ngân hàng"
          rules={[{ required: true, message: "Vui lòng chọn ngân hàng" }]}
        >
          <Select
            showSearch={{ optionFilterProp: "label" }}
            loading={banks.isPending}
            disabled={banks.isPending}
            placeholder="Chọn hoặc tìm ngân hàng"
            notFoundContent="Không tìm thấy ngân hàng"
            options={banks.data?.map((bank) => ({
              value: bank.bin,
              label: bank.name,
            }))}
          />
        </Form.Item>
      );
    }

    if (allowTypedBank) {
      return (
        <Form.Item
          name="bankName"
          label="Tên ngân hàng"
          rules={[
            {
              required: true,
              whitespace: true,
              message: "Vui lòng nhập tên ngân hàng",
            },
          ]}
        >
          <Input
            placeholder="Ví dụ: Vietcombank, Techcombank, MB Bank..."
            maxLength={100}
          />
        </Form.Item>
      );
    }

    return (
      <Alert
        type="error"
        showIcon
        title="Không tải được danh sách ngân hàng."
        action={
          <Button
            size="small"
            loading={banks.isFetching}
            onClick={() => void banks.refetch()}
          >
            Tải lại
          </Button>
        }
        style={{ marginBottom: 16 }}
      />
    );
  };

  return (
    <>
      {renderBankField()}
      <Row gutter={12}>
        <Col xs={24} sm={12}>
          <Form.Item
            name="accountNumber"
            label="Số tài khoản"
            rules={[
              {
                required: true,
                transform: (value?: string) => value?.replace(/\s/g, ""),
                pattern: /^[0-9A-Za-z]{6,19}$/,
                message: "Số tài khoản gồm 6–19 chữ số hoặc chữ cái",
              },
            ]}
          >
            <Input placeholder="Nhập số tài khoản" autoComplete="off" />
          </Form.Item>
        </Col>
        <Col xs={24} sm={12}>
          <Form.Item
            name="accountHolder"
            label="Tên chủ tài khoản"
            rules={[
              {
                required: true,
                whitespace: true,
                message: "Vui lòng nhập tên chủ tài khoản",
              },
            ]}
          >
            <Input
              placeholder="NGUYEN VAN A"
              autoComplete="off"
              maxLength={100}
              style={{ textTransform: "uppercase" }}
            />
          </Form.Item>
        </Col>
      </Row>
    </>
  );
}
