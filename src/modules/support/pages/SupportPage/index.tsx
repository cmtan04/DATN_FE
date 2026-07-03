import { Typography, Collapse, Row, Col, Card, Space } from "antd";
import {
  QuestionCircleOutlined,
  MailOutlined,
  PhoneOutlined,
  MessageOutlined,
} from "@ant-design/icons";
import { FAQ_DATA } from "../../constants/faqData";
import { ROUTER_PATH } from "@/app/router/routes";
import { Link } from "react-router-dom";
import "./style.scss";

const { Title, Paragraph, Text } = Typography;

export const SupportPage = () => {
  return (
    <div className="support-page">
      {/* Hero banner */}
      <section className="support-page__hero">
        <div className="support-page__hero-content">
          <QuestionCircleOutlined className="support-page__hero-icon" />
          <Title level={1} className="support-page__hero-title">
            Trung tâm hỗ trợ
          </Title>
          <Paragraph className="support-page__hero-desc">
            Tìm câu trả lời cho các thắc mắc thường gặp về tài khoản, đặt
            phòng, thanh toán và nhiều chủ đề khác.
          </Paragraph>
        </div>
      </section>

      {/* FAQ sections */}
      <section className="support-page__faq">
        <Row gutter={[24, 24]}>
          {FAQ_DATA.map((group) => (
            <Col xs={24} lg={12} key={group.key}>
              <Card className="support-page__faq-card" bordered={false}>
                <Space
                  align="center"
                  size={12}
                  className="support-page__faq-header"
                >
                  <span className="support-page__faq-icon">{group.icon}</span>
                  <Title level={4} className="support-page__faq-title">
                    {group.title}
                  </Title>
                </Space>

                <Collapse
                  accordion
                  ghost
                  expandIconPosition="end"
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
      </section>

      {/* Khối liên hệ */}
      <section className="support-page__contact">
        <Card className="support-page__contact-card" bordered={false}>
          <Title level={3} className="support-page__contact-title">
            Vẫn cần hỗ trợ?
          </Title>
          <Paragraph className="support-page__contact-desc">
            Đội ngũ của chúng tôi luôn sẵn sàng giúp đỡ bạn. Hãy liên hệ qua
            một trong các kênh bên dưới.
          </Paragraph>
          <Row gutter={[20, 20]} className="support-page__contact-channels">
            <Col xs={24} sm={8}>
              <div className="support-page__channel">
                <MailOutlined className="support-page__channel-icon" />
                <Text strong className="support-page__channel-label">
                  Email
                </Text>
                <Text type="secondary">support@hostings.vn</Text>
              </div>
            </Col>
            <Col xs={24} sm={8}>
              <div className="support-page__channel">
                <PhoneOutlined className="support-page__channel-icon" />
                <Text strong className="support-page__channel-label">
                  Hotline
                </Text>
                <Text type="secondary">1900 xxxx</Text>
              </div>
            </Col>
            <Col xs={24} sm={8}>
              <Link
                to={ROUTER_PATH.CHAT}
                className="support-page__channel support-page__channel--link"
              >
                <MessageOutlined className="support-page__channel-icon" />
                <Text strong className="support-page__channel-label">
                  Tin nhắn
                </Text>
                <Text type="secondary">Gửi qua ứng dụng</Text>
              </Link>
            </Col>
          </Row>
        </Card>
      </section>
    </div>
  );
};

export default SupportPage;
