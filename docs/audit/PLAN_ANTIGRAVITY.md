# KẾ HOẠCH HÀNH ĐỘNG CHI TIẾT (ACTION PLAN - ANTIGRAVITY)
## Hệ Thống Thương Mại Điện Tử Sweetie Cake

> **Tình trạng:** Đã hoàn thành GIAI ĐOẠN A (Kiểm toán). ĐANG CHỜ DUYỆT GIAI ĐOẠN B.  
> **Nguyên tắc:** Tuyệt đối **KHÔNG SỬA CODE** cho đến khi nhận được chỉ thị **"ĐỒNG Ý"** từ bạn.  
> **Cam kết:** 100% công cụ và thư viện mã nguồn mở miễn phí; không phát sinh bất kỳ chi phí nào; giữ nguyên vẹn phong cách giao diện thanh lịch cao cấp hiện tại.

---

## 1. PHẦN I: UPDATE (SỬA LỖI, VÁ BẢO MẬT & ĐỒNG BỘ DỮ LIỆU)

*Các bước được sắp xếp theo thứ tự ưu tiên: Bảo mật & Lỗ hổng nghiêm trọng làm trước, Lỗi đồng bộ dữ liệu làm tiếp theo.*

### Bước 1 (P0.1) — Loại Bỏ Bypass `x-dev-admin`, Khóa Chặt Bảo Mật Phân Quyền API
- **Mục tiêu:** Vô hiệu hóa hoàn toàn cơ chế bypass quyền bằng header `x-dev-admin: true` trên môi trường Production; đảm bảo các endpoint `POST/PUT/DELETE /api/products` và `/api/settings/homepage` bắt buộc phải có session NextAuth vai trò `ADMIN`.
- **Tệp dự kiến sửa:**
  - `src/app/api/products/route.ts`
  - `src/app/api/products/[id]/route.ts`
  - `src/app/api/settings/homepage/route.ts`
  - `src/app/api/admin/products/upload-image/route.ts`
  - `src/app/api/admin/chats/route.ts`
  - `src/app/api/admin/chats/[id]/route.ts`
  - `src/app/admin/products/page.tsx` (loại bỏ header `x-dev-admin` ở client)
- **Rủi ro:** Khi test cục bộ bằng tay, người kiểm thử phải đăng nhập tài khoản Admin thật (`admin@sweetiecake.vn`) thay vì dựa vào header giả.
- **Cách kiểm tra:**
  - Viết bài test API: Gửi request không có session hoặc với vai trò `CUSTOMER` kèm header `x-dev-admin: true` -> Kỳ vọng nhận mã HTTP `403 Forbidden`.
  - Gửi request có session `ADMIN` hợp lệ -> Kỳ vọng nhận mã HTTP `200 OK`.
- **Ước lượng thời gian:** 1.5 giờ.

---

### Bước 2 (P0.2) — Bảo Vệ Dữ Liệu Cá Nhân (PII) Trong Phiên Chat Khách Hàng
- **Mục tiêu:** Ngăn chặn việc lộ số điện thoại và tin nhắn riêng tư qua `GET /api/chat/session`. Sinh một token truy cập bí mật ngẫu nhiên (Session Access Token) lưu ở client khi tạo chat session; chỉ client sở hữu token này mới được đọc tin nhắn và thông tin phiên. Khách lạ chỉ có ID sẽ bị từ chối truy cập.
- **Tệp dự kiến sửa:**
  - `src/app/api/chat/session/route.ts`
  - `src/components/chat/ChatbotWidget.tsx`
  - `prisma/schema.prisma` (thêm trường `accessToken` tùy chọn nếu cần, hoặc mã hóa token nhẹ không phá vỡ DB hiện tại)
