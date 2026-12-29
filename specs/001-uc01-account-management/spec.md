# Feature Specification: Quản Lý Tài Khoản Cổng Web Khách Hàng (UC-01)

**Feature Branch**: `001-uc01-account-management`

**Created**: 2026-12-17

**Status**: Draft

**Input**: Hoàn thiện toàn bộ nhóm chức năng UC-01 (`UC-01.1` đến `UC-01.7`) cho StayHub Desktop Web Portal (`fe-datn`), bao gồm đăng nhập phạm vi khách hàng, đăng xuất an toàn, đổi mật khẩu, xem/chỉnh sửa hồ sơ cá nhân kèm ảnh đại diện, quên mật khẩu qua OTP, đăng ký khách hàng xác thực Email OTP 6 chữ số, và đăng ký trở thành Chủ nhà (cả nâng cấp từ tài khoản khách hàng đang đăng nhập và đăng ký mới từ khách vãng lai), đồng bộ đầy đủ với đặc tả backend `UC-01` và các quyết định nghiệp vụ `Q-01`–`Q-03`.

## Clarifications

### Session 2026-12-17

- Q: Phạm vi vai trò được phép đăng nhập trên cổng web khách hàng là gì? (Q-01) → A: Chỉ cho phép `Customer` và `Owner` (`audience = client`); từ chối hoàn toàn `Admin` ở cả bước đăng nhập lẫn bước khôi phục phiên và xóa sạch phiên cục bộ ngay lập tức.
- Q: Cổng web hỗ trợ đăng ký trở thành Chủ nhà theo hình thức nào? (Q-02) → A: Hỗ trợ cả hai luồng: (a) nâng cấp từ tài khoản Khách hàng đang đăng nhập trên trang hồ sơ / menu tài khoản và (b) đăng ký mới công khai cho Khách vãng lai, cả hai đều bắt buộc tên cơ sở, địa chỉ kinh doanh và xác thực Email OTP 6 chữ số mục đích `OWN`.
- Q: Hồ sơ cá nhân có giữ trường giới thiệu bản thân (`bio`) hay thống kê tĩnh không? (Q-03) → A: Chỉ giữ các trường thuộc hợp đồng tài khoản (`fullName`, `phoneNumber`, `avatarUrl`, `email` chỉ đọc, vai trò, trạng thái Chủ nhà); không có trường `bio` và không hiển thị số liệu giả lập.
- Q: Việc tải tệp giấy tờ định danh ở luồng Khách vãng lai chưa đăng nhập xử lý thế nào? → A: Do cơ chế ký tải ảnh yêu cầu người dùng đã đăng nhập, luồng Khách hàng đang đăng nhập hỗ trợ cả tải ảnh lên dịch vụ lưu trữ lẫn nhập URL, còn luồng Khách vãng lai chỉ nhận liên kết URL tùy chọn.

## User Scenarios & Testing *(mandatory)*

### User Story 1 - Đăng Nhập Cổng Khách Hàng & Bảo Vệ Phiên Làm Việc (Priority: P1)

Người dùng cuối (`Customer` hoặc `Owner` đóng vai trò người đặt chỗ) đăng nhập vào cổng web bằng email và mật khẩu trong phạm vi phiên khách hàng. Tài khoản Quản trị viên (`Admin`) bị từ chối rõ ràng ở cả lúc đăng nhập lẫn khi khôi phục phiên từ lưu trữ cục bộ; các lý do thất bại từ hệ thống (sai thông tin, email chưa xác thực, tài khoản bị khóa/ngưng hoạt động, từ chối quyền quản trị) được hiển thị chính xác cho người dùng, đồng thời phiên làm việc được tự động làm mới minh bạch khi hết hạn tạm thời.

**Why this priority**: Đăng nhập và bảo vệ đúng phạm vi vai trò là cổng vào cốt lõi cho toàn bộ tính năng cá nhân hóa, đặt chỗ và thanh toán trên web portal.

**Independent Test**: Có thể kiểm thử độc lập bằng cách thử đăng nhập với tài khoản hợp lệ (`Customer`/`Owner`), tài khoản `Admin`, tài khoản chưa xác thực/bị khóa, kiểm tra thông báo lỗi cụ thể, và kiểm tra làm mới phiên tự động khi đang truy cập trang được bảo vệ.

**Acceptance Scenarios**:

