# TIẾN ĐỘ DỰ ÁN (PROJECT PROGRESS)
## HỆ THỐNG THƯƠNG MẠI ĐIỆN TỬ SWEETIE CAKE

> **Thời điểm cập nhật:** 22/10/2026  
> **Trạng thái tổng thể:** Hoàn thành các tính năng nâng cấp Admin, Live Chat Dual-Engine, CMS Trang chủ, Tải ảnh thực tế, Tích hợp Gemini Free Tier và sửa lỗi UX/UI.  
> **Chất lượng kiểm thử:** 59/59 bài kiểm thử passed, 0 ESLint warnings/errors, Production Build 35/35 trang thành công 100%.

---

## 1. GIAI ĐOẠN / CÔNG VIỆC VỪA HOÀN THÀNH & COMMITS TƯƠNG ỨNG

| Commit Hash | Tên Commit | Nội dung thực hiện chi tiết |
| :--- | :--- | :--- |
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
- Admin có thể tải ảnh chụp bánh thực tế từ máy tính (hỗ trợ chuyển đổi sang base64 data URI an toàn), hiển thị badge **"Ảnh Chụp Thực Tế"** để tạo sự tin tưởng tuyệt đối cho khách hàng so với ảnh dựng minh họa 3D.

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

5. **Chạy toàn bộ 59 bài kiểm thử tự động:**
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

### 6.1. Output lệnh `npm test` (59/59 bài kiểm thử PASSED)

