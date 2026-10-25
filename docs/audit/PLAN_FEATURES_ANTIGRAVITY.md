# KẾ HOẠCH NÂNG CẤP & MỞ RỘNG TÍNH NĂNG HỆ THỐNG SWEETIE CAKE WEB
## ĐỒ ÁN CHUYÊN NGÀNH THƯƠNG MẠI ĐIỆN TỬ — HAUTE PÂTISSERIE & BAKERY

> **Tài liệu kiểm toán & kế hoạch kỹ thuật:** `docs/audit/PLAN_FEATURES_ANTIGRAVITY.md`  
> **Phiên bản hệ thống nền tảng:** Sweetie Cake v1.0 (Next.js 14.2.20, TypeScript Strict, Prisma ORM 6.19.3, NextAuth 4.24.15, Tailwind 3.4.17)  
> **Thời điểm lập kế hoạch:** 25/10/2026 (Còn ~3 tuần trước ngày nghiệm thu & bảo vệ đồ án chuyên ngành)  
> **Trạng thái kiểm thử nền tảng:** 122/122 tests passed (100%), 6/6 Playwright E2E passed (100%), 0 ESLint errors/warnings.  
> **Môi trường khảo sát độc lập:** SQLite `prisma/test-antigravity.db` (cổng thử nghiệm riêng biệt 3081), `prisma/dev.db` được bảo vệ nguyên vẹn 100%.

---

## 1. KHẢO SÁT HIỆN TRẠNG TOÀN DIỆN (Thực Hiện Trực Tiếp Trên Trình Duyệt & Mã Nguồn)

Khảo sát được thực hiện qua bộ điều khiển tự động trình duyệt Playwright Chromium trên cổng `http://localhost:3081` chạy phiên bản độc lập với dữ liệu khởi tạo từ `prisma/schema.prisma` và `prisma/seed.ts`. Dưới đây là biên bản kiểm tra chi tiết từng trang của cả hai phân hệ: Phân hệ Cửa Hàng Khách Hàng (Customer Storefront) và Phân hệ Quản Trị Trung Tâm (Admin Management Center).

---