1. **Given** người dùng mở trang đăng nhập, **When** nhập email hợp lệ (tự động loại bỏ khoảng trắng đầu/cuối), mật khẩu đúng thuộc vai trò Khách hàng hoặc Chủ nhà và tùy chọn "Ghi nhớ đăng nhập", **Then** hệ thống tạo phiên làm việc ở phạm vi cổng khách hàng, tải thông tin người dùng và chuyển hướng về trang đích trước đó hoặc trang chủ.
2. **Given** quản trị viên thử đăng nhập trên cổng web khách hàng hoặc mở cổng web khi đang giữ mã phiên của quản trị viên, **When** hệ thống xác định vai trò là Quản trị viên, **Then** hệ thống từ chối truy cập ngay lập tức, xóa sạch mọi thông tin phiên lưu cục bộ và hiển thị thông báo hướng dẫn tài khoản Quản trị viên không được phép sử dụng cổng khách hàng.
3. **Given** người dùng nhập sai email/mật khẩu, tài khoản chưa xác thực email hoặc tài khoản đang bị khóa/vô hiệu hóa, **When** gửi yêu cầu đăng nhập, **Then** hệ thống giữ nguyên trang đăng nhập và hiển thị nguyên nhân lỗi cụ thể tương ứng thay vì thông báo chung chung.
4. **Given** người dùng đang thao tác trong cổng web với phiên còn hiệu lực nhưng mã truy cập vừa hết hạn, **When** hệ thống làm mới phiên thành công, **Then** thao tác được tiếp tục liền mạch; nếu làm mới phiên thất bại, phiên cục bộ được dọn sạch và người dùng được thông báo hết phiên để đăng nhập lại.
5. **Given** người dùng hợp lệ đã đăng nhập sẵn, **When** truy cập lại đường dẫn trang đăng nhập hoặc đăng ký khách hàng, **Then** hệ thống chuyển hướng sang trang chủ thay vì hiển thị lại biểu mẫu đăng nhập dư thừa.

---

### User Story 2 - Đăng Xuất & Dọn Sạch Phiên Theo Thời Gian Thực (Priority: P1)

Người dùng đang đăng nhập chọn "Đăng xuất" từ menu tài khoản để chấm dứt phiên làm việc trên trình duyệt và thông báo thu hồi phiên về máy chủ. Mọi trạng thái cục bộ, dữ liệu bộ nhớ đệm người dùng và luồng thông báo thời gian thực phải được dọn sạch hoàn toàn ngay cả khi máy chủ phản hồi lỗi hoặc mất kết nối.

**Why this priority**: Đảm bảo an toàn tài khoản trên thiết bị dùng chung và ngăn rò rỉ dữ liệu phiên hoặc luồng thông báo sau khi thoát.

**Independent Test**: Có thể kiểm thử độc lập bằng cách đăng xuất ở cả hai kịch bản: máy chủ xác nhận thành công và máy chủ trả lỗi/ngắt mạng; sau đó xác nhận phiên, bộ nhớ đệm, luồng thông báo đều đã tắt và điều hướng về trang chủ.

**Acceptance Scenarios**:

1. **Given** người dùng đang đăng nhập và có luồng thông báo hoạt động, **When** nhấn "Đăng xuất" trong menu tài khoản, **Then** hệ thống gửi yêu cầu hủy phiên kèm thông tin thu hồi tương ứng, đóng luồng thông báo thời gian thực, xóa toàn bộ mã phiên và bộ nhớ đệm tài khoản, rồi chuyển về trang chủ.
2. **Given** máy chủ từ chối yêu cầu đăng xuất do phiên đã hết hạn hoặc mất kết nối mạng, **When** người dùng nhấn "Đăng xuất", **Then** hệ thống vẫn dọn sạch toàn bộ trạng thái đăng nhập cục bộ, đóng luồng thông báo và đưa người dùng về trạng thái khách vãng lai mà không treo ứng dụng.

---

### User Story 3 - Đổi Mật Khẩu Khi Đã Đăng Nhập (Priority: P2)

Người dùng đang đăng nhập truy cập trang hồ sơ cá nhân để thay đổi mật khẩu bằng cách nhập mật khẩu hiện tại, mật khẩu mới đáp ứng độ mạnh quy định và xác nhận khớp mật khẩu mới.

**Why this priority**: Cho phép người dùng chủ động bảo vệ tài khoản khi nghi ngờ lộ thông tin mà không cần thoát phiên làm việc.