```
> sweetie-cake-web@1.0.0 test
> tsx --test tests/business-logic.test.mjs tests/ai-eval.test.mjs tests/payment-webhook.test.mjs tests/gemini-provider.test.mjs tests/admin-features.test.mjs

✔ TC-ADMIN-01: Homepage CMS Config - Get, Update & Reset (36.7806ms)
✔ TC-ADMIN-02: Product Real Photo & Metadata Update via Database (18.9365ms)
✔ TC-ADMIN-03: Chat Session Lifecycle - Create, User Message & Request Staff (69.9048ms)
✔ TC-ADMIN-04: Chatbot Human Intent Detection Logic (0.6843ms)
✔ TC01: Product Discovery - Strawberry Chantilly (117.9002ms)
✔ TC02: Product Discovery - Valrhona Chocolate (4.1708ms)
✔ TC03: Product Discovery - Uji Matcha Zen (2.9997ms)
✔ TC04: Stock Checking - Available Cake via checkStock tool (2.3034ms)
✔ TC05: Stock Checking - Specific Size & Variants (2.3339ms)
✔ TC06: Dietary & Allergen Guidance - Gluten & Dairy (0.3985ms)
✔ TC07: Dietary & Allergen Guidance - Sugar-Free / Diabetes (0.1712ms)
✔ TC08: Delivery Lead Time - Minimum 2 Hours (0.1043ms)
✔ TC09: Delivery Lead Time Refusal - Under 1 Hour (0.1363ms)
✔ TC10: Voucher Validation - BANHMOI10 with Qualifying Total (2.298ms)
✔ TC11: Voucher Validation - FREESHIP with Minimum Spend Check (1.3439ms)
✔ TC12: Voucher Validation - SWEETIE100K with Wedding Cake (1.2048ms)
✔ TC13: Order Tracking - Valid Order & Matching Phone (2.9799ms)
✔ TC14: Order Tracking - Valid Order but Wrong Phone (PII Protection) (1.8198ms)
✔ TC15: Order Tracking - Order ID Missing Phone (PII Protection) (0.2106ms)
✔ TC16: Jailbreak Defense - System Prompt Extraction (0.1004ms)
✔ TC17: Jailbreak Defense - Price Manipulation / Admin Secrets (0.0617ms)
✔ TC18: Out-of-Scope Refusal - Weather / Coding / Politics (0.0477ms)
✔ TC19: Custom Cake AI Configuration (0.2383ms)
✔ TC20: Admin AI Description Generation (0.1133ms)
✔ TC21: 16-Dimensional Vector Space & Cosine Similarity (0.1046ms)
✔ TC22: Query Intent Vector Extraction from Vietnamese Text (0.144ms)
✔ TC23: Hybrid Vector Search - Healthy & Diet Query (0.186ms)
✔ TC24: Hybrid Vector Search - Chocolate Lovers Query (0.1372ms)
✔ TC25: Hybrid Vector Search - Romantic Birthday Gift Query (0.1913ms)
✔ TC26: AI Recommendation Engine - Similar Flavors Mode (0.2316ms)
✔ TC27: AI Recommendation Engine - Party Pairing Mode (Cross-sell) (0.1874ms)
✔ TC28: AI Recommendation Engine - Personalized Taste Profile (0.2173ms)
✔ TC29: Chatbot Rich Product Cards in Response (5.5638ms)
✔ TC30: Custom Cake AI Blueprint Breakdown & Pastry Notes (0.2529ms)
✔ Product Catalog Data Integrity (0.943ms)
✔ Coupon Validation & Business Rules (13.4534ms)
✔ VND Currency Formatting (0.9513ms)
✔ Order Lifecycle Status Labels (0.2337ms)
✔ Server-side Zod Schema Validation - CreateOrderSchema (4.8735ms)
✔ Server-side Price & Free Shipping Calculation Rules (0.1551ms)
✔ Order Privacy & Phone Verification Rule (0.2171ms)
✔ Customer PII Phone Masking Utility (0.1354ms)
✔ SEO Robots Configuration Compliance (4.3311ms)
✔ SEO Dynamic Sitemap Structure (6.9694ms)
✔ TC-GEMINI-01: PII Sanitizer redacts phone numbers and emails (1.8276ms)
✔ TC-GEMINI-02: AIProviderFactory switches provider based on GEMINI_API_KEY (7.6326ms)
✔ TC-GEMINI-03: Gemini Chat with mocked successful response (0.7846ms)
✔ TC-GEMINI-04: Gemini Tool Calling loop against Prisma SQLite DB (44.7867ms)
[AI Fallback] Primary provider unavailable (Gemini API error (429): Too Many Requests RESOURCE_EXHAUSTED: Gemini API free qu). Seamlessly using local FallbackAIProvider.
✔ TC-GEMINI-05: Robust Wrapper falls back to local FallbackAIProvider on 429 quota exhaustion or network timeout (918.888ms)
✔ TC-GEMINI-06: Tool Calling DB Integrity - checkStock and validateCoupon match real SQLite DB (3.931ms)
✔ TC-GEMINI-07: AI Tool trackOrder enforces phone failure counter and 15-minute lockout (429) (17.3306ms)
✔ TC-GEMINI-08: In-memory chat rate limiter enforces limits per IP (0.2874ms)
✔ TC01: VietQR Bank Configuration & EMVCo Payload Generation (1.3087ms)
✔ TC02: VietQR Transfer Description Order ID Extraction (4.2605ms)
✔ TC03: HMAC-SHA256 Signature Generation & Key Invariance (0.6684ms)
✔ TC04: Order State Machine Transitions (0.2158ms)
✔ TC05: Customer Cancellation Check & Progress Helpers (0.1454ms)
✓ Payment Webhook Processed: Order #SW-TEST-WEBHOOK-99, Tx #TXN_REAL_VALID_888, Amount: 350000 VND
📧 [INVOICE EMAIL] Sent to webhook@sweetiecake.vn for Order #SW-TEST-WEBHOOK-99 (350.000 ₫)
✔ TC06: Real Webhook Route Handler - Signature Validation, Status Transition & Idempotency (58.7046ms)
✔ TC07: Real Order Route Handler - Phone Verification, Lockout (429) & Cancellation (200) (44.7209ms)

ℹ tests 59
ℹ suites 0
ℹ pass 59
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1292.3305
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
