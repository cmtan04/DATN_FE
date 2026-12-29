# Feature Specification: Quản lý thông báo cá nhân trên Desktop Web Portal

**Feature Branch**: `002-uc02-portal-notifications`

**Created**: 2026-12-18

**Status**: Draft

**Input**: Triển khai UC-02.1–02.3 trên Desktop Web Portal (`fe-datn`), theo SRS Tuần 4 §4.2, NFR-02 và hợp đồng UC-02 đã kiểm chứng của backend.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Xem danh sách thông báo cá nhân và số chưa đọc (Priority: P1)

Khách hàng hoặc Chủ cơ sở (khi sử dụng Desktop Web Portal với tư cách người đặt chỗ) mở chuông thông báo trên thanh điều hướng để xem các thông báo thuộc tài khoản đang đăng nhập.

**Why this priority**: Danh sách thông báo giúp người dùng theo dõi các sự kiện đặt phòng, thanh toán, hủy/giữ chỗ, hoàn tiền, phản hồi đánh giá và kết quả hồ sơ, kể cả những sự kiện phát sinh khi họ chưa mở cổng web.

**Independent Test**: Đăng nhập lần lượt bằng hai tài khoản Portal khác nhau có dữ liệu riêng, mở chuông ở mỗi phiên và đối chiếu danh sách, thứ tự hiển thị, nhãn phân loại cùng tổng số chưa đọc.

**Acceptance Scenarios**:

1. **Given** tài khoản đang đăng nhập có thông báo đã đọc và chưa đọc, **When** người dùng mở chuông thông báo, **Then** Portal hiển thị danh sách theo thứ tự mới nhất trước, gồm tiêu đề, nội dung, phân loại sự kiện, thời điểm và trạng thái đọc; biểu tượng chuông hiển thị tổng số chưa đọc do hệ thống trả về.
2. **Given** tài khoản chưa có thông báo nào, **When** người dùng mở chuông, **Then** Portal hiển thị trạng thái danh sách trống rõ ràng và chuông không hiển thị số chưa đọc.
3. **Given** việc tải danh sách thông báo gặp lỗi, **When** người dùng mở chuông, **Then** Portal hiển thị thông báo lỗi kèm thao tác thử lại ngay trong bảng thông báo.
4. **Given** phiên hết hạn, người dùng đăng xuất hoặc đổi sang tài khoản khác, **When** giao diện hiển thị lại danh sách thông báo, **Then** toàn bộ dữ liệu và số chưa đọc của phiên trước bị xóa sạch khỏi màn hình.

---

### User Story 2 - Đánh dấu thông báo đã đọc (Priority: P2)

Người dùng Portal chọn một thông báo chưa đọc trong danh sách để đánh dấu đã xem.

**Why this priority**: Trạng thái đã đọc/chưa đọc giúp người dùng phân biệt các thông báo mới cần chú ý với các thông báo đã xử lý.

**Independent Test**: Chọn một thông báo chưa đọc nhiều lần liên tiếp và kiểm tra số chưa đọc; thử nghiệm thêm các tình huống mục không còn tồn tại, bị từ chối quyền hoặc mất mạng.

**Acceptance Scenarios**:

1. **Given** người dùng có thông báo chưa đọc, **When** người dùng chọn mục đó và hệ thống xác nhận thành công, **Then** mục bỏ trạng thái nổi bật chưa đọc và số lượng chưa đọc trên chuông giảm đúng một; chọn lặp lại cùng một mục đã đọc không giảm thêm bộ đếm và không gửi thêm yêu cầu cập nhật trùng lặp.
2. **Given** yêu cầu đánh dấu đã đọc bị từ chối quyền, mục không còn tồn tại hoặc mất kết nối mạng, **When** người dùng chọn thông báo chưa đọc, **Then** Portal hiển thị phản hồi lỗi rõ ràng, không xác nhận sai rằng mục đã đọc và đồng bộ lại danh sách khi dữ liệu phía máy chủ không còn khớp.

---

### User Story 3 - Nhận thông báo thời gian thực và đồng bộ lại (Priority: P3)