**Independent Test**: Có thể kiểm thử độc lập tại khu vực đổi mật khẩu trên trang hồ sơ cá nhân với trường hợp mật khẩu hiện tại đúng/sai, mật khẩu mới không đủ mạnh, xác nhận không khớp và đổi thành công.

**Acceptance Scenarios**:

1. **Given** người dùng đang ở khu vực đổi mật khẩu trên trang hồ sơ, **When** nhập mật khẩu hiện tại, mật khẩu mới từ 6 đến 255 ký tự gồm ít nhất 1 chữ cái và 1 chữ số, và nhập xác nhận trùng khớp, **Then** hệ thống cập nhật mật khẩu thành công, hiển thị thông báo xác nhận và xóa trắng các ô nhập liệu mật khẩu.
2. **Given** người dùng nhập mật khẩu mới dưới 6 ký tự, thiếu chữ cái hoặc chữ số, hoặc xác nhận không trùng khớp, **When** gửi biểu mẫu, **Then** hệ thống chặn gửi ngay tại giao diện và hiển thị thông báo quy chuẩn rõ ràng ngay dưới trường nhập liệu.
3. **Given** người dùng nhập sai mật khẩu hiện tại hoặc máy chủ từ chối yêu cầu, **When** gửi biểu mẫu, **Then** hệ thống hiển thị chính xác thông điệp lỗi từ máy chủ và không làm mất phiên đăng nhập hiện tại.

---

### User Story 4 - Xem, Cập Nhật Hồ Sơ Cá Nhân & Ảnh Đại Diện (Priority: P2)

Người dùng xem thông tin tài khoản (họ tên, email chỉ đọc, số điện thoại, ảnh đại diện, nhãn vai trò, trạng thái đăng ký chủ nhà) và chỉnh sửa các trường được phép (`họ tên`, `số điện thoại`, `ảnh đại diện`), đồng thời giữ đúng phạm vi dữ liệu tài khoản cá nhân (không thêm trường giới thiệu bản thân dư thừa và không hiển thị số liệu giả lập).

**Why this priority**: Thông tin liên hệ và nhận diện chính xác cần thiết cho trải nghiệm đặt phòng và hiển thị xuyên suốt thanh điều hướng.

**Independent Test**: Có thể kiểm thử độc lập trên trang hồ sơ cá nhân: kiểm tra khóa chỉnh sửa email, kiểm tra xác thực họ tên/số điện thoại, tải ảnh đại diện hợp lệ/không hợp lệ, và kiểm tra đồng bộ ảnh đại diện ở trang hồ sơ lẫn thanh điều hướng.

**Acceptance Scenarios**:

1. **Given** người dùng mở trang hồ sơ cá nhân, **When** chuyển sang chế độ chỉnh sửa, **Then** trường email luôn ở trạng thái chỉ đọc không thể sửa, trang không hiển thị trường tiểu sử (`bio`) và không hiển thị các con số thống kê giả lập.
2. **Given** người dùng chỉnh sửa họ tên hợp lệ (1–255 ký tự sau khi bỏ khoảng trắng thừa) và số điện thoại Việt Nam hợp lệ, **When** nhấn lưu thay đổi, **Then** hệ thống cập nhật hồ sơ, đồng bộ tên hiển thị trên thanh điều hướng và thoát chế độ chỉnh sửa.
3. **Given** người dùng nhấn lưu mà không thay đổi bất kỳ giá trị nào hoặc nhập số điện thoại sai định dạng, **When** kích hoạt lưu, **Then** hệ thống không gửi yêu cầu cập nhật dư thừa khi chưa có thay đổi và chặn ngay nếu số điện thoại sai quy chuẩn.
4. **Given** người dùng chọn tệp ảnh đại diện hợp lệ (`image/jpeg`, `image/png`, `image/webp`, dung lượng tối đa 5 MB), **When** tải ảnh lên thành công và lưu, **Then** ảnh đại diện mới được gắn vào hồ sơ và hiển thị đồng bộ tại trang hồ sơ lẫn menu tài khoản trên thanh điều hướng; nếu chọn sai định dạng hoặc vượt dung lượng, hệ thống báo lỗi rõ ràng trước khi tải lên.

---

### User Story 5 - Khôi Phục Mật Khẩu Quên Qua Email OTP (Priority: P2)

Người dùng chưa đăng nhập bị quên mật khẩu yêu cầu mã OTP 6 chữ số gửi qua email, nhập mã xác thực hợp lệ kèm đếm ngược gửi lại, và thiết lập mật khẩu mới đạt quy chuẩn bảo mật.

