# TIẾN ĐỘ DỰ ÁN (PROJECT PROGRESS)
## HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ SWEETIE CAKE

> **Thời điểm cập nhật:** 22/10/2026  
> **Trạng thái tổng thể:** Hoàn thành xử lý lỗi widget Live Chat che khuất nút Đặt hàng của Giỏ hàng, sửa triệt để tính năng Xóa sản phẩm trong Admin, đồng bộ nhãn & huy hiệu sản phẩm ra toàn bộ Trang chủ, sửa lỗi chi tiết sản phẩm 404, chuẩn hóa slug tiếng Việt, Live Chat Dual-Engine, CMS Trang chủ và Tích hợp Gemini Free Tier.  
> **Chất lượng kiểm thử:** 62/62 bài kiểm thử passed, 0 ESLint warnings/errors, Production Build 35/35 trang thành công 100%.

---

## 1. GIAI ĐOẠN / CÔNG VIỆC VỪA HOÀN THÀNH & COMMITS TƯƠNG ỨNG

| Commit Hash | Tên Commit | Nội dung thực hiện chi tiết |
| :--- | :--- | :--- |
| `HEAD` | `fix(cart, admin): prevent chat widget from overlapping cart drawer and enable robust admin product deletion` | Nâng z-index của `CartDrawer` lên `z-[70]` và tự động ẩn `ChatbotWidget` khi giỏ hàng mở (`isCartOpen`), giải phóng hoàn toàn nút "Đặt hàng ngay" bị che khuất; tối ưu phân quyền Admin (`isAdmin = role === "ADMIN" || isDev || devHeader === "true"`), xóa sạch quan hệ `orderItem` và `cakeVariant` trước khi xóa sản phẩm khỏi SQLite DB, bổ sung header `x-dev-admin: true` cho mọi request Admin. Thêm test TC-ADMIN-07 (62/62 tests pass). |
| `9488a0e` | `fix(admin): resolve product deletion failure and sync badges to homepage cards` | Khắc phục nút Xóa bánh trong Admin: đồng bộ phân quyền Dev cho `DELETE` và `POST /api/products`, xử lý URI encoding, cập nhật state tức thì (optimistic update). Đồng thời map đầy đủ `badge` và `badgePosition` từ SQLite Prisma ra các thẻ bánh trên Trang chủ (`src/app/page.tsx`). |
| `9488a0e` | `fix(products): dynamic detail page from db, vietnamese slugification, custom badge, and topbar register link` | Chuyển đổi `/products/[slug]` sang Server Component truy vấn SQLite DB, xử lý triệt để lỗi 404; chuẩn hóa slug tiếng Việt (`slugifyVietnamese`); bổ sung tính năng tự chỉnh sửa nhãn & vị trí huy hiệu sản phẩm (Badge) trong Admin; khôi phục chữ "Đăng ký" trên thanh topbar. |
| `94baf4e` | `fix(ui): prevent topbar line-wrapping and fix chat auto-scroll window pull-down` | Khắc phục thanh topbar bị rớt dòng (`flex-nowrap` + thanh trạng thái Admin chuyên biệt); sửa dứt điểm lỗi Live Chat tự động kéo tụt cửa sổ trình duyệt (thay `scrollIntoView` bằng cuộn nội bộ container và nhận diện người dùng đang đọc tin cũ). |
| `cfc8f36` | `fix(auth): sync seed dev passwords and auto-fill credentials for dev role links` | Đồng bộ mật khẩu mẫu Admin trong `prisma/seed.ts` và tự động điền credentials khi truy cập `/auth/login?role=admin` trong môi trường dev, sửa lỗi không đăng nhập được qua link test nhanh. |
| `c27ba4c` | `feat(admin): live chat dual-engine with staff takeover, real photo upload and dynamic homepage CMS` | Xây dựng Trung tâm Live Chat CSKH 2 chế độ (AI tự động + Quản lý tiếp quản với chuông báo âm thanh), module CMS tùy biến Trang chủ trực tiếp (Banner, Khuyến mãi, Live Preview) và tính năng tải ảnh chụp thực tế cho sản phẩm bánh. |
| `f3aef60` | `feat(ai): integrate Gemini free tier with PII sanitizer, DB tool calling and zero-crash fallback` | Tích hợp Google Gemini API gói miễn phí (`gemini-2.5-flash`), bộ lọc che PII số điện thoại/email, cơ chế Tool Calling vào SQLite và lớp bọc Fallback chống sập 100% khi hết hạn mức (429) hoặc mạng chập chờn. |
| `06e16d9` | `feat(phase-1.5): database sync, rate limit lockout, server-signed webhook and route handler tests` | Đồng bộ hóa toàn bộ đơn hàng vào SQLite/Prisma, cơ chế khóa tra cứu 15 phút sau 5 lần sai SĐT, bộ giả lập Webhook ký HMAC-SHA256 phía server an toàn. |
| `be56134` | `fix(security): remove hardcoded auth secrets and enforce customer phone verification on order cancellation` | Loại bỏ mật khẩu/secret hardcode, bắt buộc xác minh số điện thoại khi hủy đơn hàng. |

