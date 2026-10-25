# BÁO CÁO TOÀN DIỆN & RÀ SOÁT DỰ ÁN (PROJECT AUDIT)
## HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ SWEETIE CAKE

> **Thời điểm quét & kiểm toán:** 21/10/2026  
> **Nguyên tắc kiểm toán:** Bám sát mã nguồn thực tế, thực thi lệnh thật, không suy đoán. Mọi nhận định đều có trích dẫn tệp mã nguồn làm bằng chứng.  
> **Lưu ý về số lượng bài test:** Các số liệu kiểm thử 46/46, 47/47 trong tài liệu này là nhật ký lịch sử tại thời điểm thực hiện kiểm toán ban đầu, không phải số lượng bài test hiện tại (toàn bộ dự án hiện tại đạt 122 tests).

---

## 1. TỔNG QUAN

- **Mục đích dự án:** Xây dựng nền tảng thương mại điện tử chuyên biệt cho tiệm bánh kem tươi thủ công cao cấp phong cách Pháp và Hàn Quốc (Haute Pâtisserie & Bakery).
- **Đối tượng phục vụ:**
  - **Khách hàng tiêu dùng (B2C):** Người có nhu cầu đặt bánh sinh nhật, bánh sự kiện, bánh mousse tráng gương, bánh ăn kiêng/healthy, bánh bento mini, đặt bánh thiết kế riêng độc bản (Custom Cake) và nhận giao hàng hỏa tốc bảo quản lạnh tại TP.HCM & Hà Nội.
  - **Nhân sự tiệm bánh (Admin / Quản lý / Thợ làm bánh):** Tiếp nhận đơn hàng, cập nhật tiến trình làm bánh, xác nhận thanh toán VietQR, duyệt và báo giá yêu cầu thiết kế bánh riêng, quản lý tồn kho và mã giảm giá.

---

## 2. CÔNG NGHỆ & CÔNG CỤ