**Why this priority**: Đảm bảo người dùng có thể tự lấy lại quyền truy cập tài khoản mọi lúc mà không cần hỗ trợ thủ công.

**Independent Test**: Có thể kiểm thử độc lập tại màn hình quên mật khẩu qua đủ 3 bước: gửi OTP mục đích khôi phục, xác thực OTP 6 chữ số (kèm thử gửi lại sau hết thời gian chờ), và đặt mật khẩu mới đủ độ mạnh.

**Acceptance Scenarios**:

1. **Given** người dùng mở luồng quên mật khẩu và nhập email hợp lệ, **When** nhấn gửi mã xác nhận, **Then** hệ thống gửi yêu cầu mã OTP khôi phục mật khẩu, chuyển sang bước nhập OTP 6 chữ số và kích hoạt đồng hồ đếm ngược 60 giây trước khi cho phép gửi lại.
2. **Given** người dùng nhập đủ 6 chữ số OTP hợp lệ ở bước xác thực, **When** xác nhận mã OTP, **Then** hệ thống tiếp nhận mã đặt lại mật khẩu tạm thời và chuyển sang bước tạo mật khẩu mới.
3. **Given** người dùng đặt mật khẩu mới từ 6 đến 255 ký tự gồm ít nhất 1 chữ cái và 1 chữ số trùng khớp với ô xác nhận, **When** hoàn tất đặt lại mật khẩu, **Then** hệ thống cập nhật mật khẩu mới và chuyển người dùng về trang đăng nhập kèm thông báo thành công.
4. **Given** email không tồn tại, OTP sai/hết hạn hoặc thao tác bị từ chối, **When** thực hiện từng bước, **Then** hệ thống hiển thị rõ thông điệp lỗi cụ thể và giữ nguyên dữ liệu bước hiện tại để người dùng sửa hoặc thử lại.

---

### User Story 6 - Đăng Ký Tài Khoản Khách Hàng & Xác Thực Email OTP (Priority: P1)

Khách vãng lai tạo tài khoản Khách hàng mới bằng họ tên, email, số điện thoại và mật khẩu đạt chuẩn bảo mật; sau khi đăng ký thành công, hệ thống giữ tài khoản ở trạng thái chưa kích hoạt và chuyển ngay sang bước xác thực Email OTP 6 chữ số trước khi cho phép đăng nhập.

**Why this priority**: Ngăn người dùng rơi vào trạng thái tạo xong tài khoản nhưng không thể đăng nhập vì email chưa được xác thực theo hợp đồng backend.

**Independent Test**: Có thể kiểm thử độc lập tại màn hình đăng ký: kiểm tra ràng buộc dữ liệu đầu vào, kiểm tra thông báo lỗi email đã tồn tại, hoàn tất bước xác thực OTP 6 chữ số (kèm chức năng gửi lại OTP và sửa email nếu nhập nhầm), và điều hướng về trang đăng nhập sau khi kích hoạt thành công.

**Acceptance Scenarios**:

1. **Given** khách vãng lai điền đầy đủ họ tên, email hợp lệ, số điện thoại Việt Nam hợp lệ, mật khẩu mạnh (tối thiểu 6 ký tự, có chữ cái và chữ số) và xác nhận mật khẩu trùng khớp, **When** gửi biểu mẫu đăng ký, **Then** hệ thống tạo tài khoản chưa xác thực (không tự lưu phiên đăng nhập) và chuyển ngay sang giao diện xác thực Email OTP 6 chữ số cho email vừa đăng ký.
2. **Given** người dùng đang ở bước xác thực OTP sau đăng ký, **When** nhập mã OTP 6 chữ số hợp lệ và xác nhận, **Then** hệ thống kích hoạt xác thực email thành công, hiển thị thông báo rõ ràng và chuyển hướng về trang đăng nhập.
3. **Given** người dùng chưa nhận được email OTP ở bước xác thực, **When** hết 60 giây chờ và nhấn "Gửi lại mã", **Then** hệ thống gửi yêu cầu cấp lại OTP đăng ký cho email hiện tại và khởi động lại bộ đếm 60 giây; người dùng cũng có thể quay lại bước nhập thông tin nếu cần sửa địa chỉ email.
4. **Given** email đã được sử dụng trên tài khoản đã xác thực hoặc mã OTP không hợp lệ/hết hạn, **When** gửi yêu cầu, **Then** hệ thống giữ người dùng tại bước tương ứng và hiển thị nguyên nhân lỗi cụ thể.