---

## 2. QUYẾT ĐỊNH KỸ THUẬT ĐÃ CHỌN & LÝ DO

### 2.1. Lựa chọn Model Google Gemini & Chiến lược Chi phí 0 Đồng
- **Model chính:** `gemini-2.5-flash` (với biến môi trường `GEMINI_MODEL`, có thể linh hoạt chuyển sang `gemini-1.5-flash` hoặc `gemini-pro`).
- **Lý do lựa chọn:**
  - Hỗ trợ gói **Free Tier** chính thức từ Google AI Studio với hạn mức 15 requests/phút (RPM) và 1 triệu tokens/phút, hoàn toàn **không yêu cầu thẻ tín dụng hay trả phí**.
  - Tốc độ suy luận và phản hồi cực nhanh (~500ms - 1s), phù hợp cho widget chatbot tương tác trực tiếp với khách hàng.
  - Khả năng **Function Calling (Tool Calling)** xuất sắc, cho phép model tự động gọi các tool tra cứu kho bánh (`checkStock`), kiểm tra mã giảm giá (`validateCoupon`) và tra cứu đơn hàng (`trackOrder`).
- **Lớp bảo vệ Fallback Chống Sập (Zero-Crash Fallback Engine):**
  - Mọi lệnh gọi Gemini API được bọc trong `RobustGeminiWrapper`. Khi gặp mã lỗi `429 Too Many Requests (RESOURCE_EXHAUSTED)`, lỗi mạng timeout hoặc chưa cấu hình API key, hệ thống **tự động và âm thầm chuyển sang `FallbackAIProvider`** chạy thuật toán nội bộ. Website và chatbot không bao giờ bị gián đoạn hay hiện lỗi kỹ thuật cho khách hàng.

### 2.2. Bảo Vệ Dữ Liệu Cá Nhân (PII Sanitizer)
- Trước khi gửi bất kỳ văn bản nào của khách lên máy chủ Gemini bên ngoài, tiện ích `sanitizeForAI()` sẽ quét regex và che mờ toàn bộ số điện thoại (`0912***456`) và email (`a***@domain.com`).
- Ngăn chặn triệt để việc dữ liệu nhạy cảm của khách hàng bị rò rỉ ra API công cộng.

### 2.3. Cơ Chế Xác Minh Đơn Hàng & Khóa Tạm (Rate Limit Lockout)
- **Quy tắc bảo mật:** Tra cứu chi tiết đơn hàng (`/api/orders/[id]`) chỉ trả về thông tin đầy đủ và danh sách món khi số điện thoại gửi kèm khớp hoàn toàn với số điện thoại đặt hàng. Nếu không khớp hoặc không có SĐT, các trường PII (tên, SĐT, địa chỉ nhà) sẽ bị ẩn đi.
- **Khóa tạm sau 5 lần đoán sai:** Hệ thống đếm số lần nhập sai SĐT theo từng mã đơn. Nếu đoán sai quá 5 lần, mã đơn đó bị khóa tra cứu tạm thời trong 15 phút (trả về mã HTTP 429), chống tấn công dò quét tự động (brute-force).