Người dùng đang mở phiên Portal nhận được thông báo mới tức thì mà không cần tải lại trang, đồng thời không bỏ lỡ thông báo phát sinh trong lúc mất kết nối tạm thời.

**Why this priority**: Các sự kiện đặt phòng, thanh toán thành công hoặc hết hạn giữ chỗ cần phản hồi tức thời trên phiên web đang mở và tự khôi phục sau gián đoạn mạng.

**Independent Test**: Mở phiên Portal, phát sự kiện thật cho tài khoản thử nghiệm trong lúc kết nối ổn định, sau đó ngắt kết nối, phát thêm sự kiện mới và khôi phục kết nối để kiểm tra đồng bộ bổ sung.

**Acceptance Scenarios**:

1. **Given** phiên Portal đang kết nối luồng trực tiếp, **When** hệ thống phát thông báo mới cho tài khoản đang đăng nhập, **Then** mục mới xuất hiện đúng một lần ở đầu danh sách và bộ đếm chuông tăng ngay mà không cần tải lại trang.
2. **Given** kết nối trực tiếp bị gián đoạn tạm thời và có thông báo mới phát sinh trong lúc mất kết nối, **When** kết nối mở lại, **Then** Portal tự đồng bộ lại lịch sử để danh sách và số chưa đọc khớp trạng thái hiện hành, kể cả khi một mục đến từ cả hai nguồn.
3. **Given** phiên được làm mới, đăng xuất, đổi tài khoản hoặc bị thu hồi, **When** trạng thái xác thực thay đổi, **Then** kênh cũ ngừng cập nhật ngay và phiên mới chỉ nhận thông báo thuộc tài khoản hiện tại.

---

### Edge Cases

- Thông báo cũ hoặc có loại sự kiện chưa nằm trong danh mục hiển thị của Portal vẫn phải hiển thị đầy đủ tiêu đề, nội dung, thời điểm dưới nhãn phân loại chung và hỗ trợ đánh dấu đã đọc bình thường.
- Nếu một thông báo vừa được đẩy qua kênh trực tiếp trong lúc danh sách đang tải lại hoặc đang đánh dấu đã đọc, mục đó chỉ xuất hiện một lần với trạng thái đọc và bộ đếm nhất quán theo dữ liệu xác nhận mới nhất.
- Bỏ qua thông báo đẩy có dữ liệu sai định dạng hoặc không thuộc tài khoản đang đăng nhập; phiên không hợp lệ hoặc bị từ chối không được tiếp tục nhận thông báo.
- Khi người dùng mở chuông trên Portal (kể cả tài khoản Chủ cơ sở đăng nhập với phạm vi khách đặt chỗ), Portal không hiển thị lối tắt quản trị nội bộ của CMS.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Portal MUST hiển thị danh sách thông báo riêng của tài khoản đang đăng nhập (Khách hàng hoặc Chủ cơ sở ở phạm vi Portal) theo đúng thứ tự máy chủ trả về cùng tổng số chưa đọc của tài khoản đó.
- **FR-002**: Portal MUST hiển thị tiêu đề, nội dung, nhãn phân loại sự kiện (mặc định `"Chung"` nếu loại chưa được nhận diện), thời điểm và trạng thái đọc, kèm các trạng thái tải, trống, lỗi và nút thử lại trên chuông thanh điều hướng; nút chuông, mục tương tác và nút thử lại phải có tên truy cập rõ ràng và thao tác được bằng bàn phím.
- **FR-003**: Portal MUST cập nhật trạng thái đã đọc và giảm bộ đếm chưa đọc đúng một lần sau khi máy chủ xác nhận; thao tác lặp lại trên mục đã đọc không được gửi cập nhật trùng lặp hoặc giảm thêm bộ đếm.
- **FR-004**: Portal MUST hiển thị phản hồi lỗi rõ ràng khi đánh dấu đã đọc thất bại (không tồn tại, bị từ chối quyền hoặc lỗi mạng), giữ nguyên trạng thái đã xác nhận và đồng bộ lại danh sách khi dữ liệu không còn khớp.
- **FR-005**: Portal MUST thiết lập kênh nhận thông báo thời gian thực cho phiên Portal hợp lệ, hợp nhất thông báo mới theo mã thông báo (chống trùng lặp, giữ thứ tự mới nhất trước) và cập nhật bộ đếm tức thì.
- **FR-006**: Portal MUST tự động đồng bộ lại danh sách thông báo từ lịch sử khi kênh trực tiếp mở lại sau gián đoạn hoặc đóng kết thúc, đảm bảo không sót thông báo phát sinh trong thời gian mất kết nối.
- **FR-007**: Portal MUST giới hạn dữ liệu và luồng thông báo theo tài khoản và phạm vi phiên Portal hiện tại, hủy cập nhật từ phiên cũ và xóa sạch cache khi làm mới phiên, đổi tài khoản hoặc đăng xuất.
- **FR-008**: Khi người dùng bấm một thông báo, đã đọc hay chưa, Portal MUST mở trang liên quan với dữ liệu mới nhất và đóng danh sách: có `bookingCode` thì mở lịch sử đặt phòng lọc đúng mã đơn, có `locationId` thì mở trang chi tiết địa điểm, kết quả hồ sơ Chủ cơ sở thì mở trang hồ sơ. Loại không có trang liên quan chỉ được đánh dấu đã đọc. *(Bổ sung `2026-12-24`)*