---

### User Story 7 - Đăng Ký Trở Thành Chủ Nhà (Nâng Cấp Nội Bộ & Đăng Ký Khách Vãng Lai) (Priority: P2)

Cổng web hỗ trợ đầy đủ cả hai luồng đăng ký Chủ nhà theo nghiệp vụ đã chốt:
1. **Luồng nâng cấp tài khoản Khách hàng đang đăng nhập**: truy cập từ trang hồ sơ hoặc menu tài khoản, hiển thị rõ trạng thái hiện tại (đã là Chủ nhà, đang chờ duyệt, bị từ chối hoặc chưa đăng ký), thu thập thông tin kinh doanh, hỗ trợ tải lên hoặc nhập URL giấy tờ định danh, xác thực Email OTP 6 chữ số và gửi hồ sơ nâng cấp.
2. **Luồng đăng ký mới cho Khách vãng lai chưa có tài khoản**: truy cập qua trang công khai riêng được liên kết từ thanh điều hướng, trang đăng nhập và trang đăng ký khách hàng; thu thập thông tin tài khoản, thông tin kinh doanh, URL giấy tờ định danh tùy chọn, mô tả tùy chọn, xác thực Email OTP 6 chữ số cho email đăng ký và hoàn tất nộp hồ sơ Chủ nhà ở trạng thái chờ duyệt.

**Why this priority**: Mở rộng nguồn cung Chủ nhà trực tiếp trên cả cổng công khai lẫn tài khoản Khách hàng hiện hữu đúng theo đặc tả nghiệp vụ `Q-02`.

**Independent Test**: Có thể kiểm thử độc lập từng luồng: (a) khách hàng đang đăng nhập mở mục đăng ký Chủ nhà, gửi OTP xác nhận, tải ảnh hoặc nhập URL giấy tờ, nộp thành công và thấy trạng thái chuyển sang "Đang chờ duyệt"; (b) khách vãng lai mở trang đăng ký Chủ nhà, hoàn tất thông tin + OTP và nhận xác nhận hồ sơ đang chờ duyệt kèm nút sang trang đăng nhập.

**Acceptance Scenarios**:

1. **Given** khách hàng (`Customer`) đang đăng nhập ở trạng thái chưa đăng ký hoặc từng bị từ chối mở khu vực đăng ký Chủ nhà từ trang hồ sơ hoặc menu tài khoản, **When** điền tên cơ sở kinh doanh, địa chỉ kinh doanh, tùy chọn tải ảnh hoặc nhập URL giấy tờ định danh, tùy chọn mô tả, lấy và xác thực mã OTP 6 chữ số gửi tới email của tài khoản rồi nhấn gửi, **Then** hệ thống gửi hồ sơ nâng cấp và cập nhật ngay trạng thái người dùng sang "Đang chờ duyệt".
2. **Given** người dùng đang đăng nhập đã là Chủ nhà hoặc đang có hồ sơ ở trạng thái "Đang chờ duyệt", **When** xem khu vực đăng ký Chủ nhà trên trang hồ sơ, **Then** hệ thống hiển thị huy hiệu trạng thái tương ứng và không cho phép gửi trùng hồ sơ mới.
3. **Given** khách vãng lai truy cập đường dẫn công khai đăng ký Chủ nhà từ thanh điều hướng, trang đăng nhập hoặc trang đăng ký, **When** điền đầy đủ thông tin tài khoản (họ tên, email, số điện thoại, mật khẩu mạnh + xác nhận), thông tin kinh doanh (tên cơ sở, địa chỉ, URL giấy tờ tùy chọn, mô tả tùy chọn), xác thực Email OTP 6 chữ số gửi đến email đăng ký và hoàn tất gửi, **Then** hệ thống ghi nhận hồ sơ Chủ nhà mới ở trạng thái chờ quản trị viên phê duyệt và hiển thị màn hình xác nhận kèm liên kết chuyển sang đăng nhập.
4. **Given** khách vãng lai đang điền biểu mẫu đăng ký Chủ nhà công khai với giấy tờ định danh, **When** nhập đường dẫn giấy tờ định danh (tùy chọn), **Then** luồng khách vãng lai chỉ nhận liên kết URL hợp lệ (không kích hoạt tải tệp yêu cầu phiên đăng nhập) để tránh lỗi xác thực khi chưa có tài khoản.

---

### Edge Cases