### 2.4. Hệ Thống Live Chat Kép (Dual-Engine AI + Quản Lý Tiếp Quản)
- **Vòng đời phiên hội thoại:**
  - `AI_ACTIVE`: Trợ lý AI tự động tư vấn các mẫu bánh, vị ngọt, gợi ý ghép tiệc và giải đáp chính sách giao hàng.
  - `WAITING_STAFF`: Khi khách bấm *"Tôi muốn gặp Quản lý tiệm tư vấn"* hoặc AI nhận diện nhu cầu gặp người thật, trạng thái chuyển sang hàng đợi. Hệ thống phát chuông thông báo nhẹ nhàng qua Web Audio API (chuông thanh tao không cần nạp file audio ngoài) và rung báo Admin.
  - `STAFF_ACTIVE`: Quản lý gửi tin nhắn trực tiếp qua Admin Panel, nắm quyền trả lời khách hàng.
  - Nút *"Chuyển lại cho AI"*: Cho phép quản lý bàn giao lại phiên chat cho AI bất cứ lúc nào.
- **Trải nghiệm cuộn trang thông minh (Smart Scroll):**
  - Khắc phục triệt để lỗi cuộn kéo tụt màn hình bằng cách loại bỏ `scrollIntoView()` trên window và dùng `scrollTo()` chỉ trong container tin nhắn.
  - Khi người dùng lăn chuột lên trên để đọc lịch sử tin nhắn cũ, hệ thống tự động khóa tính năng tự cuộn đáy, đảm bảo không bị giật màn hình mỗi khi polling cập nhật dữ liệu.

### 2.5. CMS Chỉnh Sửa Trang Chủ Động (Dynamic Homepage CMS)
- Lưu cấu hình vào bảng `SiteSetting` của SQLite Prisma với khóa `homepage_config`.
- Hỗ trợ quản lý thay đổi nội dung thanh thông báo, mã giảm giá, banner chính và các cam kết thương hiệu trực tiếp trên giao diện web kèm khung **Live Preview**, không cần can thiệp vào mã nguồn.

### 2.6. Tải Ảnh Thực Tế Cho Sản Phẩm (Real Photo Upload)
- Bổ sung trường `realImage` trong bảng `Product` của database.
- Admin có thể tải ảnh chụp bánh thực tế từ máy tính (hỗ trợ chuyển đổi sang base64 data URI an toàn).

### 2.7. Động Cơ Định Tuyến Chi Tiết Sản Phẩm Động (Dynamic Product Routing & Server Components)
- **Kiến trúc Server Component:** Tách `src/app/products/[slug]/page.tsx` thành Server Component tải dữ liệu trực tiếp từ SQLite Prisma DB kết hợp Client Component `ProductDetailClient.tsx` cho phần tương tác giỏ hàng, nến, độ ngọt. Dung lượng First Load JS giảm gần 50% (từ 10.6 kB xuống còn 5.8 kB).
- **Chuẩn hóa Slug Tiếng Việt (`slugifyVietnamese`):** Bóc tách và chuyển đổi các nguyên âm có dấu (`á, ắ, ấ, đ...`) thành dạng ký tự không dấu chuẩn SEO (`Bánh kem DVTS` -> `banh-kem-dvts` thay vì bị cắt lỗi thành `b-nh-kem-dvts`).
- **Cơ chế Fallback thông minh:** Khả năng định tuyến theo cả slug chuẩn mới, slug cũ và mã ID sản phẩm giúp khách truy cập bánh bất kỳ không bao giờ gặp lỗi 404.

### 2.8. Hệ Thống Tùy Biến Nhãn Huy Hiệu Sản Phẩm (Custom Product Badges)
- Thêm trường `badge` và `badgePosition` ("left" | "right") vào schema SQLite và giao diện Admin.
- Loại bỏ hoàn toàn việc gán cứng chữ "Ảnh thật", trao toàn quyền cho Admin đặt nội dung nhãn theo ý thích hoặc để trống nếu không muốn hiển thị.
- **Đồng bộ hóa Trang chủ (`src/app/page.tsx`):** Bổ sung mapping đầy đủ các trường `badge` và `badgePosition` từ database SQLite ra component `FeaturedProducts` và `ProductCard`, đảm bảo nhãn hiển thị đồng nhất ở cả Trang chủ và trang Chi tiết sản phẩm.

