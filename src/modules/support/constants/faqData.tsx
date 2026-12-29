import {
  UserOutlined,
  CalendarOutlined,
  CreditCardOutlined,
  SafetyOutlined,
  QrcodeOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";
import { SUPPORT_EMAIL, SUPPORT_HOTLINE } from "@shared/constants/support";

export interface FaqItem {
  question: string;
  answer: string;
}

export interface FaqGroup {
  key: string;
  title: string;
  icon: ReactNode;
  items: FaqItem[];
}

export const FAQ_DATA: FaqGroup[] = [
  {
    key: "account",
    title: "Tài khoản & Xác thực OTP",
    icon: <UserOutlined />,
    items: [
      {
        question: "Làm thế nào để đăng ký tài khoản StayHub?",
        answer:
          'Nhấn nút "Đăng ký" trên thanh điều hướng, điền họ tên, email, số điện thoại và mật khẩu (tối thiểu 6 ký tự, gồm cả chữ và số). Hệ thống sẽ gửi mã OTP 6 chữ số qua email có hiệu lực trong 5 phút để kích hoạt tài khoản.',
      },
      {
        question: "Tôi quên mật khẩu thì khôi phục thế nào?",
        answer:
          'Tại hộp thoại đăng nhập, chọn "Quên mật khẩu" và nhập email đã đăng ký. Nhập mã OTP 6 chữ số gửi về email (hiệu lực 5 phút) để đặt lại mật khẩu mới.',
      },
      {
        question: "Làm sao để cập nhật hồ sơ hoặc trở thành chủ nhà?",
        answer:
          'Vào mục "Hồ sơ cá nhân" để cập nhật họ tên, số điện thoại hoặc ảnh đại diện. Nếu muốn đăng cho thuê phòng, chọn "Trở thành chủ nhà" để gửi hồ sơ cơ sở lưu trú cho quản trị viên xét duyệt mở quyền CMS.',
      },
    ],
  },
  {
    key: "booking",
    title: "Đặt phòng theo giờ & theo đêm",
    icon: <CalendarOutlined />,
    items: [
      {
        question: "StayHub hỗ trợ những hình thức đặt phòng nào?",
        answer:
          "Bạn có thể đặt phòng linh hoạt theo giờ, theo đêm hoặc theo gói ngay trên trang chi tiết địa điểm. Hệ thống kiểm tra tình trạng phòng trống theo thời gian thực để tránh trùng lịch.",
      },
      {
        question: "Thời gian giữ chỗ trước khi thanh toán là bao lâu?",
        answer:
          "Sau khi tạo đơn, phòng sẽ được giữ chỗ trong 10 phút. Nếu quá thời hạn này chưa hoàn tất chuyển khoản cọc, đơn sẽ tự động hủy và giải phóng phòng cho khách khác.",
      },
      {
        question: "Tôi có thể hủy đơn đặt phòng ở đâu?",
        answer:
          'Vào mục "Đơn đặt phòng của tôi", chọn đơn cần hủy và nhấn "Hủy đặt phòng". Với đơn đủ điều kiện hoàn tiền cọc, bạn cần nhập thông tin tài khoản ngân hàng để hệ thống xử lý hoàn tiền.',
      },
    ],
  },
  {
    key: "payment",
    title: "Thanh toán VietQR / PayOS",
    icon: <CreditCardOutlined />,
    items: [
      {
        question: "StayHub hỗ trợ thanh toán bằng phương thức nào?",
        answer:
          "StayHub sử dụng cổng thanh toán PayOS qua mã VietQR. Bạn có thể quét mã hoặc chuyển khoản bằng ứng dụng ngân hàng và ví điện tử hỗ trợ VietQR, với tiền cọc 15% giá trị đơn để xác nhận ngay.",
      },
      {
        question: "Phần còn lại của đơn đặt phòng thanh toán khi nào?",
        answer:
          "Bạn chỉ cần thanh toán trước 15% tiền cọc qua VietQR để giữ phòng và nhận vé QR. Phần tiền còn lại được thanh toán trực tiếp cho cơ sở lưu trú khi nhận phòng.",
      },
      {
        question: "Tôi đã chuyển khoản nhưng đơn chưa chuyển sang Đã xác nhận?",
        answer: `Hệ thống tự động đối soát qua webhook PayOS theo thời gian thực. Nếu sau vài phút trạng thái trong "Đơn đặt phòng của tôi" chưa cập nhật, vui lòng gửi mã đặt phòng qua email ${SUPPORT_EMAIL}${SUPPORT_HOTLINE ? ` hoặc hotline: ${SUPPORT_HOTLINE}` : ""} để được kiểm tra ngay.`,
      },
    ],
  },
  {
    key: "policy",
    title: "Chính sách hoàn tiền & Bảo mật",
    icon: <SafetyOutlined />,
    items: [
      {
        question: "Chính sách hoàn tiền khi hủy đặt phòng là gì?",
        answer:
          "Mức hoàn tính trên tiền cọc: hủy trước giờ nhận phòng từ 72 giờ hoàn 100%, từ 24 đến dưới 72 giờ hoàn 50%, dưới 24 giờ không hoàn. Số tiền dự kiến hiện ngay khi bạn hủy đơn.",
      },
      {
        question: "Nếu cơ sở lưu trú hoặc quản trị viên hủy đơn thì sao?",
        answer:
          'Trường hợp đơn bị quản trị viên hủy vì lý do khách quan từ phía cơ sở, bạn được hoàn 100% tiền cọc. Bạn chỉ cần bổ sung thông tin tài khoản ngân hàng trong mục "Đơn đặt phòng của tôi" để nhận lại tiền.',
      },
      {
        question: "Dữ liệu tài khoản và giao dịch của tôi được bảo vệ thế nào?",
        answer:
          "Mật khẩu được mã hóa một chiều, phiên đăng nhập kiểm soát bằng JWT và vé nhận phòng được ký số phía máy chủ. StayHub không lưu trữ thông tin thẻ hay mật khẩu ngân hàng của bạn.",
      },
    ],
  },
  {
    key: "checkin-checkout",
    title: "Vé QR & Nhận phòng",
    icon: <QrcodeOutlined />,
    items: [
      {
        question: "Vé QR nhận phòng lấy ở đâu?",
        answer:
          'Ngay sau khi thanh toán cọc thành công, vé QR ký số sẽ xuất hiện trong trang xác nhận và trong mục "Đơn đặt phòng của tôi". Bạn chỉ cần xuất trình mã QR hoặc mã đặt phòng khi tới nơi.',
      },
      {
        question: "Giờ nhận phòng và trả phòng được tính thế nào?",
        answer:
          "Với đặt theo giờ, giờ nhận/trả tuân theo khung giờ bạn đã chọn trên đơn. Với đặt theo đêm, giờ check-in tiêu chuẩn thường từ 14:00 và check-out trước 12:00 hôm sau tùy quy định từng cơ sở.",
      },
      {
        question: "Tôi muốn hỏi thêm chủ nhà trước khi đặt thì làm sao?",
        answer:
          "Bạn có thể gửi câu hỏi công khai ở mục Hỏi & đáp ngay trên trang chi tiết địa điểm. Sau khi đặt phòng thành công, bạn cũng có thể gọi số điện thoại chủ cơ sở hiển thị trên vé điện tử.",
      },
    ],
  },
  {
    key: "contact",
    title: "Liên hệ & Xử lý sự cố",
    icon: <PhoneOutlined />,
    items: [
      {
        question: "Tôi có thể liên hệ đội ngũ StayHub bằng cách nào?",
        answer: `Bạn có thể gửi yêu cầu qua biểu mẫu hỗ trợ bên dưới, nhắn email về ${SUPPORT_EMAIL}${SUPPORT_HOTLINE ? ` hoặc gọi hotline: ${SUPPORT_HOTLINE} (8:00 – 22:00 hàng ngày)` : ""}.`,
      },
      {
        question: "Thời gian phản hồi yêu cầu hỗ trợ là bao lâu?",
        answer: `StayHub tiếp nhận và phản hồi email trong vòng 2 giờ làm việc${SUPPORT_HOTLINE ? " và hỗ trợ nhanh trong khung giờ 8:00 – 22:00 qua điện thoại" : ""}. Các yêu cầu gửi ngoài giờ sẽ được ưu tiên xử lý vào sáng hôm sau.`,
      },
      {
        question: "Khi báo lỗi kỹ thuật tôi nên cung cấp thông tin gì?",
        answer: `Vui lòng nêu rõ thao tác gặp lỗi, mã đặt phòng (nếu có) và email tài khoản qua biểu mẫu bên dưới hoặc gửi về ${SUPPORT_EMAIL} để đội ngũ kỹ thuật kiểm tra nhanh nhất.`,
      },
    ],
  },
];
