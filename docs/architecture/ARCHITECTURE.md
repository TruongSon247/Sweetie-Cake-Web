# KIẾN TRÚC HỆ THỐNG — SWEETIE CAKE WEB

**Dự án:** Sweetie Cake — Cửa Hàng Bánh Ngọt Pháp Cao Cấp (Boutique Pâtisserie Française)  
**Phạm vi tài liệu:** Đặc tả kiến trúc kỹ thuật toàn diện, các tầng dữ liệu, mô hình thực thể ERD, các luồng nghiệp vụ động và ma trận bảo mật của mã nguồn thực tế tại nhánh `fix/audit-round-2`.  
**Sơ đồ động tự chứa:**  
![Luồng hệ thống](assets/architecture-flow.svg)  
*(Trang tương tác trực quan từng bước: [docs/architecture/architecture-animated.html](architecture-animated.html))*

---

## 1. Tổng Quan & Nguyên Tắc Thiết Kế

Sweetie Cake Web được xây dựng dưới dạng đồ án chuyên ngành kết hợp thương mại điện tử chuyên sâu và trợ lý ẩm thực AI. Hệ thống được thiết kế để chạy cục bộ (local) phục vụ trình diễn và bảo vệ đồ án. Khi không có kết nối Internet (offline), toàn bộ luồng thương mại điện tử (duyệt bánh, giỏ hàng, đặt hàng, snapshot giá, lưu trữ SQLite), phân hệ quản trị Admin và trợ lý AI nội bộ (`FallbackAIProvider`) vẫn hoạt động trơn tru 100%; riêng tính năng trợ lý AI nâng cao Google Gemini API (khuyến nghị mặc định: gemini-3.5-flash-lite) (`GeminiAIProvider`) bắt buộc phải có kết nối mạng Internet để gửi yêu cầu đến máy chủ Google. Dự án đồng thời áp dụng các tiêu chuẩn kiến trúc phần mềm nghiêm ngặt của một hệ thống Enterprise:

1. **Server-Authoritative (Máy chủ giữ quyền quyết định tuyệt đối):**
   - Giá thành bánh, tiền biến thể size, mã giảm giá voucher, phí vận chuyển và kiểm tra số lượng tồn kho được tính toán 100% tại máy chủ trong khối transaction. Bỏ qua hoàn toàn các tham số giá do client gửi lên nhằm triệt tiêu nguy cơ gian lận qua Browser DevTools ([src/app/api/orders/route.ts:161-230](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L161-L230)).