- **Rủi ro:** Các phiên chat cũ trong LocalStorage của trình duyệt có thể cần khởi tạo lại phiên mới nếu không có access token.
- **Cách kiểm tra:**
  - Viết test API: Gọi `GET /api/chat/session?sessionId=...` mà không truyền header hoặc token bí mật tương ứng -> Kỳ vọng nhận mã `401/403` hoặc chỉ trả về thông tin đã che PII.
  - Test trình duyệt: ChatbotWidget của khách vẫn gửi và nhận tin nhắn mượt mà.
- **Ước lượng thời gian:** 2.0 giờ.

---

### Bước 3 (P0.3) — Sửa Lỗi Giả Lập Thanh Toán VietQR Làm Lệch Dữ Liệu Khách & Admin
- **Mục tiêu:** Khắc phục nút "Bắn Webhook Khớp Lệnh" trên trang `/orders/[id]` bị 401 nhưng UI vẫn báo thanh toán thành công trong LocalStorage. Đấu nối gọi qua endpoint `/api/admin/simulate-webhook` có ký chữ ký số HMAC-SHA256 phía server an toàn (chỉ cho phép ở chế độ Dev/Admin); tuyệt đối không cho phép client tự sửa trạng thái thành "paid" trong LocalStorage khi server từ chối.
- **Tệp dự kiến sửa:**
  - `src/app/orders/[id]/page.tsx`
  - `src/lib/storage.ts`
  - `src/app/api/webhooks/payment/route.ts`
- **Rủi ro:** Cần đảm bảo môi trường Production thực tế ẩn hoặc khóa nút mô phỏng đối với khách hàng vãng lai.
- **Cách kiểm tra:**
  - Bấm nút giả lập: Request gửi đi được ký HMAC hợp lệ phía server, webhook cập nhật `paymentStatus: "PAID"` và `status: "CONFIRMED"` thật sự vào SQLite Database; giao diện cập nhật theo dữ liệu thật từ DB.
  - Nếu webhook thất bại: UI hiển thị thông báo lỗi rõ ràng, giữ nguyên trạng thái `UNPAID` ở cả DB và LocalStorage.
- **Ước lượng thời gian:** 2.0 giờ.

---

### Bước 4 (P0.4) — Bảo Toàn Lịch Sử Đơn Hàng Khi Xóa Sản Phẩm
- **Mục tiêu:** Chấm dứt việc xóa nhầm `orderItem` trong các đơn hàng cũ khi xóa sản phẩm (`DELETE /api/products/[id]`). Nếu sản phẩm đã từng có đơn hàng trong quá khứ, chuyển sang cơ chế đánh dấu ngừng bán / hết hàng (`stock = 0`, gỡ khỏi danh mục nổi bật) thay vì xóa vật lý làm mất món hàng trong đơn của khách. Nếu sản phẩm chưa từng có đơn hàng nào, cho phép xóa hoàn toàn.
- **Tệp dự kiến sửa:**
  - `src/app/api/products/[id]/route.ts`
  - `src/app/admin/products/page.tsx`
- **Rủi ro:** Giao diện Admin cần hiển thị thông báo rõ ràng cho quản trị viên khi một sản phẩm được chuyển sang trạng thái "Ngừng kinh doanh" thay vì xóa hẳn.
- **Cách kiểm tra:**
  - Tạo đơn hàng có chứa sản phẩm A.
  - Vào Admin xóa sản phẩm A.
  - Kiểm tra lại đơn hàng cũ: Chi tiết sản phẩm A và tổng tiền trong đơn hàng vẫn được bảo toàn nguyên vẹn 100%.
  - Sản phẩm A không còn hiển thị cho khách mua mới ở trang Storefront.
- **Ước lượng thời gian:** 1.5 giờ.

---

### Bước 5 (P1.1) — Đồng Bộ Nguồn Dữ Liệu Mã Giảm Giá (Voucher Engine)
- **Mục tiêu:** Chuyển đổi `CartContext` và endpoint `/api/coupons/validate` sang truy vấn trực tiếp từ bảng `Coupon` của database Prisma SQLite. Bổ sung kiểm tra ngày hết hạn (`expiresAt <= now`) và mức chi tối thiểu (`minSpend`) trong `POST /api/orders`.
- **Tệp dự kiến sửa:**
  - `src/context/CartContext.tsx`
  - `src/app/api/coupons/validate/route.ts`
  - `src/app/api/orders/route.ts`
  - `src/data/coupons.ts` (giữ lại làm fallback khi DB chưa khởi tạo)