- Khi người dùng mở đồng thời nhiều màn hình được bảo vệ và làm mới phiên thất bại: bộ nhớ phiên bị xóa một lần dứt điểm, không gây vòng lặp làm mới vô hạn đối với các thao tác xác thực (đăng nhập, đăng ký, xác thực OTP, đăng xuất, đặt lại mật khẩu, đăng ký chủ nhà công khai).
- Khi người dùng nhập khoảng trắng ở đầu/cuối email, số điện thoại, họ tên, tên cơ sở, địa chỉ hoặc URL giấy tờ: giá trị phải được cắt khoảng trắng thừa trước khi kiểm tra hợp lệ và gửi đi.
- Khi người dùng cố gửi cùng một mã OTP quá số lần hoặc mã đã quá hạn 5 phút: hệ thống hiển thị thông báo lỗi từ máy chủ và giữ nút gửi lại hoạt động bình thường sau khi hết thời gian chờ 60 giây.
- Khi khách hàng thay đổi email ở bước 1 đăng ký hoặc đổi ý sửa email ở bước xác thực OTP đăng ký/quên mật khẩu/đăng ký chủ nhà: trạng thái mã xác thực đã xác minh trước đó cho email cũ phải bị vô hiệu hóa để tránh dùng chéo email.
- Khi người dùng tải ảnh đại diện hoặc giấy tờ định danh bằng tệp không thuộc định dạng ảnh cho phép (`image/jpeg`, `image/png`, `image/webp`) hoặc dung lượng vượt quá 5 MB: hệ thống từ chối ngay trước khi gửi yêu cầu tải lên.
- Khi người dùng chưa đăng nhập bấm vào lối tắt nâng cấp Chủ nhà hoặc trang hồ sơ cá nhân: cổng điều hướng được bảo vệ yêu cầu đăng nhập khách hàng trước khi cho truy cập trang hồ sơ.

## Requirements *(mandatory)*

### Functional Requirements