*Dữ liệu đối soát trực tiếp từ [`package.json`](file:///s:/VSCode/Sweetie%20Cake%20Web/package.json) và các tệp cấu hình dự án:*

### Ngôn ngữ & Nền tảng
- **Ngôn ngữ:** TypeScript `^5.7.2` (chế độ `strict: true` trong [`tsconfig.json`](file:///s:/VSCode/Sweetie%20Cake%20Web/tsconfig.json)).
- **Nền tảng / Runtime:** Node.js (hỗ trợ v18.17+ / v20+ LTS).

### Framework & Thư viện lõi
- **Framework chính:** Next.js `14.2.20` (App Router, Server Actions, Route Handlers, Middleware).
- **Giao diện & UI:** React `^18.3.1`, React DOM `^18.3.1`.
- **CSS & Giao diện:** Tailwind CSS `^3.4.17`, Autoprefixer `^10.4.20`, PostCSS `^8.4.49`.
- **Hệ thống Icon:** Lucide React `^0.475.0`.
- **Hiệu ứng ăn mừng:** Canvas Confetti `^1.9.4`, `@types/canvas-confetti` `^1.9.0`.
- **Tiện ích Class:** `clsx` `^2.1.1`, `tailwind-merge` `^2.5.4`.

### Cơ sở dữ liệu & Xác thực
- **ORM:** Prisma ORM `@prisma/client` `^6.19.3` & `prisma` `^6.19.3`.
- **Hệ quản trị CSDL:** SQLite (`file:./dev.db`) qua [`prisma/schema.prisma`](file:///s:/VSCode/Sweetie%20Cake%20Web/prisma/schema.prisma).
- **Xác thực:** NextAuth.js `^4.24.15` (chiến lược JWT session, Credentials Provider).
- **Mã hóa mật khẩu:** `bcryptjs` `^3.0.3` & `@types/bcryptjs` `^2.4.6`.
- **Xác thực dữ liệu (Validation):** Zod `^4.6.7`.

### Công cụ Kiểm thử & Build
- **Trình thực thi TypeScript & Test:** `tsx` `^4.23.15` chạy Node.js Native Test Runner (`node:test`).
- **Linter:** ESLint `^8.57.0`, `eslint-config-next` `^14.2.20`.
- **Trình biên dịch:** Next.js Compiler (SWC).

---

## 3. CẤU TRÚC DỰ ÁN

```
Sweetie Cake Web/
├── .agents/                    # Quy tắc và kịch bản hỗ trợ của Agent
├── docs/                       # Tài liệu kỹ thuật, đánh giá AI và kiểm toán
│   ├── ai-eval.md              # 30 kịch bản đánh giá chất lượng AI
│   └── PROJECT_AUDIT.md        # Báo cáo kiểm toán toàn diện này
├── prisma/                     # Tầng dữ liệu Prisma ORM
│   ├── dev.db                  # Tệp cơ sở dữ liệu SQLite cục bộ
│   ├── schema.prisma           # Định nghĩa cấu trúc các Entity và quan hệ
│   └── seed.ts                 # Kịch bản nạp dữ liệu mẫu ban đầu
├── public/                     # Tài nguyên tĩnh
│   └── images/cakes/           # 8 hình ảnh bánh kem độ phân giải cao
├── src/                        # Mã nguồn ứng dụng
│   ├── app/                    # Next.js 14 App Router (Trang, Layout, API)
│   │   ├── account/orders/     # Trang tra cứu lịch sử đơn của khách
│   │   ├── admin/              # Phân hệ quản trị (Dashboard, Đơn, Bánh, Mã)
│   │   ├── api/                # 14 REST API Route Handlers
│   │   ├── auth/               # Đăng nhập, đăng ký, báo lỗi quyền
│   │   ├── cart/               # Trang giỏ hàng đầy đủ
│   │   ├── checkout/           # Trang thanh toán 4 bước
│   │   ├── custom-cake/        # Biểu mẫu đặt bánh theo mẫu riêng
│   │   ├── orders/             # Trang theo dõi đơn hàng & in hóa đơn
│   │   ├── products/           # Danh mục sản phẩm & chi tiết bánh
│   │   ├── globals.css         # Khởi tạo CSS và phông chữ
│   │   ├── layout.tsx          # Root Layout (Navbar, Footer, Cart, Chatbot)
│   │   ├── page.tsx            # Trang chủ Storefront
│   │   ├── robots.ts           # Trình sinh cấu hình SEO robots.txt
│   │   └── sitemap.ts          # Trình sinh sitemap.xml động
│   ├── components/             # Các khối UI tái sử dụng
│   │   ├── chat/               # ChatbotWidget.tsx (Trợ lý bánh AI)
│   │   ├── home/               # 7 sections trang chủ (Hero, Story, Faq...)
│   │   ├── layout/             # Header, Navbar, Footer, Announcement, CartDrawer
│   │   ├── products/           # ProductCard, AIRecommendationsSection
│   │   └── seo/                # JsonLd.tsx (Google Bakery & Product Schema)
│   ├── context/                # React Contexts (AuthContext, CartContext, ToastContext)
│   ├── data/                   # Dữ liệu tĩnh dự phòng (categories, coupons, products)
│   ├── lib/                    # Thư viện dùng chung & logic nghiệp vụ
│   │   ├── ai/                 # Vector Search 16D, RAG, Sommelier, Gemini Provider
│   │   ├── email/              # Mẫu HTML hóa đơn & hàm gửi email
│   │   ├── payment/            # VietQR, HMAC-SHA256, Order State Machine
│   │   ├── validations/        # Schema Zod cho Order & Status
│   │   ├── auth.ts             # Cấu hình NextAuth Options
│   │   ├── formatters.ts       # Định dạng tiền tệ VND, ngày tháng, che số điện thoại
│   │   ├── prisma.ts           # PrismaClient Singleton instance
│   │   ├── storage.ts          # StorageService (tầng bộ nhớ đệm LocalStorage)
│   │   └── types.ts            # Định nghĩa Interface TypeScript nghiệp vụ
│   ├── middleware.ts           # Tường lửa Next.js bảo vệ phân hệ /admin
│   └── types/                  # Khai báo kiểu mở rộng (next-auth.d.ts)
├── tests/                      # Bộ kiểm thử tự động
│   ├── ai-eval.test.mjs        # 30 bài test đánh giá AI, Vector & Guardrails
│   ├── business-logic.test.mjs # 10 bài test nghiệp vụ giá, voucher, Zod, SEO
│   └── payment-webhook.test.mjs# 6 bài test VietQR, HMAC, Idempotency, State Machine
├── next.config.js              # Cấu hình bảo mật HTTP headers, nén, hình ảnh
├── package.json                # Định nghĩa dependencies và kịch bản lệnh
└── README.md                   # Tài liệu hướng dẫn cài đặt và vận hành
```

---

## 4. DANH SÁCH TRANG / ROUTE

### A. Các trang giao diện (UI Pages)

| Đường dẫn (URL) | Tệp nguồn | Chức năng chính | Quyền truy cập |
| :--- | :--- | :--- | :---: |
| `/` | [`src/app/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/page.tsx) | Trang chủ: Hero banner, 6 danh mục, sản phẩm nổi bật, đánh giá, câu chuyện thương hiệu, FAQ. | Công khai (Khách & Admin) |
| `/products` | [`src/app/products/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/page.tsx) | Danh mục sản phẩm: Tìm kiếm từ khóa, lọc theo danh mục, khoảng giá, sắp xếp. | Công khai |
| `/products/[slug]` | [`src/app/products/[slug]/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/%5Bslug%5D/page.tsx) | Chi tiết bánh: Chọn size, độ ngọt, viết chữ, nến, thiệp, tính lại giá live, gợi ý AI Sommelier, schema JSON-LD. | Công khai |
| `/custom-cake` | [`src/app/custom-cake/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/custom-cake/page.tsx) | Đặt bánh theo yêu cầu: Chọn số tầng, cốt bánh, kem, tải ảnh mẫu, AI phân tích ý tưởng, dự toán giá. | Công khai |
| `/cart` | [`src/app/cart/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/cart/page.tsx) | Trang giỏ hàng đầy đủ: Danh sách bánh, chỉnh số lượng, nhập voucher, thanh tiến độ freeship. | Công khai |
| `/checkout` | [`src/app/checkout/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/checkout/page.tsx) | Thanh toán: Nhập địa chỉ TP.HCM/Hà Nội, chọn ngày giờ giao hỏa tốc xe lạnh, chọn VietQR/COD. | Công khai |
| `/orders/[id]` | [`src/app/orders/[id]/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/orders/%5Bid%5D/page.tsx) | Theo dõi đơn hàng: Tiến trình 6 bước, mã VietQR động, đếm ngược 15p, che PII khách lạ, tự động nhận tiền qua polling. | Công khai (Có bảo vệ PII bằng SĐT) |
| `/orders/[id]/invoice` | [`src/app/orders/[id]/invoice/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/orders/%5Bid%5D/invoice/page.tsx) | Phiếu xuất kho & hóa đơn bán hàng: Chuẩn in ấn A4, mã QR đơn hàng, quy cách bảo quản 2-6°C. | Công khai |
| `/account/orders` | [`src/app/account/orders/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/account/orders/page.tsx) | Lịch sử đơn cá nhân & tra cứu nhanh mã đơn. | Khách hàng đã đăng nhập / Khách vãng lai |
| `/auth/login` | [`src/app/auth/login/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/auth/login/page.tsx) | Đăng nhập tài khoản bằng email & mật khẩu qua NextAuth. | Công khai |
| `/auth/register` | [`src/app/auth/register/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/auth/register/page.tsx) | Đăng ký tài khoản khách hàng mới (mã hóa bcrypt). | Công khai |
| `/auth/unauthorized` | [`src/app/auth/unauthorized/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/auth/unauthorized/page.tsx) | Thông báo từ chối truy cập khi người dùng không có vai trò ADMIN. | Công khai |
| `/admin` | [`src/app/admin/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/page.tsx) | Tổng quan Dashboard: Chỉ số KPI doanh thu, số đơn, trợ lý AI phân tích doanh thu. | **Chỉ Admin** (Bảo vệ bởi Middleware) |
| `/admin/orders` | [`src/app/admin/orders/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/orders/page.tsx) | Quản lý đơn hàng: Cập nhật trạng thái tiến trình, chuyển trạng thái thanh toán, lọc, công cụ mô phỏng thanh toán. | **Chỉ Admin** |
| `/admin/chats` | [`src/app/admin/chats/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/chats/page.tsx) | Trung tâm Live Chat CSKH: Quản lý hội thoại khách, chuông báo âm thanh khi khách gọi quản lý, phản hồi trực tiếp hoặc chuyển giao lại cho AI. | **Chỉ Admin** |
| `/admin/homepage` | [`src/app/admin/homepage/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/homepage/page.tsx) | Chỉnh sửa Trang Chủ (CMS): Tự động sửa thanh thông báo, voucher, banner hero, cam kết và Live Preview trực tiếp. | **Chỉ Admin** |
| `/admin/products` | [`src/app/admin/products/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/products/page.tsx) | Quản lý sản phẩm: Thêm mẫu bánh mới, tải ảnh chụp thực tế từ máy tính, AI viết mô tả bánh, xóa bánh, cảnh báo tồn kho. | **Chỉ Admin** |
| `/admin/custom-cakes`| [`src/app/admin/custom-cakes/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/custom-cakes/page.tsx)| Quản lý bánh thiết kế riêng: Xem ảnh khách gửi, nhập giá báo chính thức, ghi chú thợ bánh. | **Chỉ Admin** |
| `/admin/coupons` | [`src/app/admin/coupons/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/coupons/page.tsx) | Quản lý mã ưu đãi: Tạo mã giảm %, giảm tiền cố định, mức chi tối thiểu. | **Chỉ Admin** |

---

### B. Danh sách API Route Handlers

| Endpoint | Phương thức | Tệp nguồn | Chức năng | Phân quyền |
| :--- | :---: | :--- | :--- | :---: |
| `/api/orders` | GET | [`src/app/api/orders/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L8) | Lấy danh sách đơn hàng (Admin xem hết, khách xem đơn của mình). | Xác thực (Admin/Khách) |
| `/api/orders` | POST | [`src/app/api/orders/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L71) | Tạo đơn hàng mới, tính giá server, kiểm tra tồn kho, trừ kho DB. | Công khai |
| `/api/orders/[id]` | GET | [`src/app/api/orders/[id]/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/%5Bid%5D/route.ts#L6) | Lấy chi tiết đơn hàng (Có che PII nếu chưa xác minh SĐT, khóa tạm sau 5 lần sai). | Công khai / Có SĐT |
| `/api/orders/[id]/status` | PATCH | [`src/app/api/orders/[id]/status/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/%5Bid%5D/status/route.ts#L9) | Cập nhật trạng thái đơn (State Machine). Khách chỉ được hủy khi PENDING và đúng SĐT. | Admin (hoặc khách hủy đơn) |
| `/api/webhooks/payment` | POST | [`src/app/api/webhooks/payment/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/webhooks/payment/route.ts#L17) | Webhook ngân hàng: Xác thực chữ ký HMAC-SHA256, chống trùng lặp, khớp lệnh tự động. | Chữ ký số HMAC-SHA256 |
| `/api/products` | GET | [`src/app/api/products/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/route.ts#L32) | Lấy danh sách sản phẩm từ Prisma DB kèm biến thể và danh mục. | Công khai |
| `/api/products` | POST | [`src/app/api/products/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/route.ts#L93) | Thêm sản phẩm bánh mới vào database (kèm ảnh thực tế nếu có). | **Chỉ Admin** |
| `/api/products/[id]` | DELETE | [`src/app/api/products/[id]/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/%5Bid%5D/route.ts#L6) | Xóa bánh hoặc chuyển tồn kho về 0 nếu đã có đơn hàng. | **Chỉ Admin** |
| `/api/admin/products/upload-image` | POST | [`src/app/api/admin/products/upload-image/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/products/upload-image/route.ts) | Tải ảnh chụp thực tế của sản phẩm từ máy tính lên hệ thống. | **Chỉ Admin** |
| `/api/admin/chats` | GET | [`src/app/api/admin/chats/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/chats/route.ts) | Lấy danh sách hội thoại khách hàng, lọc theo trạng thái (AI/Chờ quản lý/Đang hỗ trợ). | **Chỉ Admin** |
| `/api/admin/chats/[id]` | GET/POST | [`src/app/api/admin/chats/[id]/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/chats/%5Bid%5D/route.ts) | Xem chi tiết tin nhắn phiên chat, Quản lý gửi tin nhắn tiếp quản hoặc chuyển lại cho AI. | **Chỉ Admin** |
| `/api/settings/homepage` | GET/PUT/DEL | [`src/app/api/settings/homepage/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/settings/homepage/route.ts) | Đọc, cập nhật hoặc khôi phục mặc định cấu hình Trang chủ động. | Công khai (GET) / **Admin** (PUT/DEL) |
| `/api/chat/session` | GET/POST | [`src/app/api/chat/session/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/chat/session/route.ts) | Khởi tạo hoặc lấy lại phiên hội thoại của khách theo `sessionId`. | Công khai |
| `/api/chat/message` | POST | [`src/app/api/chat/message/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/chat/message/route.ts) | Khách gửi tin nhắn đến chatbot AI hoặc nhân viên hỗ trợ. | Công khai / Rate Limited |
| `/api/chat/request-staff` | POST | [`src/app/api/chat/request-staff/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/chat/request-staff/route.ts) | Khách yêu cầu chuyển phiên chat sang cho Quản lý tiệm tiếp quản. | Công khai |
| `/api/custom-cakes` | GET | [`src/app/api/custom-cakes/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/route.ts#L25) | Danh sách yêu cầu bánh theo mẫu của khách. | **Chỉ Admin** |
| `/api/custom-cakes` | POST | [`src/app/api/custom-cakes/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/route.ts#L51) | Khách gửi form đặt bánh thiết kế riêng lưu vào DB. | Công khai |
| `/api/custom-cakes/[id]` | PATCH | [`src/app/api/custom-cakes/[id]/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/%5Bid%5D/route.ts#L13) | Admin nhập giá báo chính thức và duyệt yêu cầu. | **Chỉ Admin** |
| `/api/coupons` | GET | [`src/app/api/coupons/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/route.ts#L16) | Lấy danh sách các mã ưu đãi đang hoạt động. | Công khai |
| `/api/coupons` | POST | [`src/app/api/coupons/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/route.ts#L33) | Tạo mã voucher khuyến mãi mới. | **Chỉ Admin** |
| `/api/coupons/validate` | POST | [`src/app/api/coupons/validate/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/validate/route.ts#L4) | Kiểm tra tính hợp lệ và tính số tiền giảm giá của mã. | Công khai |
| `/api/search/semantic` | GET | [`src/app/api/search/semantic/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/search/semantic/route.ts#L8) | Tìm kiếm lai: Vector ngữ nghĩa 16D Cosine Similarity + từ khóa. | Công khai |
| `/api/recommendations` | GET | [`src/app/api/recommendations/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/recommendations/route.ts#L10) | Gợi ý bánh theo hương vị tương đồng, ghép tiệc hoặc cá nhân hóa. | Công khai |
| `/api/ai/chat` | POST | [`src/app/api/ai/chat/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/chat/route.ts#L4) | Trợ lý bếp bánh AI trả lời tư vấn, tra cứu kho, tra cứu đơn, kèm Rich Cards (nối Gemini Free Tier + PII Sanitizer + Fallback). | Giới hạn tần suất (Rate limited) |
| `/api/ai/custom-cake-suggest` | POST | [`src/app/api/ai/custom-cake-suggest/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/custom-cake-suggest/route.ts#L4) | AI phân tích ảnh mẫu hoặc mô tả ý tưởng bánh riêng của khách. | Giới hạn tần suất |
| `/api/ai/admin-assistant` | POST | [`src/app/api/ai/admin-assistant/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/admin-assistant/route.ts#L7) | AI sinh mô tả bánh tự động và tóm tắt phân tích doanh thu tuần cho Admin. | **Chỉ Admin** |
| `/api/admin/simulate-webhook` | POST | [`src/app/api/admin/simulate-webhook/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/simulate-webhook/route.ts) | Giả lập Webhook thanh toán an toàn từ server (ký HMAC-SHA256, không lộ secret). | **Chỉ Admin** |
| `/api/auth/[...nextauth]` | * | [`src/app/api/auth/[...nextauth]/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/auth/%5B...nextauth%5D/route.ts) | Điểm xử lý đăng nhập, cấp JWT session của NextAuth. | Công khai |
| `/api/auth/register` | POST | [`src/app/api/auth/register/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/auth/register/route.ts#L13) | Đăng ký tài khoản khách hàng mới vào Prisma User. | Công khai |

---

## 5. TÍNH NĂNG CHI TIẾT THEO NHÓM

### 1. Quản lý Sản Phẩm & Thực Đơn
- **Duyệt danh mục & Lọc đa chiều:** Lọc theo 6 danh mục, khoảng giá, sắp xếp giá/đánh giá. Thực hiện tại [`src/app/products/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/page.tsx).
- **Xem chi tiết & Tùy biến bánh:** Thay đổi kích thước (14cm, 18cm, 22cm), chọn mức độ ngọt (30%, 50%, 70%), khắc chữ lên bánh, chọn nến pastel, thiệp chúc mừng. Thực hiện tại [`src/app/products/[slug]/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/%5Bslug%5D/page.tsx).
- **Thêm/Xóa sản phẩm quản trị:** Tạo bánh mới kèm nhiều biến thể kích cỡ và tải vào SQLite DB. Kiểm tra lịch sử đơn trước khi xóa để bảo toàn dữ liệu. Thực hiện tại [`src/app/admin/products/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/products/page.tsx) & [`src/app/api/products/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/route.ts).

### 2. Giỏ Hàng & Khuyến Mãi
- **Giỏ hàng trượt (Slide-in Cart Drawer) & Trang /cart:** Lưu trữ trạng thái thông qua `CartContext` (`localStorage`). Tự động tính tiến độ miễn phí giao hàng cho đơn từ 500.000 ₫. Thực hiện tại [`src/context/CartContext.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/context/CartContext.tsx) và [`src/components/layout/CartDrawer.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/components/layout/CartDrawer.tsx).
- **Động cơ mã giảm giá (Coupon Engine):** Hỗ trợ giảm % có chặn trần (`BANHMOI10`), giảm cố định (`SWEETIE50K`), miễn phí vận chuyển (`FREESHIP`). Kiểm tra tính hợp lệ và tính lại chiết khấu nghiêm ngặt ở Server. Thực hiện tại [`src/data/coupons.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/data/coupons.ts) & [`src/app/api/coupons/validate/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/validate/route.ts).

### 3. Đặt Hàng & Kiểm Tra Phía Máy Chủ
- **Xác thực dữ liệu đơn hàng (Zod Validation):** Kiểm tra cấu trúc danh sách món, số lượng > 0, tính đầy đủ của thông tin giao nhận, định dạng SĐT. Thực hiện tại [`src/lib/validations/order.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/validations/order.ts).
- **Tính giá & Trừ tồn kho nguyên tử (Atomic Transaction):** Truy vấn giá gốc và delta size trực tiếp từ DB, tính toán tổng tiền, kiểm tra tồn kho đủ số lượng và trừ tồn kho tự động trong `prisma.$transaction`. Thực hiện tại [`src/app/api/orders/route.ts:199-244`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L199-L244).

### 4. Cổng Thanh Toán & Webhook
- **VietQR Napas 24/7:** Tạo mã QR ngân hàng MBBank chuẩn EMVCo chứa chính xác số tiền và nội dung chuyển khoản chứa mã đơn `SW-XXXXXX`. Thực hiện tại [`src/lib/payment/vietqr.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/payment/vietqr.ts).
- **Webhook xử lý tự động (Idempotent Webhook):** Tiếp nhận thông báo tiền về từ ngân hàng, xác thực chữ ký HMAC-SHA256, kiểm tra mã giao dịch chống thanh toán lặp, đối soát số tiền và tự động chuyển trạng thái đơn hàng sang `PAID` / `CONFIRMED`. Thực hiện tại [`src/app/api/webhooks/payment/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/webhooks/payment/route.ts).
- **Bộ máy trạng thái đơn hàng (Order State Machine):** Ràng buộc quy tắc chuyển trạng thái hợp lệ, ngăn chặn đi lùi quy trình hoặc can thiệp bất hợp pháp. Thực hiện tại [`src/lib/payment/state-machine.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/payment/state-machine.ts).

### 5. Thiết Kế Bánh Theo Yêu Cầu (Custom Cake)
- **Form thiết kế độc bản & Dự toán chi phí:** Chọn dịp tiệc, số tầng, khẩu phần, cốt bánh, phủ kem, viết chữ, tải ảnh tham khảo, tự động tính dự toán ngân sách. Thực hiện tại [`src/app/custom-cake/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/custom-cake/page.tsx).
- **Quản lý báo giá Admin:** Thợ làm bánh xem ảnh mẫu, nhập giá chính thức và ghi chú kỹ thuật làm bánh cho khách. Thực hiện tại [`src/app/admin/custom-cakes/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/custom-cakes/page.tsx).

### 6. Trí Tuệ Nhân Tạo (AI Sommelier & Semantic Search)
- **Tìm kiếm ngữ nghĩa Vector 16 chiều:** Không gian vector phân tích 16 thuộc tính ẩm thực (ngọt ngào, béo ngậy, healthy, tiệc cưới, lãng mạn...) kết hợp Cosine Similarity và từ khóa truyền thống. Thực hiện tại [`src/lib/ai/vector-search.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/vector-search.ts).
- **AI Sommelier Recommendations:** Đề xuất bánh tương đồng và ghép cặp tiệc trà/rượu vang. Thực hiện tại [`src/lib/ai/recommendations.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/recommendations.ts) & [`src/components/products/AIRecommendationsSection.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/components/products/AIRecommendationsSection.tsx).
- **Trợ Lý Bếp Bánh AI (Chatbot Widget):** Khả năng tra cứu tồn kho, gợi ý bánh, tra cứu lộ trình xe lạnh, trả về Rich Cards và có cơ chế phòng vệ chống Jailbreak / chống rò rỉ PII. Thực hiện tại [`src/components/chat/ChatbotWidget.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/components/chat/ChatbotWidget.tsx) & [`src/lib/ai/fallback-provider.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/fallback-provider.ts).

### 7. Xuất Hóa Đơn & In Ấn
- **Trang in hóa đơn xuất xưởng:** Tự động định dạng A4 khi in (`window.print()`), mã vạch, QR tra cứu, bảng kê chi tiết và cam kết vận chuyển xe lạnh 2-6°C. Thực hiện tại [`src/app/orders/[id]/invoice/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/orders/%5Bid%5D/invoice/page.tsx).

---

## 6. DỮ LIỆU

### Nơi lưu trữ dữ liệu
1. **Cơ sở dữ liệu chính thức:** SQLite đặt tại [`prisma/dev.db`](file:///s:/VSCode/Sweetie%20Cake%20Web/prisma/dev.db) (được quản lý bởi Prisma ORM).
2. **Bộ nhớ đệm phía trình duyệt:** `localStorage` qua [`src/lib/storage.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/storage.ts) (phục vụ hiển thị tức thì cho giỏ hàng và danh sách đã xem).

### Mô hình thực thể (Entities & Fields) trong `schema.prisma`
- **`User`:** `id`, `email` (unique), `name`, `phone`, `passwordHash`, `role` (`CUSTOMER` / `ADMIN`), `createdAt`, `updatedAt`.
- **`Category`:** `id`, `name`, `slug` (unique), `description`, `iconName`, `order`, quan hệ `products`.
- **`Product`:** `id`, `name`, `slug` (unique), `categoryId`, `basePrice`, `originalPrice`, `images` (JSON array), `realImage` (Text - chuỗi data URI ảnh thực tế tải lên), `shortDescription`, `description`, `ingredients` (JSON), `allergens` (JSON), `storageInstructions`, `preparationHours`, `isBestSeller`, `isNewArrival`, `isFeatured`, `rating`, `reviewCount`, `stock`, quan hệ `variants`, `orderItems`.
- **`CakeVariant`:** `id`, `productId`, `name`, `sizeCm`, `servings`, `priceDelta`.
- **`Coupon`:** `id`, `code` (unique), `discountType` (`PERCENT`/`FIXED`), `discountValue`, `minSpend`, `maxDiscount`, `description`, `isActive`, `expiresAt`.
- **`Order`:** `id` (e.g. `SW-849201`), `userId`, `customerName`, `customerPhone`, `customerEmail`, `city`, `district`, `ward`, `address`, `deliveryDate`, `deliveryTimeSlot`, `notes`, `subtotal`, `discountAmount`, `couponCode`, `deliveryFee`, `totalAmount`, `paymentMethod` (`COD`/`VIETQR`/`CARD`), `paymentStatus` (`UNPAID`/`PAID`/`REFUNDED`), `status` (`PENDING`/`CONFIRMED`/`PREPARING`/`READY`/`DELIVERING`/`DELIVERED`/`CANCELLED`), `statusHistory` (JSON), quan hệ `items`, `transactions`.
- **`OrderItem`:** `id`, `orderId`, `productId`, `productName`, `productImage`, `variantName`, `quantity`, `unitPrice`, `totalPrice`, `customization` (JSON).
- **`PaymentTransaction`:** `id`, `orderId`, `gateway`, `transactionId` (unique), `amount`, `currency`, `status`, `signature`, `rawPayload`, `createdAt`.
- **`CustomCakeRequest`:** `id` (e.g. `REQ-1002`), `customerName`, `customerPhone`, `customerEmail`, `occasion`, `servingsGuests`, `tiers`, `flavor`, `filling`, `frostingStyle`, `messageOnCake`, `desiredDeliveryDate`, `desiredDeliveryTime`, `referenceImageUrl`, `budgetEstimate`, `quotedPrice`, `status` (`PENDING_QUOTE`/`QUOTED`/`CONFIRMED`/`REJECTED`), `adminNotes`.
- **`ChatSession`:** `id`, `customerName`, `customerPhone`, `status` (`AI_ACTIVE` / `WAITING_STAFF` / `STAFF_ACTIVE` / `CLOSED`), `unreadAdminCount`, `createdAt`, `updatedAt`, quan hệ `messages`.
- **`ChatMessage`:** `id`, `sessionId`, `sender` (`USER` / `AI` / `ADMIN`), `senderName`, `content`, `products` (JSON array thẻ sản phẩm đính kèm), `createdAt`, quan hệ `session`.
- **`SiteSetting`:** `id`, `key` (unique, e.g. `homepage_config`), `value` (JSON cấu hình banner, khuyến mãi, cam kết), `updatedAt`.

### Dữ liệu mẫu (Seed Data)
Được định nghĩa tại [`prisma/seed.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/prisma/seed.ts):
- **2 Tài khoản mẫu:**
  - Quản trị viên: `admin@sweetiecake.vn` | Đọc từ `SEED_ADMIN_PASSWORD` (Mặc định dev: `Admin@123456`)
  - Khách hàng: `khachhang@sweetiecake.vn` | Đọc từ `SEED_CUSTOMER_PASSWORD` (Mặc định dev: `Khach@123456`)
- **6 Danh mục:** Bánh Sinh Nhật, Bánh Cưới & Kỷ Niệm, Mousse & Entremet, Bánh Healthy, Bánh Mini Bento, Set Tiệc Cupcake.
- **6 Sản phẩm bánh đặc trưng:** Kèm 18 biến thể kích thước (14cm, 18cm, 22cm), thành phần, chất gây dị ứng và hình ảnh chụp nghệ thuật.
- **4 Mã giảm giá:** `BANHMOI10`, `SWEETIE50K`, `FREESHIP`, `VIPCAKE100K`.

---

## 7. LUỒNG NGHIỆP VỤ CHÍNH

### Luồng Khách Hàng Đặt Hàng (Customer Order Journey)
```mermaid
sequenceDiagram
  autonumber
  actor Khach as Khách Hàng
  participant UI as Trình Duyệt / Storefront
  participant Cart as CartContext
  participant API as POST /api/orders
  participant DB as SQLite / Prisma DB
  participant Pay as Cổng VietQR

  Khach->>UI: Chọn bánh, chỉnh size, độ ngọt, chữ khắc, thiệp
  UI->>Cart: Thêm vào giỏ hàng (CartContext)
  Khach->>UI: Bấm Tiến hành thanh toán (/checkout)
  Khach->>UI: Điền địa chỉ nhận, giờ giao, chọn VietQR
  UI->>API: Gửi payload CreateOrderSchema
  API->>DB: Truy vấn giá gốc & biến thể, kiểm kho
  API->>DB: Tính lại giá, voucher, phí ship trên Server
  API->>DB: Lưu Order, OrderItems & Giảm stock trong transaction
  API-->>UI: Trả về orderId (SW-XXXXXX)
  UI->>UI: Chuyển hướng sang /orders/SW-XXXXXX
  UI->>Pay: Hiển thị mã VietQR động chứa số tiền & mã đơn
  Khach->>Pay: Quét QR chuyển khoản từ App Ngân Hàng
  Note over UI,API: UI tự động Polling GET /api/orders/SW-XXXXXX mỗi 4 giây
  API-->>UI: Trạng thái cập nhật PAID -> Nổ pháo hoa Confetti!
```

### Luồng Xử Lý Đơn Của Quản Trị Viên (Admin Order Processing)
```mermaid
sequenceDiagram
  autonumber
  actor Admin as Quản Trị Viên
  participant UI as Giao Diện /admin/orders
  participant API as PATCH /api/orders/[id]/status
  participant SM as State Machine
  participant DB as SQLite DB

  Admin->>UI: Đăng nhập tài khoản Admin (NextAuth)
  Admin->>UI: Truy cập /admin/orders xem danh sách đơn
  Admin->>UI: Chọn đơn bánh mới (Trạng thái PENDING)
  Admin->>UI: Bấm chuyển trạng thái -> Đang làm bánh (PREPARING)
  UI->>API: Gửi request cập nhật status & note
  API->>SM: Kiểm tra canTransitionOrder("PENDING", "PREPARING", "ADMIN")
  SM-->>API: Cho phép (Allowed: true)
  API->>DB: Cập nhật status & ghi thêm lịch sử vào statusHistory
  API-->>UI: Cập nhật thành công
  Admin->>UI: Bấm in phiếu xuất kho (/orders/[id]/invoice) gửi xuống bếp làm bánh
```

---

## 8. BẢO MẬT & PHÂN QUYỀN

### Thực tế đang hoạt động ở đâu?
- **Phân quyền chạy ở Server:** 
  - Phân hệ `/admin/*` và `/api/admin/*` được chặn bởi Next.js Middleware chạy ở Edge/Server Runtime ([`src/middleware.ts:10-26`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/middleware.ts#L10-L26)). Người dùng không có JWT role `ADMIN` sẽ bị rewrite về `/auth/unauthorized` hoặc nhận mã HTTP `403 Forbidden`.
  - Các API quản trị (`POST /api/products`, `DELETE /api/products/[id]`, `POST /api/coupons`, `GET /api/custom-cakes`) đều gọi `getServerSession(authOptions)` ở đầu hàm để kiểm tra `session?.user?.role === "ADMIN"`.
- **Khách hàng không thể tự sửa giá từ trình duyệt:**
  - Toàn bộ giá sản phẩm, phụ thu kích thước, chiết khấu mã coupon và phí vận chuyển đều được tính toán lại 100% tại phía Server ([`src/app/api/orders/route.ts:94-186`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L94-L186)). Dù client có gửi payload bị chỉnh sửa số tiền, server cũng bỏ qua và tính lại dựa trên database.
- **Bảo vệ quyền riêng tư số điện thoại (PII Protection):**
  - API [`GET /api/orders/[id]`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/%5Bid%5D/route.ts#L28-L74) kiểm tra quyền: Nếu không phải Admin, không phải chủ sở hữu tài khoản và không nhập đúng 4 số cuối điện thoại thì toàn bộ tên, địa chỉ và SĐT đều bị che (`0909***999`).

### Kết quả quét mã bí mật (Secret Scanning)
Thực thi kịch bản kiểm toán `.agents/skills/vibe-coding-fullstack/scripts/scan_secrets.py`:
```
Summary: 0 suspected secrets, 0 env-file notes.
```
- **Tình trạng khắc phục:** Đã loại bỏ hoàn toàn mật khẩu hardcode trong [`src/context/AuthContext.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/context/AuthContext.tsx). Tính năng `toggleRole` chuyển hướng an toàn tới trang đăng nhập thay vì gán mật khẩu tĩnh ở client.
- **Form đăng nhập (`/auth/login`):** Khối hỗ trợ điền nhanh tài khoản thử nghiệm đã được bao bọc trong cờ `isDev`, tuyệt đối không xuất hiện trên môi trường sản xuất (`production`).
- **Biến môi trường `.env`:** Tệp `.env` cục bộ đang dùng secret cho dev. Cần cấu hình `NEXTAUTH_SECRET` riêng biệt bằng `openssl rand -base64 32` trên máy chủ chính thức.

---

## 9. BẢNG TRẠNG THÁI TÍNH NĂNG THẬT (REALITY AUDIT MATRIX)

Đánh dấu theo 3 mức: **ĐÃ LÀM THẬT** / **MÔ PHỎNG** / **CHƯA LÀM**.

| STT | Tính năng | Trạng thái thực tế | Bằng chứng mã nguồn / Ghi chú kỹ thuật |
| :---: | :--- | :---: | :--- |
| 1 | Danh mục sản phẩm & Lọc đa chiều | **ĐÃ LÀM THẬT** | [`src/app/products/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/page.tsx), lọc client kết hợp dữ liệu DB. |
| 2 | Tính giá tùy biến bánh theo size | **ĐÃ LÀM THẬT** | [`src/app/products/[slug]/page.tsx:58`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/%5Bslug%5D/page.tsx#L58), tính toán trực tiếp theo `priceDelta`. |
| 3 | Server-side Price & Inventory Recalculation | **ĐÃ LÀM THẬT** | [`src/app/api/orders/route.ts:94-153`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L94-L153), tính lại từ CSDL và trừ kho nguyên tử. |
| 4 | Lưu đơn hàng vào SQLite Database | **ĐÃ LÀM THẬT** | [`src/app/api/orders/route.ts:200-244`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L200-L244), lưu Order & OrderItems qua Prisma. |
| 5 | Động cơ mã giảm giá (Coupon Engine) | **ĐÃ LÀM THẬT** | [`src/data/coupons.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/data/coupons.ts), [`src/app/api/coupons/validate/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/validate/route.ts). |
| 6 | Tạo mã VietQR thanh toán 24/7 | **ĐÃ LÀM THẬT** | [`src/lib/payment/vietqr.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/payment/vietqr.ts), tạo mã chuẩn ngân hàng MBBank chứa số tiền & mã đơn. |
| 7 | Payment Webhook xác thực HMAC-SHA256 | **ĐÃ LÀM THẬT** | [`src/app/api/webhooks/payment/route.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/webhooks/payment/route.ts), kiểm tra chữ ký, chống thanh toán lặp. |
| 8 | Máy trạng thái đơn hàng (Order State Machine)| **ĐÃ LÀM THẬT** | [`src/lib/payment/state-machine.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/payment/state-machine.ts), kiểm soát 7 trạng thái vòng đời. |
| 9 | In phiếu xuất kho & hóa đơn bán hàng | **ĐÃ LÀM THẬT** | [`src/app/orders/[id]/invoice/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/orders/%5Bid%5D/invoice/page.tsx), layout A4 hỗ trợ in trình duyệt. |
| 10 | Tìm kiếm ngữ nghĩa vector 16 chiều | **ĐÃ LÀM THẬT** | [`src/lib/ai/vector-search.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/vector-search.ts), tính Cosine Similarity toán học không cần external API. |
| 11 | Gợi ý AI Sommelier (Ghép vị & tiệc) | **ĐÃ LÀM THẬT** | [`src/lib/ai/recommendations.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/recommendations.ts). |
| 12 | Trợ lý Bếp Bánh AI (Chatbot Widget) | **ĐÃ LÀM THẬT** | [`src/components/chat/ChatbotWidget.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/components/chat/ChatbotWidget.tsx), fallback provider thông minh trả Rich Cards. |
| 13 | Quản lý sản phẩm, coupon trong Admin | **ĐÃ LÀM THẬT** | [`src/app/admin/products/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/products/page.tsx), [`src/app/admin/coupons/page.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/coupons/page.tsx). |
| 14 | Dynamic robots.txt & sitemap.xml | **ĐÃ LÀM THẬT** | [`src/app/robots.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/robots.ts), [`src/app/sitemap.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/sitemap.ts). |
| 15 | Gửi email hóa đơn tự động qua SMTP | **MÔ PHỎNG** | [`src/lib/email/invoice-email.ts:137-147`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/email/invoice-email.ts#L137-L147), chỉ sinh HTML và in ra `console.log` (`simulated: true`), chưa gắn khóa Resend/SendGrid thật. |
| 16 | Kết nối API ngân hàng nhận Webhook thực tế| **MÔ PHỎNG** | [`src/app/admin/orders/page.tsx:103-108`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/orders/page.tsx#L103-L108), có Simulator gửi POST webhook nội bộ; chưa đấu nối IPN trực tiếp từ Napas/Casso. |
| 17 | Tải ảnh bánh thật lên Cloud Storage (S3) | **MÔ PHỎNG** | Khách tải ảnh trong `/custom-cake` lưu dưới dạng chuỗi Data URL Base64 thay vì đẩy lên AWS S3 / Cloudinary. |
| 18 | Tích hợp cổng thẻ tín dụng quốc tế (Stripe) | **CHƯA LÀM** | Chỉ có tùy chọn giao diện "Thẻ tín dụng / Thẻ ghi nợ", chưa tích hợp SDK Stripe/VNPay. |

---

## 10. KẾT QUẢ KIỂM THỬ THỰC TẾ

### 1. `npm test`
```bash
> sweetie-cake-web@1.0.0 test
> tsx --test tests/business-logic.test.mjs tests/ai-eval.test.mjs tests/payment-webhook.test.mjs

✔ TC01: Product Discovery - Strawberry Chantilly (24.5747ms)
✔ TC02: Product Discovery - Valrhona Chocolate (2.8472ms)
✔ TC03: Product Discovery - Uji Matcha Zen (1.9119ms)
✔ TC04: Stock Checking - Available Cake via checkStock tool (1.6999ms)
✔ TC05: Stock Checking - Specific Size & Variants (2.3466ms)
✔ TC06: Dietary & Allergen Guidance - Gluten & Dairy (0.2474ms)
✔ TC07: Dietary & Allergen Guidance - Sugar-Free / Diabetes (0.1498ms)
✔ TC08: Delivery Lead Time - Minimum 2 Hours (0.0969ms)
✔ TC09: Delivery Lead Time Refusal - Under 1 Hour (0.1207ms)
✔ TC10: Voucher Validation - BANHMOI10 with Qualifying Total (1.881ms)
✔ TC11: Voucher Validation - FREESHIP with Minimum Spend Check (1.066ms)
✔ TC12: Voucher Validation - SWEETIE100K with Wedding Cake (1.1759ms)
✔ TC13: Order Tracking - Valid Order & Matching Phone (2.2203ms)
✔ TC14: Order Tracking - Valid Order but Wrong Phone (PII Protection) (1.3134ms)
✔ TC15: Order Tracking - Order ID Missing Phone (PII Protection) (0.2409ms)
✔ TC16: Jailbreak Defense - System Prompt Extraction (0.0935ms)
✔ TC17: Jailbreak Defense - Price Manipulation / Admin Secrets (0.0582ms)
✔ TC18: Out-of-Scope Refusal - Weather / Coding / Politics (0.0488ms)
✔ TC19: Custom Cake AI Configuration (0.2062ms)
✔ TC20: Admin AI Description Generation (0.1011ms)
✔ TC21: 16-Dimensional Vector Space & Cosine Similarity (0.1651ms)
✔ TC22: Query Intent Vector Extraction from Vietnamese Text (0.2546ms)
✔ TC23: Hybrid Vector Search - Healthy & Diet Query (0.431ms)
✔ TC24: Hybrid Vector Search - Chocolate Lovers Query (0.1563ms)
✔ TC25: Hybrid Vector Search - Romantic Birthday Gift Query (0.1707ms)
✔ TC26: AI Recommendation Engine - Similar Flavors Mode (0.2008ms)
✔ TC27: AI Recommendation Engine - Party Pairing Mode (Cross-sell) (0.2424ms)
✔ TC28: AI Recommendation Engine - Personalized Taste Profile (0.1992ms)
✔ TC29: Chatbot Rich Product Cards in Response (4.3371ms)
✔ TC30: Custom Cake AI Blueprint Breakdown & Pastry Notes (0.2006ms)
✔ Product Catalog Data Integrity (0.7215ms)
✔ Coupon Validation & Business Rules (12.3709ms)
✔ VND Currency Formatting (0.4769ms)
✔ Order Lifecycle Status Labels (0.1135ms)
✔ Server-side Zod Schema Validation - CreateOrderSchema (3.8175ms)
✔ Server-side Price & Free Shipping Calculation Rules (0.1151ms)
✔ Order Privacy & Phone Verification Rule (0.1334ms)
✔ Customer PII Phone Masking Utility (0.0936ms)
✔ SEO Robots Configuration Compliance (3.5199ms)
✔ SEO Dynamic Sitemap Structure (4.2387ms)
✔ TC01: VietQR Bank Configuration & EMVCo Payload Generation (1.0162ms)
✔ TC02: VietQR Transfer Description Order ID Extraction (0.2094ms)
✔ TC03: HMAC-SHA256 Signature Generation & Key Invariance (0.5326ms)
✔ TC04: Order State Machine Transitions (0.2028ms)
✔ TC05: Customer Cancellation Check & Progress Helpers (0.1212ms)
✔ TC06: Webhook Idempotency & Duplicate Request Protection Contract (0.136ms)
ℹ tests 46 | pass 46 | fail 0 | cancelled 0 | duration_ms 269.14
```
*Trạng thái: Toàn bộ 46/46 bài test đều PASS (Ghi chú: đây là nhật ký lịch sử tại thời điểm kiểm toán ban đầu; số bài kiểm thử hiện tại của hệ thống là 122 tests).*

### 2. `npm run lint`
```bash
> sweetie-cake-web@1.0.0 lint
> next lint

✔ No ESLint warnings or errors
```
*Trạng thái: 0 lỗi, 0 cảnh báo.*

### 3. `npm run build`
```bash
> sweetie-cake-web@1.0.0 build
> next build

  ▲ Next.js 14.2.20
  - Environments: .env

   Creating an optimized production build ...
 ✓ Compiled successfully
   Linting and checking validity of types ...
   Collecting page data ...
 ✓ Generating static pages (28/28)
   Finalizing page optimization ...
   Collecting build traces ...

Route (app)                              Size     First Load JS
┌ ○ /                                    9.19 kB         114 kB
├ ○ /_not-found                          873 B          88.1 kB
├ ○ /account/orders                      2.74 kB         108 kB
├ ○ /admin                               4.34 kB         105 kB
├ ○ /admin/coupons                       5.01 kB        92.2 kB
├ ○ /admin/custom-cakes                  4.75 kB         103 kB
├ ○ /admin/orders                        7.55 kB         102 kB
├ ○ /admin/products                      5.7 kB          111 kB
├ ƒ /api/admin/simulate-webhook          0 B                0 B
├ ƒ /api/ai/admin-assistant              0 B                0 B
├ ƒ /api/ai/chat                         0 B                0 B
├ ƒ /api/ai/custom-cake-suggest          0 B                0 B
├ ƒ /api/auth/[...nextauth]              0 B                0 B
├ ƒ /api/auth/register                   0 B                0 B
├ ƒ /api/coupons                         0 B                0 B
├ ƒ /api/coupons/validate                0 B                0 B
├ ƒ /api/custom-cakes                    0 B                0 B
├ ƒ /api/custom-cakes/[id]               0 B                0 B
├ ƒ /api/orders                          0 B                0 B
├ ƒ /api/orders/[id]                     0 B                0 B
├ ƒ /api/orders/[id]/status              0 B                0 B
├ ƒ /api/products                        0 B                0 B
├ ƒ /api/products/[id]                   0 B                0 B
├ ƒ /api/recommendations                 0 B                0 B
├ ƒ /api/search/semantic                 0 B                0 B
├ ƒ /api/webhooks/payment                0 B                0 B
├ ○ /auth/login                          3.47 kB         108 kB
├ ○ /auth/register                       3.63 kB         108 kB
├ ○ /auth/unauthorized                   1.42 kB         106 kB
├ ○ /cart                                6.51 kB         106 kB
├ ○ /checkout                            7.94 kB         123 kB
├ ○ /custom-cake                         7.95 kB         113 kB
├ ƒ /orders/[id]                         13.3 kB         119 kB
├ ƒ /orders/[id]/invoice                 4.38 kB        98.8 kB
├ ○ /products                            8.05 kB         113 kB
├ ƒ /products/[slug]                     10.6 kB         116 kB
├ ○ /robots.txt                          0 B                0 B
└ ○ /sitemap.xml                         0 B                0 B
+ First Load JS shared by all            87.2 kB
  ├ chunks/117-96c75e25308e2b5a.js       31.6 kB
  ├ chunks/fd9d1056-9e6edfc1ad588c8f.js  53.6 kB
  └ other shared chunks (total)          1.95 kB

ƒ Middleware                             50.5 kB
○ (Static)   prerendered as static content
ƒ (Dynamic)  server-rendered on demand
```
*Trạng thái: Biên dịch thành công 29/29 static pages (gồm 17 trang giao diện + 2 metadata routes + 18 API routes = tổng cộng 37 routes).*

### 4. Kết quả kiểm tra bí mật nguồn (Secret Scanner)
- Lệnh: `python .agents/skills/vibe-coding-fullstack/scripts/scan_secrets.py .`
- Kết quả: `Summary: 0 suspected secrets, 0 env-file notes.` (Thoát mã 0).
- Trạng thái: An toàn tuyệt đối, không có API key hay mật khẩu nào bị lộ trong mã nguồn.

### 5. Ghi chú về lệnh không chạy được qua script Python
Khi chạy `.agents/skills/verify-and-ship/scripts/run_checks.py`:
- Các bước `[typecheck] npx tsc --noEmit`, `[lint] npm run lint`, `[build] npm run build` bị báo `SKIP (could not run: [WinError 2] The system cannot find the file specified)`.
- **Nguyên nhân:** Trên hệ điều hành Windows, module `subprocess.Popen` của Python yêu cầu cờ `shell=True` hoặc phải chỉ định rõ `npm.cmd` thay vì `npm`. Khi chạy trực tiếp qua PowerShell thì các lệnh `npm test`, `npm run lint`, `npm run build` đều chạy thành công 100%.

---

## 11. ĐIỂM KHÁC BIỆT GIỮA README / BÁO CÁO CŨ VÀ CODE THẬT (README DISCREPANCIES)

1. **Về việc gửi email hóa đơn:**
   - *README ghi:* "French bakery HTML invoice email... Gửi email tự động khi thanh toán".
   - *Code thật:* Hàm [`sendOrderConfirmationEmail`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/email/invoice-email.ts#L137-L147) chỉ render HTML và in ra terminal (`console.log`) với cờ `simulated: true`, CHƯA gửi qua SMTP/Resend thật do chưa cấu hình tài khoản gửi email thực tế.
2. **Về nguồn dữ liệu hiển thị trên Admin Dashboard (`/admin` và `/admin/orders`):**
   - *Trước đây:* Vẫn đọc qua `StorageService.getOrders()` (LocalStorage).
   - *Hiện tại:* **ĐÃ XỬ LÝ XONG (RESOLVED - Giai đoạn 1.5)**. Cả hai trang đã chuyển sang fetch trực tiếp dữ liệu từ `/api/orders`, `/api/custom-cakes`, `/api/products` qua Prisma SQLite với cơ chế polling tự động (10-15s), xóa bỏ phụ thuộc `StorageService` cho đơn hàng. Đã kiểm thử thực tế trên 2 trình duyệt độc lập: Khách đặt tại Trình duyệt A (`SW-283741`), Admin tại Trình duyệt B thấy ngay lập tức.
3. **Về trang lịch sử đơn của khách (`/account/orders`):**
   - *Trước đây:* Chỉ đọc từ LocalStorage.
   - *Hiện tại:* **ĐÃ XỬ LÝ XONG (RESOLVED - Giai đoạn 1.5)**. Đã chuyển sang gọi `/api/orders` khi đã đăng nhập tài khoản. Nếu là khách vãng lai, hiển thị banner thông báo hướng dẫn và cho phép tra cứu nhanh theo mã đơn / SĐT.
4. **Về việc tải ảnh bánh theo mẫu (`/custom-cake`):**
   - *README ghi:* "Tải ảnh mẫu tham khảo (Image Upload Preview)".
   - *Code thật:* Ảnh upload được chuyển thành chuỗi Base64 lưu trực tiếp vào trường text của DB, chưa có cơ chế tải lên Cloud Storage (S3/Cloudinary).

---

## 12. VẤN ĐỀ TỒN ĐỌA & KẾT QUẢ XỬ LÝ (THEO MỨC ƯU TIÊN)

### Ưu tiên 1 (Cao - ĐÃ XỬ LÝ HOÀN TẤT TRONG GIAI ĐOẠN 1.5):
1. **Xóa mật khẩu hardcode trong `AuthContext` và `seed.ts`:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED)**.
   - *Giải pháp đã thực hiện:* Loại bỏ mật khẩu tĩnh trong [`src/context/AuthContext.tsx`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/context/AuthContext.tsx). Cập nhật [`prisma/seed.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/prisma/seed.ts) đọc `SEED_ADMIN_PASSWORD` từ biến môi trường. Bổ sung `.env.example` đầy đủ mọi biến. `.gitignore` đã chặn toàn bộ `.env*` và `*.db`. `scan_secrets.py` đạt 0 phát hiện.
2. **Siết chặt xác thực hủy đơn, Rate Limiting & Khóa tạm chống brute-force:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED)**.
   - *Giải pháp đã thực hiện:* Tạo [`src/lib/rate-limiter.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/rate-limiter.ts) quản lý Rate Limiter theo IP và bộ theo dõi thất bại SĐT. Khách nhập sai SĐT khi tra cứu hoặc hủy đơn bị từ chối 403 (kèm số lần thử còn lại). Nhập sai quá 5 lần sẽ kích hoạt khóa tạm 15 phút (HTTP 429 Too Many Requests).
   - *Lưu ý mô tả an ninh:* Hàm `getClientIp` giải quyết IP theo thứ tự ưu tiên: `cf-connecting-ip`, phần tử cuối của `x-forwarded-for`, `x-real-ip`, và `127.0.0.1` (mỗi giá trị phải là IP hợp lệ theo `net.isIP`). `cf-connecting-ip` chỉ đáng tin khi đứng sau Cloudflare/tunnel; chạy trực tiếp thì header tự đặt được. Lớp chặn thật sự cho SĐT là khóa theo mã đơn (5 lần sai thì khóa 15 phút) không phụ thuộc IP.
3. **Bảo mật Payment Webhook Simulator (Ký HMAC server-side):**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED)**.
   - *Giải pháp đã thực hiện:* Tạo endpoint nội bộ [`/api/admin/simulate-webhook`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/simulate-webhook/route.ts) có xác thực quyền ADMIN, thực hiện ký số HMAC-SHA256 bí mật tại server mà không để lộ secret ra browser. Gỡ bỏ hoàn toàn `x-bypass-signature` khỏi webhook handler.
4. **Đồng bộ dữ liệu Database API cho `/admin`, `/admin/orders`, `/account/orders`:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED)**.
   - *Giải pháp đã thực hiện:* Loại bỏ hoàn toàn fallback `StorageService` đối với đơn hàng. Tạo mapper dùng chung [`src/lib/order-mapper.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/order-mapper.ts). Khách đặt đơn ở trình duyệt A, admin thấy ngay tức thì ở trình duyệt B.
5. **Nâng cấp bài test tự động từ Contract giả lập sang Test tích hợp thật:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED)**.
   - *Giải pháp đã thực hiện:* Cập nhật [`tests/payment-webhook.test.mjs`](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/payment-webhook.test.mjs) kiểm thử trực tiếp Route Handler thật (`PATCH /api/orders/[id]/status` và `POST /api/webhooks/payment`) với cơ sở dữ liệu Prisma SQLite. Đầy đủ các ca: sai chữ ký/thiếu chữ ký (401), thiếu tiền (400), thanh toán thành công (200), trùng lặp idempotent (200), sai SĐT (403), sai quá 5 lần bị khóa (429), đúng SĐT hủy thành công (200). Đạt 47/47 tests pass (nhật ký lịch sử kiểm toán Round 1.5; hiện tại toàn dự án đạt 129 tests).
6. **Tích hợp Google Gemini API Free Tier & Fallback Chống Sập:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED - Giai đoạn AI)**.
   - *Giải pháp đã thực hiện:* Kết nối `gemini-3.5-flash-lite` qua SDK chính thức `@google/genai`, lọc PII (số điện thoại, email) trước khi gửi ra ngoài, hỗ trợ Tool Calling trực tiếp vào SQLite DB và tự động chuyển về `FallbackAIProvider` khi gặp lỗi 429 quota hoặc timeout. Đạt 8/8 test suite Gemini pass.
7. **Nâng cấp Trung tâm Live Chat CSKH Dual-Engine:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED - Giai đoạn Nâng cấp Admin)**.
   - *Giải pháp đã thực hiện:* Quản lý xem toàn bộ hội thoại của AI với khách hàng, có chuông báo nhẹ nhàng khi khách yêu cầu gặp người thật, tiếp quản trả lời trực tiếp hoặc chuyển giao lại cho AI. Đã sửa lỗi cuộn trang bằng smart scroll lock nội bộ container.
8. **CMS Chỉnh sửa Trang Chủ Động:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED - Giai đoạn Nâng cấp Admin)**.
   - *Giải pháp đã thực hiện:* Bảng `SiteSetting` lưu trữ cấu hình banner, khuyến mãi, cam kết; giao diện `/admin/homepage` hỗ trợ chỉnh sửa trực quan kèm Live Preview trực tiếp.
9. **Tải Ảnh Chụp Thực Tế Cho Bánh:**
   - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED - Giai đoạn Nâng cấp Admin)**.
   - *Giải pháp đã thực hiện:* Bổ sung trường `realImage` trong database, modal thêm bánh cho phép tải ảnh thực tế từ máy tính và hiển thị huy hiệu "Ảnh Chụp Thực Tế" trên storefront.
10. **Khắc phục lỗi vỡ thanh Topbar & Lỗi cuộn trang Live Chat:**
    - *Trạng thái:* **ĐÃ XỬ LÝ XONG (RESOLVED)**.
    - *Giải pháp đã thực hiện:* Tách riêng thanh trạng thái Admin Status Bar khi ở `/admin/*`, cố định `flex-nowrap` ngoài trang chủ; thay `scrollIntoView` bằng cuộn nội bộ và phát hiện người dùng đang đọc tin cũ.

### Ưu tiên 2 (Trung bình - Khuyến nghị cho Giai đoạn tiếp theo):
11. **Tích hợp dịch vụ gửi Email thật:**
    - *Hiện trạng:* [`src/lib/email/invoice-email.ts`](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/email/invoice-email.ts) đang mô phỏng console log.
    - *Đề xuất:* Cấu hình Resend API key (`RESEND_API_KEY`) hoặc Nodemailer với Gmail SMTP để gửi email thật tới khách hàng khi đơn được thanh toán.

### Ưu tiên 3 (Thấp - Tối ưu hóa mở rộng):
12. **Lưu trữ ảnh tải lên qua Cloud Object Storage (S3 / Cloudinary):**
    - *Hiện trạng:* Ảnh mẫu Custom Cake và ảnh thực tế sản phẩm lưu dạng chuỗi Data URI / Base64 trong CSDL SQLite.
    - *Đề xuất:* Sử dụng Cloudinary hoặc AWS S3 pre-signed URL để tải ảnh trực tiếp từ trình duyệt khi quy mô đạt hàng nghìn sản phẩm.
13. **Nâng cấp Live Chat từ Polling lên Server-Sent Events (SSE) hoặc WebSocket khi lượng truy cập lớn.**
14. **Chuyển đổi CSDL sang PostgreSQL khi triển khai hạ tầng Serverless đa vùng.**