- **Rủi ro:** Các mã giảm giá hiện có cần được đảm bảo đã có sẵn trong database SQLite thông qua seed.
- **Cách kiểm tra:**
  - Đăng nhập Admin, tạo một mã voucher mới (ví dụ: `ANTIGRAVITY20`).
  - Mở trang `/cart` của khách, nhập mã `ANTIGRAVITY20` -> Áp dụng thành công và trừ tiền chính xác.
  - Tạo mã đã hết hạn trong DB -> Nhập mã bị báo "Mã ưu đãi đã hết hạn sử dụng".
- **Ước lượng thời gian:** 2.5 giờ.

---

### Bước 6 (P1.2) — Xóa Bỏ Báo Thành Công Giả Ở Trang Đặt Bánh Riêng (/custom-cake)
- **Mục tiêu:** Chỉ hiển thị màn hình chúc mừng và cung cấp mã yêu cầu khi API `POST /api/custom-cakes` trả về `200 OK` và đã lưu thành công vào SQLite Database. Bỏ việc nuốt lỗi `catch {}` và bỏ sinh mã giả lưu vào LocalStorage khi máy chủ gặp sự cố.
- **Tệp dự kiến sửa:**
  - `src/app/custom-cake/page.tsx`
  - `src/app/admin/custom-cakes/page.tsx`
- **Rủi ro:** Người dùng khi bị rớt mạng sẽ nhận được thông báo lỗi để thử lại thay vì thấy thông báo thành công ảo.
- **Cách kiểm tra:**
  - Giả lập lỗi API -> Form báo lỗi rõ ràng, giữ lại nội dung form để khách không bị mất công gõ lại.
  - Gửi form hợp lệ -> Dữ liệu lưu vào SQLite DB và xuất hiện ngay lập tức trên trang quản trị `/admin/custom-cakes`.
- **Ước lượng thời gian:** 1.5 giờ.

---

### Bước 7 (P1.3) — Loại Bỏ Fallback Dữ Liệu Đơn Hàng Mẫu (`INITIAL_ORDERS`)
- **Mục tiêu:** Không tự động nạp mảng dữ liệu mẫu `INITIAL_ORDERS` vào LocalStorage khi tra cứu đơn hàng bị lỗi hoặc không tìm thấy. Hiển thị thông báo trạng thái rỗng hoặc 404 thân thiện, bảo vệ quyền riêng tư thông tin khách hàng mẫu.
- **Tệp dự kiến sửa:**
  - `src/app/orders/[id]/page.tsx`
  - `src/app/account/orders/page.tsx`
  - `src/lib/storage.ts`
- **Rủi ro:** Khách hàng gõ sai mã đơn sẽ thấy trang báo "Không tìm thấy đơn hàng" chuẩn mực thay vì thấy đơn mẫu cũ.
- **Cách kiểm tra:**
  - Mở URL đơn hàng ngẫu nhiên không tồn tại (vd: `/orders/SW-999999`) trên trình duyệt mới -> Hiển thị thông báo "Không tìm thấy đơn hàng", không xuất hiện dữ liệu của đơn `SW-849201`.
- **Ước lượng thời gian:** 1.0 giờ.

---

### Bước 8 (P1.4) — Chống Bán Quá Tồn Kho (Overselling / Atomic Stock Check)
- **Mục tiêu:** Đảm bảo tính nguyên tử khi trừ kho trong `prisma.$transaction`. Kiểm tra lại số lượng tồn kho thực tế ngay tại thời điểm trừ kho, hoặc sử dụng câu lệnh cập nhật có điều kiện `stock >= quantity`. Nếu số lượng không đủ, tự động hủy bỏ transaction và trả thông báo lỗi số lượng cho khách hàng.
- **Tệp dự kiến sửa:**
  - `src/app/api/orders/route.ts`