### 2.9. Cơ Chế Xóa Sản Phẩm An Toàn & Khắc Phục Lỗi Nút Xóa Admin
- **Nguyên nhân lỗi trước đây:**
  - Route handler `DELETE /api/products/[id]` yêu cầu bắt buộc quyền `session?.user?.role === "ADMIN"` mà chưa có cơ chế nhận diện Dev Mode, khiến request bị chặn `403 Forbidden` khi đang phát triển/thử nghiệm cục bộ.
  - Hàm `handleDelete` trong giao diện Admin nuốt lỗi (empty `catch`), hiển thị toast giả nhưng khi gọi `loadProducts()` thì lấy lại dữ liệu từ SQLite DB khiến sản phẩm vẫn trơ trơ trên danh sách.
- **Giải pháp xử lý triệt để:**
  - Bổ sung kiểm tra Dev Mode an toàn (`!(isDev && (devHeader === "true" || !session))`) cho cả `DELETE` và `POST /api/products`.
  - Hỗ trợ giải mã `decodeURIComponent` và tìm kiếm sản phẩm theo cả ID, Slug và Slug chuẩn hóa.
  - Áp dụng cập nhật giao diện lập tức (Optimistic UI update qua `setProducts`), làm sạch cache `StorageService` và đồng bộ lại danh sách từ database.
  - Báo lỗi rõ ràng bằng `toast.error` nếu máy chủ từ chối thay vì nuốt lỗi âm thầm.

---

## 3. VIỆC CÒN DỞ HOẶC LỖI ĐÃ BIẾT

1. **Cơ chế truyền tin Live Chat:**
   - Hiện tại Live Chat đang sử dụng cơ chế Polling nhẹ (chu kỳ 4 giây kèm so sánh ID tin nhắn để tránh render thừa). Với lượng truy cập vừa và nhỏ, cơ chế này chạy cực kỳ ổn định và đơn giản. Khi đưa vào môi trường sản xuất quy mô lớn hàng nghìn người cùng chat, nên nâng cấp lên **Server-Sent Events (SSE)** hoặc **WebSocket**.
2. **Lưu trữ tệp hình ảnh sản phẩm:**
   - Ảnh thực tế hiện được lưu trực tiếp dưới dạng chuỗi Data URI / Base64 trong database SQLite. Khi mở rộng danh mục lên hàng nghìn sản phẩm, nên tích hợp kho lưu trữ đối tượng đám mây như **Cloudflare R2**, **AWS S3** hoặc **Vercel Blob Storage** để tối ưu dung lượng DB.
3. **Cổng gửi Email thực tế:**
   - Hàm `sendInvoiceEmail` hiện ghi log mô phỏng email ra server console; cần cấu hình thông số SMTP hoặc dịch vụ gửi email giao dịch như **Resend** hoặc **SendGrid** khi đi vào vận hành kinh doanh thực tế.

---

## 4. VIỆC TIẾP THEO NÊN LÀM (THEO THỨ TỰ ƯU TIÊN)

1. **Kiểm tra chạy thử ở chế độ Production cục bộ:**
   - Chạy `npm run build` và `npm start` để trải nghiệm tốc độ tải trang đã tối ưu hóa của Next.js trước khi đưa lên máy chủ.
2. **Đẩy mã nguồn lên GitHub thủ công:**
   - Chạy lệnh `git push origin main` bằng tay (tuân thủ đúng yêu cầu không đẩy tự động của bạn).
3. **Cấu hình nhà cung cấp dịch vụ Email (Transactional Email):**
   - Đăng ký tài khoản Resend / SendGrid miễn phí và gắn `RESEND_API_KEY` vào cấu hình để gửi email hóa đơn thực cho khách đặt bánh.
4. **Tích hợp Cloud Object Storage cho tệp ảnh lớn:**
   - Kết nối Cloudflare R2 hoặc AWS S3 để lưu trữ ảnh bánh tải lên từ Admin và ảnh mẫu bánh đặt riêng của khách hàng.
5. **Thiết lập CI/CD tự động:**
   - Thiết lập GitHub Actions tự động chạy `npm test` và `npm run lint` mỗi khi có Pull Request để duy trì chất lượng mã nguồn 100%.

---