- **FR-001**: Hệ thống PHẢI gắn phạm vi cổng khách hàng cho mọi yêu cầu đăng nhập mật khẩu trên web portal và PHẢI từ chối ngay mọi tài khoản có vai trò Quản trị viên cả khi đăng nhập mới lẫn khi khôi phục phiên đã lưu, kèm xóa sạch thông tin phiên cục bộ.
- **FR-002**: Hệ thống PHẢI hiển thị nguyên nhân lỗi cụ thể từ máy chủ cho mọi thao tác thất bại thuộc UC-01 (đăng nhập sai, chưa xác thực email, tài khoản bị khóa/ngưng, từ chối quyền, email trùng, OTP sai/hết hạn, đổi mật khẩu sai, cập nhật hồ sơ thất bại) thay vì chỉ hiển thị thông báo chung hoặc chuỗi lỗi kỹ thuật thô.
- **FR-003**: Hệ thống PHẢI xử lý tập trung việc tự động làm mới mã truy cập khi hết hạn tạm thời, đảm bảo không lặp vô hạn trên các thao tác xác thực/OTP/đăng ký và chuyển hướng người dùng đã đăng nhập khỏi trang đăng nhập/đăng ký khách hàng.
- **FR-004**: Chức năng đăng xuất PHẢI gửi kèm mã làm mới hiện có để thu hồi phiên phía máy chủ, đồng thời PHẢI luôn dọn sạch mã phiên cục bộ, toàn bộ bộ nhớ đệm truy vấn, trạng thái người dùng, đóng luồng thông báo thời gian thực và đưa về trang chủ ngay cả khi yêu cầu mạng hoặc máy chủ báo lỗi.
- **FR-005**: Hệ thống PHẢI cung cấp chức năng đổi mật khẩu cho người dùng đã đăng nhập, bắt buộc nhập mật khẩu hiện tại, mật khẩu mới đạt quy chuẩn (6–255 ký tự, chứa ít nhất 1 chữ cái và 1 chữ số) và xác nhận khớp mật khẩu mới, đồng thời xóa trắng biểu mẫu khi thành công.
- **FR-006**: Màn hình hồ sơ cá nhân PHẢI chỉ hiển thị và cho phép chỉnh sửa các thuộc tính hồ sơ theo chuẩn nghiệp vụ (`họ tên`, `số điện thoại`, `ảnh đại diện`), giữ email luôn ở trạng thái chỉ đọc, KHÔNG hiển thị/gửi trường tiểu sử (`bio`) và KHÔNG hiển thị số liệu giả lập.
- **FR-007**: Hệ thống PHẢI hỗ trợ tải ảnh đại diện (chỉ nhận tệp `image/jpeg`, `image/png`, `image/webp`, tối đa 5 MB, kiểm tra ngay trên trình duyệt trước khi xin chữ ký tải lên) đối với người dùng đã đăng nhập thông qua cơ chế ký tải ảnh an toàn, cập nhật ngay vào hồ sơ và hiển thị đồng bộ ảnh đại diện tại trang hồ sơ lẫn thanh điều hướng; đồng thời ngăn gửi yêu cầu cập nhật thừa nếu thông tin không đổi.
- **FR-008**: Hệ thống PHẢI chuẩn hóa kiểm tra đầu vào cho số điện thoại Việt Nam (bắt đầu bằng `0` hoặc `+84`, theo sau từ 8 đến 10 chữ số, tối đa 50 ký tự) và tự động cắt khoảng trắng đầu/cuối trên các trường văn bản ngắn (`email`, `họ tên`, `số điện thoại`, `tên cơ sở`, `địa chỉ`, `URL`).
- **FR-009**: Luồng quên mật khẩu PHẢI chỉ định rõ mục đích OTP khôi phục mật khẩu khi gửi và xác thực mã 6 chữ số, hỗ trợ đếm ngược 60 giây gửi lại mã, kiểm tra độ mạnh mật khẩu mới + xác nhận trùng khớp và chuyển hướng về trang đăng nhập sau khi đặt lại thành công.
- **FR-010**: Luồng đăng ký tài khoản Khách hàng PHẢI không coi phản hồi tạo tài khoản là đã đăng nhập, mà PHẢI chuyển sang bước xác thực Email OTP 6 chữ số kích hoạt tài khoản, hỗ trợ gửi lại OTP đăng ký sau 60 giây, cho phép quay lại chỉnh thông tin nếu nhập nhầm email và chuyển về trang đăng nhập khi kích hoạt xong.
- **FR-011**: Luồng đăng ký Chủ nhà PHẢI hỗ trợ đầy đủ cả hai đường dẫn: (a) nâng cấp trực tiếp cho Khách hàng đang đăng nhập (từ trang hồ sơ cá nhân và liên kết trong menu tài khoản) và (b) đăng ký mới cho khách vãng lai qua đường dẫn công khai được liên kết từ thanh điều hướng, trang đăng nhập và trang đăng ký khách hàng (nếu người dùng đã đăng nhập truy cập đường dẫn công khai này thì điều hướng về trang hồ sơ mục nâng cấp Chủ nhà đối với Khách hàng hoặc trang hồ sơ đối với Chủ nhà).
- **FR-012**: Cả hai đường dẫn đăng ký Chủ nhà PHẢI yêu cầu tên cơ sở kinh doanh (1–255 ký tự), địa chỉ kinh doanh (1–500 ký tự), tùy chọn đường dẫn giấy tờ định danh (tối đa 500 ký tự), tùy chọn mô tả (tối đa 2000 ký tự) và PHẢI bắt buộc xác thực Email OTP 6 chữ số mục đích đăng ký Chủ nhà trước khi nộp hồ sơ; riêng luồng khách vãng lai PHẢI yêu cầu thêm thông tin tài khoản gồm họ tên (1–255 ký tự), email hợp lệ, số điện thoại (theo `FR-008`), mật khẩu (theo `FR-005`) và xác nhận khớp mật khẩu; luồng khách hàng đang đăng nhập cho phép tải ảnh giấy tờ định danh (`image/jpeg`, `image/png`, `image/webp`, tối đa 5 MB) hoặc nhập URL, còn luồng khách vãng lai chỉ cho phép nhập URL giấy tờ tùy chọn.
- **FR-013**: Khu vực đăng ký Chủ nhà của người dùng đã đăng nhập PHẢI hiển thị đúng trạng thái xét duyệt hiện tại (Chưa đăng ký, Đang chờ duyệt, Đã là Chủ nhà, Bị từ chối), chặn gửi đơn trùng khi đang chờ duyệt hoặc đã là Chủ nhà, và cho phép nộp lại khi từng bị từ chối.

### Key Entities