- **Rủi ro:** Khi nhiều người cùng tranh mua 1 chiếc bánh cuối cùng, người bấm sau sẽ nhận thông báo bánh vừa hết hàng.
- **Cách kiểm tra:**
  - Viết bài test tích hợp mô phỏng 2 request checkout cùng lúc cho sản phẩm có tồn kho = 1.
  - Kết quả: Đúng 1 đơn thành công, 1 đơn nhận lỗi hết hàng; tồn kho trong DB bằng 0 (không bao giờ bị âm -1).
- **Ước lượng thời gian:** 2.0 giờ.

---

## 2. PHẦN II: UPGRADE (TÍNH NĂNG MỚI & HOÀN THIỆN CHẤT LƯỢNG - 100% MIỄN PHÍ)

### Nâng Cấp 1 (U1) — Bộ Kiểm Thử Tự Động Toàn Diện E2E Bằng Playwright
- **Chi phí:** **0 ĐỒNG (Hoàn toàn miễn phí)** — Sử dụng gói mã nguồn mở `@playwright/test` chạy Chromium headless cục bộ.
- **Mục tiêu:** Tự động hóa kiểm thử toàn diện trên trình duyệt thực tế mà không cần bấm tay.
- **Các kịch bản kiểm thử E2E sẽ xây dựng:**
  1. **E2E-CUSTOMER:** Khách vào trang chủ -> Lọc danh mục -> Chọn bánh Mousse -> Chỉnh size 18cm, độ ngọt 30%, nhập lời chúc -> Thêm vào giỏ -> Nhập mã coupon DB -> Điền địa chỉ giao hàng xe lạnh -> Đặt hàng VietQR -> Chuyển sang màn hình theo dõi đơn có mã QR.
  2. **E2E-ADMIN:** Đăng nhập tài khoản Admin -> Vào `/admin/orders` -> Thấy đúng đơn hàng vừa đặt -> Bấm chuyển trạng thái sang "Đang làm bánh" -> Mở trang in phiếu xuất xưởng `/invoice`.
  3. **E2E-TWO-BROWSER-SYNC:** Khởi tạo 2 Browser Context độc lập: Context 1 (Khách) đang ở trang theo dõi đơn; Context 2 (Admin) cập nhật đơn sang "Đã xác nhận thanh toán" -> Sau chu kỳ polling, Context 1 tự động cập nhật trạng thái "ĐÃ THANH TOÁN" và kích hoạt hiệu ứng Confetti mà không cần khách F5 lại trang.
- **Tệp thêm mới:**
  - `playwright.config.ts`
  - `tests/e2e/customer-flow.spec.ts`
  - `tests/e2e/admin-flow.spec.ts`
  - `tests/e2e/data-sync.spec.ts`
- **Ước lượng thời gian:** 4.0 giờ.

---

### Nâng Cấp 2 (U2) — Tăng Cường Bảo Mật Xác Minh Số Điện Thoại Nhận Hàng
- **Chi phí:** **0 ĐỒNG (Miễn phí hoàn toàn)** — Dùng thuật toán so khớp nội bộ, không tích hợp dịch vụ SMS OTP tính phí.
- **Mục tiêu:** Thay vì chỉ kiểm tra 4 số đuôi điện thoại (dễ đoán mò với xác suất 1/10.000), yêu cầu khách hàng phải nhập đầy đủ và chính xác 100% số điện thoại nhận hàng (10 chữ số) để mở khóa thông tin PII hoặc yêu cầu hủy đơn.
- **Tệp dự kiến sửa:**
  - `src/app/api/orders/[id]/route.ts`
  - `src/app/api/orders/[id]/status/route.ts`
  - `src/app/orders/[id]/page.tsx`