2. **Fail-Closed by Default (Mặc định từ chối khi gặp lỗi):**
   - Mọi API nội bộ và quản trị đều bắt buộc xác thực phiên làm việc. Khi `getServerSession` gặp ngoại lệ, mất kết nối hoặc token bị giả mạo, hệ thống lập tức từ chối với HTTP `403 Forbidden`, không tạo bất kỳ side-effect nào vào cơ sở dữ liệu ([tests/api-security.test.mjs:924-1118](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/api-security.test.mjs#L924-L1118)).
3. **Data Immutability & Preservation (Bảo toàn lịch sử đơn hàng):**
   - Áp dụng kỹ thuật snapshot: Khi đơn hàng được tạo, toàn bộ thông tin sản phẩm (tên bánh, ảnh, phân loại, giá đơn vị, tùy biến kem/đường/chữ viết) được chụp lại và lưu trực tiếp vào bảng `OrderItem`. Kể cả khi sản phẩm gốc bị xóa mềm hoặc thay đổi giá, lịch sử đơn hàng của khách hàng vẫn nguyên vẹn 100% ([src/app/api/orders/route.ts:266-298](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L266-L298)).
4. **Privacy & PII Protection (Bảo vệ thông tin cá nhân):**
   - Khi chưa xác minh SĐT, API trả nội dung đơn nhưng che PII; mã đơn dạng SW-xxxxxx có không gian khoảng 10^6 giá trị nên nội dung đơn có thể bị dò nếu không có giới hạn tần suất; đã biết và ghi nhận. Khách vãng lai xem chi tiết đơn hàng bắt buộc phải mở khóa bằng số điện thoại khớp chính xác để xem đầy đủ PII hoặc thực hiện thao tác hủy đơn. Trước khi gửi bất kỳ prompt nào ra ngoài (Google Gemini API), bộ lọc Sanitizer sẽ tự động nhận diện và ẩn toàn bộ số điện thoại và email ([src/lib/ai/sanitizer.ts:18-38](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/sanitizer.ts#L18-L38)).
5. **High Resilience & Smart Fallback (Khả năng chịu lỗi cao):**
   - Trợ lý AI có cơ chế Fallback hai tầng: Nếu Google Gemini API chạm giới hạn quota miễn phí (HTTP 429 Resource Exhausted) hoặc mất kết nối mạng, hệ thống tự động chuyển tiếp liền mạch sang bộ suy diễn nội bộ Heuristic/Regex mà không để gián đoạn trải nghiệm người dùng ([src/lib/ai/provider.ts:77-86](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/provider.ts#L77-L86)).

---

## 2. Công Nghệ & Phiên Bản

Toàn bộ phiên bản được trích xuất trực tiếp từ [package.json](file:///s:/VSCode/Sweetie%20Cake%20Web/package.json):

| Thành phần | Công nghệ / Thư viện | Phiên bản | Mục đích & Vai trò trong hệ thống |
| :--- | :--- | :---: | :--- |
| **Framework nền tảng** | `next` | **14.2.20** | Full-stack framework (App Router, Server Components, Route Handlers, Edge Middleware) |
| **Giao diện người dùng** | `react`, `react-dom` | **18.3.1** | Thư viện render giao diện phản ứng |
| **Ngôn ngữ lập trình** | `typescript` | **5.7.2** | Kiểm soát kiểu tĩnh nghiêm ngặt trên toàn bộ codebase |
| **ORM & Database Engine** | `prisma`, `@prisma/client` | **6.19.3** | ORM truy vấn kiểu an toàn; SQLite engine lưu trữ cục bộ |
| **Xác thực & Phiên làm việc** | `next-auth` | **4.24.15** | Quản lý phiên JWT cho CUSTOMER và ADMIN qua Credentials Provider |
| **Mật mã & Hash mật khẩu** | `bcryptjs` | **3.0.3** | Băm mật khẩu một chiều với salt rounds an toàn |
| **Validation Schema** | `zod` | **4.6.7** | Xác thực dữ liệu đầu vào tại máy chủ cho đơn hàng, coupon, status |
| **Định kiểu CSS** | `tailwindcss` | **3.4.17** | Hệ thống utility-first CSS mang bảng màu Warm Luxury Bakery |
| **Gộp & Xử lý class CSS** | `clsx`, `tailwind-merge` | `2.1.1`, `2.5.4` | Xử lý điều kiện class name linh hoạt |
| **Bộ Icon đồ họa** | `lucide-react` | **0.475.0** | Hệ thống icon hiện đại, nhất quán |
| **Hiệu ứng chúc mừng** | `canvas-confetti` | **1.9.4** | Hiệu ứng pháo hoa khi đặt hàng thành công |
| **Runtime Test Runner** | `tsx` / Node.js test | **4.23.15** | Chạy 122 bài kiểm thử tích hợp và bảo mật qua `node:test` |
| **Kiểm thử E2E Trình duyệt**| `@playwright/test` | **1.64.1** | Tự động hóa kiểm thử trình duyệt Chrome đa luồng |
| **Linter mã nguồn** | `eslint`, `eslint-config-next` | `8.57.0`, `14.2.20` | Rà soát tiêu chuẩn code và Next.js best practices |

---

## 3. Sơ Đồ Tổng Thể Các Tầng Kiến Trúc (Architecture Layers)

```mermaid
flowchart TD
  subgraph T1["1. TẦNG TRÌNH DUYỆT (Client Browser Tier)"]
    direction LR
    CustBrowser["Trình Duyệt Khách Hàng<br/>(Storefront, Cart, Checkout, Chatbot, Tra Cứu Đơn)"]
    AdminBrowser["Trình Duyệt Quản Trị Viên<br/>(Dashboard /admin, Quản Lý Bánh, Đơn, Doanh Thu)"]
  end

  subgraph T2["2. TẦNG NEXT.JS APP ROUTER & EDGE GATEWAY"]
    direction TB
    EdgeMW["Edge Middleware<br/>(src/middleware.ts)<br/>Chặn /admin, phân quyền RBAC NextAuth"]
    
    subgraph Handlers["App Router & Route Handlers"]
      Pages["19 Trang Giao Diện SSG/SSR<br/>(src/app/**/page.tsx)"]
      ApiRoutes["25 API Route Handlers<br/>(src/app/api/**/route.ts)"]
    end
  end

  subgraph T3["3. TẦNG LOGIC NGHIỆP VỤ & DỊCH VỤ LÕI (Business Logic Services)"]
    direction TB
    OrderEngine["Bộ Tính Giá & Tồn Kho Atomic<br/>(Server price calc, stock check, coupon validation)"]
    StateMachine["Máy Trạng Thái Đơn Hàng<br/>(src/lib/payment/state-machine.ts)"]
    PaymentVietQR["Thanh Toán VietQR & Chữ Ký Số HMAC<br/>(NAPAS EMVCo CRC-16, signature.ts, Idempotency)"]
    AIEngine["Trợ Lý AI & Hybrid Vector Search<br/>(Sanitizer PII, Gemini Provider, Fallback Heuristic, RAG)"]
    EmailMock["Dịch Vụ Hóa Đơn Email<br/>(src/lib/email/invoice-email.ts - Mô phỏng log console)"]
  end

  subgraph T4["4. TẦNG TRUY XUẤT CƠ SỞ DỮ LIỆU (Data Persistence Tier)"]
    direction TB
    PrismaClient["Prisma ORM Client 6.19.3<br/>(src/lib/prisma.ts)"]
    SQLiteDev[("SQLite CSDL Phát Triển<br/>(prisma/dev.db)")]
    SQLiteTest[("SQLite CSDL Kiểm Thử Độc Lập<br/>(prisma/test.db)")]
  end

  subgraph T5["5. DỊCH VỤ NGOẠI VI & ĐỐI TÁC (External Integrations)"]
    direction LR
    GoogleGemini["Google Gemini API (khuyến nghị mặc định: gemini-3.5-flash-lite)<br/>(Tích hợp AI thật qua biến GEMINI_API_KEY)"]
    VietQRCloud["VietQR Image Cloud Gateway<br/>(img.vietqr.io - Sinh ảnh mã QR)"]
    BankSimulator["Bộ Giả Lập Webhook Ngân Hàng<br/>(src/app/api/admin/simulate-webhook)"]
  end

  CustBrowser -->|"Yêu cầu HTTP / JSON"| EdgeMW
  AdminBrowser -->|"Yêu cầu HTTP / Session Cookie"| EdgeMW
  EdgeMW --> Pages
  EdgeMW --> ApiRoutes

  ApiRoutes --> OrderEngine
  ApiRoutes --> StateMachine
  ApiRoutes --> PaymentVietQR
  ApiRoutes --> AIEngine
  ApiRoutes --> EmailMock

  OrderEngine --> PrismaClient
  StateMachine --> PrismaClient
  PaymentVietQR --> PrismaClient
  AIEngine --> PrismaClient

  PrismaClient -->|"Runtime Ứng dụng"| SQLiteDev
  PrismaClient -.->|"Kiểm thử an toàn"| SQLiteTest

  AIEngine -->|"Gọi Prompt đã che PII"| GoogleGemini
  PaymentVietQR -->|"Sinh link QuickLink"| VietQRCloud
  BankSimulator -->|"Ký HMAC & Gửi Webhook"| ApiRoutes
```

---

## 4. Cấu Trúc Thư Mục & Vai Trò Thành Phần

```text
Sweetie-Cake-Web/
├── .agents/                      # Cấu hình Agent và các kịch bản trợ lý AI (vibe-coding, UI master, verify)
├── _to_delete/                   # Chứa tài nguyên mồ côi tạm cách ly chờ người dùng xem xét
├── docs/                         # Tài liệu kiến trúc, audit, review và sơ đồ động
│   ├── architecture/             # Tài liệu đặc tả kiến trúc, sơ đồ động SVG và HTML tương tác
│   │   ├── assets/               # Chứa sơ đồ động SVG tự chứa (architecture-flow.svg)
│   │   ├── ARCHITECTURE.md       # Tài liệu đặc tả kiến trúc hệ thống chính (file này)
│   │   └── architecture-animated.html # Trang HTML tương tác trực quan từng bước luồng hệ thống
│   ├── audit/                    # Toàn bộ kế hoạch và biên bản kiểm toán (Round 1, Round 2, ai-eval)
│   ├── reviews/                  # Báo cáo nghiệm thu đối chiếu mã nguồn thực tế (Round 1, Round 2)
│   └── PROGRESS.md               # Nhật ký tiến độ 8 giai đoạn audit
├── prisma/                       # Cấu hình Cơ sở dữ liệu Prisma ORM
│   ├── dev.db                    # File CSDL SQLite phát triển (chỉ đọc trong quá trình test)
│   ├── dev.backup.v2.db          # Bản sao lưu an toàn trước khi thêm cột isActive
│   ├── schema.prisma             # Định nghĩa 10 model thực thể CSDL
│   └── seed.ts                   # Kịch bản nạp dữ liệu mẫu ban đầu (admin, khách, bánh, voucher)
├── public/                       # Tài nguyên tĩnh công khai (ảnh bánh, logo, favicon)
├── src/                          # Toàn bộ mã nguồn ứng dụng Next.js 14
│   ├── middleware.ts             # Edge Middleware bảo vệ tuyến /admin và /api/admin
│   ├── app/                      # Next.js App Router (Pages, Layouts, Route Handlers)
│   │   ├── (storefront)/         # Trang chủ (/), danh mục (/products), chi tiết (/products/[slug])
│   │   ├── cart/ & checkout/     # Trang giỏ hàng và thanh toán đặt hàng
│   │   ├── orders/               # Trang tra cứu đơn hàng (/orders/[id]) và hóa đơn (/invoice)
│   │   ├── custom-cake/          # Trang đặt bánh theo yêu cầu thiết kế riêng
│   │   ├── auth/                 # Trang đăng nhập (/login), đăng ký (/register), từ chối (/unauthorized)
│   │   ├── admin/                # Phân hệ quản trị (dashboard, orders, products, coupons, chats, homepage)
│   │   └── api/                  # 25 Route Handlers xử lý RESTful API (phân quyền fail-closed)
│   ├── components/               # Các React Components
│   │   ├── chat/                 # ChatbotWidget và giao diện trợ lý ảo
│   │   ├── layout/               # Navbar, Footer, CartDrawer...
│   │   ├── products/             # ProductCard hiển thị thẻ sản phẩm
│   │   └── sections/             # Khối giao diện theo trang (home/, products/)
│   ├── context/                  # React Contexts (AuthContext, CartContext, ToastContext)
│   ├── data/                     # Dữ liệu tĩnh dự phòng (categories, coupons, products)
│   └── lib/                      # Logic nghiệp vụ lõi (Business Engine)
│       ├── ai/                   # AI Provider (Gemini, Fallback), RAG, Tools, Vector Search, Sanitizer
│       ├── email/                # Xây dựng template HTML và mô phỏng gửi email hóa đơn
│       ├── payment/              # Chuẩn hóa VietQR EMVCo, HMAC-SHA256, State Machine vòng đời đơn
│       ├── validations/          # Zod Schemas xác thực dữ liệu đầu vào phía máy chủ
│       ├── auth.ts               # Cấu hình NextAuth Options, JWT strategy, bcrypt verify
│       ├── chat-auth.ts          # HMAC token sở hữu phiên chat khách vãng lai, masking SĐT
│       ├── rate-limiter.ts       # Rate Limiter bộ nhớ trượt (sliding window) theo IP và khóa SĐT
│       └── prisma.ts             # Khởi tạo PrismaClient singleton
├── tests/                        # Hệ sinh thái kiểm thử độc lập
│   ├── helpers/                  # Test runner (run-tests.mjs), setup DB sạch (setup-test-db.mjs)
│   ├── e2e/                      # Playwright E2E spec (admin-flow, customer-flow, data-sync)
│   ├── admin-features.test.mjs   # Test nghiệp vụ quản trị CMS, ảnh thật, chat
│   ├── ai-eval.test.mjs          # 30 kịch bản đánh giá AI (tra cứu, an toàn prompt, RAG)
│   ├── api-security.test.mjs     # Test bảo mật, ma trận phân quyền RBAC 25 route, rate limit
│   ├── business-logic.test.mjs   # Test logic tính giá, mã giảm giá, SEO sitemap
│   ├── payment-webhook.test.mjs  # Test chữ ký HMAC, VietQR, idempotency, chuyển trạng thái
│   └── soft-delete.test.mjs      # Test xóa mềm isActive, ẩn khỏi storefront, bảo toàn OrderItem
├── package.json                  # Khai báo dependency và script thực thi
├── playwright.config.ts          # Cấu hình Playwright (cổng 3005, reuseServer: false, test.db)
└── tsconfig.json                 # Cấu hình trình biên dịch TypeScript
```

---

## 5. Bản Đồ Trang & Ma Trận Phân Quyền Tuyến API (RBAC Matrix)

Hệ thống Next.js 14 bao gồm chính xác **19 trang giao diện người dùng** (19 file `page.tsx`), **25 tuyến API Route Handlers** (25 file `route.ts`), cùng **2 tuyến metadata SEO** (`src/app/robots.ts` và `src/app/sitemap.ts`).

> [!NOTE]
> **Giải thích về con số 35/35 trong kết quả build (`Generating static pages (35/35)`):**  
> Khi thực thi lệnh `npm run build`, Next.js compiler hiển thị thông báo `Generating static pages (35/35)`. Đây **không phải là 35 trang giao diện riêng biệt**, mà là tổng số đơn vị biên dịch (render passes / compilation targets) do App Router tối ưu hóa, bao gồm: 19 trang UI (`page.tsx`), 2 file metadata động (`robots.txt`, `sitemap.xml`), trang lỗi hệ thống `_not-found`, cùng các worker passes phân tích prerender / static optimization nội bộ.

### 5.1. Bản Đồ 19 Trang Giao Diện Người Dùng (UI Pages)
Toàn bộ 19 trang giao diện được cấu trúc mạch lạc theo 4 phân hệ chính:

1. **Phân hệ Storefront & Mua sắm (7 trang):**
   - `/`: Trang chủ với Hero Banner tương tác, Danh mục bánh, Sản phẩm nổi bật, Câu chuyện thương hiệu ([src/app/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/page.tsx)).
   - `/products`: Danh mục toàn bộ sản phẩm kèm bộ lọc danh mục và sắp xếp ([src/app/products/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/page.tsx)).
   - `/products/[slug]`: Chi tiết bánh đơn lẻ, chọn size (16cm/20cm/24cm), giảm ngọt, ghi chữ nến ([src/app/products/[slug]/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/products/%5Bslug%5D/page.tsx)).
   - `/cart`: Giỏ hàng chi tiết, điều chỉnh số lượng, nhập mã voucher và tính tạm tính ([src/app/cart/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/cart/page.tsx)).
   - `/checkout`: Trang đặt hàng, chọn phương thức thanh toán VietQR / Tiền mặt COD, nhập địa chỉ nhận hàng ([src/app/checkout/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/checkout/page.tsx)).
   - `/custom-cake`: Đặt bánh thiết kế theo yêu cầu cá nhân hóa, tải ảnh phác thảo ý tưởng ([src/app/custom-cake/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/custom-cake/page.tsx)).
   - `/account/orders`: Lịch sử đơn hàng của tài khoản đã đăng nhập ([src/app/account/orders/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/account/orders/page.tsx)).

2. **Phân hệ Chi tiết đơn hàng & Theo dõi (2 trang):**
   - `/orders/[id]`: Theo dõi trạng thái đơn hàng thời gian thực (Polling 4s), hiển thị mã VietQR thanh toán ([src/app/orders/[id]/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/orders/%5Bid%5D/page.tsx)).
   - `/orders/[id]/invoice`: Xem và in hóa đơn thanh toán định dạng chuẩn A4 có mã đơn và chi tiết snapshot ([src/app/orders/[id]/invoice/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/orders/%5Bid%5D/invoice/page.tsx)).

3. **Phân hệ Xác thực Người dùng (3 trang):**
   - `/auth/login`: Đăng nhập tài khoản khách hàng hoặc quản trị viên ([src/app/auth/login/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/auth/login/page.tsx)).
   - `/auth/register`: Đăng ký tài khoản khách hàng mới ([src/app/auth/register/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/auth/register/page.tsx)).
   - `/auth/unauthorized`: Trang thông báo lỗi 403 khi tài khoản CUSTOMER cố tình truy cập khu vực quản trị ([src/app/auth/unauthorized/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/auth/unauthorized/page.tsx)).

4. **Phân hệ Quản trị Admin (7 trang — Yêu cầu `role === "ADMIN"`):**
   - `/admin`: Dashboard tổng quan, doanh thu theo ngày, số lượng đơn hàng cần xử lý ([src/app/admin/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/page.tsx)).
   - `/admin/orders`: Quản lý danh sách đơn hàng, lọc theo trạng thái, cập nhật State Machine quy trình bếp ([src/app/admin/orders/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/orders/page.tsx)).
   - `/admin/products`: Quản lý danh mục bánh, thêm bánh mới, đổi ảnh thật, xóa mềm (ngừng bán) ([src/app/admin/products/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/products/page.tsx)).
   - `/admin/coupons`: Quản lý mã ưu đãi voucher, cấu hình giá trị giảm, hạn dùng và mức chi tiêu tối thiểu ([src/app/admin/coupons/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/coupons/page.tsx)).
   - `/admin/custom-cakes`: Quản lý yêu cầu thiết kế bánh riêng, xem ảnh khách gửi và gửi báo giá chính thức ([src/app/admin/custom-cakes/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/custom-cakes/page.tsx)).
   - `/admin/chats`: Quản lý danh sách phiên chat trực tuyến và tiếp quản trò chuyện từ AI ([src/app/admin/chats/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/chats/page.tsx)).
   - `/admin/homepage`: Cấu hình nội dung trực quan trang chủ (Banner, Sản phẩm nổi bật, Khuyến mãi) ([src/app/admin/homepage/page.tsx](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/homepage/page.tsx)).

### 5.2. Ma Trận Phân Quyền Tuyến API (25 Route Handlers)

Toàn bộ 25 file Route Handler đều được bảo vệ và kiểm thử tự động tại [tests/api-security.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/api-security.test.mjs):

| STT | File Tuyến Đường API | Method | Quyền Truy Cập | Cơ Chế Bảo Vệ & Đánh Giá | Bằng Chứng Mã Nguồn |
| :---: | :--- | :---: | :---: | :--- | :--- |
| 1 | `api/admin/chats` | `GET` | **ADMIN** | `getServerSession` fail-closed (403 nếu khách/CUSTOMER) | [chats/route.ts:12-21](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/chats/route.ts#L12-L21) |
| 2 | `api/admin/chats/[id]` | `GET`, `POST` | **ADMIN** | Trả 403 nếu thiếu quyền; gửi tin nhắn với tư cách Quản lý | [chats/[id]/route.ts:14-23](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/chats/%5Bid%5D/route.ts#L14-L23) |
| 3 | `api/admin/products/upload-image` | `POST` | **ADMIN** | Upload ảnh bánh thật (chặn khách thường 403) | [upload-image/route.ts:14-24](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/products/upload-image/route.ts#L14-L24) |
| 4 | `api/admin/simulate-webhook` | `POST` | **ADMIN** | Ký HMAC từ máy chủ để bắn webhook mô phỏng (403 với CUSTOMER) | [simulate-webhook/route.ts:16-25](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/simulate-webhook/route.ts#L16-L25) |
| 5 | `api/ai/admin-assistant` | `POST` | **ADMIN** | Tạo mô tả bánh và tổng hợp doanh thu bằng AI | [admin-assistant/route.ts:11-20](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/admin-assistant/route.ts#L11-L20) |
| 6 | `api/ai/chat` | `POST` | Public | Giới hạn 500 ký tự prompt, Rate limit IP, che PII SĐT | [ai/chat/route.ts:25-50](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/chat/route.ts#L25-L50) |
| 7 | `api/ai/custom-cake-suggest` | `POST` | Public | Phân tích ý tưởng bánh tùy chỉnh bằng AI Vision / Prompt | [custom-cake-suggest/route.ts:15-35](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/custom-cake-suggest/route.ts#L15-L35) |
| 8 | `api/auth/register` | `POST` | Public | Đăng ký tài khoản CUSTOMER, kiểm tra trùng email, hash bcrypt | [auth/register/route.ts:15-45](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/auth/register/route.ts#L15-L45) |
| 9 | `api/auth/[...nextauth]` | `GET`, `POST` | Public | Bộ định tuyến xác thực NextAuth (Credentials Provider) | [auth/[...nextauth]/route.ts](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/auth/%5B...nextauth%5D/route.ts) |
| 10 | `api/chat/message` | `POST` | Chat Token | Đọc token từ header `x-chat-token` để ghi tin nhắn khách | [chat/message/route.ts:18-28](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/chat/message/route.ts#L18-L28) |
| 11 | `api/chat/request-staff` | `POST` | Chat Token | Yêu cầu gặp nhân viên tư vấn, đổi trạng thái WAITING_STAFF | [request-staff/route.ts:18-28](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/chat/request-staff/route.ts#L18-L28) |
| 12 | `api/chat/session` | `GET`, `POST` | Chat Token | POST tạo phiên; GET bắt buộc token hợp lệ (403 nếu thiếu) | [chat/session/route.ts:13-35](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/chat/session/route.ts#L13-L35) |
| 13 | `api/coupons` | `GET`, `POST` | GET: All<br/>POST: **ADMIN** | GET lấy danh sách; POST tạo mã mới yêu cầu quyền ADMIN (403 nếu không) | [coupons/route.ts:15-46](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/route.ts#L15-L46) |
| 14 | `api/coupons/validate` | `POST` | Public | Kiểm tra tính hợp lệ, hạn dùng, minSpend trên database | [coupons/validate/route.ts:28-60](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/validate/route.ts#L28-L60) |
| 15 | `api/custom-cakes` | `GET`, `POST` | GET: **ADMIN**<br/>POST: Public | Khách POST tạo yêu cầu (gán `adminNotes: null`); GET xem DS là ADMIN | [custom-cakes/route.ts:13-74](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/route.ts#L13-L74) |
| 16 | `api/custom-cakes/[id]` | `PATCH` | **ADMIN** | Chỉ Admin mới được cập nhật `adminNotes` và gửi `quotedPrice` | [custom-cakes/[id]/route.ts:15-35](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/%5Bid%5D/route.ts#L15-L35) |
| 17 | `api/orders` | `GET`, `POST` | GET: Owner/Admin<br/>POST: Public | GET xem đơn của mình/admin xem hết; POST đặt hàng tính giá & trừ kho | [orders/route.ts:21-70, 76-115](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L21-L115) |
| 18 | `api/orders/[id]` | `GET`, `PATCH` | Owner/Phone | GET tra cứu che PII; PATCH khách hủy đơn khi PENDING/CONFIRMED | [orders/[id]/route.ts:34-98](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/%5Bid%5D/route.ts#L34-L98) |
| 19 | `api/orders/[id]/status` | `PATCH` | **ADMIN** | Cập nhật trạng thái đơn (chuyển sang PREPARING/READY...) | [orders/[id]/status/route.ts:30-45](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/%5Bid%5D/status/route.ts#L30-L45) |
| 20 | `api/products` | `GET`, `POST` | GET: All<br/>POST: **ADMIN** | GET lọc `isActive: true` (trừ khi admin chọn xem lưu trữ); POST tạo bánh mới | [products/route.ts:25-35, 55-64](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/route.ts#L25-L64) |
| 21 | `api/products/[id]` | `PUT`, `DELETE` | **ADMIN** | PUT sửa bánh/kích hoạt lại; DELETE xóa mềm (`isActive: false`, giữ `OrderItem`) | [products/[id]/route.ts:21-75](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/%5Bid%5D/route.ts#L21-L75) |
| 22 | `api/recommendations` | `GET` | Public | Gợi ý sản phẩm tương đồng, combo ghép đôi tiệc hoặc cá nhân hóa | [recommendations/route.ts:15-45](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/recommendations/route.ts#L15-L45) |
| 23 | `api/search/semantic` | `GET` | Public | Tìm kiếm ngữ nghĩa vector 16 chiều kết hợp từ khóa (chỉ bánh active) | [search/semantic/route.ts:15-35](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/search/semantic/route.ts#L15-L35) |
| 24 | `api/settings/homepage` | `PUT`, `POST` | **ADMIN** | Cập nhật cấu hình giao diện trang chủ hoặc reset mặc định | [settings/homepage/route.ts:20-65](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/settings/homepage/route.ts#L20-L65) |
| 25 | `api/webhooks/payment` | `POST` | Chữ ký HMAC | Webhook nhận thông báo ngân hàng; bắt buộc chữ ký số `x-signature` hợp lệ | [webhooks/payment/route.ts:30-55](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/webhooks/payment/route.ts#L30-L55) |

---

## 6. Mô Hình Dữ Liệu Thực Thể (ERD - Entity Relationship Diagram)

Sơ đồ ER dưới đây được trích xuất trực tiếp và khớp 100% với [prisma/schema.prisma](file:///s:/VSCode/Sweetie%20Cake%20Web/prisma/schema.prisma):

```mermaid
erDiagram
  USER ||--o{ ORDER : "đặt"
  CATEGORY ||--o{ PRODUCT : "chứa"
  PRODUCT ||--o{ CAKE_VARIANT : "có các kích thước"
  PRODUCT ||--o{ ORDER_ITEM : "được tham chiếu"
  ORDER ||--|{ ORDER_ITEM : "bao gồm chi tiết"
  ORDER ||--o{ PAYMENT_TRANSACTION : "có lịch sử giao dịch"
  CHAT_SESSION ||--o{ CHAT_MESSAGE : "chứa tin nhắn"

  USER {
    String id PK "cuid()"
    String email UK "Duy nhất"
    String name "Tên khách/Admin"
    String phone "Số điện thoại"
    String passwordHash "Băm bcrypt salt"
    String role "CUSTOMER | ADMIN"
    DateTime createdAt
    DateTime updatedAt
  }

  CATEGORY {
    String id PK "Slug ID (banh-sinh-nhat...)"
    String name "Tên danh mục"
    String slug UK "Đường dẫn SEO"
    String description "Mô tả ngắn"
    String iconName "Tên icon Lucide"
    Int order "Thứ tự sắp xếp"
  }

  PRODUCT {
    String id PK "cake-strawberry-shortcake..."
    String name "Tên bánh"
    String slug UK "Đường dẫn SEO"
    String categoryId FK "Khóa ngoại Category"
    Int basePrice "Giá gốc VND"
    Int originalPrice "Giá gạch ngang VND"
    String images "JSON mảng ảnh"
    String shortDescription "Mô tả ngắn"
    String description "Mô tả chi tiết"
    String ingredients "JSON nguyên liệu"
    String allergens "JSON dị ứng"
    String storageInstructions "Bảo quản lạnh"
    Int preparationHours "Giờ chuẩn bị (2h)"
    Boolean isBestSeller "Bán chạy"
    Boolean isNewArrival "Mới ra lò"
    Boolean isFeatured "Nổi bật"
    Boolean isActive "Xóa mềm (Soft delete)"
    String badge "Huy hiệu (Ảnh thật...)"
    String badgePosition "left | right"
    Float rating "Điểm đánh giá (5.0)"
    Int reviewCount "Lượt đánh giá"
    Int stock "Số lượng tồn kho"
  }

  CAKE_VARIANT {
    String id PK "Mã biến thể size"
    String productId FK "Khóa ngoại Product"
    String name "Size 14cm / 18cm..."
    Int sizeCm "Đường kính cm"
    String servings "Số người ăn (4-6 người)"
    Int priceDelta "Chênh lệch giá VND"
  }

  COUPON {
    String id PK "cuid()"
    String code UK "BANHMOI10, SWEETIE100K..."
    String discountType "PERCENT | FIXED"
    Int discountValue "Giá trị chiết khấu"
    Int minSpend "Chi tiêu tối thiểu"
    Int maxDiscount "Giảm tối đa (nếu %)"
    String description "Mô tả ưu đãi"
    Boolean isActive "Kích hoạt"
    DateTime expiresAt "Hạn sử dụng"
  }

  ORDER {
    String id PK "SW-XXXXXX"
    String userId FK "Khóa ngoại User (optional)"
    String customerName "Họ tên người nhận"
    String customerPhone "SĐT nhận bánh"
    String customerEmail "Email nhận hóa đơn"
    String city "Tỉnh/Thành phố"
    String district "Quận/Huyện"
    String ward "Phường/Xã"
    String address "Địa chỉ chi tiết"
    String deliveryDate "Ngày giao YYYY-MM-DD"
    String deliveryTimeSlot "Khung giờ giao"
    String notes "Ghi chú tài xế"
    Int subtotal "Tiền hàng máy chủ tính"
    Int discountAmount "Tiền giảm voucher"
    String couponCode "Mã voucher áp dụng"
    Int deliveryFee "Phí ship (0đ nếu >= 500k)"
    Int totalAmount "Tổng thanh toán cuối"
    String paymentMethod "COD | VIETQR | CARD"
    String paymentStatus "UNPAID | PAID | REFUNDED"
    String status "PENDING -> CONFIRMED -> ..."
    String statusHistory "JSON lịch sử trạng thái"
  }

  ORDER_ITEM {
    String id PK "cuid()"
    String orderId FK "Khóa ngoại Order"
    String productId FK "Khóa ngoại Product"
    String productName "Tên bánh (Snapshot)"
    String productImage "Ảnh bánh (Snapshot)"
    String variantName "Size đã chọn (Snapshot)"
    Int quantity "Số lượng đặt"
    Int unitPrice "Đơn giá snapshot VND"
    Int totalPrice "Thành tiền VND"
    String customization "JSON độ ngọt, chữ viết bánh"
  }

  PAYMENT_TRANSACTION {
    String id PK "cuid()"
    String orderId FK "Khóa ngoại Order"
    String gateway "VIETQR | MOMO | VNPAY"
    String transactionId UK "Idempotency Key duy nhất"
    Int amount "Số tiền đã thanh toán"
    String currency "VND"
    String status "SUCCESS | FAILED"
    String signature "Chữ ký HMAC lưu trữ"
    String rawPayload "Toàn bộ JSON ngân hàng"
  }

  CUSTOM_CAKE_REQUEST {
    String id PK "REQ-XXXX"
    String customerName "Họ tên khách"
    String customerPhone "SĐT liên hệ"
    String customerEmail "Email"
    String occasion "Dịp kỷ niệm"
    String servingsGuests "Số khách"
    String tiers "Số tầng bánh"
    String flavor "Hương vị cốt bánh"
    String filling "Nhân kem"
    String frostingStyle "Phong cách phủ kem"
    String messageOnCake "Thông điệp trên bánh"
    String desiredDeliveryDate "Ngày giao"
    String desiredDeliveryTime "Giờ giao"
    String referenceImageUrl "Ảnh mẫu phác thảo"
    Int budgetEstimate "Ngân sách dự kiến"
    Int quotedPrice "Báo giá chính thức Admin"
    String status "PENDING_QUOTE | QUOTED..."
    String adminNotes "Ghi chú nội bộ của Admin"
  }

  CHAT_SESSION {
    String id PK "cuid()"
    String customerName "Tên khách vãng lai"
    String customerPhone "SĐT khách (Đã mask PII)"
    String status "AI_ACTIVE | WAITING_STAFF..."
    String lastMessage "Tin nhắn mới nhất"
    Int unreadAdminCount "Tin chưa đọc phía Admin"
    Int unreadCustomerCount "Tin chưa đọc phía Khách"
  }

  CHAT_MESSAGE {
    String id PK "cuid()"
    String sessionId FK "Khóa ngoại ChatSession"
    String sender "USER | AI | ADMIN"
    String senderName "Tên người gửi"
    String content "Nội dung tin nhắn"
    String products "JSON đính kèm thẻ sản phẩm"
  }

  SITE_SETTING {
    String key PK "homepage_config"
    String value "JSON cấu hình CMS"
  }
```

### Điểm nhấn thiết kế quan trọng:
1. **Soft Delete (`isActive: Boolean`):** Khi Admin xóa bánh đã có đơn hàng, hệ thống chỉ đổi `isActive: false`, `stock: 0` và `badge: "Đã ngừng bán"`. Sản phẩm bị loại trừ khỏi API khách, trang chủ, sitemap, tìm kiếm vector nhưng khóa ngoại `OrderItem.productId` vẫn hợp lệ, không gây lỗi database.
2. **Snapshot toàn vẹn (`OrderItem`):** Các trường `productName`, `productImage`, `variantName`, `unitPrice` được ghi cứng giá trị tại thời điểm mua, độc lập hoàn toàn với biến động giá sau này của bảng `Product`.

---

## 7. Các Luồng Nghiệp Vụ Chính (Sequence Diagrams)

### Luồng (a): Khách Đặt Hàng & Trừ Tồn Kho Atomic trong Transaction

```mermaid
sequenceDiagram
  autonumber
  actor Khach as Khách Hàng (Browser)
  participant ApiOrders as POST /api/orders
  participant ZodVal as CreateOrderSchema
  participant DB as SQLite (via Prisma)

  Khach->>ApiOrders: Gửi giỏ hàng, thông tin giao hàng & coupon
  ApiOrders->>ZodVal: Xác thực cấu trúc payload
  ZodVal-->>ApiOrders: Payload hợp lệ
  
  ApiOrders->>DB: findMany(Product) & findUnique(Coupon)
  DB-->>ApiOrders: Trả về thông tin gốc từ database
  
  Note over ApiOrders: Máy chủ tự tính lại 100%:<br/>- basePrice + variant delta<br/>- Kiểm tra coupon còn hạn & minSpend<br/>- Phí ship (0đ nếu >= 500k)<br/>- Kiểm tra isActive !== false
  
  ApiOrders->>DB: Bắt đầu $transaction(tx)
  loop Từng sản phẩm trong giỏ
    ApiOrders->>DB: tx.product.updateMany(stock >= qty AND isActive = true)
    alt Không đủ tồn kho hoặc bánh đã ngừng bán
      DB-->>ApiOrders: count === 0 (Thất bại)
      Note over ApiOrders,DB: Throw Error -> Tự động ROLLBACK toàn bộ transaction
      ApiOrders-->>Khach: 400 Bad Request ("Bánh hiện không đủ số lượng...")
    else Trừ kho thành công
      DB-->>ApiOrders: count === 1 (Đã trừ kho)
    end
  end

  ApiOrders->>DB: tx.order.create(Order + OrderItems snapshot)
  DB-->>ApiOrders: Ghi thành công Order #SW-XXXXXX
  Note over ApiOrders,DB: COMMIT Transaction an toàn
  ApiOrders-->>Khach: 200 OK { orderId: "SW-849201", totalAmount }
```

---

### Luồng (b): Thanh Toán VietQR, Webhook Ký HMAC & Chống Trùng Lệnh

> [!NOTE]
> **Ghi chú minh họa với Simulator:**  
> Do đồ án chạy trong môi trường cục bộ (local/demo) không có địa chỉ IP tĩnh Internet công cộng để ngân hàng thực tế bắn Webhook, hệ thống tích hợp công cụ **Admin Webhook Simulator** (`/api/admin/simulate-webhook`). Công cụ này cho phép quản trị viên giả lập sự kiện ngân hàng bắn Webhook với đầy đủ chữ ký số HMAC-SHA256 chuẩn để kiểm thử toàn diện quy trình khớp lệnh tự động.

```mermaid
sequenceDiagram
  autonumber
  actor Khach as Khách Hàng (App Ngân Hàng)
  actor Admin as Quản Trị Viên (Simulator)
  participant WebhookApi as POST /api/webhooks/payment
  participant SecLib as signature.ts (HMAC-SHA256)
  participant DB as SQLite (via Prisma)
  participant EmailService as invoice-email.ts

  alt Khách quét mã VietQR thật
    Khach->>Khach: Quét mã VietQR chuẩn NAPAS EMVCo (Chuyển khoản thật)
    Note over Khach,WebhookApi: Cổng ngân hàng đối tác gửi Webhook
  else Admin kiểm thử trên giao diện (Minh họa với Simulator)
    Admin->>Admin: Nhấn nút "Bắn Webhook Khớp Lệnh" trên /orders/[id]
    Admin->>WebhookApi: POST kèm x-signature được ký từ server bằng WEBHOOK_SECRET
  end

  WebhookApi->>SecLib: verifyHmacSignature(payload, signature)
  alt Chữ ký sai hoặc bị can thiệp
    SecLib-->>WebhookApi: false
    WebhookApi-->>Admin: 401 Unauthorized ("Chữ ký số không hợp lệ")
  else Chữ ký đúng (Constant-time check)
    SecLib-->>WebhookApi: true
  end

  WebhookApi->>DB: findUnique(PaymentTransaction where transactionId)
  alt Giao dịch đã tồn tại trước đó (Trùng lặp / Double Spend)
    DB-->>WebhookApi: Bản ghi đã tồn tại
    WebhookApi-->>Admin: 200 OK (Idempotent: "Giao dịch đã ghi nhận trước đó")
  else Giao dịch mới
    WebhookApi->>DB: $transaction: Lưu PaymentTransaction + Cập nhật Order(paymentStatus: PAID, status: CONFIRMED)
    DB-->>WebhookApi: Transaction thành công
    WebhookApi->>EmailService: Gửi email hóa đơn bất đồng bộ (Mô phỏng in console)
    WebhookApi-->>Admin: 200 OK { orderId, paymentStatus: "PAID" }
  end
```

---

### Luồng (c): Admin Xử Lý Đơn & Đồng Bộ Trạng Thái Realtime Không Cần Reload

```mermaid
sequenceDiagram
  autonumber
  actor Admin as Quản Trị Viên (/admin/orders)
  participant StatusApi as PATCH /api/orders/[id]/status
  participant StateMac as state-machine.ts
  participant DB as SQLite (via Prisma)
  actor KhachBrowser as Trình Duyệt Khách (/orders/[id])
  participant OrderApi as Route Handler (GET /api/orders/[id])

  Admin->>StatusApi: Chọn đổi trạng thái: PENDING -> CONFIRMED -> PREPARING
  StatusApi->>StateMac: canTransitionOrder("PENDING", "PREPARING", "ADMIN")
  StateMac-->>StatusApi: { allowed: true }
  
  StatusApi->>DB: update Order(status: "PREPARING", ghi statusHistory)
  DB-->>StatusApi: Cập nhật thành công
  StatusApi-->>Admin: 200 OK { success: true, status: "PREPARING" }

  loop Polling định kỳ mỗi 4 giây qua Route Handler API (Không reload trang)
    KhachBrowser->>OrderApi: GET /api/orders/SW-849201
    OrderApi->>DB: prisma.order.findUnique(...)
    DB-->>OrderApi: status: "PREPARING"
    OrderApi-->>KhachBrowser: 200 OK { order: { status: "PREPARING" } }
    Note over KhachBrowser: Hook polling cập nhật React state:<br/>Thanh tiến trình đổi sang 60% (Đang làm bánh)
  end
```

---

### Luồng (d): Xác Thực NextAuth & Middleware Chặn Phân Hệ /admin

```mermaid
sequenceDiagram
  autonumber
  actor User as Người Dùng (Khách vãng lai / CUSTOMER)
  participant MW as Edge Middleware (src/middleware.ts)
  participant NextAuth as NextAuth JWT Provider
  participant DB as SQLite (via Prisma)

  User->>MW: Truy cập đường dẫn "/admin" hoặc "/api/admin/products"
  MW->>NextAuth: Đọc JWT session token từ request cookie
  alt Không có token (Chưa đăng nhập)
    NextAuth-->>MW: null
    MW-->>User: Chuyển hướng 307 sang "/auth/login?callbackUrl=/admin"
  else Đăng nhập với role === "CUSTOMER"
    NextAuth-->>MW: { user: { role: "CUSTOMER" } }
    alt Truy cập trang web giao diện /admin
      MW-->>User: Rewrite sang trang thông báo "/auth/unauthorized"
    else Gọi API /api/admin/*
      MW-->>User: 403 Forbidden { success: false, message: "Yêu cầu quyền ADMIN" }
    end
  else Đăng nhập với role === "ADMIN"
    NextAuth-->>MW: { user: { role: "ADMIN" } }
    MW->>User: 200 OK Cho phép truy cập Dashboard quản trị
  end
```

---

### Luồng (e): Trợ Lý Chatbot AI — Gemini Tool Calling & Fallback Tự Động

```mermaid
sequenceDiagram
  autonumber
  actor Khach as Khách Hàng (Chatbot Widget)
  participant ChatApi as POST /api/ai/chat
  participant Sanitizer as sanitizer.ts (Che PII)
  participant RobustWrap as RobustAIProviderWrapper
  participant GeminiCloud as Google Gemini (gemini-3.5-flash-lite)
  participant Tools as tools.ts (checkStock, validateCoupon)
  participant FallbackProv as FallbackAIProvider (Nội bộ)
  participant DB as SQLite (via Prisma)

  Khach->>ChatApi: "Bánh dâu tây còn không tiệm? SĐT mình 0909123456"
  ChatApi->>Sanitizer: sanitizeUserText(prompt)
  Note over Sanitizer: Ẩn SĐT -> "Bánh dâu tây còn không tiệm? SĐT mình [SĐT_ĐÃ_ẨN]"
  
  ChatApi->>RobustWrap: chat({ messages, tools })
  RobustWrap->>GeminiCloud: Gửi prompt đã che PII kèm khai báo Tools
  
  alt Google Gemini gặp lỗi 429 Quota Exhausted hoặc mất mạng
    GeminiCloud-->>RobustWrap: Error 429 Resource Exhausted
    Note over RobustWrap: Tự động kích hoạt FallbackAIProvider!
    RobustWrap->>FallbackProv: chat({ messages })
    FallbackProv->>DB: Truy vấn SQLite lấy danh sách bánh & tồn kho
    FallbackProv-->>ChatApi: Trả lời mượt mà: "Dạ tiệm còn bánh Strawberry Chantilly..."
  else Gemini hoạt động bình thường
    GeminiCloud-->>RobustWrap: function_call: checkStock({ productName: "dâu tây" })
    RobustWrap->>Tools: executeTool("checkStock", args)
    Tools->>DB: prisma.product.findMany(where: { isActive: true })
    DB-->>Tools: stock: 12 chiếc
    Tools-->>GeminiCloud: tool_response: { inStock: true, stock: 12 }
    GeminiCloud-->>RobustWrap: "Dạ bánh Strawberry Chantilly hiện còn 12 chiếc ạ!"
    RobustWrap-->>ChatApi: Phản hồi văn bản + Thẻ sản phẩm gợi ý
  end

  ChatApi-->>Khach: 200 OK kèm Thẻ bánh để bấm "Thêm vào giỏ" ngay lập tức
```

---

### Luồng (f): Tìm Kiếm Ngữ Nghĩa (Hybrid Vector) & Động Cơ Gợi Ý (Recommendations)

```mermaid
sequenceDiagram
  autonumber
  actor Khach as Khách Hàng
  participant SearchApi as GET /api/search/semantic?q=matcha+ít+ngọt
  participant VecSearch as vector-search.ts (16 Chiều)
  participant RecEngine as recommendations.ts
  participant DB as SQLite (via Prisma)

  Khach->>SearchApi: Tìm kiếm: "matcha ít ngọt tiệc trà"
  SearchApi->>DB: Lấy toàn bộ sản phẩm đang kinh doanh (isActive = true)
  DB-->>SearchApi: Danh sách bánh active
  
  SearchApi->>VecSearch: performHybridSearch(query, products)
  Note over VecSearch: 1. Trích xuất Query Vector 16 chiều:<br/>tea_matcha=0.95, low_sugar=0.95, afternoon_tea=0.85<br/>2. Tính Cosine Similarity với PRODUCT_VECTORS<br/>3. Tính Sparse Keyword Score<br/>4. Điểm tổng = 0.6 * Cosine + 0.4 * Keyword
  VecSearch-->>SearchApi: Xếp hạng top: Kyoto Uji Matcha Zen (Score: 0.92)
  SearchApi-->>Khach: 200 OK { data: [bánh kèm lý do "Thanh mát ít ngọt"] }

  Note over Khach,RecEngine: Khách mở trang chi tiết bánh Uji Matcha:
  Khach->>RecEngine: getPairingProducts("cake-uji-matcha")
  Note over RecEngine: Động cơ Cross-sell phân tích vị giác:<br/>Matcha Uji kết hợp hoàn hảo cùng Bánh Dâu Tây (Đỏ-Xanh may mắn)<br/>và Valrhona Chocolate (Vị đắng bổ trợ giải ngấy)
  RecEngine-->>Khach: Trả về Combo ghép đôi tiệc trà
```

---

## 8. Kiến Trúc Bảo Mật (Security Architecture)

Hệ thống Sweetie Cake áp dụng mô hình phòng thủ theo chiều sâu (Defense-in-Depth):

### 8.1. Xác Thực & Phân Quyền Fail-Closed
- **Xác thực:** Sử dụng NextAuth với chiến lược JSON Web Token (JWT) có thời hạn 30 ngày. Mật khẩu lưu trữ dưới dạng băm `bcrypt` với salt rounds chuẩn ([src/lib/auth.ts:43](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/auth.ts#L43)).
- **Phân quyền hai lớp (Two-tier Enforcement):**
  - *Lớp 1 (Edge Middleware):* Chặn cứng từ tầng gateway mọi truy cập vào `/admin` và `/api/admin` nếu không mang token vai trò `ADMIN` ([src/middleware.ts:10-25](file:///s:/VSCode/Sweetie%20Cake%20Web/src/middleware.ts#L10-L25)).
  - *Lớp 2 (Route Handler Level):* Từng route quản trị kiểm tra lại bằng `await getServerSession(authOptions)` trong khối `try/catch`. Nếu phiên bị lỗi hoặc là `CUSTOMER`, lập tức trả về `403 Forbidden`, không xử lý tiếp logic nghiệp vụ.

### 8.2. Bảo Vệ Dữ Liệu Riêng Tư & Chống Brute Force Số Điện Thoại
- **Mặt nạ PII (PII Masking):** Khách vãng lai xem chi tiết đơn hàng hoặc chat chỉ thấy số điện thoại dạng ẩn `090****456` ([src/lib/chat-auth.ts:52-57](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/chat-auth.ts#L52-L57)).
- **Khóa tạm thời chống dò quét (Lockout Mechanism):** Để mở khóa họ tên đầy đủ và địa chỉ giao hàng, người dùng phải nhập đúng số điện thoại đặt hàng. Nếu nhập sai liên tiếp **5 lần**, hệ thống sẽ khóa chức năng tra cứu của mã đơn đó trong vòng **15 phút** ([src/lib/rate-limiter.ts:20-22, 99-108](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/rate-limiter.ts#L20-L108)).

### 8.3. Bảo Mật Phiên Chat Khách Vãng Lai (Chat Session Possession Token)
- Khách vãng lai không cần đăng nhập vẫn được tạo phiên chat tư vấn. Để ngăn kẻ xấu đoán `sessionId` và xem trộm lịch sử chat, máy chủ sinh ra Possession Token bằng thuật toán HMAC-SHA256: `HMAC_SHA256(sessionId, SECRET)`.
- Client lưu token và truyền lên máy chủ qua HTTP Header chuẩn: `x-chat-token: <token>` hoặc `Authorization: Bearer <token>`. Tuyệt đối không để lộ token trên URL query string ([src/components/chat/ChatbotWidget.tsx:90-103](file:///s:/VSCode/Sweetie%20Cake%20Web/src/components/chat/ChatbotWidget.tsx#L90-L103)).

### 8.4. Quản Lý Secret & Biến Môi Trường (Zero Hardcoded Secrets)
Hệ thống nghiêm cấm mọi giá trị fallback cố định trong mã nguồn. Toàn bộ các secret bắt buộc phải được truyền qua biến môi trường tại thời điểm runtime:
- `NEXTAUTH_SECRET`: Khóa bí mật ký phiên JWT người dùng.
- `WEBHOOK_SECRET` (hoặc alias `PAYMENT_WEBHOOK_SECRET`): Khóa bí mật dùng để xác thực và ký chữ ký số HMAC-SHA256 của Webhook ngân hàng.
- `CHAT_SESSION_SECRET`: Khóa bí mật sinh token sở hữu phiên chat.
- `GEMINI_API_KEY`: Khóa API truy cập Google Gemini (gemini-3.5-flash-lite).
- `DATABASE_URL`: Đường dẫn file SQLite (mặc định `file:./dev.db`).

### 8.5. Giới Hạn Tần Suất (In-memory Rate Limiting)
- Được triển khai bằng thuật toán cửa sổ trượt (Sliding Window In-Memory) theo địa chỉ IP:
  - Tạo đơn hàng (`POST /api/orders`): Tối đa **30 yêu cầu / phút / IP** ([src/app/api/orders/route.ts:79](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L79)).
  - Gửi yêu cầu thiết kế bánh (`POST /api/custom-cakes`): Tối đa **20 yêu cầu / phút / IP** kèm giới hạn dung lượng ảnh phác thảo không quá **5MB** ([src/app/api/custom-cakes/route.ts:33-48](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/route.ts#L33-L48)).
  - Gọi Chatbot AI (`POST /api/ai/chat`): Tối đa **10 yêu cầu / phút / IP** ([src/lib/ai/provider.ts:10](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/provider.ts#L10)).

> [!NOTE]
> **Đặc tính và cơ chế của Rate Limit theo IP (`getClientIp`):** Hàm `getClientIp` giải quyết IP theo thứ tự ưu tiên: `cf-connecting-ip`, phần tử cuối cùng của `x-forwarded-for`, `x-real-ip`, và fallback `127.0.0.1` (mỗi giá trị phải là IP hợp lệ theo `net.isIP`). Lưu ý rằng `cf-connecting-ip` chỉ đáng tin cậy khi đứng sau Cloudflare/tunnel; khi chạy trực tiếp thì header có thể tự đặt được. Lớp chặn thật sự bảo vệ dữ liệu nhạy cảm (SĐT) là cơ chế khóa theo mã đơn (`orderId`, 5 lần sai thì khóa 15 phút) hoàn toàn không phụ thuộc IP.

---

## 9. Kiến Trúc & Quy Trình Kiểm Thử (Testing Architecture)

Dự án sở hữu hệ sinh thái kiểm thử khép kín, phân tách hoàn toàn giữa cơ sở dữ liệu phát triển và kiểm thử:

### 9.1. Cô Lập Tuyệt Đối Cơ Sở Dữ Liệu Kiểm Thử
- **Không sao chép database phát triển:** File [tests/helpers/setup-test-db.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/helpers/setup-test-db.mjs) khởi tạo CSDL `prisma/test.db` mới toanh từ `prisma/schema.prisma` và nạp fixture giả lập. Tuyệt đối không sao chép từ `dev.db` hay `dev.backup.db` nhằm loại trừ nguy cơ rò rỉ dữ liệu cá nhân (PII).
- **Safety Guard Checksum:** Script điều phối [tests/helpers/run-tests.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/helpers/run-tests.mjs) tính mã băm SHA-256 của `prisma/dev.db` trước khi chạy. Nếu phát hiện `dev.db` bị thay đổi dù chỉ 1 byte, tiến trình kiểm thử sẽ lập tức báo lỗi nghiêm trọng và dừng lại.

### 9.2. Phân Bổ Các Bộ Kiểm Thử (129 Unit/Integration + 6 E2E Tests)
1. **Kiểm thử Đơn vị & Tích hợp API (129 Tests):**
   - Chạy lệnh: `npm test` (sử dụng Node.js test runner `--test-concurrency=1` để tránh tranh chấp SQLite lock).
   - [tests/api-security.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/api-security.test.mjs): Bao phủ ma trận RBAC trên 25 route, kiểm tra fail-closed, zero side-effects và cách ly khách hàng A/B.
   - [tests/order-sanitizer.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/order-sanitizer.test.mjs): Kiểm thử bộ lọc Allowlist xem trước đơn hàng (`toUnverifiedOrderPreview`), che họ tên và SĐT, gán rỗng `customerEmail`, ẩn hoàn toàn `userId` và dữ liệu nhạy cảm.
   - [tests/rate-limiter.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/rate-limiter.test.mjs): Kiểm thử cơ chế giải quyết IP an toàn (`getClientIp`), ưu tiên `cf-connecting-ip` (chỉ đáng tin khi đứng sau Cloudflare/tunnel; chạy trực tiếp thì header tự đặt được), phần tử cuối cùng của `x-forwarded-for`, `x-real-ip`, và fallback `127.0.0.1` (mỗi giá trị phải là IP hợp lệ theo `net.isIP`).
   - [tests/admin-metrics.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/admin-metrics.test.mjs): Kiểm tra doanh thu thực tế (chỉ tính PAID, loại bỏ CANCELLED/REFUNDED, ranh giới ngày Asia/Ho_Chi_Minh).
   - [tests/csv-export.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/csv-export.test.mjs): Kiểm tra xuất CSV an toàn với BOM UTF-8, CRLF, phòng thủ formula injection và loại trừ PII.
   - [tests/stock-alerts.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/stock-alerts.test.mjs): Kiểm tra cảnh báo tồn kho thấp $\le 5$, sắp xếp tăng dần và loại trừ sản phẩm ngừng bán.
   - [tests/reorder.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/reorder.test.mjs): Kiểm tra tính năng mua lại đơn hàng (tái tính giá niêm yết hiện tại, khớp variant chuẩn xác, xử lý tồn kho).
   - [tests/soft-delete.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/soft-delete.test.mjs): Kiểm tra soft delete `isActive`, ẩn khỏi catalog và rollback khi giỏ hàng chứa sản phẩm đã ngừng bán.
   - [tests/payment-webhook.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/payment-webhook.test.mjs): Kiểm tra sinh VietQR NAPAS, chữ ký HMAC, chống thanh toán đúp và khóa dò SĐT.
   - [tests/ai-eval.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/ai-eval.test.mjs): 30 kịch bản đánh giá chất lượng phản hồi AI, chống jailbreak prompt injection, và RAG tools.
   - [tests/business-logic.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/business-logic.test.mjs) & [tests/admin-features.test.mjs](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/admin-features.test.mjs): Kiểm tra tính giá, voucher, sitemap và loại bỏ LocalStorage giả ở admin.
2. **Kiểm thử Đầu-Cuối Trình Duyệt E2E (6 Playwright Tests):**
   - Chạy lệnh: `npm run test:e2e`
   - Cấu hình [playwright.config.ts](file:///s:/VSCode/Sweetie%20Cake%20Web/playwright.config.ts) khởi chạy server Next.js độc lập trên cổng **3005** trỏ vào `test.db`, ép `reuseExistingServer: false`.
   - Bắt lỗi console: Bộ guard [tests/e2e/helpers/console-guard.ts](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/e2e/helpers/console-guard.ts) tự động bắt toàn bộ `console.error` và `pageerror` trên trình duyệt.
   - Kiểm tra Polling Realtime không cần reload: [tests/e2e/data-sync.spec.ts](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/e2e/data-sync.spec.ts) mở 2 browser context độc lập (Khách & Admin), xác nhận khách tự đổi sang trạng thái `Đã thanh toán` trong vòng 4-6 giây khi Admin kích hoạt webhook giả lập.

---

## 10. Chạy Ứng Dụng & Hướng Dẫn Triển Khai

### 10.1. Chạy trong môi trường Phát Triển (Local Development)
1. Cài đặt các thư viện phụ thuộc:
   ```bash
   npm install
   ```
2. Khởi tạo cơ sở dữ liệu và dữ liệu mẫu SQLite:
   ```bash
   npx prisma db push
   npx tsx prisma/seed.ts
   ```

   > [!WARNING]
   > **Cảnh báo khi chạy seed trên `dev.db` đã có dữ liệu:**  
   > Lệnh `npx tsx prisma/seed.ts` sử dụng `prisma.user.upsert` sẽ ghi đè mật khẩu của tài khoản Admin và Customer về giá trị mặc định (`Admin@123456`, `Khach@123456`), đồng thời cập nhật lại các sản phẩm và cấu hình banner về trạng thái seed ban đầu. Chỉ chạy seed khi khởi tạo dự án mới hoặc khi muốn khôi phục dữ liệu mẫu!

3. Khởi chạy máy chủ phát triển Next.js:
   ```bash
   npm run dev
   # Ứng dụng chạy tại: http://localhost:3000
   ```

### 10.2. Biên Dịch Sản Phẩm & Khởi Chạy (Production Build & Start)
1. Biên dịch tối ưu hóa toàn bộ hệ thống (Next.js tạo 35 static page/chunk passes cho 19 trang giao diện và 25 route handlers):
   ```bash
   npm run build
   ```
2. Khởi chạy máy chủ sản xuất:
   ```bash
   npm run start
   # Chạy trên cổng mặc định 3000
   ```

### 10.3. Các Biến Môi Trường Cần Thiết
Khai báo tại file `.env.local` (tham khảo [.env.example](file:///s:/VSCode/Sweetie%20Cake%20Web/.env.example)):
- `DATABASE_URL="file:./dev.db"` *(Bắt buộc)*
- `NEXTAUTH_SECRET="<tạo-chuỗi-ngẫu-nhiên-32-byte-hex>"` *(Bắt buộc)*
- `NEXTAUTH_URL="http://localhost:3000"` *(Bắt buộc — đổi thành URL HTTPS của tunnel khi demo ra ngoài)*
- `WEBHOOK_SECRET="<tạo-chuỗi-ngẫu-nhiên-32-byte-hex>"` *(Bắt buộc — khóa bí mật ký HMAC Webhook)*
- `CHAT_SESSION_SECRET="<tạo-chuỗi-ngẫu-nhiên-32-byte-hex>"` *(Bắt buộc — khóa bí mật sinh token chat)*
- `GEMINI_API_KEY="<khóa-api-google-ai-studio>"` *(Tùy chọn: Nếu để trống, hệ thống tự động chạy FallbackAIProvider nội bộ hoàn toàn miễn phí và không cần Internet)*
- `GEMINI_MODEL="gemini-3.5-flash-lite"` *(Bắt buộc cấu hình rõ ràng trong môi trường; khuyến nghị mặc định: gemini-3.5-flash-lite; ghi chú: gemini-3.8-flash có thể chậm/quá tải 503 ở gói miễn phí; gemini-3.1-flash-lite là phương án dự phòng)*

**Lệnh tạo chuỗi bí mật ngẫu nhiên bảo mật cao (Node.js Crypto):**
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

### 10.4. Hướng Dẫn Chạy Demo Qua Tunnel (Ngrok / Cloudflare Tunnel / Localtunnel)
Khi cần mở ứng dụng cho giảng viên, hội đồng chấm điểm hoặc khách hàng dùng thử từ xa mà không triển khai lên hosting máy chủ trả phí:

1. **Khởi chạy bản sản xuất (Production Build & Start):**
   - Tuyệt đối không dùng `npm run dev` để chạy qua tunnel (vì dev mode chậm, không tối ưu bộ nhớ và để lộ Next.js dev overlay khi có cảnh báo). Luôn biên dịch và chạy bằng:
     ```bash
     npm run build
     npm run start
     ```
2. **Khai báo đầy đủ các biến môi trường bí mật:**
   - Bảo đảm các biến `NEXTAUTH_SECRET`, `WEBHOOK_SECRET`, `CHAT_SESSION_SECRET` đều sử dụng chuỗi ngẫu nhiên dài tối thiểu 32 ký tự sinh từ `node crypto`, không dùng chuỗi mặc định dễ đoán.
3. **Cập nhật biến `NEXTAUTH_URL` theo domain tunnel:**
   - NextAuth bắt buộc `NEXTAUTH_URL` phải khớp chính xác với domain công khai mà trình duyệt đang truy cập (ví dụ `https://sweetie-cake.trycloudflare.com` hoặc `https://abcxyz.ngrok-free.app`), nếu không cookie phiên làm việc sẽ bị lỗi CSRF mismatch và không thể đăng nhập.
4. **BẮT BUỘC đổi mật khẩu tài khoản Admin mặc định:**
   - Trước khi bật tunnel ra mạng Internet công cộng, phải đăng nhập vào hệ thống và đổi mật khẩu Admin (hoặc đặt biến `SEED_ADMIN_PASSWORD` trước khi seed) để tránh các bot mạng tự động dò quét và chiếm quyền điều khiển `/admin`.
5. **TẮT tunnel ngay sau khi hoàn thành buổi demo:**
   - Đóng tiến trình tunnel ngay khi buổi thuyết trình / đánh giá kết thúc để bảo đảm an toàn cho máy trạm cá nhân và bảo toàn cơ sở dữ liệu SQLite cục bộ.

---

## 11. Giới Hạn Hiện Tại, Phần Mô Phỏng & Hướng Mở Rộng

Nhằm giữ tính trung thực tuyệt đối của tài liệu kỹ thuật, bảng dưới đây phân định rõ ràng giữa các tính năng **ĐÃ LÀM THẬT** và các tính năng **MÔ PHỎNG (MOCK)**:

| Phân hệ chức năng | Trạng thái hiện tại | Mô tả chi tiết trong mã nguồn |
| :--- | :---: | :--- |
| **Tính giá & Mã giảm giá** | **ĐÃ LÀM THẬT** | Máy chủ tính lại 100% giá, kiểm tra hạn dùng và số tiền tối thiểu trong SQLite ([orders/route.ts:161-230](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L161-L230)). |
| **Trừ tồn kho Atomic** | **ĐÃ LÀM THẬT** | Dùng câu lệnh cập nhật có điều kiện trong transaction, chống race condition ([orders/route.ts:243-264](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/orders/route.ts#L243-L264)). |
| **Xóa mềm (Soft Delete)** | **ĐÃ LÀM THẬT** | Cột `isActive` ẩn bánh khỏi storefront, giữ nguyên bản ghi `OrderItem` ([products/[id]/route.ts:58-75](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/%5Bid%5D/route.ts#L58-L75)). |
| **Xác thực Webhook HMAC** | **ĐÃ LÀM THẬT** | Tính và kiểm tra chữ ký HMAC-SHA256, kiểm tra idempotency chống nạp tiền đúp ([webhooks/payment/route.ts:30-98](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/webhooks/payment/route.ts#L30-L98)). |
| **Trợ lý AI & Vector Search**| **ĐÃ LÀM THẬT** | Tích hợp Google Gemini (gemini-3.5-flash-lite) Cloud qua API Key, Tool Calling đọc CSDL SQLite, Vector Search 16 chiều ([src/lib/ai/*](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/ai/)). |
| **Gửi Email Hóa Đơn** | **MÔ PHỎNG** | Hàm `sendOrderConfirmationEmail` sinh nội dung HTML hóa đơn đầy đủ nhưng chỉ **in log ra console terminal** (`📧 [INVOICE EMAIL] Sent to...`), chưa tích hợp dịch vụ SMTP thật như Resend hay SendGrid ([src/lib/email/invoice-email.ts:137](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/email/invoice-email.ts#L137)). |
| **Webhook Ngân Hàng** | **MÔ PHỎNG** | Cơ chế xác thực webhook là thật; tuy nhiên việc nhận tiền từ ngân hàng được mô phỏng thông qua nút bấm của Admin tại route `/api/admin/simulate-webhook` do đồ án chạy local không có IP tĩnh Internet ([src/app/api/admin/simulate-webhook/route.ts:7-96](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/simulate-webhook/route.ts#L7-L96)). |
| **Thanh toán Thẻ Quốc Tế** | **MÔ PHỎNG** | Phương thức CARD chuyển hướng sang màn hình giả lập thẻ, chưa kết nối cổng thẻ quốc tế (Stripe/VNPay) thật. |
| **Lưu Trữ Ảnh Tải Lên** | **MÔ PHỎNG / CỤC BỘ** | Ảnh tải lên được chuyển thành chuỗi Base64 lưu trực tiếp vào CSDL SQLite hoặc thư mục tĩnh `public/`, chưa dùng S3 / Cloudinary. |
| **Cơ sở dữ liệu SQLite** | **GIỚI HẠN LOCAL** | SQLite chỉ hỗ trợ 1 tiến trình ghi tại một thời điểm, rất nhẹ và phù hợp chạy demo đồ án không tốn tiền hosting. Khi đưa lên mạng Internet phục vụ hàng ngàn khách, cần chuyển sang PostgreSQL. |

### Hướng Mở Rộng Khi Triển Khai Thực Tế (Production Scaling):
1. **Chuyển đổi CSDL:** Đổi `provider = "sqlite"` sang `"postgresql"` trong `prisma/schema.prisma` và trỏ tới dịch vụ đám mây (Supabase, Neon hoặc AWS RDS).
2. **Cổng Email Thực Tế:** Cấu hình thư viện `resend` hoặc `nodemailer` kết nối tài khoản SMTP doanh nghiệp để gửi email hóa đơn thực đến hộp thư khách hàng.
3. **Phân tán Rate Limiting:** Chuyển bộ lưu trữ rate-limiting trong bộ nhớ (`Map`) sang Redis (Upstash Redis) để đồng bộ tần suất truy cập khi chạy Next.js trên nhiều container/instance.
4. **Lưu Trữ Ảnh Đám Mây:** Tích hợp AWS S3 hoặc Cloudinary để tối ưu hóa nén ảnh WebP/AVIF và giảm tải cho máy chủ web.

## 12. Hệ Thống Thiết Kế (Design System & UI Architecture)

### 12.1. Triết Lý Thiết Kế: Warm Luxury Boutique Pâtisserie
Hệ thống giao diện của Sweetie Cake Web được định hình theo trường phái **Warm Luxury (Boutique Bánh Ngọt Pháp Ấm Áp & Sang Trọng)**, mang lại cảm giác thủ công tinh tế, thơm ngọt và cao cấp, đối lập với phong cách công nghiệp hay thương mại điện tử đại trà.

### 12.2. Bảng Tokens Màu Sắc (Color Tokens)
Hệ thống token màu được khai báo tập trung trong `tailwind.config.js` dưới namespace `bakery`:
- **Nhóm Sô-cô-la & Nền Tối:**
  - `bakery-chocolate` (`#3D2314`): Tông màu chủ đạo thương hiệu cho tiêu đề, nút hành động chính và viền vi tế.
  - `bakery-chocolate-dark` (`#2B1810`): Nền thanh điều hướng tối, footer và các khối tương phản cao.
  - `bakery-chocolate-light` (`#5A3825`): Trạng thái hover cho các thành phần màu sô-cô-la.
- **Nhóm Kem & Giấy Nướng (Warm Backgrounds):**
  - `bakery-cream` (`#FAF6F0`): Màu nền kem ấm đặc trưng thay thế cho nền trắng gắt (`#FFFFFF`).
  - `bakery-cream-light` (`#FFFDF9`): Nền sáng nhẹ cho bề mặt thẻ nội dung.
  - `bakery-paper` (`#FAF8F5`): Tông màu giấy lót nướng bánh, dùng cho các khối phụ và thanh tab.
  - `bakery-ivory` (`#F7F5F0`) & `bakery-beige` (`#F5EBE1`): Màu ngăn cách phân vùng nhẹ nhàng.
- **Nhóm Điểm Xuyết (Accents & Highlights):**
  - `bakery-pink` (`#D9777F`), `bakery-pink-light` (`#F7E6E8`), `bakery-pink-dark` (`#B85B63`): Tông hồng dâu thanh lịch cho huy hiệu "Bán Chạy", tag ưu đãi và trạng thái active.
  - `bakery-gold` (`#C99A45`), `bakery-gold-light` (`#F3E3B6`): Tông vàng mật ong cho huy hiệu hoàng gia, xếp hạng và điểm nhấn cao cấp.
  - `bakery-muted` (`#6B5E57`): Màu xám ấm cho văn bản phụ và mô tả chi tiết.

### 12.3. Kiểu Chữ (Typography)
- **Serif Font (`font-serif`):** Sử dụng `Playfair Display` (Google Fonts) nạp qua `next/font/google` với biến `--font-playfair`. Áp dụng cho các tiêu đề chính (H1, H2, H3), tên sản phẩm bánh, tạo dấu ấn thẩm mỹ thủ công nước Pháp.
- **Sans-Serif Font (`font-sans`):** Sử dụng `Plus Jakarta Sans` với biến `--font-jakarta`. Áp dụng cho toàn bộ nội dung văn bản, bảng dữ liệu, form biểu mẫu và giá tiền nhằm đảm bảo khả năng đọc thông tin tối ưu trên mọi màn hình.

### 12.4. Hệ Thống Bóng Đổ (Elevation & Shadows)
Hệ thống shadow tùy chỉnh tạo chiều sâu tự nhiên với sắc thái sô-cô-la (`rgba(61, 35, 20, ...)`) thay vì bóng đen thô:
- `shadow-2xs`: `0 1px 1px 0 rgba(61, 35, 20, 0.04)` (viền nổi nhẹ cho thẻ phụ).
- `shadow-xs`: `0 1px 2px 0 rgba(61, 35, 20, 0.05)` (nổi cho các input, button nhỏ).
- `shadow-soft`: `0 4px 20px -2px rgba(61, 35, 20, 0.06)` (thẻ sản phẩm trạng thái tĩnh).
- `shadow-warm`: `0 10px 30px -4px rgba(61, 35, 20, 0.12)` (thẻ sản phẩm khi hover, nâng lên nhẹ nhàng).
- `shadow-luxury`: `0 12px 32px -8px rgba(61, 35, 20, 0.10)` (khung giỏ hàng trượt và modal).
- `shadow-glow`: `0 0 25px rgba(217, 119, 127, 0.25)` (vùng phát sáng hồng cho CTA).

### 12.5. Bộ Thành Phần Tái Sử Dụng (UI Primitives - `src/components/ui/`)
1. **`ConfirmModal` (`ConfirmModal.tsx`):**
   - Hộp thoại xác nhận thay thế hoàn toàn `window.confirm()`.
   - Các biến thể: `danger` (xác nhận hủy đơn, xóa/lưu trữ sản phẩm), `warning` (khôi phục cài đặt gốc), `info`.
   - Hỗ trợ phím tắt `Escape`, khóa cuộn nền (`overflow = "hidden"`) và tự động dọn dẹp khi đóng hoặc khi unmount khỏi DOM.
2. **`EmptyState` (`EmptyState.tsx`):**
   - Trình bày trực quan trạng thái không có dữ liệu (giỏ hàng rỗng, không tìm thấy bánh khi lọc, chưa có đơn hàng).
   - Đi kèm icon, mô tả nhẹ nhàng và nút hành động chuyển hướng thuận tiện.
3. **`Skeleton` (`Skeleton.tsx`):**
   - Bộ khung nạp dữ liệu với hiệu ứng chuyển sắc ánh kim (`animate-pulse`), ngăn ngừa tối đa hiện tượng chớp layout (Cumulative Layout Shift - CLS) khi tải danh sách bánh và lịch sử đơn hàng.
4. **`Reveal` (`Reveal.tsx`):**
   - Khối bọc hiệu ứng cuộn trang sử dụng `IntersectionObserver`.
   - Cấu hình `animation-fill-mode: backwards` và kết thúc ở `transform: none` nhằm triệt tiêu lỗi layout với các phần tử con.
   - Tuyệt đối không bọc quanh phần tử `position: fixed` hoặc khối LCP đầu màn hình.

### 12.6. Quy Ước Animation & Hỗ Trợ `prefers-reduced-motion`
- **Thời lượng:** Chuẩn hóa thời lượng hoạt ảnh ngắn và tinh tế (`duration-200` đến `duration-300`).
- **Khả năng tiếp cận:** Tích hợp quy tắc CSS `@media (prefers-reduced-motion: reduce)` trong `src/app/globals.css`. Khi người dùng bật tùy chọn giảm chuyển động trong hệ điều hành, toàn bộ animation và transition phức tạp được đưa về trạng thái tức thì (`duration: 0.01ms`, `transform: none`), đảm bảo trải nghiệm an toàn cho người dùng nhạy cảm với chuyển động.

---

## 13. Phân Hệ Tính Năng Nâng Cấp (Upgraded Feature Modules — Nhánh `feat/feature-upgrade`)

> [!NOTE]
> **Cam Kết Bất Biến Kiến Trúc (Architectural Invariant):**  
> Toàn bộ các phân hệ nâng cấp bên dưới **không thay đổi cấu trúc cơ sở dữ liệu** (`prisma/schema.prisma`) và **không bổ sung bất kỳ API route mới nào**. Tất cả tính năng đều tận dụng 100% các API hiện có và các tiện ích tính toán an toàn cô lập phía client / helper library.

### 13.1. Phân Tích Doanh Thu Chuẩn Kế Toán (Revenue Metrics Engine)
- **Vị trí mã nguồn:** `src/lib/admin-metrics.ts`, `src/app/admin/page.tsx`
- **Định nghĩa doanh thu:** Doanh thu thực tế chỉ ghi nhận từ các đơn hàng có trạng thái thanh toán `paymentStatus === "PAID"`. Loại trừ hoàn toàn các đơn bị hủy (`status === "CANCELLED"`) hoặc hoàn tiền (`paymentStatus === "REFUNDED"`). Đơn chưa thanh toán (`UNPAID`) tuyệt đối không tính vào doanh thu.
- **Xử lý thời gian đa vùng:** Ranh giới ngày được tính toán nghiêm ngặt theo múi giờ `Asia/Ho_Chi_Minh` (UTC+7) thông qua `Intl.DateTimeFormat`, ngăn chặn sai lệch số liệu thống kê khi máy chủ chạy ở múi giờ UTC hoặc các múi giờ khác.
- **Biểu đồ Pure SVG & Tiếp cận (a11y):** Trực quan hóa xu hướng doanh thu và phân bổ đơn hàng bằng SVG thuần túy (không nạp thư viện ngoài nặng nề), hỗ trợ `prefers-reduced-motion` và tích hợp bảng số liệu truy cập (`showTableFallback`) với `caption` và `scope="col"` (các hỗ trợ truy cập đã triển khai: aria, bàn phím, vùng chạm 44px, bảng số liệu thay thế).
- **Top 5 Bánh Bán Chạy:** Tổng hợp từ các bản ghi `OrderItem` snapshot của các đơn hàng thành công, loại trừ đơn hủy.

### 13.2. Xuất Báo Cáo CSV Đơn Hàng Bảo Mật (Secure Orders CSV Export)
- **Vị trí mã nguồn:** `src/lib/csv-export.ts`, `src/app/admin/orders/page.tsx`
- **Tương thích Microsoft Excel:** Bắt đầu bằng UTF-8 BOM (`\uFEFF`) và ngắt dòng CRLF (`\r\n`), hiển thị tiếng Việt có dấu chuẩn xác mà không bị lỗi encoding.
- **Phòng thủ Formula Injection mở rộng:** Trước khi thẩm định ký tự công thức (`=`, `+`, `-`, `@`), hệ thống loại bỏ toàn bộ khoảng trắng, ký tự điều khiển ASCII và ký tự trắng Unicode (`\t`, `\r`, `\n`, `\u00A0`...). Nếu là chuỗi công thức, thêm dấu nháy đơn (`'`) vào giá trị gốc để vô hiệu hóa thực thi mã lệnh trên bảng tính.
- **Bảo mật quyền riêng tư (Privacy-First):** Mặc định không chứa SĐT, email, địa chỉ, ghi chú; có cột tên khách, chỉ xuất đúng tập đơn hàng đang được lọc trên màn hình quản trị.

### 13.3. Cảnh Báo Tồn Kho Thấp Read-Only (Read-Only Low Stock Alerts)
- **Vị trí mã nguồn:** `src/lib/stock-alerts.ts`, `src/app/admin/page.tsx`, `src/app/admin/products/page.tsx`
- **Cơ chế chỉ đọc an toàn:** Hoạt động hoàn toàn ở chế độ read-only, không làm thay đổi tồn kho hay can thiệp vào transaction đặt hàng.
- **Ngưỡng cảnh báo:** Lọc các bánh đang mở bán (`isActive === true`) có `stock <= 5` (`LOW_STOCK_THRESHOLD = 5`), sắp xếp tăng dần theo tồn kho (`stock = 0`: "Hết hàng", `stock = 1..5`: "Sắp hết").
- **Tương tác trực quan:** Xuất hiện đồng bộ trên Dashboard và Quản lý Bánh; bấm tên bánh sẽ cuộn mượt mà đến đúng hàng sản phẩm trong bảng quản lý (`#product-[id]`). Ghi chú rõ tồn kho tính theo sản phẩm, không theo size.

### 13.4. Mua Lại Đơn Hàng 1-Chạm (1-Click Reorder & Order Mini Timeline)
- **Vị trí mã nguồn:** `src/lib/reorder-helper.ts`, `src/app/account/orders/page.tsx`
- **Tái tính giá theo thời gian thực:** Giá từng món được tính lại trực tiếp từ catalog hiện tại (`basePrice + priceDelta`), tuyệt đối không dùng giá snapshot cũ trong đơn quá khứ.
- **So khớp biến thể nghiêm ngặt:** Khớp chính xác theo ID hoặc tên biến thể; loại bỏ cơ chế tự đổi size âm thầm. Nếu biến thể cũ không còn, bỏ qua món đó và thông báo rõ (`VARIANT_NOT_FOUND`).
- **Kiểm soát tồn kho:** Nếu số lượng cũ vượt quá tồn kho thực tế, món bánh bị bỏ qua kèm thông báo rõ ràng (`OUT_OF_STOCK`), không thêm vào giỏ số lượng vượt tồn kho.
- **Không tự checkout:** Các món hợp lệ được nạp vào `CartContext` và mở ngăn kéo giỏ hàng để khách chủ động kiểm tra lời nhắn bánh, độ ngọt và voucher trước khi gửi đơn.
- **Mini Timeline:** Hiển thị 5 chặng tiến độ (`Đặt đơn` $\to$ `Xác nhận` $\to$ `Làm bánh` $\to$ `Đang giao` $\to$ `Hoàn tất`) trích xuất từ dữ liệu `statusHistory`.

### 13.5. Kiểm Thử Cách Ly Khách Hàng A/B & Phòng Tuyến PII (Customer A/B Isolation)
- **Vị trí mã nguồn:** `tests/api-security.test.mjs` (`SEC-CUSTOMER-ISOLATION`)
- **Cách ly danh sách đơn (`GET /api/orders`):** Khách hàng A chỉ nhận được danh sách đơn hàng thuộc sở hữu của mình (`userId` hoặc `customerEmail` khớp phiên đăng nhập). Đơn hàng của Khách hàng B hoàn toàn vô hình đối với Khách hàng A.
- **Mặt nạ hóa PII khi truy cập chéo bằng Allowlist (`GET /api/orders/[id]`):** Tuyến API tra cứu chi tiết đơn hàng áp dụng cơ chế Allowlist nghiêm ngặt (`toUnverifiedOrderPreview`) ở nhánh chưa xác minh SĐT: `customerEmail` gán rỗng `""`, `userId` hoàn toàn bị loại bỏ (`undefined`), `ward/district/city` gán rỗng `""`, `address` hiển thị chuỗi che `Đã ẩn để bảo mật`, `notes` gán `null`. Điều này đảm bảo dù model `Order` có mở rộng thêm bất kỳ trường nào trong tương lai cũng không thể bị rò rỉ tự động (Fail-Closed).
- **Cơ chế phân giải IP an toàn (`getClientIp`) & Khóa tạm chống brute-force:** Hàm `getClientIp` trong `src/lib/rate-limiter.ts` ưu tiên `cf-connecting-ip` (chỉ đáng tin khi đứng sau Cloudflare/tunnel; chạy trực tiếp thì header tự đặt được), kế đến là phần tử cuối cùng (bên phải nhất) của `x-forwarded-for` do proxy gần nhất gắn vào, kế đến `x-real-ip`, và fallback `127.0.0.1` (mỗi giá trị phải là IP hợp lệ theo `net.isIP`). Lớp chặn thật sự bảo vệ số điện thoại là cơ chế khóa theo mã đơn (`checkOrderPhoneLockout`, 5 lần sai khóa 15 phút) độc lập với IP.
