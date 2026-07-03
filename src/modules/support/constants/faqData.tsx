import {
  UserOutlined,
  CalendarOutlined,
  CreditCardOutlined,
  SafetyOutlined,
  ClockCircleOutlined,
  PhoneOutlined,
} from "@ant-design/icons";
import type { ReactNode } from "react";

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
    title: "Tài khoản & Đăng nhập",
    icon: <UserOutlined />,
    items: [
      {
        question: "Làm thế nào để đăng ký tài khoản trên Hostings?",
        answer:
          'Bạn có thể đăng ký tài khoản bằng cách nhấn nút "Đăng ký" trên thanh điều hướng, sau đó điền đầy đủ thông tin cá nhân gồm họ tên, email và mật khẩu. Hệ thống sẽ gửi email xác nhận để kích hoạt tài khoản.',
      },
      {
        question: "Tôi quên mật khẩu, phải làm sao?",
        answer:
          'Tại trang đăng nhập, nhấn vào "Quên mật khẩu". Nhập email đã đăng ký, hệ thống sẽ gửi link đặt lại mật khẩu qua email. Link có hiệu lực trong 24 giờ.',
      },
      {
        question: "Làm sao để thay đổi thông tin cá nhân?",
        answer:
          'Đăng nhập vào tài khoản, vào mục "Hồ sơ" trên thanh điều hướng. Tại đây bạn có thể cập nhật ảnh đại diện, họ tên, số điện thoại và các thông tin khác.',
      },
    ],
  },
  {
    key: "booking",
    title: "Đặt phòng & Sử dụng dịch vụ",
    icon: <CalendarOutlined />,
    items: [
      {
        question: "Cách đặt phòng trên Hostings như thế nào?",
        answer:
          'Tìm kiếm địa điểm phù hợp tại trang "Khám phá" hoặc "Bản đồ". Chọn phòng, xem chi tiết, chọn ngày check-in và check-out, sau đó nhấn "Đặt phòng" và tiến hành thanh toán.',
      },
      {
        question: "Tôi có thể hủy đặt phòng không?",
        answer:
          "Bạn có thể hủy đặt phòng trước thời gian check-in theo chính sách hoàn tiền của từng chỗ nghỉ. Vào mục \"Lịch sử đặt phòng\" trong hồ sơ cá nhân, chọn đơn đặt cần hủy và nhấn \"Hủy đặt phòng\".",
      },
      {
        question: "Làm sao để sửa thông tin đặt phòng sau khi đã đặt?",
        answer:
          "Hiện tại, bạn không thể trực tiếp sửa đơn đặt phòng đã xác nhận. Vui lòng hủy đơn cũ và đặt lại với thông tin mới, hoặc liên hệ đội ngũ hỗ trợ để được trợ giúp.",
      },
    ],
  },
  {
    key: "payment",
    title: "Thanh toán",
    icon: <CreditCardOutlined />,
    items: [
      {
        question: "Hostings hỗ trợ những phương thức thanh toán nào?",
        answer:
          "Chúng tôi hỗ trợ thanh toán qua VNPay (thẻ ATM nội địa, Visa, MasterCard, QR Pay). Các phương thức thanh toán khác sẽ được cập nhật trong tương lai.",
      },
      {
        question: "Thanh toán có an toàn không?",
        answer:
          "Tất cả giao dịch đều được xử lý qua cổng thanh toán VNPay đạt chuẩn bảo mật quốc tế PCI DSS. Hostings không lưu trữ thông tin thẻ của bạn.",
      },
      {
        question: "Tôi đã thanh toán nhưng không nhận được xác nhận?",
        answer:
          "Nếu tiền đã bị trừ nhưng chưa nhận được email xác nhận, vui lòng kiểm tra mục \"Lịch sử đặt phòng\" trong tài khoản. Nếu đơn chưa hiển thị, hãy liên hệ hotline hỗ trợ để được xử lý trong vòng 24 giờ.",
      },
    ],
  },
  {
    key: "policy",
    title: "Chính sách & Điều khoản",
    icon: <SafetyOutlined />,
    items: [
      {
        question: "Chính sách hoàn tiền khi hủy đặt phòng là gì?",
        answer:
          "Chính sách hoàn tiền phụ thuộc vào từng chỗ nghỉ. Thông thường, hủy trước 48 giờ so với giờ check-in sẽ được hoàn 100%. Hủy trong vòng 24–48 giờ hoàn 50%. Hủy dưới 24 giờ sẽ không được hoàn tiền. Chi tiết được ghi rõ tại trang đặt phòng.",
      },
      {
        question: "Thông tin cá nhân của tôi có được bảo mật không?",
        answer:
          "Hostings cam kết bảo mật thông tin cá nhân của bạn theo quy định pháp luật Việt Nam. Dữ liệu được mã hóa và chỉ sử dụng cho mục đích vận hành dịch vụ. Chúng tôi không chia sẻ thông tin với bên thứ ba khi chưa có sự đồng ý.",
      },
      {
        question: "Điều khoản sử dụng dịch vụ Hostings là gì?",
        answer:
          "Khi sử dụng Hostings, bạn đồng ý tuân thủ các quy định về đặt phòng, thanh toán và hành vi sử dụng nền tảng. Chúng tôi có quyền tạm khóa tài khoản vi phạm để đảm bảo quyền lợi cho cộng đồng người dùng.",
      },
    ],
  },
  {
    key: "checkin-checkout",
    title: "Thời gian Check-in / Check-out",
    icon: <ClockCircleOutlined />,
    items: [
      {
        question: "Giờ check-in và check-out tiêu chuẩn là mấy giờ?",
        answer:
          "Thời gian check-in tiêu chuẩn từ 14:00 và check-out trước 12:00 trưa hôm sau. Tuy nhiên, mỗi chỗ nghỉ có thể có quy định riêng, bạn nên kiểm tra tại trang chi tiết phòng.",
      },
      {
        question: "Tôi có thể check-in sớm hoặc check-out muộn không?",
        answer:
          "Một số chỗ nghỉ cho phép check-in sớm hoặc check-out muộn tùy thuộc vào tình trạng phòng trống. Bạn nên liên hệ trực tiếp với chủ nhà hoặc đội ngũ hỗ trợ để xác nhận trước.",
      },
      {
        question: "Nếu tôi đến muộn hơn giờ check-in thì sao?",
        answer:
          "Nếu bạn đến muộn, vui lòng thông báo trước cho chủ nhà qua tin nhắn trên Hostings. Hầu hết chỗ nghỉ đều linh hoạt về giờ nhận phòng, tuy nhiên việc không thông báo có thể dẫn đến hủy đặt phòng.",
      },
    ],
  },
  {
    key: "contact",
    title: "Liên hệ hỗ trợ",
    icon: <PhoneOutlined />,
    items: [
      {
        question: "Tôi có thể liên hệ hỗ trợ bằng cách nào?",
        answer:
          "Bạn có thể liên hệ đội ngũ hỗ trợ qua email: support@hostings.vn hoặc hotline: 1900 xxxx (8:00 – 22:00 hàng ngày). Ngoài ra, bạn cũng có thể gửi tin nhắn qua mục \"Tin nhắn\" trên ứng dụng.",
      },
      {
        question: "Thời gian phản hồi của đội ngũ hỗ trợ là bao lâu?",
        answer:
          "Chúng tôi cam kết phản hồi trong vòng 2 giờ làm việc qua email và trong 5 phút qua hotline trong khung giờ hoạt động (8:00 – 22:00). Các yêu cầu ngoài giờ sẽ được xử lý vào ngày làm việc tiếp theo.",
      },
      {
        question: "Tôi gặp sự cố kỹ thuật trên website, báo cho ai?",
        answer:
          "Vui lòng gửi mô tả sự cố kèm ảnh chụp màn hình (nếu có) qua email support@hostings.vn. Đội ngũ kỹ thuật sẽ tiếp nhận và xử lý trong thời gian sớm nhất.",
      },
    ],
  },
];
