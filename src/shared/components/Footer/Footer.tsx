import type { ReactNode } from "react";
import { Col, Row } from "antd";
import {
  EnvironmentOutlined,
  MailOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import { NavLink } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import { SUPPORT_EMAIL, SUPPORT_HOTLINE } from "@shared/constants/support";
import "./footer.scss";

interface FooterLink {
  label: string;
  to?: string;
  href?: string;
  icon?: ReactNode;
}

interface FooterColumn {
  title: string;
  links: FooterLink[];
}

const footerColumns: FooterColumn[] = [
  {
    title: "Khám phá",
    links: [
      { label: "Trang chủ", to: ROUTER_PATH.HOME },
      { label: "Danh sách phòng", to: ROUTER_PATH.LOCATIONS },
      { label: "Bản đồ", to: ROUTER_PATH.MAP },
    ],
  },
  {
    title: "Hỗ trợ",
    links: [
      { label: "Trung tâm hỗ trợ", to: ROUTER_PATH.SUPPORT },
      { label: "Câu hỏi thường gặp", to: ROUTER_PATH.SUPPORT },
      { label: "Điều khoản dịch vụ", to: ROUTER_PATH.SUPPORT },
      { label: "Chính sách bảo mật", to: ROUTER_PATH.SUPPORT },
    ],
  },
  {
    title: "Liên hệ",
    links: [
      {
        label: SUPPORT_EMAIL,
        href: `mailto:${SUPPORT_EMAIL}`,
        icon: <MailOutlined />,
      },
      ...(SUPPORT_HOTLINE
        ? [
            {
              label: SUPPORT_HOTLINE,
              href: `tel:${SUPPORT_HOTLINE.replace(/[^\d+]/g, "")}`,
              icon: <PhoneOutlined />,
            },
          ]
        : []),
      {
        label: "Hà Nội, Việt Nam",
        icon: <EnvironmentOutlined />,
      },
    ],
  },
];

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer" id="footer">
      <Row gutter={[24, 24]} className="footer__main">
        <Col xs={24} lg={8} className="footer__brand">
          <div className="footer__logo" aria-label="StayHub">
            <span className="footer__logo-mark">H</span>
            <span className="footer__logo-text">StayHub</span>
          </div>
          <p className="footer__tagline">
            Nền tảng hỗ trợ tìm kiếm không gian thuê nhanh, rõ thông tin và phù
            hợp với nhu cầu sinh hoạt tại Việt Nam.
          </p>
        </Col>

        <Col xs={24} lg={16}>
          <Row gutter={[20, 20]} className="footer__nav">
            {footerColumns.map((column) => (
              <Col xs={24} sm={8} key={column.title} className="footer__col">
                <h3 className="footer__col-title">{column.title}</h3>
                <ul className="footer__col-list">
                  {column.links.map((link) => (
                    <li key={link.label} className="footer__col-item">
                      {link.to ? (
                        <NavLink to={link.to} className="footer__link">
                          {link.icon && (
                            <span className="footer__link-icon">{link.icon}</span>
                          )}
                          <span>{link.label}</span>
                        </NavLink>
                      ) : link.href ? (
                        <a href={link.href} className="footer__link">
                          {link.icon && (
                            <span className="footer__link-icon">{link.icon}</span>
                          )}
                          <span>{link.label}</span>
                        </a>
                      ) : (
                        <div className="footer__link footer__link--static">
                          {link.icon && (
                            <span className="footer__link-icon">{link.icon}</span>
                          )}
                          <span>{link.label}</span>
                        </div>
                      )}
                    </li>
                  ))}
                </ul>
              </Col>
            ))}
          </Row>
        </Col>
      </Row>

      <div className="footer__bottom">
        <span>© {currentYear} StayHub. All rights reserved.</span>
      </div>
    </footer>
  );
};


