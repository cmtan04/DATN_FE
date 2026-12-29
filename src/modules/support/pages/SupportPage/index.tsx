import { useContext, useMemo, useState } from "react";
import {
  Alert,
  Button,
  Card,
  Col,
  Collapse,
  Empty,
  Form,
  Input,
  Row,
  Select,
  Space,
  Typography,
} from "antd";
import {
  CheckCircleOutlined,
  MailOutlined,
  PhoneOutlined,
  QuestionCircleOutlined,
  SearchOutlined,
  SendOutlined,
} from "@ant-design/icons";
import { AuthContext } from "@shared/contexts/authContext";
import { SUPPORT_EMAIL, SUPPORT_HOTLINE } from "@shared/constants/support";
import { extractApiErrorMessage } from "@shared/utils/api-error";
import { trimNormalize } from "@shared/utils/auth-validation";
import { sendSupportContact, type SupportContactRequest } from "../../api/support.api";
import { FAQ_DATA } from "../../constants/faqData";
import "./style.scss";

const { Title, Paragraph, Text } = Typography;

const SUPPORT_TOPICS = [
  "Thanh toán & VietQR",
  "Đặt phòng & Hủy hoàn tiền",
  "Tài khoản & Xác thực OTP",
  "Vé QR & Nhận phòng",
  "Đăng ký Chủ cơ sở",
  "Báo lỗi kỹ thuật / Khác",
].map((value) => ({ label: value, value }));

const normalizeSearchText = (value: string) =>
  value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();