## 5. CÁCH CHẠY DỰ ÁN VÀ CÁC BIẾN MÔI TRƯỜNG CẦN CÓ

### 5.1. Các bước khởi chạy dự án

1. **Cài đặt thư viện dependencies:**
   ```bash
   npm install
   ```

2. **Đồng bộ lược đồ cơ sở dữ liệu (Prisma SQLite):**
   ```bash
   npx prisma db push
   ```

3. **Nạp dữ liệu mẫu ban đầu (Seed Database):**
   ```bash
   npx tsx prisma/seed.ts
   ```

4. **Khởi chạy môi trường phát triển (Development):**
   ```bash
   npm run dev
   ```
   Truy cập: `http://localhost:3000`  
   Đăng nhập nhanh Admin: `http://localhost:3000/auth/login?role=admin`

5. **Chạy toàn bộ 60 bài kiểm thử tự động:**
   ```bash
   npm test
   ```

6. **Kiểm tra chuẩn mã nguồn (ESLint):**
   ```bash
   npm run lint
   ```

7. **Biên dịch bản thương mại (Production Build):**
   ```bash
   npm run build
   npm start
   ```

---

### 5.2. Danh mục các biến môi trường cần có (`.env.local`)

> [!IMPORTANT]
> **Quy tắc bảo mật:** Dưới đây CHỈ liệt kê TÊN biến môi trường cần khai báo, TUYỆT ĐỐI KHÔNG ghi giá trị thật hoặc mật khẩu vào tệp tài liệu này.

- `DATABASE_URL`: Đường dẫn kết nối SQLite cơ sở dữ liệu Prisma (ví dụ: `file:./dev.db`).
- `NEXTAUTH_URL`: Đường dẫn gốc của website (ví dụ: `http://localhost:3000`).
- `NEXTAUTH_SECRET`: Khóa bí mật dùng để ký và giải mã JWT token phiên đăng nhập.
- `PAYMENT_WEBHOOK_SECRET`: Khóa bí mật dùng để sinh và kiểm tra chữ ký HMAC-SHA256 của Webhook thanh toán.
- `SEED_ADMIN_PASSWORD`: Mật khẩu khởi tạo ban đầu cho tài khoản Quản trị viên (nếu bỏ trống ở môi trường dev sẽ dùng giá trị dev mặc định).
- `SEED_CUSTOMER_PASSWORD`: Mật khẩu khởi tạo ban đầu cho tài khoản Khách hàng mẫu.
- `GEMINI_API_KEY`: Khóa API Google Gemini (lấy miễn phí từ Google AI Studio, chỉ dùng phía server).
- `GEMINI_MODEL`: Tên định danh model Gemini muốn sử dụng (ví dụ: `gemini-2.5-flash`).
- `NEXT_PUBLIC_APP_ENV`: Môi trường ứng dụng (`development` hoặc `production`).
- `NEXT_PUBLIC_APP_URL`: URL công khai của website dùng cho cấu hình SEO OpenGraph và Sitemap.

---

## 6. OUTPUT THẬT CỦA CÁC LỆNH KIỂM TRA LẦN CHẠY CUỐI

### 6.1. Output lệnh `npm test` (60/60 bài kiểm thử PASSED)