- **Cách kiểm tra:**
  - Nhập 4 số đuôi -> Bị từ chối.
  - Nhập đầy đủ 10 số điện thoại -> Mở khóa xem đầy đủ họ tên, địa chỉ và cho phép hủy đơn nếu đơn đang ở trạng thái `PENDING`.
- **Ước lượng thời gian:** 1.0 giờ.

---

### Nâng Cấp 3 (U3) — Chuẩn Hóa Nhãn "Mô Phỏng" & Cập Nhật Tài Liệu Kỹ Thuật
- **Chi phí:** **0 ĐỒNG (Miễn phí)**.
- **Mục tiêu:** Minh bạch rõ ràng trên giao diện Admin và tài liệu `README.md` rằng hệ thống đang sử dụng cổng mô phỏng Webhook ngân hàng an toàn và Email ghi log máy chủ (để người đánh giá, khách hàng hiểu rõ tính chất học thuật/demo chuyên nghiệp của đồ án mà không mất phí dịch vụ thứ ba).
- **Tệp dự kiến sửa:**
  - `src/app/admin/orders/page.tsx`
  - `README.md`
  - `docs/PROGRESS.md`
- **Ước lượng thời gian:** 1.0 giờ.

---

### Nâng Cấp 4 (U4) — Tinh Chỉnh Accessibility (a11y) & Trải Nghiệm Bàn Phím
- **Chi phí:** **0 ĐỒNG (Miễn phí)**.
- **Mục tiêu:** Bổ sung `aria-label` cho toàn bộ các nút icon không có chữ (nút đóng modal X, nút tăng/giảm số lượng trong giỏ hàng, nút mở chat); đảm bảo các phần tử tương tác có viền focus (`focus-visible:ring-2`) rõ ràng cho người dùng điều khiển bằng bàn phím (Tab key).
- **Tệp dự kiến sửa:**
  - `src/components/chat/ChatbotWidget.tsx`
  - `src/components/layout/CartDrawer.tsx`
  - `src/app/cart/page.tsx`
  - `src/app/globals.css`
- **Ước lượng thời gian:** 1.5 giờ.

---

## 3. KẾ HOẠCH KIỂM THỬ TỰ ĐỘNG & TIÊU CHÍ ĐẠT (TEST PLAN)

### 3.1. Danh mục các bài kiểm thử mới sẽ bổ sung

1. **Bộ Unit Tests mới (`tests/business-logic.test.mjs`):**
   - Kiểm tra logic tính chiết khấu voucher phần trăm có chặn trần (`maxDiscount`).
   - Kiểm tra từ chối voucher khi chưa đạt mức chi tối thiểu (`minSpend`).
   - Kiểm tra từ chối voucher khi ngày hiện tại vượt quá `expiresAt`.
   - Kiểm tra máy trạng thái đơn hàng (State Machine): Khách chỉ được hủy khi PENDING; Admin có thể hủy ở cả PREPARING; trạng thái kết thúc CANCELLED/DELIVERED không thể đi lùi.

2. **Bộ API Integration Tests mới (`tests/api-security.test.mjs`):**
   - Kiểm tra bảo vệ quyền Admin: Gọi POST/PUT/DELETE tới `/api/products` không có session hoặc gửi `x-dev-admin: true` đều phải trả về `403 Forbidden`.
   - Kiểm tra Chat Session PII: Gọi GET `/api/chat/session` với ID của người khác mà không có access token hợp lệ phải bị chặn hoặc che số điện thoại.
   - Kiểm tra Webhook: Chữ ký HMAC sai trả 401; thiếu tiền trả 400; đúng tiền và đúng chữ ký trả 200 và cập nhật DB; gửi trùng transactionId trả 200 idempotent.
   - Kiểm tra Concurrency: Giả lập 2 request checkout đồng thời cho sản phẩm còn 1 chiếc; đảm bảo không bị âm tồn kho.