export const SupportPage = () => {
  const user = useContext(AuthContext)?.user ?? null;
  const [form] = Form.useForm<SupportContactRequest>();
  const [searchQuery, setSearchQuery] = useState("");
  const [activeCategory, setActiveCategory] = useState<string>("all");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const totalQuestions = useMemo(
    () => FAQ_DATA.reduce((sum, group) => sum + group.items.length, 0),
    [],
  );

  const filteredGroups = useMemo(() => {
    const normalizedQuery = normalizeSearchText(searchQuery);
    return FAQ_DATA.filter(
      (group) => activeCategory === "all" || group.key === activeCategory,
    )
      .map((group) => {
        if (!normalizedQuery) return group;
        const matchedItems = group.items.filter((item) => {
          const haystack = normalizeSearchText(
            `${group.title} ${item.question} ${item.answer}`,
          );
          return haystack.includes(normalizedQuery);
        });
        return { ...group, items: matchedItems };
      })
      .filter((group) => group.items.length > 0);
  }, [activeCategory, searchQuery]);

  const scrollToContact = () => {
    document
      .getElementById("support-contact-form")
      ?.scrollIntoView({ behavior: "smooth" });
  };

  const handleSubmitContact = async (values: SupportContactRequest) => {
    setSubmitError(null);
    setSubmitSuccess(null);
    setSubmitting(true);
    try {
      const response = await sendSupportContact({
        fullName: values.fullName.trim(),
        email: values.email.trim(),
        phoneNumber: values.phoneNumber?.trim() || undefined,
        bookingCode: values.bookingCode?.trim() || undefined,
        topic: values.topic,
        message: values.message.trim(),
      });
      setSubmitSuccess(
        response.message ||
          "Đã gửi yêu cầu hỗ trợ thành công. Chúng tôi sẽ phản hồi sớm nhất qua email.",
      );
      form.setFieldsValue({
        topic: undefined,
        bookingCode: "",
        message: "",
      });
    } catch (error) {
      setSubmitError(
        extractApiErrorMessage(
          error,
          "Không thể gửi yêu cầu lúc này. Vui lòng thử lại hoặc gửi email trực tiếp.",
        ),
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="support-page">
      {/* Hero banner */}
      <section className="support-page__hero">
        <div className="support-page__hero-content">
          <div className="support-page__hero-badge">
            <QuestionCircleOutlined />
            <span>Trung tâm trợ giúp StayHub</span>
          </div>
          <Title level={1} className="support-page__hero-title">
            Chúng tôi có thể giúp gì cho bạn?
          </Title>
          <Paragraph className="support-page__hero-desc">
            Tra cứu nhanh hướng dẫn về tài khoản OTP, đặt phòng theo giờ/đêm,
            thanh toán VietQR qua PayOS, chính sách hoàn tiền và vé QR nhận
            phòng.
          </Paragraph>
          <div className="support-page__search">
            <Input
              size="large"
              allowClear
              value={searchQuery}
              onChange={(event) => setSearchQuery(event.target.value)}
              prefix={<SearchOutlined />}
              placeholder="Tìm câu hỏi về thanh toán VietQR, OTP, hủy phòng, vé QR..."
              aria-label="Tìm kiếm câu hỏi hỗ trợ"
            />
          </div>
        </div>
      </section>

      {/* Category filters & FAQ sections */}
      <section className="support-page__faq">
        <div
          className="support-page__filters"
          role="tablist"
          aria-label="Danh mục câu hỏi hỗ trợ"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeCategory === "all"}
            className={`support-page__pill ${
              activeCategory === "all" ? "support-page__pill--active" : ""
            }`}
            onClick={() => setActiveCategory("all")}
          >
            <span>Tất cả</span>
            <span className="support-page__pill-count">{totalQuestions}</span>
          </button>
          {FAQ_DATA.map((group) => (
            <button
              key={group.key}
              type="button"
              role="tab"
              aria-selected={activeCategory === group.key}
              className={`support-page__pill ${
                activeCategory === group.key ? "support-page__pill--active" : ""
              }`}
              onClick={() => setActiveCategory(group.key)}
            >
              <span className="support-page__pill-icon">{group.icon}</span>
              <span>{group.title}</span>
              <span className="support-page__pill-count">
                {group.items.length}
              </span>
            </button>
          ))}
        </div>

        {filteredGroups.length === 0 ? (
          <Card className="support-page__empty-card" variant="borderless">
            <Empty
              description="Không tìm thấy câu hỏi phù hợp với từ khóa của bạn."
              image={Empty.PRESENTED_IMAGE_SIMPLE}
            >
              <Space>
                <Button onClick={() => setSearchQuery("")}>Xóa từ khóa</Button>
                <Button type="primary" onClick={scrollToContact}>
                  Gửi câu hỏi cho chúng tôi
                </Button>
              </Space>
            </Empty>
          </Card>
        ) : (
          <Row gutter={[24, 24]}>
            {filteredGroups.map((group) => (
              <Col xs={24} lg={12} key={group.key}>
                <Card className="support-page__faq-card" variant="borderless">
                  <div className="support-page__faq-header">
                    <span className="support-page__faq-icon">{group.icon}</span>
                    <Title level={4} className="support-page__faq-title">
                      {group.title}
                    </Title>
                    <span className="support-page__faq-count">
                      {group.items.length}
                    </span>
                  </div>

                  <Collapse
                    accordion
                    ghost
                    expandIconPlacement="end"
                    className="support-page__collapse"
                    items={group.items.map((item, idx) => ({
                      key: `${group.key}-${idx}`,
                      label: (
                        <Text strong className="support-page__question">
                          {item.question}
                        </Text>
                      ),
                      children: (
                        <Paragraph className="support-page__answer">
                          {item.answer}
                        </Paragraph>
                      ),
                    }))}
                  />
                </Card>
              </Col>
            ))}
          </Row>
        )}
      </section>

      {/* Split Contact & Support Form */}
      <section className="support-page__contact" id="support-contact-form">
        <Row gutter={[24, 24]} align="stretch">
          <Col xs={24} lg={10}>
            <Card className="support-page__contact-card" variant="borderless">
              <Title level={3} className="support-page__contact-title">
                Vẫn cần hỗ trợ?
              </Title>
              <Paragraph className="support-page__contact-desc">
                Liên hệ trực tiếp với đội ngũ StayHub qua email hoặc gửi yêu cầu
                ngay ở biểu mẫu bên cạnh.
              </Paragraph>

              <div className="support-page__channels">
                <a
                  href={`mailto:${SUPPORT_EMAIL}`}
                  className="support-page__channel"
                >
                  <MailOutlined className="support-page__channel-icon" />
                  <div className="support-page__channel-body">
                    <Text strong className="support-page__channel-label">
                      Email hỗ trợ
                    </Text>
                    <Text className="support-page__channel-value">
                      {SUPPORT_EMAIL}
                    </Text>
                    <Text className="support-page__channel-hint">
                      Nhấn để mở ứng dụng email
                    </Text>
                  </div>
                </a>

                {SUPPORT_HOTLINE && (
                  <a
                    href={`tel:${SUPPORT_HOTLINE.replace(/[^\d+]/g, "")}`}
                    className="support-page__channel"
                  >
                    <PhoneOutlined className="support-page__channel-icon" />
                    <div className="support-page__channel-body">
                      <Text strong className="support-page__channel-label">
                        Hotline
                      </Text>
                      <Text className="support-page__channel-value">
                        {SUPPORT_HOTLINE}
                      </Text>
                      <Text className="support-page__channel-hint">
                        8:00 – 22:00 hàng ngày
                      </Text>
                    </div>
                  </a>
                )}
              </div>

              <ul className="support-page__sla">
                <li>
                  <CheckCircleOutlined />
                  <span>Phản hồi email trong 2 giờ làm việc</span>
                </li>
                <li>
                  <CheckCircleOutlined />
                  <span>Hỗ trợ đối soát giao dịch VietQR / PayOS</span>
                </li>
                <li>
                  <CheckCircleOutlined />
                  <span>Giải đáp tài khoản, đặt phòng &amp; hoàn tiền</span>
                </li>
              </ul>
            </Card>
          </Col>

          <Col xs={24} lg={14}>
            <Card className="support-page__form-card" variant="borderless">
              <Title level={3} className="support-page__form-title">
                Gửi yêu cầu hỗ trợ
              </Title>
              <Paragraph className="support-page__form-desc">
                Nội dung sẽ được chuyển trực tiếp tới hòm thư hỗ trợ của chúng
                tôi để kiểm tra và phản hồi sớm nhất.
              </Paragraph>

              {submitSuccess && (
                <Alert
                  type="success"
                  showIcon
                  title={submitSuccess}
                  className="support-page__alert"
                />
              )}

              {submitError && (
                <Alert
                  type="error"
                  showIcon
                  title={submitError}
                  className="support-page__alert"
                />
              )}

              <Form
                form={form}
                layout="vertical"
                requiredMark="optional"
                initialValues={{
                  fullName: user?.profile?.fullName ?? "",
                  email: user?.email ?? "",
                  phoneNumber: user?.profile?.phoneNumber ?? "",
                }}
                onFinish={(values) => void handleSubmitContact(values)}
              >
                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="fullName"
                      label="Họ và tên"
                      rules={[
                        { required: true, message: "Vui lòng nhập họ và tên." },
                        {
                          whitespace: true,
                          message: "Họ và tên không được chỉ chứa khoảng trắng.",
                        },
                        { max: 120, message: "Họ và tên tối đa 120 ký tự." },
                      ]}
                    >
                      <Input size="large" placeholder="Nguyễn Minh Ánh" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="email"
                      label="Email nhận phản hồi"
                      normalize={trimNormalize}
                      rules={[
                        { required: true, message: "Vui lòng nhập email." },
                        { type: "email", message: "Email không hợp lệ." },
                        { max: 255, message: "Email tối đa 255 ký tự." },
                      ]}
                    >
                      <Input size="large" placeholder="you@example.com" />
                    </Form.Item>
                  </Col>
                </Row>

                <Row gutter={16}>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="phoneNumber"
                      label="Số điện thoại (tùy chọn)"
                      normalize={trimNormalize}
                      rules={[
                        { max: 30, message: "Số điện thoại tối đa 30 ký tự." },
                      ]}
                    >
                      <Input size="large" placeholder="0912345678" />
                    </Form.Item>
                  </Col>
                  <Col xs={24} sm={12}>
                    <Form.Item
                      name="bookingCode"
                      label="Mã đặt phòng (tùy chọn)"
                      normalize={trimNormalize}
                      rules={[
                        { max: 50, message: "Mã đặt phòng tối đa 50 ký tự." },
                      ]}
                    >
                      <Input size="large" placeholder="VD: D3VS750HJP" />
                    </Form.Item>
                  </Col>
                </Row>

                <Form.Item
                  name="topic"
                  label="Chủ đề hỗ trợ"
                  rules={[
                    { required: true, message: "Vui lòng chọn chủ đề hỗ trợ." },
                  ]}
                >
                  <Select
                    size="large"
                    placeholder="Chọn chủ đề cần hỗ trợ"
                    options={SUPPORT_TOPICS}
                  />
                </Form.Item>

                <Form.Item
                  name="message"
                  label="Nội dung chi tiết"
                  rules={[
                    {
                      required: true,
                      message: "Vui lòng mô tả nội dung cần hỗ trợ.",
                    },
                    {
                      whitespace: true,
                      message: "Nội dung không được chỉ chứa khoảng trắng.",
                    },
                    {
                      min: 10,
                      message: "Nội dung cần tối thiểu 10 ký tự.",
                    },
                    {
                      max: 2000,
                      message: "Nội dung tối đa 2000 ký tự.",
                    },
                  ]}
                >
                  <Input.TextArea
                    rows={4}
                    maxLength={2000}
                    showCount
                    placeholder="Mô tả chi tiết vấn đề bạn gặp phải..."
                  />
                </Form.Item>

                <Button
                  type="primary"
                  htmlType="submit"
                  size="large"
                  icon={<SendOutlined />}
                  loading={submitting}
                  className="support-page__submit"
                >
                  Gửi yêu cầu hỗ trợ
                </Button>
              </Form>
            </Card>
          </Col>
        </Row>
      </section>
    </div>
  );
};

export default SupportPage;