### Key Entities *(include if feature involves data)*

- **Thông báo cá nhân**: Mã mục, mã người nhận, loại sự kiện, tiêu đề, nội dung, trạng thái đã đọc và thời điểm tạo/cập nhật.
- **Hộp thông báo**: Tập hợp thông báo thuộc tài khoản đang đăng nhập và tổng số thông báo chưa đọc tương ứng.
- **Phiên Portal**: Phiên đăng nhập hợp lệ của Khách hàng hoặc Chủ cơ sở trên Desktop Web Portal, quyết định phạm vi dữ liệu hiển thị và vòng đời kênh nhận trực tiếp.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: Trong kịch bản hai tài khoản Portal khác nhau, mỗi tài khoản chỉ thấy đúng toàn bộ thông báo của mình, đúng thứ tự và tổng số chưa đọc; danh sách rỗng hiển thị tổng bằng `0`.
- **SC-002**: Chọn lặp lại cùng một mục chưa đọc chỉ giảm tổng chưa đọc đúng `1` lần; các kịch bản lỗi quyền, mục không tồn tại và lỗi mạng đều hiển thị phản hồi lỗi và không làm lệch bộ đếm sau khi đồng bộ.
- **SC-003**: Mỗi thông báo mới thuộc phiên hiện tại xuất hiện đúng `1` lần không cần tải lại trang; trong điều kiện kết nối local ổn định, thông báo hiển thị trong vòng dưới `1 giây` kể từ khi phát sự kiện thật; sau khi mất kết nối và nối lại, danh sách chứa đủ thông báo phát sinh trong lúc gián đoạn.
- **SC-004**: Khi làm mới token, đăng xuất, đổi tài khoản hoặc thu hồi phiên, số thông báo từ phiên trước còn sót lại trên giao diện là `0`.

## Assumptions

- Tái sử dụng vị trí chuông trên thanh điều hướng hiện có (`NavBar`) và vòng đời xác thực Portal (`aud = "client"`) đã hoàn thiện ở UC-01.
- Các loại thông báo và sự kiện nghiệp vụ tuân theo ma trận sự kiện UC-02 của backend; đăng ký FCM trên thiết bị di động (`UC-02.4`) nằm ngoài phạm vi Web Portal.
- Kiểm chứng tích hợp live sử dụng backend `be-datn` UC-02 và MySQL local với tài khoản tiền tố `e2e-` và dọn sạch schema tạm sau khi chạy.

## Decision log

| ID | Type | Content | Decision / Assumption | Status | Source | Impact |
|---|---|---|---|---|---|---|
| C-01 | CONFLICT | Zustand `notification.store.ts` tồn tại nhưng không được dùng, dữ liệu thật đang qua TanStack Query | Không lưu cache thông báo server trong Zustand (tuân thủ Constitution IV), dùng TanStack Query tách key theo `userId` | RESOLVED | Constitution IV, Audit `fe-datn` | FR-001, FR-007 |