### 1.1. Phân Hệ Cửa Hàng Khách Hàng (Customer Storefront)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ STOREFRONT CUSTOMER FLOW                                                               │
│ [Trang Chủ] ──► [Danh Mục /products] ──► [Chi Tiết /products/[slug]] ──► [Giỏ Hàng]  │
│       │                                          │                             │       │
│       ▼                                          ▼                             ▼       │
│ [AI Chatbot]                              [Trang Yêu Thích]            [Trang Checkout]│
│                                              (Hiện thiếu)                      │       │
│                                                                                ▼       │
│ [Lịch Sử /account/orders] ◄──────────────────────────────────────────── [Trang Đơn Hàng]│
└────────────────────────────────────────────────────────────────────────────────────────┘
```

#### 1. Trang Chủ (`/` - Storefront Homepage)
- **Chức năng đang có:**
  - Hero Banner chuẩn Luxury Bakery, hiển thị thông điệp thương hiệu và nút kêu gọi hành động (CTA).
  - Thanh thông báo ưu đãi trượt mượt mà (Announcement Bar).
  - Lưới hiển thị danh mục bánh kèm icon, danh sách bánh nổi bật (`FeaturedProducts`) đồng bộ nhãn huy hiệu (`badge`) từ SQLite DB.
  - Khối câu chuyện thương hiệu (`BrandStory`), cam kết chất lượng (Bơ Pháp, Dâu VietGAP, Giao xe lạnh 2-6°C), quy trình đặt bánh và accordion câu hỏi thường gặp (FAQ).
  - Nút kích hoạt nhanh Trợ lý tư vấn ẩm thực AI Sommelier ở góc dưới bên phải.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Form đăng ký nhận tin (Newsletter) ở chân trang chỉ hiển thị thông báo toast tĩnh trên client, chưa lưu vào database hay tích hợp danh sách email tiếp thị.
  - Chưa có mục xem nhanh các sản phẩm đang được yêu thích nhất (Trending / Wishlist widget).
- **Điểm gây khó chịu khi dùng (UX Frictions):**
  - Form newsletter ở chân trang dùng `<button type="submit">Đăng Ký Ngay</button>`, khi người dùng hoặc bot tự động tìm `button[type='submit']` trên các trang có form con (như trang đăng nhập) bị xung đột `strict mode violation` do tồn tại đồng thời 2 nút submit trong cùng một DOM tree.
  - Thanh điều hướng trên Header chưa hiển thị trạng thái đã đăng nhập của khách (Tên khách hàng, Avatar, Menu thả xuống xem lịch sử đơn hay Đăng xuất). Khách đã đăng nhập vẫn nhìn thấy giao diện header giống hệt khách vãng lai.
- **Giảng viên chấm đồ án mong đợi:**
  - Nhận diện trạng thái đăng nhập của khách hàng ngay trên thanh Navbar (Dropdown: "Xin chào [Tên khách]", "Đơn mua của tôi", "Đăng xuất").
  - Mục hiển thị danh mục bánh khuyến mãi theo mùa hoặc bánh bán chạy thời gian thực.

---

#### 2. Trang Danh Mục Bánh & Bộ Lọc (`/products` - Catalog & Filter)
- **Chức năng đang có:**
  - Lưới sản phẩm responsive (2 cột trên mobile 375px, 3-4 cột trên desktop) với thẻ `ProductCard` đạt chuẩn bấm tối thiểu $\ge$ 44px.
  - Bộ lọc danh mục theo nút bấm ngang (Tất cả, Bánh Sinh Nhật, Mousse & Entremet...).
  - Drawer lọc nâng cao trên mobile có phím `Escape`, khóa cuộn trang (`body overflow: hidden`) có hàm cleanup an toàn.
  - Thanh tìm kiếm tức thì tích hợp tìm kiếm ngữ nghĩa AI Vector Search 16 chiều (`/api/search/semantic`) kèm giải thích lý do khớp (`matchedReasons`).
  - Phân loại sắp xếp theo giá tăng/giảm, nổi bật và mới nhất.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Thiếu nút "Thêm vào danh sách yêu thích" (Trái tim ❤️) trên từng thẻ sản phẩm để lưu lại xem sau.
  - Bộ lọc chưa hỗ trợ lọc theo mức độ ngọt (30%, 50%, 70%) hay chế độ ăn kiêng (Không Gluten, Ít đường), dù database và AI vector đều có thông tin này.
  - Chưa có phân trang hoặc nút "Xem thêm" (Load More / Infinite Scroll) khi danh mục mở rộng lên hàng chục bánh.
- **Điểm gây khó chịu khi dùng:**
  - Khi gõ từ khóa tìm kiếm nhanh, việc debounce 250ms gọi Semantic Search đôi khi trả về kết quả gợi ý làm thay đổi danh sách bánh mà không có chỉ báo trạng thái đang tải (Loading indicator) rõ ràng trong ô tìm kiếm.
- **Giảng viên chấm đồ án mong đợi:**
  - Bộ lọc kết hợp đa tiêu chí (Danh mục + Khoảng giá + Dịp tiệc + Chế độ ăn).
  - Tương tác yêu thích nhanh (Wishlist toggle) có phản hồi số đếm trên Header.

---

#### 3. Trang Chi Tiết Bánh & Tùy Biến (`/products/[slug]` - Dynamic Product Detail)
- **Chức năng đang có:**
  - Tải dữ liệu động từ SQLite Prisma DB thông qua Server Component kết hợp Client Component `ProductDetailClient.tsx`.
  - Bộ chọn ảnh phóng to, danh sách thumbnails chọn ảnh.
  - Tùy biến kích thước bánh (Size 14cm, 18cm, 22cm) kèm tự động cập nhật độ lệch giá (`priceDelta`) và số khẩu phần ăn.
  - Tùy biến mức độ ngọt (30% ít ngọt, 50% tiêu chuẩn, 70% đậm đà), nhập lời chúc viết lên bánh kem, chọn loại nến và thiệp mừng.
  - Khối gợi ý bánh thông minh từ bếp trưởng (`AIRecommendationsSection`) theo hương vị tương đồng và ghép cặp tiệc trà.
  - Tự động sinh dữ liệu cấu trúc SEO JSON-LD chuẩn `Bakery` & `Product`.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Đánh giá & Xếp hạng (Reviews & Ratings) HOÀN TOÀN GIẢ LẬP:** Dòng chữ `4.95 ⭐ • 148 đánh giá từ khách hàng` chỉ là số tĩnh từ trường `rating` và `reviewCount` của bảng `Product`. Hoàn toàn không có danh sách nhận xét nào của người mua thực tế, không có bộ lọc số sao (5★, 4★, 3★...), và không có form cho khách hàng viết đánh giá.
  - Chưa có nút lưu sản phẩm vào Wishlist trực tiếp trên trang chi tiết.
- **Điểm gây khó chịu khi dùng:**
  - Khách hàng không thể đọc xem 148 người trước đánh giá bánh thế nào, bánh có quá ngọt không, giao hàng có đúng giờ không. Đây là điểm trừ rất lớn về tính chân thực của một website thương mại điện tử.
- **Giảng viên chấm đồ án mong đợi:**
  - Khối "Đánh giá từ khách hàng đã mua" hiển thị chân thực (sao, ngày đăng, nội dung, huy hiệu "Đã mua hàng").
  - Form viết nhận xét và chấm sao có xác thực người dùng.

---

#### 4. Giỏ Hàng & Thanh Toán (`/cart` & `/checkout` - Cart Drawer & Checkout Flow)
- **Chức năng đang có:**
  - Drawer giỏ hàng trượt mượt mà, lưu trữ bền vững qua `localStorage` (`sweetie_cake_cart_v1`).
  - Áp dụng mã giảm giá voucher (`FREESHIP`, `BANHMOI10`, `SWEETIE50K`) có kiểm tra điều kiện áp dụng tại máy chủ (`/api/coupons/validate`).
  - Trang thanh toán chuẩn WCAG 2.1 AA với 14 trường nhập liệu có nhãn `id`/`htmlFor` rõ ràng.
  - Chọn ngày giao hàng (bắt buộc từ ngày mai trở đi) và khung giờ giao.
  - Khóa nút gửi đơn chống nhấn đúp (double-submission prevention), hiệu ứng pháo hoa (`canvas-confetti`) khi tạo đơn thành công.
  - Tính toán giá, phí vận chuyển xe lạnh và giảm giá voucher 100% tại máy chủ trong transaction nguyên tử chống race condition.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Phương thức thanh toán thẻ & ví điện tử ("CARD / E-Wallet") CÒN GIẢ LẬP:** Khi khách chọn "Ví điện tử MoMo / ZaloPay / Thẻ ATM & Quốc tế", hệ thống chỉ tạo đơn với `paymentMethod = "CARD"` và `paymentStatus = "UNPAID"`. Sang trang chi tiết đơn hàng, không hề có hướng dẫn thanh toán hay giao diện giả lập cổng thanh toán thẻ, khiến đơn hàng bị treo vĩnh viễn ở trạng thái "Chưa thanh toán".
  - **Gửi Email hóa đơn xác nhận CÒN GIẢ LẬP:** Hàm `sendOrderConfirmationEmail()` trong `src/lib/email/invoice-email.ts` chỉ ghi một dòng log mô phỏng ra console server (`📧 [INVOICE EMAIL] Sent to... (simulated: true)`), chưa gửi email thật đến hòm thư người mua.
  - Chưa hỗ trợ lưu sổ địa chỉ nhận hàng (Saved Addresses) cho khách hàng đã có tài khoản; mỗi lần thanh toán khách phải gõ lại họ tên, SĐT, địa chỉ từ đầu.
- **Điểm gây khó chịu khi dùng:**
  - Khi người dùng điều hướng từ `/cart` sang `/checkout`, component `CheckoutPage` kiểm tra điều kiện `items.length === 0` ngay trong chu kỳ render đầu tiên trước khi hook `useEffect` trong `CartProvider` kịp đọc dữ liệu từ `localStorage`. Điều này gây ra hiện tượng chớp nháy (flash) màn hình "Giỏ hàng đang trống" khoảng 100-200ms trước khi form thanh toán hiện ra.
- **Giảng viên chấm đồ án mong đợi:**
  - Email hóa đơn gửi thực tế về hòm thư người mua (hoặc có màn hình xem trước hóa đơn email kèm đường link kích hoạt thực).
  - Tùy chọn thanh toán thẻ / MoMo có popup/giao diện Sandbox trực quan phản hồi thanh toán thành công.
  - Tự động điền thông tin người mua và địa chỉ đã lưu khi khách đã đăng nhập tài khoản.

---

#### 5. Tra Cứu & Theo Dõi Đơn Hàng (`/orders/[id]` & `/orders/[id]/invoice`)
- **Chức năng đang có:**
  - Bảo vệ quyền riêng tư cá nhân (PII Protection): Khách vãng lai xem đơn bị che mờ số điện thoại, họ tên và địa chỉ nhà. Bắt buộc phải nhập chính xác 10 chữ số điện thoại nhận hàng mới mở khóa đầy đủ.
  - Cơ chế phòng thủ Brute-force: Khóa tra cứu 15 phút (HTTP 429) sau 5 lần nhập sai số điện thoại.
  - Stepper tiến trình làm & giao bánh trực quan theo máy trạng thái: `Chờ xác nhận` $\to$ `Đã xác nhận` $\to$ `Đang làm bánh` $\to$ `Bánh hoàn thành` $\to$ `Đang giao hàng` $\to$ `Đã giao hàng`.
  - Khối thanh toán VietQR chuẩn NAPAS 24/7 với đồng hồ đếm ngược 15 phút, tài khoản tiệm MBBank, nút sao chép số tài khoản và ảnh mã QR động tích hợp sẵn số tiền và mã đơn hàng.
  - Nút hủy đơn an toàn có `ConfirmModal` chuẩn thương hiệu dành cho đơn hàng ở trạng thái `pending`.
  - Trang in hóa đơn & phiếu xuất kho xe lạnh chuẩn khổ giấy A4 (`/orders/[id]/invoice`).
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Chưa có tính năng "Mua lại đơn này 1-chạm" (Re-order in 1 click). Khách hàng muốn đặt lại chiếc bánh ưng ý của đơn trước phải tìm lại sản phẩm và chọn lại toàn bộ thông tin từ đầu.
  - Không có thông báo cập nhật trạng thái đơn hàng theo thời gian thực (In-app Notification hoặc Webhook cập nhật động nếu khách đang mở tab).
- **Điểm gây khó chịu khi dùng:**
  - Khách vãng lai sau khi đặt hàng thành công nếu quên lưu mã đơn `SW-xxxxxx` thì không có cách nào tra cứu lại đơn hàng của mình ngoài việc gọi hotline cho tiệm.
- **Giảng viên chấm đồ án mong đợi:**
  - Khách hàng có trang quản lý toàn bộ các đơn hàng đã đặt kèm nút "Đặt lại bánh này" tiện lợi.
  - Timeline hiển thị rõ ngày giờ từng bước thay đổi trạng thái (trích xuất từ `statusHistory`).

---

#### 6. Đặt Bánh Theo Mẫu Độc Bản (`/custom-cake` - Custom Cake Builder)
- **Chức năng đang có:**
  - Trình dựng bánh 3 bước trực quan:
    - Bước 1: Chọn dịp kỷ niệm, số tầng bánh (1 tầng, 2 tầng nghệ thuật, 3 tầng đại tiệc), quy mô khẩu phần khách.
    - Bước 2: Chọn vị cốt bánh, lớp nhân, phong cách kem trang trí và tải ảnh mẫu bánh tham khảo.
    - Bước 3: Lịch giao bánh, khung giờ, thông tin liên hệ và ghi chú cho nghệ nhân làm bánh.
  - Thanh tóm tắt cấu hình và dự toán chi phí ước tính khởi điểm cố định ở đáy trên mobile không che nút thao tác.
  - Trợ lý AI Bếp trưởng (`/api/ai/custom-cake-suggest`) phân tích mô tả ý tưởng bánh tự do của khách và tự động điền các trường trong form.
  - Dữ liệu lưu trực tiếp vào bảng `CustomCakeRequest` của SQLite với trạng thái `PENDING_QUOTE`.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Khách hàng sau khi gửi yêu cầu chưa có giao diện cá nhân để theo dõi tình trạng báo giá của thợ bánh (hiện tại chỉ nhận cuộc gọi/tin nhắn từ tiệm).
- **Giảng viên chấm đồ án mong đợi:**
  - Khách hàng xem được trạng thái báo giá và chấp thuận đơn bánh đặt riêng trực tiếp trên website.

---

#### 7. Xác Thực Tài Khoản & Lịch Sử Mua Hàng (`/auth/*` & `/account/orders`)
- **Chức năng đang có:**
  - Đăng nhập, đăng ký bằng NextAuth.js mã hóa mật khẩu `bcryptjs` 10 rounds.
  - Cơ chế điền nhanh tài khoản thử nghiệm (Demo Credentials) cho cả Quản trị viên (`admin@sweetiecake.vn`) và Khách hàng (`khachhang@sweetiecake.vn`).
  - Trang lịch sử đơn hàng cá nhân `/account/orders` hiển thị danh sách đơn đã đặt của khách, kèm ô tra cứu nhanh mã đơn cho khách vãng lai.
  - Skeleton loading chống chớp giật layout khi đang tải danh sách.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Chưa có trang Hồ sơ cá nhân (User Profile Management):** Khách hàng không thể cập nhật họ tên, số điện thoại, đổi mật khẩu hay quản lý danh sách địa chỉ nhận hàng đã lưu.
  - Trang `/account/orders` chưa có phân loại tab trạng thái ("Tất cả", "Chờ xác nhận", "Đang làm", "Hoàn thành", "Đã hủy") và chưa có nút "Mua lại 1-chạm".
- **Điểm gây khó chịu khi dùng:**
  - Ở trang `/auth/login`, do có form nhập email nhận tin ở Footer nên tồn tại 2 thẻ form và 2 nút submit, có thể gây nhầm lẫn khi người dùng nhấn Enter trên bàn phím.
- **Giảng viên chấm đồ án mong đợi:**
  - Trang hồ sơ cá nhân đầy đủ: Cập nhật thông tin, đổi mật khẩu, xem tổng chi tiêu tích lũy thành viên VIP.
  - Quản lý sổ địa chỉ giao hàng yêu thích (Nhà riêng, Cơ quan, Nhà người yêu).

---

#### 8. Trợ Lý Tư Vấn Bánh AI & Live Chat CSKH (`ChatbotWidget.tsx`)
- **Chức năng đang có:**
  - Chạy mô hình kép: Google Gemini Free Tier (`gemini-3.5-flash-lite`) với Tool Calling tự động (kiểm tra tồn kho `checkStock`, kiểm tra voucher `validateCoupon`, tra cứu đơn hàng `trackOrder`) kết hợp bộ lọc che mờ PII chống rò rỉ dữ liệu nhạy cảm ra ngoài máy chủ Google.
  - Lớp bọc Fallback chống sập (`FallbackAIProvider`): Khi mất mạng hoặc hết quota Google API (429), chatbot tự động chuyển sang phân tích heuristic nội bộ, không bao giờ hiện lỗi kỹ thuật cho khách hàng.
  - Khả năng chuyển giao sang người thật: Khách bấm "Tôi muốn gặp Quản lý tiệm tư vấn", phiên chat chuyển sang trạng thái `WAITING_STAFF` và gửi thông báo chuông âm thanh Web Audio API đến Admin.
  - Thẻ sản phẩm bánh dạng Rich Cards hiển thị trực tiếp trong bong bóng chat kèm ảnh, giá và nút "Xem bánh ngay".
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Cơ chế đồng bộ tin nhắn hiện tại dùng Polling nhẹ chu kỳ 4 giây. Chưa có chỉ báo "Quản lý đang gõ..." (Typing indicator).
- **Giảng viên chấm đồ án mong đợi:**
  - Trải nghiệm tư vấn tự nhiên, thông minh, trả lời đúng giá bánh trong database SQLite.

---

### 1.2. Phân Hệ Quản Trị Cửa Hàng (Admin Management Center)

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ ADMIN MANAGEMENT WORKFLOW                                                              │
│ [Dashboard /admin] ──► Biểu đồ phân tích doanh thu (Hiện thiếu biểu đồ trực quan)      │
│         │                                                                              │
│         ├─► [Quản Lý Đơn Hàng /admin/orders] ──► Cần Lọc ngày, Batch Action, Xuất CSV  │
│         ├─► [Quản Lý Bánh /admin/products]  ──► Cần Cảnh báo tồn kho, Sửa tồn kho nhanh│
│         ├─► [Mã Giảm Giá /admin/coupons]    ──► Cần Nút bật/tắt, Lịch hết hạn          │
│         ├─► [Bánh Thiết Kế /admin/custom-cakes] ──► Báo giá & duyệt đơn đặt riêng      │
│         ├─► [Tùy Biến CMS /admin/homepage]   ──► Sửa banner & Live preview             │
│         ├─► [Live Chat CSKH /admin/chats]   ──► Chuông báo, cần Tin nhắn mẫu nhanh     │
│         └─► [Quản Lý Khách Hàng /admin/users] ──► (Hiện hoàn toàn chưa có)             │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

#### 1. Bảng Điều Khiển Trung Tâm (`/admin` - Admin Dashboard)
- **Chức năng đang có:**
  - Thẻ thống kê tổng quan (KPIs): Tổng doanh thu (bỏ qua đơn hủy), Số đơn chờ xác nhận, Số đơn đang làm, Số yêu cầu bánh riêng chờ báo giá.
  - Nút gọi Trợ lý AI Bếp trưởng (`/api/ai/admin-assistant`) tóm tắt nhận định tình hình kinh doanh và đưa ra gợi ý nhập nguyên liệu.
  - Danh sách đơn hàng mới nhất cần xử lý nhanh.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **HOÀN TOÀN THIẾU BIỂU ĐỒ TRỰC QUAN (Analytics Charts):** Toàn bộ dữ liệu hiển thị dưới dạng chữ và số tĩnh. Không có biểu đồ đường biểu diễn xu hướng doanh thu theo ngày/tuần, không có biểu đồ cột thể hiện số lượng đơn hàng, không có biểu đồ tròn phân bố doanh thu theo danh mục bánh.
  - Không có bộ lọc thời gian cho Dashboard (Hôm nay, 7 ngày qua, Tháng này, Tùy chọn khoảng ngày).
- **Điểm gây khó chịu khi dùng:**
  - Giao diện Admin Dashboard còn đơn điệu, chưa toát lên được tầm vóc của một phần mềm quản trị doanh nghiệp cao cấp khi trình chiếu trên màn chiếu lớn trong buổi bảo vệ đồ án.
- **Giảng viên chấm đồ án mong đợi:**
  - Biểu đồ trực quan hóa dữ liệu doanh thu và tăng trưởng đơn hàng (Visual Data Analytics).
  - Bảng xếp hạng Top 5 sản phẩm bán chạy nhất tiệm.

---

#### 2. Quản Lý Đơn Hàng (`/admin/orders` - Order Management)
- **Chức năng đang có:**
  - Bảng danh sách đơn hàng tải trực tiếp từ SQLite Prisma DB.
  - Ô tìm kiếm nhanh theo mã đơn, họ tên hoặc số điện thoại khách hàng.
  - Bộ chọn thay đổi trạng thái đơn hàng thời gian thực (`Order Status Select`) tuân thủ nghiêm ngặt máy trạng thái `canTransitionOrder`: `PENDING` $\to$ `CONFIRMED` $\to$ `PREPARING` $\to$ `READY` $\to$ `DELIVERING` $\to$ `DELIVERED`.
  - Bộ chọn cập nhật trạng thái thanh toán (`Payment Status Select`): `UNPAID` $\to$ `PAID` $\to$ `REFUNDED`.
  - Hộp công cụ mô phỏng Webhook ngân hàng ký chữ ký số HMAC-SHA256 phục vụ nghiệm thu kỹ thuật.
  - Nút xem hóa đơn điều hòa / phiếu xuất kho A4.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Thiếu tính năng thao tác hàng loạt (Batch Operations):** Không có checkbox chọn nhiều đơn để duyệt hàng loạt (ví dụ: chuyển 10 đơn sang `PREPARING` cùng một lúc).
  - **Thiếu tính năng xuất dữ liệu báo cáo (Export CSV / Excel):** Kế toán và quản lý tiệm không thể xuất danh sách đơn hàng ra file Excel để lưu trữ hoặc đối soát doanh thu.
  - **Bộ lọc đơn còn sơ sài:** Chỉ có ô tìm kiếm text và lọc theo trạng thái đơn hàng, chưa lọc được theo Trạng thái thanh toán (Đã thanh toán / Chưa thanh toán), chưa lọc theo Phương thức thanh toán (VietQR / COD / Thẻ), và chưa lọc theo Ngày giao hàng.
- **Giảng viên chấm đồ án mong đợi:**
  - Nút "Xuất danh sách đơn ra CSV/Excel" chuẩn tiếng Việt có dấu.
  - Checkbox chọn nhiều đơn và cập nhật trạng thái hàng loạt chỉ trong 1 thao tác.

---

#### 3. Quản Lý Danh Mục Bánh (`/admin/products` - Product Management)
- **Chức năng đang có:**
  - Danh sách toàn bộ sản phẩm trong database SQLite.
  - Thêm sản phẩm mới với form modal đẩy đủ: Tên, danh mục, giá bán, số lượng tồn kho, mô tả, ảnh bánh.
  - Tích hợp AI sinh mô tả bánh tự động dựa trên tên và danh mục bánh.
  - Tải ảnh chụp thực tế từ máy tính (lưu trữ base64 an toàn) và tùy biến nội dung nhãn huy hiệu (`badge`) cùng vị trí hiển thị (trái/phải).
  - Cơ chế Xóa sản phẩm an toàn (Soft-delete): Tự động chuyển đổi sang lưu trữ mềm (`isActive = false`, `stock = 0`, badge = "Đã ngừng bán") nếu sản phẩm đã phát sinh lịch sử đơn hàng, bảo toàn 100% dữ liệu kế toán cũ.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Thiếu cảnh báo tồn kho thấp (Low-stock Alerts):** Không có chỉ báo nổi bật hoặc danh sách cảnh báo những chiếc bánh sắp hết hàng trong ngày để thợ bánh chuẩn bị nướng mẻ mới.
  - **Thiếu tính năng điều chỉnh nhanh tồn kho (Quick Stock Adjust):** Muốn sửa số lượng tồn kho (+5 bánh vừa ra lò) phải bấm nút Sửa, chờ modal mở ra, nhập lại số và bấm Lưu.
  - **Thiếu quản trị sản phẩm lưu trữ:** Chưa có tab lọc xem riêng các sản phẩm đã ngừng bán (`isActive = false`) và nút Khôi phục mở bán lại.
- **Giảng viên chấm đồ án mong đợi:**
  - Bảng cảnh báo tồn kho: Sản phẩm nào có `stock <= 5` được gắn cờ màu hổ phách cảnh báo khẩn cấp.
  - Cho phép thợ bánh cập nhật nhanh số lượng nướng thêm ngay trên dòng bảng.

---

#### 4. Quản Lý Mã Ưu Đãi Voucher (`/admin/coupons` - Coupon Management)
- **Chức năng đang có:**
  - Hiển thị danh sách mã giảm giá đang lưu trong database SQLite.
  - Tạo mới mã ưu đãi với loại giảm theo phần trăm (%) hoặc số tiền cố định (VND), quy định mức chi tiêu tối thiểu (`minSpend`) và mức giảm tối đa (`maxDiscount`).
  - Nút sao chép mã nhanh để gửi cho khách.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Thiếu nút Bật/Tắt kích hoạt (Toggle Active):** Khi muốn tạm ngưng một chương trình khuyến mãi, admin không có nút bật/tắt `isActive` mà phải xóa mã.
  - **Thiếu thiết lập hạn sử dụng trên giao diện:** Bảng `Coupon` trong SQLite có trường `expiresAt DateTime?`, nhưng form tạo mã trên giao diện lại không có ô chọn ngày hết hạn.
  - **Thiếu thống kê hiệu quả:** Chưa hiển thị được mã này đã được khách hàng áp dụng thành công trong bao nhiêu đơn hàng và đã giảm tổng cộng bao nhiêu tiền.
- **Giảng viên chấm đồ án mong đợi:**
  - Nút bật/tắt trạng thái mã voucher tức thì.
  - Ô chọn ngày hết hạn chương trình khuyến mãi.

---

#### 5. Quản Lý Bánh Đặt Riêng (`/admin/custom-cakes` - Custom Cake Requests)
- **Chức năng đang có:**
  - Danh sách yêu cầu thiết kế bánh từ khách hàng gửi về.
  - Lọc theo trạng thái yêu cầu: Chờ báo giá (`PENDING_QUOTE`), Đã báo giá (`QUOTED`), Đã chốt đơn (`CONFIRMED`), Từ chối (`REJECTED`).
  - Thợ bánh xem ảnh mẫu tham khảo do khách tải lên, khẩu phần, cốt bánh và nhập số tiền báo giá chính thức (`quotedPrice`) kèm ghi chú nội bộ (`adminNotes`).
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Chưa có nút "Chuyển thành đơn hàng chính thức" (Convert to Order) để đưa yêu cầu bánh riêng vào hệ thống giao nhận khi khách đồng ý giá.

---

#### 6. Tùy Biến Trang Chủ Trực Tiếp (`/admin/homepage` - Dynamic Homepage CMS)
- **Chức năng đang có:**
  - Tùy biến nội dung thanh thông báo khuyến mãi đầu trang.
  - Chỉnh sửa tiêu đề chính, phụ đề và nút bấm trên Hero Banner.
  - Lưu cấu hình động vào bảng `SiteSetting` của SQLite với khóa `homepage_config`.
  - Nút khôi phục cấu hình mặc định (Reset to Default).
- **Chức năng còn thiếu hoặc còn giả lập:**
  - Chưa có tùy biến danh sách cam kết thương hiệu hay các câu hỏi thường gặp (FAQ).

---

#### 7. Trung Tâm Live Chat CSKH (`/admin/chats` - Real-time Customer Service)
- **Chức năng đang có:**
  - Danh sách phiên trò chuyện của khách hàng kèm đếm số tin chưa đọc.
  - Chuông âm thanh Web Audio API (chuông thanh tao không cần nạp file audio ngoài) tự động reo khi có khách yêu cầu gặp nhân viên tư vấn (`WAITING_STAFF`).
  - Nút tiếp quản phiên chat (`STAFF_ACTIVE`) và nút bàn giao lại cho AI.
  - Khung nhắn tin cuộn thông minh (Smart Scroll): Người dùng cuộn lên đọc lịch sử thì hệ thống không giật màn hình xuống đáy.
- **Chức năng còn thiếu hoặc còn giả lập:**
  - **Thiếu bộ câu trả lời mẫu nhanh (Quick Canned Responses):** Nhân viên phải gõ tay toàn bộ các câu trả lời quen thuộc ("Tiệm mở cửa từ 8h-22h", "Bánh giao bằng xe lạnh bảo đảm 100% phom dáng", "Vui lòng đặt trước 2 tiếng").
  - Chưa có công cụ gửi nhanh thẻ sản phẩm bánh trực tiếp vào khung chat cho khách chọn.

---

#### 8. Quản Lý Người Dùng & Phân Quyền (`/admin/users` - User Management)
- **Hiện trạng:** **HOÀN TOÀN CHƯA CÓ TRANG NÀY TRONG HỆ THỐNG.**
- Hiện tại bảng `User` trong database chỉ được quản lý qua kịch bản `prisma/seed.ts`. Quản trị viên không có giao diện xem danh sách khách hàng đã đăng ký, không xem được tổng số tiền khách đã chi tiêu, và không thể phân quyền hay khóa tài khoản gian lận.
- **Giảng viên chấm đồ án mong đợi:** Một hệ thống thương mại điện tử hoàn chỉnh luôn có phân hệ quản lý người dùng (User & Customer List).

---

## 2. DANH SÁCH TOÀN BỘ ĐỀ XUẤT NÂNG CẤP & MỞ RỘNG TÍNH NĂNG

Mỗi đề xuất dưới đây được thiết kế để phục vụ mục tiêu kép: **Tạo điểm nhấn thuyết phục hội đồng giảng viên khi demo** và **Bảo toàn 100% các bất biến bảo mật & dữ liệu hiện có**.

---

### NHÓM A: PHÂN HỆ KHÁCH HÀNG (Customer Experience Upgrades)

---

#### Đề xuất A1: Hệ Thống Đánh Giá & Xếp Hạng Bánh Thật Có Kiểm Duyệt (Product Reviews & Ratings with Admin Moderation)
- **Mô tả & Lợi ích khi demo:**
  - Thay thế số liệu rating giả lập hiện nay bằng hệ thống đánh giá thực tế: Khách hàng có thể viết nhận xét, chọn số sao (1 đến 5 sao), gắn nhãn "Đã mua hàng" (Verified Buyer).
  - Trên trang chi tiết bánh `/products/[slug]`: Hiển thị thanh phân bố số sao trực quan (ví dụ: 85% 5 sao, 10% 4 sao...), danh sách nhận xét có ngày đăng và phản hồi chính thức của tiệm bánh.
  - **Kiểm duyệt hai chiều an toàn:** Khách gửi đánh giá sẽ ở trạng thái `isApproved = false` (chống spam / ngôn từ độc hại). Quản trị viên trong Admin duyệt mới hiển thị ra công khai.
  - Khi demo: Đăng nhập tài khoản khách $\to$ Đánh giá 5 sao bánh Dâu Tây $\to$ Mở Admin duyệt $\to$ Quay lại trang bánh thấy nhận xét xuất hiện ngay lập tức kèm điểm trung bình cập nhật tự động. Giảng viên sẽ đánh giá rất cao tính thực tế.
- **Phạm vi mã nguồn ảnh hưởng:**
  - UI: `src/app/products/[slug]/ProductDetailClient.tsx` (Thêm khối ReviewsList & ReviewFormModal).
  - API: Tạo mới `src/app/api/reviews/route.ts` (POST tạo nhận xét công khai với rate limit, GET nhận xét đã duyệt).
  - API Admin: Tạo mới `src/app/api/admin/reviews/[id]/route.ts` (PATCH duyệt nhận xét, DELETE xóa nhận xét).
  - Admin UI: Tạo mới hoặc tích hợp vào `src/app/admin/products/page.tsx` tab "Duyệt Đánh Giá".
- **Thay đổi Database (`prisma/schema.prisma`):**
  - Cần bổ sung bảng mới `Review`:
    ```prisma
    model Review {
      id          String   @id @default(cuid())
      productId   String
      product     Product  @relation(fields: [productId], references: [id], onDelete: Cascade)
      userId      String?
      user        User?    @relation(fields: [userId], references: [id])
      authorName  String
      rating      Int      // 1 to 5
      comment     String
      isApproved  Boolean  @default(false)
      createdAt   DateTime @default(now())
      updatedAt   DateTime @updatedAt
    }
    ```
  - *Kế hoạch migration an toàn:* Chỉ thêm bảng mới `Review`, không sửa/xóa/đổi tên bất kỳ cột hay bảng cũ nào. Chạy `npx prisma db push` trên `test-antigravity.db` trước; sao lưu `dev.db` thành `dev.backup.v3.db` trước khi áp dụng.
- **Chi phí & Thư viện mới:** 0 VNĐ (Hoàn toàn miễn phí). Dùng `lucide-react` (icon `Star` đã có sẵn), không cài thêm bất kỳ thư viện ngoài nào.
- **Ước lượng công sức:** **M (1.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Thấp**. Thao tác thêm bảng độc lập, không ảnh hưởng đến logic tính tiền giỏ hàng hay checkout.
- **Ảnh hưởng đến Test E2E hiện có:** Không làm thay đổi bất kỳ selector cũ nào của Playwright.
- **Ràng buộc bảo mật:** Xác thực dữ liệu đầu vào bằng Zod (rating 1-5, comment tối đa 500 ký tự chống XSS), rate limit 3 review/IP/10 phút, kiểm tra RBAC fail-closed trên route duyệt của Admin.

---

#### Đề xuất A2: Mua Lại Đơn Hàng 1-Chạm & Dòng Thời Gian Lịch Sử Đơn (1-Click Reorder & Timeline on Order History)
- **Mô tả & Lợi ích khi demo:**
  - Trên trang `/account/orders`: Mỗi đơn hàng đã hoàn thành có thêm nút bấm nổi bật **"Mua Lại Đơn Này" (1-Click Reorder)**.
  - Khi bấm: Hệ thống tự động kiểm tra tồn kho hiện tại của từng món bánh trong đơn hàng cũ. Nếu còn hàng, tự động đưa toàn bộ các món (đúng size, đúng mức đường, đúng nến) vào giỏ hàng và mở CartDrawer trượt ra sẵn sàng thanh toán.
  - Trên từng thẻ đơn hàng: Thêm thanh tiến trình thu nhỏ dạng timeline trực quan hiển thị các mốc thời gian thực từ `statusHistory` ("10:30 Đã đặt" $\to$ "10:45 Đã nướng bánh" $\to$ "11:30 Đang giao xe lạnh").
  - Khi demo: Bấm "Mua lại", giỏ hàng nảy số lập tức với đúng chiếc bánh khách từng đặt sinh nhật năm ngoái.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Component: `src/app/account/orders/page.tsx` (Thêm nút Mua lại, thêm component `MiniOrderTimeline`).
  - Context: `src/context/CartContext.tsx` (Thêm hàm tiện ích `addMultipleItems`).
- **Thay đổi Database (`prisma/schema.prisma`):** **KHÔNG CẦN ĐỔI DATABASE.** Tận dụng 100% dữ liệu `OrderItem` và `statusHistory` đã có.
- **Chi phí & Thư viện mới:** 0 VNĐ. Không cài thêm thư viện.
- **Ước lượng công sức:** **S (0.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Rất thấp**. Chỉ thao tác trên client state và Cart Context.
- **Ảnh hưởng đến Test E2E hiện có:** 100% không ảnh hưởng.
- **Ràng buộc bảo mật:** Vẫn bảo đảm quy tắc kiểm tra số lượng tồn kho `checkStock` trước khi add vào giỏ, và máy chủ vẫn là bên tính toán giá cuối cùng tại `/api/orders`.

---

#### Đề xuất A3: Danh Sách Yêu Thích Bánh Ngọt (Wishlist / Favorites List)
- **Mô tả & Lợi ích khi demo:**
  - Bổ sung nút Trái tim (❤️) trên góc mỗi thẻ bánh `ProductCard` (Trang chủ và Trang danh mục `/products`) và trang chi tiết `/products/[slug]`.
  - Icon Trái tim trên thanh Navbar hiển thị số lượng bánh đang yêu thích (`Badge count`). Bấm vào mở Drawer danh sách yêu thích trượt ra từ bên phải.
  - Trong Drawer: Khách có thể xem ảnh, giá và bấm "Chuyển vào giỏ hàng" hoặc "Xóa khỏi yêu thích".
  - Lưu trữ: Lưu `localStorage` cho khách vãng lai, tự động đồng bộ khi đăng nhập.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Context: Tạo mới `src/context/WishlistContext.tsx`.
  - Layout: `src/components/layout/Navbar.tsx` (Thêm icon Wishlist cạnh giỏ hàng), `src/components/layout/WishlistDrawer.tsx`.
  - Component: `src/components/products/ProductCard.tsx`, `src/app/products/[slug]/ProductDetailClient.tsx`.
- **Thay đổi Database (`prisma/schema.prisma`):** **KHÔNG CẦN ĐỔI DATABASE** (Lưu trữ Client Local-First cực kỳ bền bỉ và tức thì, tương tự như giỏ hàng `sweetie_cake_cart_v1`).
- **Chi phí & Thư viện mới:** 0 VNĐ. Không cài thêm thư viện.
- **Ước lượng công sức:** **S (0.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Cực thấp**. Độc lập hoàn toàn với database và luồng backend.
- **Ảnh hưởng đến Test E2E hiện có:** Giữ nguyên các selector hiện tại, không làm lệch cấu trúc DOM của các test Playwright.

---

#### Đề xuất A4: Trang Hồ Sơ Cá Nhân & Quản Lý Sổ Địa Chỉ Giao Hàng (Customer Profile & Saved Addresses)
- **Mô tả & Lợi ích khi demo:**
  - Xây dựng trang `/account/profile`: Khách hàng xem và cập nhật thông tin cá nhân (Họ tên, Số điện thoại, Đổi mật khẩu).
  - Quản lý sổ địa chỉ nhận bánh yêu thích: Thêm địa chỉ "Nhà riêng", "Văn phòng công ty", "Nhà bố mẹ".
  - Tích hợp vào `/checkout`: Tự động điền nhanh địa chỉ mặc định, giúp khách đặt bánh chỉ trong 30 giây không cần gõ lại địa chỉ.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Page: Tạo mới `src/app/account/profile/page.tsx`.
  - API: Tạo mới `src/app/api/account/profile/route.ts` (GET, PUT) và `src/app/api/account/addresses/route.ts`.
  - Page: `src/app/checkout/page.tsx` (Bộ chọn địa chỉ đã lưu).
- **Thay đổi Database:** Cần bảng mới `Address (id, userId, label, fullName, phone, address, ward, district, city, isDefault)`.
- **Ước lượng công sức:** **M (2 ngày)**.
- **Mức rủi ro kỹ thuật:** **Trung bình** (Liên quan đến xác thực session và đổi mật khẩu an toàn qua `bcryptjs`).

---

### NHÓM B: PHÂN HỆ QUẢN TRỊ (Admin Capabilities Upgrades)

---

#### Đề xuất B1: Biểu Đồ Trực Quan Doanh Thu & Đơn Hàng Admin Bằng SVG Thuần (Interactive Analytics & Revenue Charts - Zero Dependency)
- **Mô tả & Lợi ích khi demo:**
  - Nâng cấp Admin Dashboard `/admin` với 3 biểu đồ trực quan hóa dữ liệu kinh doanh đỉnh cao:
    1. **Biểu đồ đường (Line Chart):** Xu hướng doanh thu theo ngày trong 7 ngày / 30 ngày qua (có đường cong mượt, điểm neo dữ liệu và tooltip hover hiển thị số tiền chính xác).
    2. **Biểu đồ cột (Bar Chart):** Số lượng đơn hàng phân bổ theo trạng thái (`Chờ xác nhận`, `Đang làm`, `Đã giao`).
    3. **Bảng phân tích hiệu suất (Top Performers):** Top 5 bánh sinh nhật bán chạy nhất tiệm kèm doanh số và tỷ trọng phần trăm.
  - **Đột phá kỹ thuật:** Tự xây dựng component biểu đồ bằng thẻ `svg` và toán học tọa độ thuần (SVG Paths & Polylines) theo đúng hệ màu Warm Luxury (`#3D2314`, `#D9777F`, `#C99A45`). **Hoàn toàn không cài thư viện ngoài (Không dùng Chart.js hay Recharts)**, triệt tiêu 100% rủi ro xung đột bundle Next.js 14, không tăng dung lượng tải trang.
  - Khi demo: Mở Dashboard, biểu đồ vẽ hoạt ảnh mượt mà, hover chuột vào thấy doanh thu từng ngày nhảy số sinh động. Giảng viên chấm đồ án chắc chắn sẽ cho điểm tối đa phần Báo cáo thống kê.
- **Phạm vi mã nguồn ảnh hưởng:**
  - UI Component: Tạo mới `src/components/admin/RevenueChart.tsx` và `src/components/admin/OrdersStatusBarChart.tsx`.
  - Page: `src/app/admin/page.tsx` (Tích hợp biểu đồ vào vị trí trung tâm dashboard).
  - API: Tạo mới `src/app/api/admin/analytics/route.ts` (Truy vấn tổng hợp theo khoảng ngày trong SQLite).
- **Thay đổi Database (`prisma/schema.prisma`):** **KHÔNG CẦN ĐỔI DATABASE.** Sử dụng các hàm tổng hợp `aggregate`, `groupBy` của Prisma trên bảng `Order` và `OrderItem` đã có sẵn.
- **Chi phí & Thư viện mới:** 0 VNĐ. 0 dependency mới.
- **Ước lượng công sức:** **M (1 ngày)**.
- **Mức rủi ro kỹ thuật:** **Rất thấp**. Là các truy vấn đọc (Read-only query), hoàn toàn không ghi hay sửa đổi dữ liệu.
- **Ảnh hưởng đến Test E2E hiện có:** Không ảnh hưởng.
- **Ràng buộc bảo mật:** Bắt buộc kiểm tra session `role === "ADMIN"` fail-closed tại `/api/admin/analytics`.

---

#### Đề xuất B2: Thao Tác Đơn Hàng Hàng Loạt & Xuất Báo Cáo CSV Chuẩn Tiếng Việt (Batch Order Actions & CSV Export)
- **Mô tả & Lợi ích khi demo:**
  - Nâng cấp trang Quản lý đơn hàng `/admin/orders`:
    - Bổ sung cột Checkbox ở đầu mỗi dòng đơn hàng kèm ô "Chọn tất cả" ở tiêu đề bảng.
    - Thanh tác vụ hàng loạt nổi lên (Batch Action Bar): "Đã chọn [X] đơn hàng" $\to$ Nút hành động: *"Chuyển hàng loạt sang Đang làm bánh (PREPARING)"*, *"Chuyển hàng loạt sang Đang giao xe lạnh (DELIVERING)"*.
    - Nút **"Xuất File CSV Báo Cáo" (Export to CSV)**: Bấm nút lập tức tải về tệp `danh-sach-don-hang-sweetie-[ngay].csv` có gắn mã `UTF-8 BOM` (`\uFEFF`), mở trực tiếp trong Microsoft Excel trên Windows/Mac hiển thị tiếng Việt có dấu 100% không bị lỗi font rác chữ.
    - Bổ sung bộ lọc đơn đa tiêu chí: Lọc theo Trạng thái thanh toán (Đã thanh toán / Chưa thanh toán) và Phương thức thanh toán (VietQR / COD / Thẻ).
  - Khi demo: Chọn 5 đơn hàng cùng lúc, bấm 1 nút chuyển trạng thái sang Đang làm bánh, sau đó bấm Xuất CSV mở ngay file Excel trước mặt hội đồng giảng viên. Thể hiện tính ứng dụng doanh nghiệp thực tế rất cao.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Page: `src/app/admin/orders/page.tsx` (Thêm state `selectedOrderIds`, bộ lọc thanh toán, thanh batch action, hàm `handleExportCsv`).
  - API: Tạo mới `src/app/api/admin/orders/batch-status/route.ts` (PATCH cập nhật nhiều đơn trong 1 transaction an toàn).
- **Thay đổi Database (`prisma/schema.prisma`):** **KHÔNG CẦN ĐỔI DATABASE.**
- **Chi phí & Thư viện mới:** 0 VNĐ. Sử dụng API Blob và Data URI thuần của trình duyệt để sinh file CSV, không cần thư viện ngoài.
- **Ước lượng công sức:** **S (0.5 - 1 ngày)**.
- **Mức rủi ro kỹ thuật:** **Thấp**. API cập nhật hàng loạt sử dụng `prisma.$transaction` và tái sử dụng hàm máy trạng thái `canTransitionOrder()` kiểm tra từng đơn một, bảo đảm không có đơn nào chuyển trạng thái sai quy trình.
- **Ảnh hưởng đến Test E2E hiện có:** Giữ nguyên các selector `select` hiện tại của test `TC-E2E-04`.
- **Ràng buộc bảo mật:** Bảo vệ bằng ADMIN session, ghi log đầy đủ các mã đơn được thay đổi.

---

#### Đề xuất B3: Cảnh Báo Tồn Kho Thấp & Điều Chỉnh Kho Nhanh (Low-Stock Inventory Alerts & Quick Inline Adjust)
- **Mô tả & Lợi ích khi demo:**
  - Nâng cấp trang Quản lý sản phẩm `/admin/products`:
    - Banner cảnh báo khẩn cấp ở đầu trang: *"Cảnh báo: Có [X] loại bánh sắp hết hàng trong ngày (Tồn kho $\le$ 5)"*.
    - Trên từng dòng sản phẩm bánh trong bảng:
      - Nếu `stock <= 5`: Gắn huy hiệu cảnh báo màu hổ phách nhấp nháy nhẹ.
      - Thêm hai nút điều chỉnh nhanh: `[-1]` (khi có bánh mẫu hỏng) và `[+5]` (khi mẻ bánh nướng mới ra lò hoàn tất) kèm ô nhập trực tiếp số lượng tồn kho. Bấm lưu cập nhật ngay vào SQLite trong 200ms không cần mở modal chỉnh sửa phức tạp.
  - Khi demo: Giảng viên hỏi về kiểm soát tồn kho, admin chỉ cần bấm `[+5]` là số lượng tồn kho trên website khách lập tức cập nhật, giải quyết bài toán vận hành tiệm bánh tươi thực tế.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Page: `src/app/admin/products/page.tsx` (Thêm banner cảnh báo, thêm controls chỉnh kho nhanh).
  - API: Cập nhật route `PATCH /api/products/[id]` hỗ trợ cập nhật riêng trường `stock`.
- **Thay đổi Database (`prisma/schema.prisma`):** **KHÔNG CẦN ĐỔI DATABASE.** Cột `stock Int @default(20)` đã có sẵn trong bảng `Product`.
- **Chi phí & Thư viện mới:** 0 VNĐ.
- **Ước lượng công sức:** **S (0.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Cực thấp**.
- **Ảnh hưởng đến Test E2E hiện có:** Không ảnh hưởng.

---

#### Đề xuất B4: Quản Lý Khách Hàng & Xem Lịch Sử Chi Tiêu (`/admin/users` - Customer Directory)
- **Mô tả & Lợi ích khi demo:**
  - Xây dựng trang `/admin/users`: Danh sách toàn bộ khách hàng và tài khoản trong hệ thống.
  - Thống kê tự động: Tổng số đơn hàng đã đặt, Tổng số tiền đã thanh toán, Ngày đăng ký, Phân hạng thành viên (Thành viên mới, Thân thiết, VIP Cake Club).
- **Phạm vi mã nguồn ảnh hưởng:**
  - Page: Tạo mới `src/app/admin/users/page.tsx`.
  - API: Tạo mới `src/app/api/admin/users/route.ts` (GET danh sách người dùng kèm `_count.orders` và tổng tiền).
- **Thay đổi Database:** Không cần đổi (Bảng `User` đã liên kết `orders Order[]`).
- **Ước lượng công sức:** **M (1.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Thấp**.

---

#### Đề xuất B5: Bộ Câu Trả Lời Mẫu Nhanh Cho Live Chat CSKH (Quick Canned Responses for Live Chat)
- **Mô tả & Lợi ích khi demo:**
  - Trong trang Live Chat `/admin/chats`: Thêm danh sách các nút bấm câu trả lời nhanh thường gặp (Canned Responses) ngay phía trên ô nhập tin nhắn:
    - *"Chào bạn, Sweetie Cake có thể hỗ trợ tư vấn mẫu bánh nào cho dịp tiệc của bạn ạ?"*
    - *"Bánh tươi thủ công của tiệm cần thời gian chuẩn bị tối thiểu 2 tiếng để bánh lạnh định hình chuẩn vị ạ."*
    - *"Tiệm miễn phí trọn bộ nến pastel, dao cắt bánh cao cấp và thiệp viết tay theo yêu cầu bạn nhé."*
    - *"Bánh được giao bằng xe hơi máy lạnh chuyên dụng 2-6°C, bảo đảm nguyên vẹn phom dáng 100%."*
  - Admin bấm vào câu mẫu nào là văn bản tự động điền vào ô chat, chỉ cần bấm Gửi hoặc chỉnh sửa đôi chút. Tiết kiệm 90% thời gian gõ phím khi demo live chat.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Page: `src/app/admin/chats/page.tsx`.
- **Thay đổi Database:** Không cần đổi (Lưu hằng số câu mẫu chuẩn trong mã nguồn).
- **Ước lượng công sức:** **S (0.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Cực thấp**.

---

### NHÓM C: HẠ TẦNG TÍNH NĂNG & MÔ PHỎNG (Infrastructure & Sandbox Enhancements)

---

#### Đề xuất C1: Hóa Đơn Email Thật Qua Chế Độ Kép (Dual-Mode Real Email Delivery: Ethereal / Gmail / Resend)
- **Mô tả & Lợi ích khi demo:**
  - Hiện tại hàm `sendOrderConfirmationEmail` chỉ ghi log ra console.
  - Đề xuất giải pháp **Chế độ Kép thông minh 0 đồng (Dual-Mode 100% Free)**:
    1. **Chế độ Trực quan (Ethereal Email / In-Browser Preview):** Khi tạo đơn hàng thành công, hệ thống sinh ra một liên kết xem trước email thực tế: *"Xem bản email hóa đơn gửi tới khách hàng"*. Bấm vào mở ra tab mới hiển thị bức thư HTML tuyệt đẹp với đầy đủ logo tiệm, thông tin xe lạnh, bảng chi tiết từng chiếc bánh và tổng tiền.
    2. **Chế độ Gửi thật (Nodemailer SMTP / Gmail App Password hoặc Resend API):** Nếu người dùng cấu hình biến môi trường (`SMTP_USER`, `SMTP_PASS` hoặc `RESEND_API_KEY`), hệ thống sẽ gửi thư thật 100% về hộp thư người mua. Nếu chưa cấu hình, hệ thống tự động fallback về Chế độ 1 mà không bao giờ báo lỗi hay làm sập quá trình đặt hàng.
  - Khi demo: Sau khi đặt hàng trên web, giảng viên có thể xem trực tiếp bức thư email chuẩn thương hiệu được gửi đi, minh chứng tính hoàn thiện của giải pháp thương mại điện tử.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Service: `src/lib/email/invoice-email.ts` (Thêm transport gửi mail an toàn với cơ chế fallback).
  - API: `src/app/api/orders/route.ts`.
  - UI: `src/app/orders/[id]/page.tsx` (Thêm nút xem lại thư xác nhận gửi khách).
- **Thay đổi Database:** **KHÔNG CẦN ĐỔI DATABASE.**
- **Chi phí & Thư viện mới:** 0 VNĐ. Thư viện `nodemailer` (hoặc gọi HTTP API của Resend bằng `fetch` thuần 0 dependency).
- **Ước lượng công sức:** **M (1 ngày)**.
- **Mức rủi ro kỹ thuật:** **Thấp**. Phải có try/catch bọc kín để lỗi mạng gửi mail không bao giờ làm rollback giao dịch tạo đơn hàng trong database.

---

#### Đề xuất C2: Hộp Thoại Thanh Toán Thẻ & Ví Điện Tử Mô Phỏng Tương Tác (Interactive Card & E-Wallet Sandbox Modal)
- **Mô tả & Lợi ích khi demo:**
  - Khắc phục triệt để điểm hẫng khi khách chọn phương thức "Thanh toán thẻ / Ví điện tử":
    - Thay vì để đơn hàng treo ở `UNPAID` mà không có hướng dẫn gì, trên trang `/orders/[id]` sẽ xuất hiện khung thanh toán Thẻ / Ví điện tử Sandbox trực quan:
      - Nhập số thẻ test (hỗ trợ nút "Điền nhanh thẻ thử nghiệm": `4242 •••• •••• 4242`).
      - Hoặc quét mã QR ví điện tử MoMo Sandbox.
      - Nút *"Xác nhận thanh toán thử nghiệm"*: Gửi tín hiệu nội bộ qua Webhook an toàn, tự động chuyển đơn sang `PAID`, phát hiệu ứng pháo hoa chúc mừng và cập nhật máy trạng thái ngay lập tức.
  - Khi demo: Giảng viên muốn thử phương thức nào (VietQR, COD, hay Thẻ/MoMo) cũng đều có luồng hoàn tất thanh toán mỹ mãn, không bị kẹt lại.
- **Phạm vi mã nguồn ảnh hưởng:**
  - Page: `src/app/orders/[id]/page.tsx` (Thêm component `CardPaymentSandbox`).
- **Thay đổi Database:** **KHÔNG CẦN ĐỔI DATABASE.**
- **Ước lượng công sức:** **S (0.5 ngày)**.
- **Mức rủi ro kỹ thuật:** **Cực thấp**.

---

## 3. XẾP HẠNG, MA TRẬN ĐÁNH GIÁ & BỘ TÍNH NĂNG KHUYẾN NGHỊ (MVP UPGRADE)

### 3.1. Ma Trận Đánh Giá Toàn Bộ 11 Đề Xuất

Tiêu chuẩn chấm điểm:
- **Giá trị Demo (Demo Impact):** Thang điểm 1 - 5 (5 = Giảng viên cực kỳ ấn tượng, trực quan, điểm cộng chuyên ngành lớn).
- **Công sức (Effort):** S = 1 điểm, M = 2 điểm, L = 3 điểm (Ít công sức điểm càng thấp = càng dễ làm).
- **Rủi ro (Risk):** Thấp = 1 điểm, Trung bình = 2 điểm, Cao = 3 điểm.
- **Chỉ số Hiệu Quả (ROI):** $\text{ROI} = \frac{\text{Giá trị Demo}}{\text{Công sức} + \text{Rủi ro}}$.

| Mã | Tên đề xuất tính năng | Phân hệ | Giá trị Demo (1-5) | Công sức (S/M/L) | Mức rủi ro | Đổi Schema? | Chỉ số ROI | Xếp hạng ưu tiên |
| :---: | :--- | :---: | :---: | :---: | :---: | :---: | :---: | :---: |
| **B1** | **Admin Dashboard Biểu Đồ Doanh Thu & Đơn Bằng SVG Thuần** | Admin | **5 / 5** | **M (1.0d)** | **Rất thấp** | **KHÔNG** | **2.50** | 🥇 **Ưu tiên 1** |
| **A1** | **Hệ Thống Đánh Giá & Xếp Hạng Bánh Thật Có Kiểm Duyệt** | Khách/Admin | **5 / 5** | **M (1.5d)** | **Thấp** | **Có (Thêm bảng)** | **2.00** | 🥈 **Ưu tiên 2** |
| **B2** | **Thao Tác Đơn Hàng Hàng Loạt & Xuất Báo Cáo CSV Excel** | Admin | **4.5 / 5** | **S (0.8d)** | **Thấp** | **KHÔNG** | **2.25** | 🥉 **Ưu tiên 3** |
| **A3** | **Danh Sách Bánh Yêu Thích (Wishlist ❤️) Drawer & Counter** | Khách hàng | **4 / 5** | **S (0.5d)** | **Cực thấp** | **KHÔNG** | **2.00** | 🎖️ **Ưu tiên 4** |
| **A2** | **Mua Lại Đơn Hàng 1-Chạm & Timeline Tiến Trình Đơn** | Khách hàng | **4 / 5** | **S (0.5d)** | **Rất thấp** | **KHÔNG** | **2.00** | 🎖️ **Ưu tiên 5** |
| **B3** | Cảnh báo tồn kho thấp & Điều chỉnh kho nhanh | Admin | 3.5 / 5 | S (0.5d) | Cực thấp | KHÔNG | 1.75 | *Nếu còn thời gian* |
| **C2** | Khung thanh toán thẻ / MoMo Sandbox tương tác | Hạ tầng | 3.5 / 5 | S (0.5d) | Cực thấp | KHÔNG | 1.75 | *Nếu còn thời gian* |
| **B5** | Bộ câu trả lời mẫu nhanh cho Live Chat | Admin | 3.5 / 5 | S (0.5d) | Cực thấp | KHÔNG | 1.75 | *Nếu còn thời gian* |
| **C1** | Hóa đơn Email thật qua Chế độ kép (Preview + SMTP) | Hạ tầng | 3.5 / 5 | M (1.0d) | Thấp | KHÔNG | 1.75 | *Nếu còn thời gian* |
| **B4** | Quản lý người dùng & phân hạng thành viên VIP | Admin | 3 / 5 | M (1.5d) | Thấp | KHÔNG | 1.20 | *Không khuyến nghị* |
| **A4** | Trang hồ sơ cá nhân & Sổ nhiều địa chỉ nhận hàng | Khách hàng | 3 / 5 | M (2.0d) | Trung bình | Có | 1.00 | *Không khuyến nghị* |

---

### 3.2. BỘ TÍNH NĂNG TỐI THIỂU KHẢ THI KHUYẾN NGHỊ (RECOMMENDED MVP UPGRADE)

Để hoàn thành xuất sắc trong **2 tuần** mà không làm tăng rủi ro kỹ thuật, đảm bảo 100% vượt qua các cổng kiểm định, đề xuất tập trung vào **Bộ 4 Tính Năng Vàng** sau:

```mermaid
graph LR
  subgraph "BỘ TÍNH NĂNG KHUYẾN NGHỊ (2 TUẦN)"
    F1["1. Admin Dashboard Biểu Đồ SVG<br/>(Doanh thu, Đơn hàng, Top Bánh)"]
    F2["2. Đánh Giá Bánh Thật & Kiểm Duyệt<br/>(Reviews, Star Rating, Moderation)"]
    F3["3. Quản Trị Đơn Hàng Nâng Cao<br/>(Batch Actions & Xuất File CSV)"]
    F4["4. Wishlist Yêu Thích & Mua Lại 1-Chạm<br/>(❤️ Bánh, Re-order 1-Click)"]
  end

  F1 -.->|Không phụ thuộc| F2
  F2 -.->|Độc lập dữ liệu| F3
  F3 -.->|Độc lập nghiệp vụ| F4
```

1. **Tính năng 1: Biểu đồ phân tích doanh thu & đơn hàng trực quan trong Admin Dashboard (Đề xuất B1)**
   - *Thời gian thực hiện:* Ngày 1 - Ngày 3.
   - *Lý do chọn:* Gây ấn tượng thị giác mạnh nhất cho giảng viên ngay giây đầu tiên mở Admin; không đụng schema, không rủi ro bảo mật.
2. **Tính năng 2: Hệ thống đánh giá & xếp hạng bánh thật có kiểm duyệt hai chiều (Đề xuất A1)**
   - *Thời gian thực hiện:* Ngày 4 - Ngày 7.
   - *Lý do chọn:* Bù đắp lỗ hổng lớn nhất về tính chân thực trên trang sản phẩm; giảng viên đồ án TMĐT luôn đánh giá cao cơ chế kiểm duyệt nội dung người dùng (Content Moderation).
3. **Tính năng 3: Thao tác đơn hàng hàng loạt & Xuất báo cáo CSV mở trực tiếp bằng Excel (Đề xuất B2)**
   - *Thời gian thực hiện:* Ngày 8 - Ngày 10.
   - *Lý do chọn:* Chứng minh tính khả thi của hệ thống trong thực tế khi tiệm bánh có lượng đơn lớn; tạo điểm nhấn nghiệp vụ kế toán chuyên nghiệp.
4. **Tính năng 4: Danh sách bánh yêu thích (Wishlist ❤️) kết hợp Mua lại đơn hàng 1-chạm (Đề xuất A3 + A2)**
   - *Thời gian thực hiện:* Ngày 11 - Ngày 12.
   - *Lý do chọn:* Nâng tầm trải nghiệm người dùng (UX) storefront, bổ sung tương tác cảm xúc khi khách mua bánh ngọt.

---

### 3.3. Danh Sách "Nếu Còn Thời Gian" (Stretch Goals)
Nếu 4 tính năng trên hoàn thành sớm hơn dự kiến, sẽ làm thêm:
1. **Cảnh báo tồn kho thấp & Điều chỉnh nhanh tồn kho thợ bánh (Đề xuất B3):** Mất đúng 0.5 ngày, giúp quản lý kho bánh chặt chẽ.
2. **Khung thanh toán thẻ / MoMo Sandbox tương tác (Đề xuất C2):** Mất đúng 0.5 ngày, giúp luồng thanh toán thẻ không bị cụt.

---

### 3.4. Giải Thích Vì Sao KHÔNG Nên Làm Các Mục Còn Lại
- **Không làm Đề xuất A4 (Hồ sơ cá nhân & Sổ nhiều địa chỉ):** Mất 2 ngày công sức, phải thay đổi schema thêm bảng `Address`, tác động sâu vào form checkout. Rủi ro làm vỡ selector Playwright trong bài kiểm thử E2E `TC-E2E-02` (vốn đang tự động điền các trường địa chỉ chuẩn).
- **Không làm Đề xuất B4 (Quản lý người dùng chi tiết):** Không mang lại nhiều điểm số khi demo vì giảng viên chủ yếu xem luồng mua bán bánh và quản trị đơn hàng; bảng `User` hiện tại đã đủ phục vụ phân quyền ADMIN/CUSTOMER.
- **Không tích hợp dịch vụ Email ngoài bắt buộc phải có domain xác thực DNS:** Vì đồ án chạy cục bộ (localhost), việc bắt buộc phải có domain doanh nghiệp để gửi email bằng Resend sẽ tạo ra rào cản phụ thuộc mạng ngoài không cần thiết.

---

### 3.5. Biểu Đồ Phụ Thuộc Giữa Các Tính Năng (Dependency Matrix)
- Tính năng 1 (Biểu đồ Admin) hoàn toàn độc lập với các tính năng khác.
- Tính năng 2 (Reviews) chỉ phụ thuộc vào model `Product` hiện tại, không phụ thuộc vào giỏ hàng hay checkout.
- Tính năng 3 (Batch Orders & CSV) hoạt động độc lập trên bảng `Order`.
- Tính năng 4 (Wishlist & Reorder) hoạt động trên client state và Cart Context.
- **Kết luận:** Cả 4 tính năng đều có tính liên kết lỏng (Loosely Coupled), hoàn toàn có thể triển khai tuần tự theo từng commit riêng biệt, nếu gặp sự cố ở bất kỳ tính năng nào đều có thể rollback hoặc tắt bỏ mà không gây ảnh hưởng dây chuyền đến các tính năng còn lại!

---

## 4. CÁC RÀNG BUỘC KỸ THUẬT & BẢO MẬT BẮT BUỘC TUÂN THỦ

Để bảo toàn 100% chất lượng đã đạt được từ 2 vòng audit bảo mật trước đây, việc triển khai nâng cấp tính năng phải tuân thủ nghiêm ngặt các quy tắc sau:

### 4.1. Ma Trận Bảo Toàn Các Bất Biến Bảo Mật

| Bất biến bảo mật hiện có | Cách tính năng mới bắt buộc phải tuân thủ | Kịch bản kiểm thử tự động bổ sung |
| :--- | :--- | :--- |
| **1. Phân quyền Fail-Closed RBAC** | Toàn bộ các API Route mới (Duyệt review, Batch status, Analytics) bắt buộc gọi `getServerSession(authOptions)` và kiểm tra `session?.user?.role === "ADMIN"`. Nếu session rỗng hoặc lỗi, lập tức trả về `403 Forbidden`. | Viết test kiểm tra từ chối Anonymous và CUSTOMER cho từng route mới (Bổ sung vào `tests/api-security.test.mjs`). |
| **2. Server-Authoritative Price & Stock** | Tính năng "Mua lại đơn 1-chạm" chỉ add món vào giỏ trên client. Khi tạo đơn tại `POST /api/orders`, giá tiền và tồn kho vẫn được tính 100% tại máy chủ trong transaction nguyên tử. | Tái sử dụng test `SEC-12` chống race condition và âm tồn kho. |
| **3. Webhook HMAC & Idempotency** | Giữ nguyên vẹn 100% endpoint `/api/webhooks/payment` và `/api/admin/simulate-webhook`. Mọi mô phỏng thanh toán thẻ đều phải đi qua chữ ký HMAC hợp lệ. | Chạy bộ test `tests/payment-webhook.test.mjs` bảo đảm 100% passed. |
| **4. Bảo vệ SĐT tra cứu đơn (10 số + Khóa 15p)** | Giữ nguyên logic bảo vệ PII khi tra cứu đơn hàng; tính năng hiển thị timeline trên `/account/orders` chỉ hiển thị ngày giờ chuyển bước, không làm lộ số điện thoại của người khác. | Kiểm tra test `TC-GEMINI-07` và `TC07` trong `tests/ai-eval.test.mjs`. |
| **5. Token Chat HMAC & Bộ lọc PII** | Toàn bộ tính năng Live Chat và Chatbot giữ nguyên cơ chế token sở hữu `x-chat-token` và bộ lọc `sanitizeForAI()`. | Chạy `tests/gemini-provider.test.mjs` bảo đảm 12/12 test AI passed. |
| **6. Soft-delete bằng `isActive`** | Khi tính năng Đánh giá (Reviews) liên kết với `Product`, nếu sản phẩm bị xóa mềm (`isActive = false`), các nhận xét cũ vẫn được giữ nguyên vẹn trong lịch sử và không bị lỗi khóa ngoại. | Bổ sung test vào `tests/soft-delete.test.mjs`. |

---

### 4.2. Quy Tắc Bảo Vệ Tuyệt Đối Bộ Kiểm Thử E2E Playwright
- **Nguyên tắc vàng:** Không thay đổi bất kỳ `id`, `name`, `placeholder`, hay `aria-label` nào mà 6 bài test E2E hiện tại đang trỏ tới:
  - Form Login: `input[type="email"]`, `input[type="password"]`, nút `Đăng Nhập`.
  - Chi tiết bánh: Slug `strawberry-chantilly-crown`, nút chọn size `18cm`, nút chọn độ ngọt `70%`, nút `Thêm Vào Giỏ`.
  - Drawer giỏ hàng: Chữ `Giỏ Hàng Của Bạn`, ô nhập `BANHMOI10`, nút `Áp dụng`.
  - Checkout: `input[placeholder="Nguyễn Văn A"]`, `input[placeholder="0912 345 678"]`, nút `Xác Nhận & Đặt Hàng`.
  - Admin: Bảng `tbody tr`, các thẻ `select` trạng thái đơn hàng.
- **Giải quyết triệt để xung đột Strict Mode của nút submit:**
  - Nút submit của form Newsletter ở Footer phải được gắn định danh rõ ràng `id="newsletter-submit-btn"` và form có `aria-label="Đăng ký nhận bản tin tiệm bánh"`, tránh xung đột với nút submit của các form chính trên trang.

---

### 4.3. Quy Trình Migration Cơ Sở Dữ Liệu An Toàn Tuyệt Đối
Trong bộ tính năng khuyến nghị, **CHỈ CÓ DUY NHẤT Tính năng Đánh giá (Reviews) là cần thêm bảng mới `Review`**.
Quy trình thực thi bắt buộc theo 5 bước không rủi ro:
1. **Bước 1 — Sao lưu CSDL phát triển:**
   - Chạy lệnh sao lưu: `Copy-Item prisma/dev.db prisma/dev.backup.v3.db`.
   - Tính mã băm SHA-256 của `prisma/dev.db` để đối chiếu.
2. **Bước 2 — Sửa `prisma/schema.prisma` an toàn:**
   - Chỉ khai báo thêm `model Review { ... }` và trường liên kết `reviews Review[]` trong model `Product` và `User`.
   - Tuyệt đối không xóa, không đổi kiểu dữ liệu, không đổi tên bất kỳ trường nào đang có.
3. **Bước 3 — Thử nghiệm trước trên CSDL cô lập:**
   - Đẩy schema lên database test: `npx prisma db push --schema=prisma/schema.prisma` với `DATABASE_URL=file:./test-antigravity.db`.
   - Xác nhận `prisma/dev.db` hoàn toàn không bị ảnh hưởng.
4. **Bước 4 — Nạp dữ liệu mẫu đánh giá:**
   - Thêm 3-5 đánh giá mẫu vào kịch bản test để sản phẩm `strawberry-chantilly-crown` có sẵn review đẹp phục vụ demo.
5. **Bước 5 — Kịch bản khôi phục (Rollback Plan):**
   - Nếu xảy ra bất kỳ sai sót nào trong quá trình migration:
     - Khôi phục file schema cũ bằng `git checkout prisma/schema.prisma`.
     - Khôi phục database: `Copy-Item prisma/dev.backup.v3.db prisma/dev.db -Force`.

---

## 5. LỘ TRÌNH TRIỂN KHAI CHI TIẾT (STEP-BY-STEP ROADMAP)

Triển khai được tổ chức trên nhánh mới `feat/feature-upgrade` (tách từ `main`), chia làm **4 chặng (Slices)** tương ứng với 4 tính năng khuyến nghị. Mỗi chặng chia thành các bước nhỏ có kiểm chứng nghiêm ngặt.

```
┌────────────────────────────────────────────────────────────────────────────────────────┐
│ ROADMAP TIMELINE (12 - 14 NGÀY LÀM VIỆC)                                               │
│                                                                                        │
│ [Chặng 1: 3 ngày]  ──► Admin Dashboard Analytics SVG Charts (Doanh thu & Đơn hàng)    │
│       │                                                                                │
│ [Chặng 2: 4 ngày]  ──► Hệ Thống Đánh Giá & Xếp Hạng Bánh Thật (Reviews & Moderation)   │
│       │                                                                                │
│ [Chặng 3: 3 ngày]  ──► Quản Lý Đơn Admin Nâng Cao (Thao tác hàng loạt & Xuất CSV)      │
│       │                                                                                │
│ [Chặng 4: 2 ngày]  ──► Wishlist Bánh Yêu Thích & Mua Lại Đơn 1-Chạm                    │
│       │                                                                                │
│ [Chặng 5: 2 ngày]  ──► Tổng Kiểm Thử 5 Cổng, Chụp Ảnh Demo & Đóng Gói Nghiệm Thu      │
└────────────────────────────────────────────────────────────────────────────────────────┘
```

---

### CHẶNG 1: BIỂU ĐỒ PHÂN TÍCH DOANH THU & ĐƠN HÀNG ADMIN (Ngày 1 - Ngày 3)
- **Bước 1.1:** Xây dựng API Route `GET /api/admin/analytics` truy vấn tổng hợp doanh thu 7 ngày, 30 ngày và phân bổ đơn theo trạng thái từ database SQLite. Bọc kiểm tra phân quyền fail-closed.
- **Bước 1.2:** Viết Unit Test cho API analytics: Kiểm tra tính toán doanh thu chính xác, chặn truy cập trái phép khi chưa đăng nhập.
- **Bước 1.3:** Xây dựng component `RevenueChart.tsx` (Vẽ đường biểu diễn doanh thu SVG thuần với tooltip hover và trục tọa độ tự căn chỉnh tỉ lệ).
- **Bước 1.4:** Xây dựng component `OrdersStatusBarChart.tsx` (Biểu đồ cột SVG hiển thị số lượng đơn theo từng trạng thái).
- **Bước 1.5:** Tích hợp vào `src/app/admin/page.tsx` kèm bộ chuyển tab thời gian (7 ngày qua / 30 ngày qua).
- **Kiểm định Chặng 1:**
  - Chạy `npm run lint` $\to$ 0 warnings.
  - Chạy `npx tsc --noEmit` $\to$ 0 errors.
  - Chạy `npm test` $\to$ Số test tăng từ 89 lên $\ge$ 92 test passed 100%.
  - Tự kiểm thử bằng Playwright trên `http://localhost:3081/admin`: Xác nhận biểu đồ hiển thị đẹp mắt, không vỡ khung trên cả màn hình 1440px và mobile 375px.
- **Điểm dừng (Checkpoint 1):** Dừng lại để người dùng xem trực tiếp biểu đồ trên trình duyệt và duyệt trước khi đi tiếp.

---

### CHẶNG 2: HỆ THỐNG ĐÁNH GIÁ & XẾP HẠNG BÁNH THẬT CÓ KIỂM DUYỆT (Ngày 4 - Ngày 7)
- **Bước 2.1:** Sao lưu `prisma/dev.db` sang `prisma/dev.backup.v3.db`. Cập nhật `prisma/schema.prisma` bổ sung model `Review`. Chạy `prisma db push` trên database test.
- **Bước 2.2:** Xây dựng route `POST /api/reviews` (Khách gửi nhận xét, mặc định `isApproved = false`) và `GET /api/reviews?productId=...` (Lấy danh sách đã duyệt).
- **Bước 2.3:** Xây dựng route Admin `GET /api/admin/reviews` (Lấy toàn bộ nhận xét chờ duyệt) và `PATCH /api/admin/reviews/[id]` (Duyệt/Ẩn nhận xét).
- **Bước 2.4:** Viết 4 bài test tự động cho hệ thống review:
  - Test tạo review thành công có validate Zod.
  - Test ẩn review chưa duyệt khỏi trang công khai của khách.
  - Test quyền ADMIN mới được duyệt review (Fail-closed).
  - Test tính toán lại điểm rating trung bình của bánh sau khi duyệt.
- **Bước 2.5:** Xây dựng giao diện danh sách đánh giá và form viết nhận xét trên `ProductDetailClient.tsx`.
- **Bước 2.6:** Xây dựng tab quản lý "Duyệt Đánh Giá" trong phân hệ Admin.
- **Kiểm định Chặng 2:**
  - Chạy `npm run lint` & `npm test` $\to$ Số test tăng lên $\ge$ 96 test passed 100%.
  - Chạy `npm run test:e2e` $\to$ 6/6 test Playwright cũ vẫn vượt qua 100%.
- **Điểm dừng (Checkpoint 2):** Dừng lại để người dùng thử viết 1 đánh giá và duyệt trong admin.

---

### CHẶNG 3: THAO TÁC ĐƠN HÀNG HÀNG LOẠT & XUẤT FILE CSV EXCEL (Ngày 8 - Ngày 10)
- **Bước 3.1:** Xây dựng API Route `PATCH /api/admin/orders/batch-status` nhận mảng `orderIds` và trạng thái mới `status`, thực thi trong khối `prisma.$transaction`.
- **Bước 3.2:** Viết bài test tự động cho batch status update: Kiểm tra máy trạng thái nguyên tử, nếu 1 đơn không hợp lệ thì rollback toàn bộ giao dịch.
- **Bước 3.3:** Xây dựng tiện ích xuất CSV tiếng Việt có dấu (`\uFEFF` UTF-8 BOM) phía client: Chuyển đổi danh sách đơn hàng lọc thành tệp CSV chuẩn kế toán.
- **Bước 3.4:** Cập nhật giao diện `src/app/admin/orders/page.tsx`: Thêm checkbox từng dòng, checkbox header, thanh tác vụ hàng loạt và nút "Xuất File CSV".
- **Kiểm định Chặng 3:**
  - Chạy `npm test` $\to$ Số test tăng lên $\ge$ 99 test passed 100%.
  - Tải file CSV về máy, kiểm tra mở bằng Excel tiếng Việt hiển thị hoàn hảo không lỗi font.
- **Điểm dừng (Checkpoint 3):** Dừng lại để người dùng kiểm tra file CSV và thao tác hàng loạt.

---

### CHẶNG 4: DANH SÁCH YÊU THÍCH (WISHLIST) & MUA LẠI ĐƠN 1-CHẠM (Ngày 11 - Ngày 12)
- **Bước 4.1:** Tạo `WishlistContext.tsx` với các hàm `addToWishlist`, `removeFromWishlist`, `isInWishlist`, lưu trữ local-first.
- **Bước 4.2:** Thêm icon Trái tim trên Navbar và Drawer danh sách yêu thích `WishlistDrawer.tsx`.
- **Bước 4.3:** Thêm nút Trái tim tương tác trên `ProductCard.tsx` và trang chi tiết bánh.
- **Bước 4.4:** Nâng cấp trang `/account/orders`: Thêm nút "Mua Lại Đơn Này" (tự động add các món cũ vào Cart Context) và timeline các bước đơn hàng.
- **Kiểm định Chặng 4:**
  - Chạy `npm test` và `npm run build` $\to$ Build thành công toàn bộ các trang SSG/SSR.
  - Tự kiểm thử luồng Wishlist và Mua lại đơn trên trình duyệt.
- **Điểm dừng (Checkpoint 4):** Dừng lại để người dùng nghiệm thu tính năng tương tác khách hàng.

---

### CHẶNG 5: TỔNG KIỂM ĐỊNH 5 CỔNG, CHỤP ẢNH MINH CHỨNG & BÀN GIAO (Ngày 13 - Ngày 14)
- **Cổng 1 — Lint & Format:** Chạy `npm run lint` đạt 0 lỗi, 0 cảnh báo.
- **Cổng 2 — Static Typecheck:** Chạy `npx tsc --noEmit` đạt 0 lỗi kiểu dữ liệu.
- **Cổng 3 — Automated Tests Suite:** Chạy `npm test` đạt $\ge$ 100/100 tests passed 100%.
- **Cổng 4 — Production Build:** Chạy `npm run build` thành công 100% tất cả các route.
- **Cổng 5 — End-to-End Browser Tests:** Chạy `npm run test:e2e` vượt qua 100% bộ kiểm thử Playwright.
- **Chụp ảnh thực tế:** Chụp ảnh các màn hình mới (Biểu đồ doanh thu Admin, Đánh giá bánh, Wishlist, File Excel xuất ra) bổ sung vào `docs/screenshots/`.
- **Cập nhật tài liệu:** Đồng bộ hóa `README.md`, `docs/PROGRESS.md`, `docs/architecture/ARCHITECTURE.md`.
- **Gắn Tag phiên bản:** Tạo Git tag `v1.1-feature-upgraded` sẵn sàng cho buổi bảo vệ đồ án.

---

### 5.1. Tiêu Chí "Đạt" (Definition of Done - DoD)
Một tính năng chỉ được xem là hoàn thành khi đáp ứng đủ 6 tiêu chí:
1. Đã chạy thử thực tế trên trình duyệt bằng dữ liệu thực, không có lỗi console hay crash giao diện.
2. Thiết kế giao diện tuân thủ chuẩn Warm Luxury Bakery và đạt chuẩn accessibility WCAG 2.1 AA (vùng bấm $\ge$ 44px, nhãn `htmlFor`/`aria-label` đầy đủ).
3. Đã có ít nhất 1 bài kiểm thử tự động (Unit / API Security test) đi kèm trong thư mục `tests/`.
4. Không phá vỡ bất kỳ bài test E2E nào trong bộ 6 kịch bản Playwright hiện có.
5. Kiểm tra phân quyền fail-closed hoạt động chính xác (chặn tuyệt đối người dùng trái phép).
6. Mã nguồn được commit riêng biệt với thông điệp rõ ràng theo chuẩn Conventional Commits.

---

### 5.2. Kế Hoạch Rollback An Toàn (Zero-Risk Fallback Strategy)
- Trước khi bắt đầu viết bất kỳ dòng mã nào trên nhánh `feat/feature-upgrade`:
  - Tạo tag đánh dấu trạng thái ổn định hiện tại: `git tag v1.0-clean-audit`.
  - Nhánh `main` được giữ nguyên trạng thái không đụng tới.
- Toàn bộ công việc thực hiện trên nhánh riêng `feat/feature-upgrade`.
- Nếu có bất kỳ sự cố bất khả kháng nào trước giờ nộp bài:
  - Chỉ cần chạy lệnh `git checkout main` là toàn bộ mã nguồn quay về ngay trạng thái nghiệm thu ban đầu với 89 bài test đã passed 100%, bảo đảm an toàn tuyệt đối cho đồ án chuyên ngành.

---

## 6. KẾT LUẬN & ĐIỂM DỪNG XIN Ý KIẾN

Tài liệu kế hoạch khảo sát và nâng cấp tính năng `docs/audit/PLAN_FEATURES_ANTIGRAVITY.md` đã được biên soạn hoàn chỉnh dựa trên khảo sát thực tế trên trình duyệt và mã nguồn hệ thống. 

> [!IMPORTANT]
> **CAM KẾT TUÂN THỦ NGUYÊN TẮC AN TOÀN:**
> - Chưa có bất kỳ dòng mã nguồn nào trong thư mục `src/` hoặc `tests/` bị thay đổi.
> - Không thực hiện bất kỳ lệnh `git commit` hay `git push` nào.
> - Cơ sở dữ liệu phát triển `prisma/dev.db` được bảo toàn nguyên vẹn 100% với mã băm SHA-256 không đổi: `f1c653db089ab7e8c2bfb373b4760517c6dd162d2c56e06e223ba9de594a9b83`.
> - Không can thiệp, không đọc và không commit bất kỳ tệp môi trường `.env*` nào.
> - Tệp `docs/audit/PLAN_FEATURES_CODEX.md` của agent song song được giữ nguyên vẹn 100%.

**Hệ thống hiện DỪNG LẠI và chờ quyết định từ bạn.**  
Vui lòng phản hồi **"ĐỒNG Ý"** kèm danh sách các tính năng bạn muốn lựa chọn triển khai để chúng ta bắt đầu bước vào Chặng 1!