3. **Bộ Playwright E2E Tests mới (`tests/e2e/*.spec.ts`):**
   - `customer-flow.spec.ts`: Toàn bộ luồng từ trang chủ đến khi đặt hàng thành công.
   - `admin-flow.spec.ts`: Quản trị viên duyệt đơn và cập nhật trạng thái.
   - `data-sync.spec.ts`: Kiểm tra dữ liệu đồng bộ tức thì giữa 2 browser context độc lập.

### 3.2. Lệnh chạy và tiêu chí đạt (Pass Criteria)

| Lệnh kiểm thử | Mục đích | Tiêu chí đạt chuẩn 100% |
| :--- | :--- | :--- |
| `npm test` | Chạy toàn bộ Unit & API Tests | **100% passed (≥ 70 bài test)**, 0 failed, 0 skipped. |
| `npm run lint` | Kiểm tra cú pháp & chuẩn mã nguồn | **0 errors, 0 warnings**. |
| `npm run build` | Biên dịch bản thương mại Production | Compile thành công **35/35 trang tĩnh & động**, không lỗi kiểu dữ liệu TypeScript. |
| `npx playwright test` | Chạy bộ kiểm thử E2E trên trình duyệt | **Toàn bộ kịch bản E2E passed**, không có lỗi console hay crash trang. |

---

## 4. BẢNG ƯỚC LƯỢNG THỜI GIAN & ĐIỂM DỪNG KIỂM TRA THỦ CÔNG

| Bước thực hiện | Nội dung công việc | Ước lượng | Điểm dừng kiểm tra bằng tay của Bạn |
| :---: | :--- | :---: | :--- |
| **Bước 1** | Vá bảo vệ phân quyền API sản phẩm & loại bỏ header `x-dev-admin` | 1.5 giờ | **[Checkpoint 1]:** Bạn thử gọi API sản phẩm từ Postman/trình duyệt không đăng nhập để thấy bị từ chối 403. |
| **Bước 2** | Khắc phục rò rỉ PII trong Chat Session | 2.0 giờ | **[Checkpoint 2]:** Bạn mở chat widget, thử lấy SessionId qua tab ẩn danh để kiểm tra thông tin SĐT đã được bảo vệ. |
| **Bước 3** | Sửa nút thanh toán VietQR & bảo toàn lịch sử đơn khi xóa bánh | 3.5 giờ | **[Checkpoint 3]:** Bạn bấm thử nút bắn webhook trên đơn hàng để thấy DB cập nhật PAID thật sự; xóa thử bánh xem đơn cũ còn nguyên. |
| **Bước 4** | Đồng bộ Voucher DB, sửa form đặt bánh riêng & chống âm tồn kho | 4.5 giờ | **[Checkpoint 4]:** Bạn tạo voucher mới trong Admin rồi dùng thử ở Giỏ hàng; gửi thử form đặt bánh riêng khi server tắt/bật. |
| **Bước 5** | Cài đặt Playwright & viết bộ test E2E cho Khách, Admin và 2 Browser Sync | 4.0 giờ | **[Checkpoint 5]:** Bạn xem video/trình duyệt Playwright tự động chạy kiểm thử mua bánh và đồng bộ giữa 2 cửa sổ. |
| **Bước 6** | Tinh chỉnh a11y, nhãn mô phỏng, chạy lại toàn bộ test và cập nhật tài liệu | 2.5 giờ | **[Checkpoint 6 - Bàn Giao]:** Chạy toàn bộ test, build lần cuối, bàn giao nghiệm thu. |
| **TỔNG CỘNG** | **Toàn bộ kế hoạch Update + Upgrade** | **~19 giờ** | |

---

## 5. CÁC CÂU HỎI CẦN BẠN QUYẾT ĐỊNH TRƯỚC KHI THỰC HIỆN

Dưới đây là 4 câu hỏi định hướng kiến trúc, mỗi câu đều có **Lựa chọn khuyến nghị** từ Senior QA & Full-stack Engineer:

