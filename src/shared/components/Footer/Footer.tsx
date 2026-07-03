import { Col, Row } from "antd";
import { NavLink } from "react-router-dom";
import { ROUTER_PATH } from "@/app/router/routes";
import "./footer.scss";

interface FooterLink {
  label: string;
  to?: string;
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
    title: "Khu vực",
    links: [
      { label: "Miền Bắc" },
      { label: "Miền Trung" },
      { label: "Miền Nam" },
      { label: "Khu vực mới" },
    ],
  },
  {
    title: "Hỗ trợ",
    links: [
      { label: "Trung tâm hỗ trợ", to: ROUTER_PATH.SUPPORT },
      { label: "Hướng dẫn sử dụng" },
      { label: "Điều khoản" },
      { label: "Bảo mật" },
    ],
  },
];

export const Footer = () => {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="footer" id="footer">
      <Row gutter={[24, 24]} className="footer__main">
        <Col xs={24} lg={8} className="footer__brand">
          <div className="footer__logo" aria-label="Hostings">
            <span className="footer__logo-mark">H</span>
            <span className="footer__logo-text">Hostings</span>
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
                        <NavLink to={link.to}>{link.label}</NavLink>
                      ) : (
                        <span>{link.label}</span>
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
        <span>© {currentYear} Hostings. All rights reserved.</span>
      </div>
    </footer>
  );
};