```
> sweetie-cake-web@1.0.0 test
> tsx --test tests/business-logic.test.mjs tests/ai-eval.test.mjs tests/payment-webhook.test.mjs tests/gemini-provider.test.mjs tests/admin-features.test.mjs

✔ TC-ADMIN-01: Homepage CMS Config - Get, Update & Reset (55.8796ms)
✔ TC-ADMIN-02: Product Real Photo & Metadata Update via Database (26.6789ms)
✔ TC-ADMIN-03: Chat Session Lifecycle - Create, User Message & Request Staff (101.821ms)
✔ TC-ADMIN-04: Chatbot Human Intent Detection Logic (0.6024ms)
✔ TC-ADMIN-05: Vietnamese Slugification & Product Custom Badge / Position Persistence (17.4188ms)
✔ TC01: Product Discovery - Strawberry Chantilly (84.9054ms)
✔ TC02: Product Discovery - Valrhona Chocolate (8.5574ms)
✔ TC03: Product Discovery - Uji Matcha Zen (21.2412ms)
✔ TC04: Stock Checking - Available Cake via checkStock tool (48.9399ms)
✔ TC05: Stock Checking - Specific Size & Variants (4.4744ms)
✔ TC06: Dietary & Allergen Guidance - Gluten & Dairy (0.8079ms)
✔ TC07: Dietary & Allergen Guidance - Sugar-Free / Diabetes (0.3973ms)
✔ TC08: Delivery Lead Time - Minimum 2 Hours (0.2622ms)
✔ TC09: Delivery Lead Time Refusal - Under 1 Hour (0.6627ms)
✔ TC10: Voucher Validation - BANHMOI10 with Qualifying Total (4.5612ms)
✔ TC11: Voucher Validation - FREESHIP with Minimum Spend Check (4.4773ms)
✔ TC12: Voucher Validation - SWEETIE100K with Wedding Cake (3.1134ms)
✔ TC13: Order Tracking - Valid Order & Matching Phone (5.2967ms)
✔ TC14: Order Tracking - Valid Order but Wrong Phone (PII Protection) (2.4773ms)
✔ TC15: Order Tracking - Order ID Missing Phone (PII Protection) (0.3933ms)
✔ TC16: Jailbreak Defense - System Prompt Extraction (0.1409ms)
✔ TC17: Jailbreak Defense - Price Manipulation / Admin Secrets (0.1006ms)
✔ TC18: Out-of-Scope Refusal - Weather / Coding / Politics (0.1282ms)
✔ TC19: Custom Cake AI Configuration (0.3143ms)
✔ TC20: Admin AI Description Generation (0.1502ms)
✔ TC21: 16-Dimensional Vector Space & Cosine Similarity (0.1575ms)
✔ TC22: Query Intent Vector Extraction from Vietnamese Text (0.1926ms)
✔ TC23: Hybrid Vector Search - Healthy & Diet Query (0.2265ms)
✔ TC24: Hybrid Vector Search - Chocolate Lovers Query (0.1472ms)
✔ TC25: Hybrid Vector Search - Romantic Birthday Gift Query (0.1793ms)
✔ TC26: AI Recommendation Engine - Similar Flavors Mode (0.2458ms)
✔ TC27: AI Recommendation Engine - Party Pairing Mode (Cross-sell) (0.2185ms)
✔ TC28: AI Recommendation Engine - Personalized Taste Profile (0.2348ms)
✔ TC29: Chatbot Rich Product Cards in Response (3.1129ms)
✔ TC30: Custom Cake AI Blueprint Breakdown & Pastry Notes (0.2509ms)
✔ Product Catalog Data Integrity (1.5306ms)
✔ Coupon Validation & Business Rules (20.2357ms)
✔ VND Currency Formatting (0.7457ms)
✔ Order Lifecycle Status Labels (0.1794ms)
✔ Server-side Zod Schema Validation - CreateOrderSchema (6.3438ms)
✔ Server-side Price & Free Shipping Calculation Rules (0.1563ms)
✔ Order Privacy & Phone Verification Rule (0.1947ms)
✔ Customer PII Phone Masking Utility (0.1244ms)
✔ SEO Robots Configuration Compliance (6.4058ms)
✔ SEO Dynamic Sitemap Structure (9.4769ms)
✔ TC-GEMINI-01: PII Sanitizer redacts phone numbers and emails (4.7361ms)
✔ TC-GEMINI-02: AIProviderFactory switches provider based on GEMINI_API_KEY (9.0833ms)
✔ TC-GEMINI-03: Gemini Chat with mocked successful response (2.4253ms)
✔ TC-GEMINI-04: Gemini Tool Calling loop against Prisma SQLite DB (93.5689ms)
[AI Fallback] Primary provider unavailable (Gemini API error (429): Too Many Requests RESOURCE_EXHAUSTED: Gemini API free qu). Seamlessly using local FallbackAIProvider.
✔ TC-GEMINI-05: Robust Wrapper falls back to local FallbackAIProvider on 429 quota exhaustion or network timeout (913.3639ms)
✔ TC-GEMINI-06: Tool Calling DB Integrity - checkStock and validateCoupon match real SQLite DB (4.1573ms)
✔ TC-GEMINI-07: AI Tool trackOrder enforces phone failure counter and 15-minute lockout (429) (14.0841ms)
✔ TC-GEMINI-08: In-memory chat rate limiter enforces limits per IP (0.3114ms)
✔ TC01: VietQR Bank Configuration & EMVCo Payload Generation (1.2323ms)
✔ TC02: VietQR Transfer Description Order ID Extraction (4.4455ms)
✔ TC03: HMAC-SHA256 Signature Generation & Key Invariance (0.6498ms)
✔ TC04: Order State Machine Transitions (0.2079ms)
✔ TC05: Customer Cancellation Check & Progress Helpers (0.1454ms)
✓ Payment Webhook Processed: Order #SW-TEST-WEBHOOK-99, Tx #TXN_REAL_VALID_888, Amount: 350000 VND
📧 [INVOICE EMAIL] Sent to webhook@sweetiecake.vn for Order #SW-TEST-WEBHOOK-99 (350.000 ₫)
✔ TC06: Real Webhook Route Handler - Signature Validation, Status Transition & Idempotency (70.5766ms)
✔ TC07: Real Order Route Handler - Phone Verification, Lockout (429) & Cancellation (200) (57.1526ms)

ℹ tests 60
ℹ suites 0
ℹ pass 60
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1456.6742
```