### Câu hỏi 1: Cơ chế xử lý sản phẩm khi Admin muốn "Xóa" nhưng sản phẩm đã có đơn hàng trong quá khứ
- **Lựa chọn A (Khuyến nghị):** Chuyển sang cơ chế **Ẩn / Ngừng kinh doanh** (`isActive = false` hoặc `stock = 0`, gỡ khỏi trang chủ và danh mục). Khách hàng không thể đặt mới chiếc bánh này, nhưng lịch sử đơn hàng cũ của những khách đã mua vẫn giữ nguyên 100% chi tiết món bánh và hóa đơn.
- **Lựa chọn B:** Vẫn cho phép xóa hẳn trong database, nhưng nhân bản thông tin bánh (tên, giá lúc mua, ảnh) thành một snapshot tĩnh lưu trực tiếp trong bản ghi `OrderItem` trước khi xóa bảng cha `Product`.

### Câu hỏi 2: Nút "Bắn Webhook Khớp Lệnh" trên trang theo dõi đơn (`/orders/[id]`)
- **Lựa chọn A (Khuyến nghị):** Chỉ hiển thị nút này khi tài khoản đang đăng nhập là `ADMIN` hoặc trong môi trường phát triển cục bộ (`NODE_ENV !== "production"`). Khi bấm, gọi qua endpoint `/api/admin/simulate-webhook` có ký chữ ký số HMAC thật từ server để cập nhật DB chuẩn xác. Khách hàng thông thường ở môi trường thật sẽ chỉ thấy mã VietQR và trạng thái chờ tiền về qua Napas.
- **Lựa chọn B:** Giữ nguyên nút cho mọi người dùng nhưng đổi nhãn rõ ràng thành: *"Nút Thử Nghiệm: Giả Lập Tiền Về (Demo)"* và ký HMAC chuẩn xác phía server để DB cập nhật đồng bộ.

### Câu hỏi 3: Quy tắc xác minh số điện thoại khi tra cứu đơn hàng và hủy đơn
- **Lựa chọn A (Khuyến nghị):** Bắt buộc nhập chính xác 100% số điện thoại nhận hàng (toàn bộ 10 chữ số) để mở khóa PII và hủy đơn hàng. Vẫn giữ cơ chế khóa 15 phút nếu đoán sai quá 5 lần. Giải pháp này an toàn hơn rất nhiều so với chỉ đoán 4 số đuôi và **hoàn toàn miễn phí 0 đồng** (không cần thuê dịch vụ SMS OTP).
- **Lựa chọn B:** Tiếp tục giữ cơ chế 4 số đuôi như hiện tại nếu bạn ưu tiên sự tiện lợi tối đa cho khách hàng thử nghiệm nhanh.

### Câu hỏi 4: Các mã giảm giá tĩnh hiện có trong `src/data/coupons.ts` (`BANHMOI10`, `SWEETIE50K`, `FREESHIP`...)
- **Lựa chọn A (Khuyến nghị):** Đồng bộ toàn bộ các mã này vào database SQLite qua file `prisma/seed.ts` để cơ sở dữ liệu là nguồn chân lý duy nhất (Single Source of Truth). Giỏ hàng và API chỉ đọc từ DB.
- **Lựa chọn B:** Cho phép hệ thống kiểm tra kép: Nếu không tìm thấy trong DB thì mới tra cứu trong mảng tĩnh dự phòng.

---

> [!IMPORTANT]
> **DỪNG TẠI ĐÂY THEO ĐÚNG YÊU CẦU.**  
> Tôi **tuyệt đối KHÔNG viết hay chỉnh sửa bất kỳ file mã nguồn nào** cho đến khi bạn phản hồi và duyệt kế hoạch này.  
> Khi bạn đã sẵn sàng, hãy phản hồi: **"ĐỒNG Ý"** (có thể kèm theo câu trả lời cho các câu hỏi lựa chọn trên hoặc yêu cầu điều chỉnh các bước nếu muốn).