- **Tài khoản người dùng (`AccountProfile`)**: Đại diện danh tính người dùng trên cổng web gồm định danh, địa chỉ email chỉ đọc, vai trò (`Customer` hoặc `Owner`; `Admin` bị chặn), trạng thái tài khoản (`Active`, `Blocked`, `Inactive`), trạng thái hồ sơ Chủ nhà (`None`, `Pending`, `Approved`, `Rejected`), họ tên, số điện thoại và ảnh đại diện.
- **Phiên xác thực (`ClientSession`)**: Đại diện trạng thái đăng nhập phạm vi cổng khách hàng gồm cặp mã truy cập/mã làm mới cục bộ, tùy chọn ghi nhớ đăng nhập và vòng đời kết nối luồng thông báo thời gian thực.
- **Phiên xác thực Email OTP (`OtpChallenge`)**: Đại diện lượt xác thực 6 chữ số gắn với địa chỉ email, mục đích nghiệp vụ (`REG`, `RESET`, `OWN`), thời gian chờ gửi lại 60 giây và mã xác nhận tạm thời cho các bước tiếp theo.
- **Hồ sơ đăng ký Chủ nhà (`OwnerApplicationSubmission`)**: Đại diện đơn đề nghị mở quyền Chủ nhà gồm tên cơ sở kinh doanh, địa chỉ kinh doanh, đường dẫn giấy tờ định danh (tùy chọn), mô tả hoạt động (tùy chọn) và bằng chứng đã xác thực Email OTP mục đích `OWN`.

## Success Criteria *(mandatory)*

### Measurable Outcomes

- **SC-001**: 100% các nhóm luồng thuộc UC-01 (`UC-01.1` đến `UC-01.7`) hoạt động thông suốt từ giao diện người dùng đến hợp đồng trao đổi dữ liệu tương ứng và được kiểm chứng tự động qua cả kiểm thử đơn vị lẫn kiểm thử đầu-cuối trên trình duyệt.
- **SC-002**: 100% nỗ lực đăng nhập hoặc khôi phục phiên bằng tài khoản Quản trị viên trên cổng khách hàng bị từ chối và dọn sạch phiên cục bộ trong 1 lượt kiểm tra, không để lọt vào các màn hình bảo vệ.
- **SC-003**: 100% thao tác đăng xuất — bao gồm cả kịch bản mất kết nối hoặc máy chủ từ chối — hoàn tất dọn sạch phiên cục bộ, bộ nhớ đệm và luồng thông báo trong vòng dưới 1 giây trước khi chuyển hướng.
- **SC-004**: 100% biểu mẫu mật khẩu, số điện thoại và mã OTP 6 chữ số phát hiện và ngăn chặn dữ liệu không hợp lệ ngay tại trình duyệt trước khi phát sinh yêu cầu mạng thừa.
- **SC-005**: Khách hàng mới hoàn tất đăng ký và xác thực Email OTP trong 1 quy trình liên tục 2 bước, không bị kẹt ở màn hình đăng nhập vì thiếu bước kích hoạt email.
- **SC-006**: Cả Khách hàng đã đăng nhập lẫn Khách vãng lai đều có thể hoàn thành luồng gửi hồ sơ đăng ký Chủ nhà kèm xác thực Email OTP trong không quá 3 bước thao tác và nhìn thấy ngay trạng thái "Đang chờ duyệt" sau khi gửi thành công.

## Assumptions

- Máy chủ backend đã hoàn tất toàn bộ các năng lực xác thực phạm vi `client`, OTP (`REG`, `RESET`, `OWN`), hồ sơ cá nhân (`/users/me`), ký tải tệp ảnh (`/upload/signature`) cho người dùng đã đăng nhập, và hai luồng đăng ký Chủ nhà (`/users/me/owner-request` và `/auth/owner-register`).
- Các quyết định nghiệp vụ `Q-01` (scope khách hàng từ chối Quản trị viên), `Q-02` (hỗ trợ cả hai đường dẫn đăng ký Chủ nhà kèm OTP `OWN` và bắt buộc `businessName` + `businessAddress`), và `Q-03` (hồ sơ cá nhân theo ERD Tuần 5 không có `bio`) đã được chốt từ giai đoạn backend và tiếp tục áp dụng nhất quán cho cổng web.
- Tải ảnh trực tiếp qua dịch vụ lưu trữ đám mây yêu cầu người dùng đã đăng nhập (do cần xin chữ ký tải tệp có bảo vệ phiên); vì vậy biểu mẫu đăng ký Chủ nhà cho khách vãng lai thu nhận đường dẫn URL giấy tờ định danh tùy chọn thay vì gọi API tải tệp có bảo vệ phiên.