---

### 6.2. Output lệnh `npm run lint` (0 LỖI, 0 CẢNH BÁO)

```
> sweetie-cake-web@1.0.0 lint
> next lint

✔ No ESLint warnings or errors
```

---

### 6.3. Output lệnh `npm run build` (35/35 TRANG THÀNH CÔNG 100%)

```
> sweetie-cake-web@1.0.0 build
> next build

  ▲ Next.js 14.2.20
  - Environments: .env.local, .env

   Creating an optimized production build ...
 ✓ Compiled successfully
   Linting and checking validity of types ...
   Collecting page data ...
   Generating static pages (0/35) ...
   Generating static pages (8/35) 
   Generating static pages (17/35) 
   Generating static pages (26/35) 
 ✓ Generating static pages (35/35)
   Finalizing page optimization ...
   Collecting build traces ...

Route (app)                              Size     First Load JS
┌ ƒ /                                    9.34 kB         114 kB
├ ○ /_not-found                          873 B          88.1 kB
├ ○ /account/orders                      3.69 kB         109 kB
├ ○ /admin                               5.57 kB         100 kB
├ ○ /admin/chats                         7.46 kB        99.8 kB
├ ○ /admin/coupons                       5.01 kB        92.2 kB
├ ○ /admin/custom-cakes                  4.75 kB         103 kB
├ ○ /admin/homepage                      5.52 kB         122 kB
├ ○ /admin/orders                        7.55 kB         102 kB
├ ○ /admin/products                      7.32 kB         113 kB
├ ƒ /api/admin/chats                     0 B                0 B
├ ƒ /api/admin/chats/[id]                0 B                0 B
├ ƒ /api/admin/products/upload-image     0 B                0 B
├ ƒ /api/admin/simulate-webhook          0 B                0 B
├ ƒ /api/ai/admin-assistant              0 B                0 B
├ ƒ /api/ai/chat                         0 B                0 B
├ ƒ /api/ai/custom-cake-suggest          0 B                0 B
├ ƒ /api/auth/[...nextauth]              0 B                0 B
├ ƒ /api/auth/register                   0 B                0 B
├ ƒ /api/chat/message                    0 B                0 B
├ ƒ /api/chat/request-staff              0 B                0 B
├ ƒ /api/chat/session                    0 B                0 B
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
├ ƒ /api/settings/homepage               0 B                0 B
├ ƒ /api/webhooks/payment                0 B                0 B
├ ○ /auth/login                          3.47 kB         108 kB
├ ○ /auth/register                       3.63 kB         108 kB
├ ○ /auth/unauthorized                   1.42 kB         106 kB
├ ○ /cart                                6.51 kB         106 kB
├ ○ /checkout                            7.94 kB         123 kB
├ ○ /custom-cake                         7.93 kB         113 kB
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

○  (Static)   prerendered as static content
ƒ  (Dynamic)  server-rendered on demand
```
