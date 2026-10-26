# Sweetie Cake - Haute Pâtisserie & Bakery E-Commerce Platform

> Nền tảng thương mại điện tử tiệm bánh kem tươi thủ công cao cấp phong cách Pháp & Hàn Quốc.
> Xây dựng bằng **Next.js 14 (App Router)**, **TypeScript Strict**, **Prisma ORM**, **NextAuth.js (RBAC)**, thanh toán **VietQR 24/7** tích hợp Webhook HMAC-SHA256, công cụ tìm kiếm ngữ nghĩa vector **16 chiều (AI Semantic Search)** và trợ lý tư vấn bánh thông minh **AI Sommelier**.

[![Next.js](https://img.shields.io/badge/Next.js-14.2.20-black?logo=next.js)](https://nextjs.org/)
[![TypeScript](https://img.shields.io/badge/TypeScript-5.7.2-blue?logo=typescript)](https://www.typescriptlang.org/)
[![Prisma](https://img.shields.io/badge/Prisma-6.19.3-teal?logo=prisma)](https://www.prisma.io/)
[![Tailwind CSS](https://img.shields.io/badge/Tailwind_CSS-3.4.17-sky?logo=tailwind-css)](https://tailwindcss.com/)
[![Tests](https://img.shields.io/badge/Automated_Tests-129_Passing-success)]()
[![E2E Tests](https://img.shields.io/badge/Playwright_E2E-6_Passing-success)]()
[![Code Quality](https://img.shields.io/badge/ESLint-0_Warnings-brightgreen)]()

---

## Chạy Nhanh Từ File Zip (Cho Người Nhận và AI Agent)

Phần này hướng dẫn các bước tinh gọn nhất để người nhận mã nguồn (hoặc AI agent) giải nén file zip và khởi chạy hệ thống Sweetie Cake thành công ngay trên máy cục bộ trong vài phút (phần lớn là thời gian npm install và npm run build) mà không cần đăng ký bất kỳ dịch vụ hay khóa API trả phí nào.

### Yêu Cầu Môi Trường (Prerequisites)
- **Node.js:** Phiên bản tối thiểu **Node.js >= 18.17.0** (khuyến nghị Node.js 18.x, 20.x, hoặc 22.x LTS - bắt buộc theo yêu cầu kỹ thuật của Next.js 14). Kiểm tra bằng lệnh: `node -v`.
- **Trình quản lý gói:** `npm` (đi kèm sẵn với Node.js, kiểm tra bằng lệnh: `npm -v`).
- **Khóa API bên ngoài:** **Không cần bất kỳ khóa API trả phí nào** để chạy ứng dụng. Hệ thống sử dụng SQLite cục bộ độc lập và trợ lý ảo AI có sẵn chế độ Fallback nội bộ (`FallbackAIProvider`) chạy thuật toán so khớp tri thức và vector 16 chiều mà không phụ thuộc vào internet.

### Hướng Dẫn Khởi Chạy Từng Dòng Lệnh (PowerShell & Bash)

Mở terminal (PowerShell trên Windows hoặc Bash trên macOS/Linux) tại thư mục gốc của dự án vừa giải nén và thực hiện tuần tự các bước sau:

#### Bước 1: Tạo tệp cấu hình `.env`
Sao chép từ tệp mẫu `.env.example`:
- **PowerShell (Windows):**
  ```powershell
  Copy-Item .env.example .env
  ```
- **Bash (macOS / Linux):**
  ```bash
  cp .env.example .env
  ```

> [!IMPORTANT]
> **Vì sao sử dụng tệp `.env` thay vì `.env.local`?**
> Prisma CLI (các lệnh `npx prisma db push`, `npx prisma generate`, `npx prisma db seed`) mặc định chỉ tự động tìm và đọc tệp `.env` tại thư mục gốc của dự án. Trong khi đó, Next.js tự động nhận diện và nạp cả `.env` lẫn `.env.local`. Do đó, việc sử dụng duy nhất một tệp `.env` giúp toàn bộ hệ sinh thái (cả Next.js và Prisma CLI) đọc chung một nguồn cấu hình, tránh hoàn toàn lỗi `Environment variable not found: DATABASE_URL`.
>
> ⚠️ **Lưu ý bảo mật:** Tệp `.env` đã được cấu hình loại trừ trong `.gitignore`. Tuyệt đối không commit tệp `.env` hoặc đính kèm tệp `.env` chứa bí mật thật vào các file nén zip/tar khi chia sẻ mã nguồn.

#### Bước 2: Thiết lập các biến môi trường
Mở tệp `.env` vừa tạo và kiểm tra các biến. Dự án yêu cầu các giá trị bí mật tối thiểu 32 ký tự để bảo mật phiên đăng nhập và chữ ký số.

Sinh chuỗi bí mật ngẫu nhiên an toàn (32 bytes hex) bằng lệnh Node.js có sẵn trên máy:
```bash
node -e "console.log(require('crypto').randomBytes(32).toString('hex'))"
```

**Bảng kê chi tiết các biến môi trường:**
- **Biến bắt buộc:**
  - `DATABASE_URL="file:./dev.db"`: Đường dẫn cơ sở dữ liệu SQLite cục bộ (giữ nguyên mặc định).
  - `NEXTAUTH_URL="http://localhost:3000"`: URL gốc của website.
  - `NEXTAUTH_SECRET`: Khóa bí mật dùng để ký và giải mã JWT token phiên đăng nhập (sinh ngẫu nhiên bằng lệnh trên).
  - `WEBHOOK_SECRET`: Khóa bí mật dùng để sinh và kiểm tra chữ ký HMAC-SHA256 của Webhook thanh toán VietQR (sinh ngẫu nhiên bằng lệnh trên; chấp nhận alias `PAYMENT_WEBHOOK_SECRET`).
  - `CHAT_SESSION_SECRET`: Khóa bí mật cấp token phiên chat cho khách vãng lai (sinh ngẫu nhiên bằng lệnh trên; nếu để trống hệ thống sẽ tự động dùng giá trị của `NEXTAUTH_SECRET`).
  - `NEXT_PUBLIC_APP_URL="http://localhost:3000"`: URL công khai của website (dùng cho canonical URL và sitemap).
  - `NEXT_PUBLIC_APP_ENV="development"`: Môi trường chạy ứng dụng.
  - Cấu hình cổng VietQR mô phỏng: `VIETQR_BANK_ID="970422"`, `VIETQR_ACCOUNT_NO="0909888999"`, `VIETQR_ACCOUNT_NAME="TIEM BANH SWEETIE CAKE"`, `VIETQR_TEMPLATE="compact"`.
- **Biến tùy chọn (Optional):**
  - `GEMINI_API_KEY`: Khóa API Google Gemini. **Tùy chọn** — nếu bỏ trống hoặc chưa cấu hình, trợ lý ảo Chatbot sẽ tự động kích hoạt chế độ Fallback nội bộ cục bộ (`FallbackAIProvider`) dựa trên luật tri thức và tìm kiếm ngữ nghĩa vector 16 chiều mà không gặp lỗi và không dừng tiến trình.
  - `GEMINI_MODEL`: Model Gemini sử dụng (mặc định `gemini-3.5-flash-lite`).
  - `AI_PROVIDER_DEFAULT`: Provider AI mặc định (mặc định `auto`).
  - `SEED_ADMIN_PASSWORD`: Mật khẩu khởi tạo admin khi chạy seed (mặc định trong dev là `Admin@123456`).
  - `SEED_CUSTOMER_PASSWORD`: Mật khẩu khởi tạo khách hàng khi chạy seed (mặc định trong dev là `Khach@123456`).

#### Bước 3: Cài đặt thư viện dependencies
```bash
npm install
```

#### Bước 4: Khởi tạo Prisma Client
```bash
npx prisma generate
```

#### Bước 5: Đồng bộ cơ sở dữ liệu SQLite
Tạo các bảng dữ liệu trong file SQLite `dev.db` theo schema định nghĩa:
```bash
npx prisma db push
```

#### Bước 6: Nạp dữ liệu mẫu ban đầu (Seed Database)
Nạp 6 danh mục, 6 loại bánh cao cấp kèm biến thể kích thước, mã giảm giá, tài khoản mẫu:
```bash
npx prisma db seed
```

#### Bước 7: Xây dựng bản dựng sản xuất (Build)
```bash
npm run build
```

#### Bước 8: Khởi động máy chủ ứng dụng
- **Chế độ Production (khuyến nghị để đánh giá hiệu năng thật):**
  ```bash
  npm start
  ```
- *(Hoặc chế độ Development nếu cần xem mã nguồn trực tiếp: `npm run dev`)*

#### Bước 9: Truy cập ứng dụng
Mở trình duyệt web và truy cập các địa chỉ:
- **Trang chủ cửa hàng (Storefront):** [http://localhost:3000](http://localhost:3000)
- **Đăng nhập hệ thống:** [http://localhost:3000/auth/login](http://localhost:3000/auth/login)
- **Trung tâm Quản trị (Admin Panel):** [http://localhost:3000/admin](http://localhost:3000/admin)
- **Lịch sử đơn hàng cá nhân:** [http://localhost:3000/account/orders](http://localhost:3000/account/orders)
- **Để tắt máy chủ:** Nhấn tổ hợp phím `Ctrl + C` trên cửa sổ terminal.

---

### Tài Khoản Quản Trị và Khách Hàng Mẫu

Dữ liệu khởi tạo mẫu từ `prisma/seed.ts` cung cấp sẵn 2 tài khoản thử nghiệm:

| Vai trò | Email đăng nhập | Mật khẩu mẫu ban đầu | Quyền hạn (Role) | Chức năng kiểm thử chính |
| :--- | :--- | :--- | :--- | :--- |
| **Quản trị viên (Admin)** | `admin@sweetiecake.vn` | `Admin@123456` | `ADMIN` | Truy cập `/admin`, xem Dashboard doanh thu chuẩn kế toán, xuất CSV đơn hàng bảo mật, cảnh báo tồn kho thấp $\le 5$, quản lý đơn hàng & duyệt báo giá bánh thiết kế. |
| **Khách hàng mẫu (Customer)** | `khachhang@sweetiecake.vn` | `Khach@123456` | `CUSTOMER` | Trải nghiệm mua sắm, áp mã giảm giá, kiểm tra lịch sử `/account/orders`, tính năng mua lại đơn hàng 1-chạm (Reorder), theo dõi tiến độ mini timeline. |

> [!CAUTION]
> **Cảnh báo an ninh bắt buộc:** Mật khẩu mẫu ở trên chỉ dành riêng cho môi trường chạy thử nghiệm cục bộ (local evaluation). **Tuyệt đối không sử dụng mật khẩu mặc định khi triển khai ứng dụng ra môi trường Internet.** Trước khi đưa ra Internet, bắt buộc đổi mật khẩu quản trị viên an toàn bằng script có sẵn:
> ```bash
> node scripts/reset-admin-password.mjs
> ```
> *(Script chạy trên terminal ẩn ký tự mật khẩu, kiểm tra độ dài tối thiểu 10 ký tự, cấm mật khẩu mặc định, mã hóa bcryptjs 10 rounds và yêu cầu xác nhận trước khi cập nhật CSDL).*

---

### Quy Tắc Dành Cho AI Agent (Rules for AI Agents)

Khi một AI Agent (như Claude, Codex, Gemini, Antigravity, v.v.) được giao nhiệm vụ tự động giải nén, kiểm tra hoặc khởi chạy dự án này trên máy người dùng, **bắt buộc tuân thủ 100% các quy tắc an toàn sau**:

1. **Phạm vi thực thi cô lập:** Chỉ thực thi các lệnh bên trong thư mục gốc của dự án (`cwd`). Tuyệt đối không đọc, ghi, sửa đổi hay can thiệp vào bất kỳ tệp tin/thư mục nào bên ngoài cây thư mục dự án.
2. **Tự động sinh bí mật an toàn & không in ra log:** Khi tạo `.env`, tự động sinh các giá trị ngẫu nhiên cho `NEXTAUTH_SECRET`, `WEBHOOK_SECRET`, `CHAT_SESSION_SECRET` bằng lệnh Node.js crypto; **tuyệt đối không in (echo/print/log)** các chuỗi bí mật này ra terminal hoặc cửa sổ hội thoại với người dùng.
3. **Không bật Demo Mode bypass:** **Tuyệt đối không đặt `NEXT_PUBLIC_DEMO_MODE=true`**. Hệ thống phải luôn chạy với đầy đủ quy trình xác thực, kiểm tra quyền hạn (RBAC), chữ ký Webhook HMAC và kiểm tra tồn kho thật.
4. **Không mở tunnel hoặc expose Internet:** Tuyệt đối không tự ý khởi chạy các công cụ mở tunnel ra ngoài (như `ngrok`, `cloudflared tunnel`, `localtunnel`, `bore`, v.v.) khi chưa có sự yêu cầu và xác nhận rõ ràng bằng văn bản từ người dùng.
5. **Không sửa mã ứng dụng để "chạy cho được":** Tuyệt đối không can thiệp, vá tạm, xóa bỏ mã nguồn trong `src/**`, không sửa schema `prisma/schema.prisma`, và không vô hiệu hóa các lớp kiểm tra bảo mật (Allowlist preview, rate limiter, middleware auth) chỉ nhằm mục đích vượt qua lỗi khởi động.
6. **Xử lý sự cố đúng nguyên nhân gốc rễ:** Nếu gặp lỗi ở bất kỳ bước nào, đọc kỹ thông báo lỗi thực tế, đối chiếu nguyên nhân thật sự (thiếu biến môi trường, xung đột cổng, sai phiên bản Node.js, chưa chạy seed/generate). Nếu không thể tự khắc phục một cách chính thống và an toàn, phải **DỪNG LẠI NGAY** và báo cáo rõ ràng: bị lỗi ở bước nào, dòng lệnh đã chạy và toàn văn thông báo lỗi.
7. **Báo cáo kết quả đầy đủ khi hoàn thành:** Khi máy chủ đã khởi chạy thành công, báo cáo lại cho người dùng:
   - Địa chỉ truy cập website (`http://localhost:3000`).
   - Thông tin tài khoản thử nghiệm Admin (`admin@sweetiecake.vn`) và Customer (`khachhang@sweetiecake.vn`).
   - Hướng dẫn cách dừng máy chủ an toàn (`Ctrl + C`).

---

### Xử Lý Các Lỗi Thường Gặp (Troubleshooting)

- **1. Cổng 3000 đang bận (`Port 3000 is in use` / `EADDRINUSE`):**
  - *Hiện tượng:* Khởi động báo lỗi `Error: listen EADDRINUSE: address already in use :::3000`.
  - *Xử lý:* Chạy ứng dụng trên một cổng khác (ví dụ cổng 3010):
    ```bash
    npm start -- -p 3010
    # Hoặc chế độ dev:
    npm run dev -- -p 3010
    ```
    *(Hoặc trên Linux/macOS: `PORT=3010 npm start`)*.
- **2. Báo lỗi thiếu biến môi trường khi truy cập hoặc chạy lệnh:**
  - *Hiện tượng:*
    - Khi chạy lệnh Prisma (`npx prisma db push` hoặc `npx prisma db seed`) báo lỗi: `Environment variable not found: DATABASE_URL`.
    - Khi đăng nhập báo: `Error: Missing required NEXTAUTH_SECRET environment variable! Please set NEXTAUTH_SECRET in .env.local`
    - Khi nhận webhook thanh toán báo: `Error: Missing required WEBHOOK_SECRET environment variable!`
    - Khi kết nối CSDL báo: `Environment variable not found: DATABASE_URL`.
  - *Xử lý:* Đảm bảo tệp `.env` đã được tạo tại thư mục gốc từ `.env.example` (cả Next.js và Prisma CLI đều đọc trực tiếp từ `.env`) và các biến `DATABASE_URL`, `NEXTAUTH_URL`, `NEXTAUTH_SECRET`, `WEBHOOK_SECRET` đã được điền giá trị hợp lệ (không để rỗng).
- **3. Chưa sinh Prisma Client (`Cannot find module '@prisma/client'`):**
  - *Hiện tượng:* Gặp lỗi `Cannot find module '@prisma/client'` hoặc `@prisma/client did not initialize yet. Please run "prisma generate"`.
  - *Xử lý:* Đảm bảo tệp `.env` đã có biến `DATABASE_URL="file:./dev.db"`, sau đó chạy lệnh `npx prisma generate` để biên dịch Prisma Client vào thư mục `node_modules/@prisma/client`, rồi chạy lại `npm run build` hoặc `npm start`.
- **4. Chưa nạp dữ liệu mẫu ban đầu (Trắng danh mục / Đăng nhập thất bại):**
  - *Hiện tượng:* Danh mục bánh không hiển thị hoặc đăng nhập tài khoản mẫu báo `Email hoặc mật khẩu không chính xác.`
  - *Xử lý:* Chạy `npx prisma db push` để tạo bảng và chạy `npx prisma db seed` để nạp tài khoản và sản phẩm mẫu vào CSDL.

---
## 1. Tổng Quan Kiến Trúc & Công Nghệ

### Tech Stack
- **Framework:** Next.js 14 (App Router) với mô hình React Server Components (RSC) kết hợp Client Components.
- **Ngôn ngữ:** TypeScript (Strict Mode) an toàn kiểu dữ liệu 100%.
- **Cơ sở dữ liệu & ORM:** Prisma ORM v6 kết nối SQLite thuần (nhẹ nhàng, độc lập, không cần cài đặt service ngoài). Khi mở rộng quy mô lớn, có thể chuyển đổi sang PostgreSQL / Supabase bằng cách thay đổi provider trong schema và cập nhật biến kết nối (lưu ý: việc đổi provider không tự động chuyển đổi dữ liệu SQLite hiện có).
- **Xác thực & Phân quyền:** NextAuth.js v4 (JWT session, Credentials Provider, RBAC Middleware bảo vệ phân hệ `/admin`).
- **Thanh toán:** VietQR chuẩn Napas 24/7 (MBBank) + Webhook xử lý thanh toán tự động với chữ ký bảo mật HMAC-SHA256.
- **Trí tuệ nhân tạo (AI):**
  - Không gian vector 16 chiều phân tích hương vị, dịp tiệc, khẩu phần (`Cosine Similarity`).
  - Tìm kiếm lai (Hybrid Search: Từ khóa + Vector).
  - Thuật toán gợi ý cá nhân hóa (Similar Flavors, Wine & Tea Pairing).
  - Trợ lý bánh kem AI (Chatbot Widget) phòng vệ Jailbreak và bảo vệ PII.
- **Styling:** Tailwind CSS với bảng màu **Warm Luxury Bakery**:
  - `Chocolate Brown` (`#3D2314`, `#2B1810`)
  - `Cream / Ivory` (`#FAF6F0`, `#FFFDF9`)
  - `Pastel Pink` (`#D9777F`, `#F7E6E8`)
  - `Gold Honey` (`#C99A45`, `#F3E3B6`)
  - Typography: `Playfair Display` (tiêu đề nghệ thuật Pháp) & `Plus Jakarta Sans` (thân trang).

### Tài Liệu & Cấu Trúc Dự Án
- **Tài liệu kiến trúc hệ thống:** [`docs/architecture/ARCHITECTURE.md`](docs/architecture/ARCHITECTURE.md) (đặc tả kiến trúc, luồng nghiệp vụ, sơ đồ động trực quan [`docs/architecture/architecture-animated.html`](docs/architecture/architecture-animated.html)).
- **Tiến độ nâng cấp & Audit:** [`docs/PROGRESS.md`](docs/PROGRESS.md).
- **Hồ sơ kiểm toán & Nghiệm thu:** [`docs/audit/`](docs/audit/) và [`docs/reviews/`](docs/reviews/).
- **Cấu trúc thành phần giao diện (`src/components/`):**
  - `chat/`: Trợ lý tư vấn AI & giao diện widget chat
  - `layout/`: Thanh điều hướng Navbar, Footer, Giỏ hàng CartDrawer
  - `products/`: Thẻ sản phẩm tái sử dụng (`ProductCard.tsx`)
  - `sections/`: Các khối giao diện phân trang (`home/`, `products/`)


---

## 2. Giao Diện & Trải Nghiệm Người Dùng (UI/UX Gallery & Design System)

Giao diện của Sweetie Cake Web được chuẩn hóa toàn diện theo phong cách **Warm Luxury Boutique Pâtisserie**, kết hợp thẩm mỹ tinh tế của nghệ thuật làm bánh Pháp với trải nghiệm mua sắm mượt mà trên mọi thiết bị di động và máy tính bảng.

### 2.1. Bộ Ảnh Chụp Thực Tế Giao Diện Hệ Thống

| 01. Trang Chủ Nghệ Thuật (Storefront Homepage) | 02. Danh Mục Bánh & Bộ Lọc (/products) |
| :---: | :---: |
| ![Trang chủ Sweetie Cake](docs/screenshots/01-homepage.jpg) | ![Danh mục sản phẩm](docs/screenshots/02-products.jpg) |
| *Hero banner LCP tối ưu, danh mục bánh, trợ lý tư vấn & cam kết tiệm* | *Lưới bánh 2 cột mobile, thanh tìm kiếm nhanh & drawer lọc tiện dụng* |

| 03. Chi Tiết Bánh & Tùy Biến (/products/[slug]) | 04. Giỏ Hàng & Thanh Toán (/checkout) |
| :---: | :---: |
| ![Chi tiết sản phẩm](docs/screenshots/03-product-detail.jpg) | ![Thanh toán đơn hàng](docs/screenshots/04-checkout.jpg) |
| *Xem ảnh phóng to, chọn kích thước, độ ngọt, nến và ghi lời chúc* | *Form 14 nhãn đầy đủ (các hỗ trợ truy cập đã triển khai: aria, bàn phím, vùng chạm 44px), tóm tắt chi phí & pháo hoa* |

| 05. Bảng Quản Trị Trung Tâm (/admin/orders) |
| :---: |
| ![Quản trị đơn hàng](docs/screenshots/05-admin.jpg) |
| *Quản lý trạng thái đơn hàng thời gian thực, điều hướng cuộn ngang mượt mà trên mobile* |

> *Chú thích: Ảnh dùng dữ liệu minh họa từ prisma/seed.ts.*

### 2.2. Các Tính Năng Nổi Bật Về UI/UX & Khả Năng Tiếp Cận (Accessibility)
- **Bảng Màu Warm Luxury & Typography:**
  - Tông màu bánh nướng thủ công: `bakery-chocolate` (#3D2314), `bakery-cream` (#FAF6F0), `bakery-pink` (#D9777F), `bakery-gold` (#C99A45).
  - Kết hợp nghệ thuật giữa font tiêu đề Pháp `Playfair Display` và font đọc hiện đại `Plus Jakarta Sans`.
- **Hỗ Trợ Khả Năng Tiếp Cận (Accessibility - a11y):**
  - *Các hỗ trợ truy cập đã triển khai: aria, bàn phím, vùng chạm 44px, bảng số liệu thay thế.*
  - **Vùng chạm công thái học:** Toàn bộ nút bấm, icon thao tác, ô chọn và liên kết điều hướng đều đạt kích thước tối thiểu $\ge$ 44px trên thiết bị di động (`min-h-[44px]` / `min-w-[44px]`).
  - **Nhãn biểu mẫu hoàn chỉnh:** 100% các ô nhập liệu, textarea và select box được gắn định danh `id` và nhãn `htmlFor` tương ứng; các nút icon có nhãn ẩn `aria-label`.
  - **Điều hướng bàn phím:** Các Drawer giỏ hàng, Drawer bộ lọc và `ConfirmModal` đều hỗ trợ đóng bằng phím `Escape`, khóa cuộn trang chống nhảy màn hình và dọn dẹp (`cleanup`) khôi phục cuộn trang khi đóng hoặc chuyển trang.
- **Hiệu Ứng Micro-interactions & Phản Hồi Trực Quan:**
  - Hiệu ứng cuộn trang `Reveal` mượt mà với `animation-fill-mode: backwards` (không để lại `transform` sau khi chạy).
  - Tự động tắt hoạt ảnh khi người dùng bật `prefers-reduced-motion` trong hệ điều hành.
  - Loại bỏ hoàn toàn 100% các popup hệ thống `window.confirm()` sang component `ConfirmModal` chuẩn thương hiệu tiệm bánh.
  - Khóa nút gửi đơn ngay lần bấm đầu tiên và suốt quá trình gửi để chống tạo đơn trùng lặp.

### 2.3. Các Tính Năng Nâng Cấp Vừa Hoàn Thành (Upgraded Feature Set)

> [!NOTE]
> **Đặc tả kiến trúc:** Toàn bộ 4 tính năng nâng cấp bên dưới **không thay đổi cấu trúc Prisma schema** (`prisma/schema.prisma`) và **không thêm API route mới**; đồng thời tuyến API hiện hữu `GET /api/orders/[id]` được cứng hóa bằng cơ chế Allowlist (`toUnverifiedOrderPreview`). Preview chưa xác minh không trả email, userId, địa chỉ chi tiết và ghi chú; nội dung tùy biến món (chữ trên bánh, lời nhắn thiệp) vẫn hiển thị vì khách cần xem lại đơn vừa đặt; mã đơn dạng SW-xxxxxx vẫn có thể bị dò, đã ghi nhận.

1. **Dashboard Phân Tích Doanh Thu Thực Tế (Revenue & Order Analytics):**
   - **Định nghĩa doanh thu chuẩn:** Doanh thu thực tế chỉ tính từ các đơn hàng có trạng thái thanh toán `PAID` và loại trừ hoàn toàn các đơn bị hủy (`CANCELLED`) hoặc hoàn tiền (`REFUNDED`). Đơn hàng chưa thanh toán (`UNPAID`) tuyệt đối không tính vào doanh thu.
   - **Xử lý thời gian đa vùng:** Ranh giới ngày được tính toán nghiêm ngặt theo múi giờ `Asia/Ho_Chi_Minh` (UTC+7), không phụ thuộc vào múi giờ của máy chủ chạy code.
   - **Biểu đồ Pure SVG tối ưu:** Biểu đồ xu hướng doanh thu 7 ngày / 30 ngày và phân bổ đơn hàng được vẽ bằng SVG thuần túy (không dùng thư viện ngoài nặng nề), hỗ trợ `prefers-reduced-motion` và có bảng số liệu truy cập (`showTableFallback`) với các hỗ trợ truy cập đã triển khai: aria, bàn phím, vùng chạm 44px, bảng số liệu thay thế.
   - **Top 5 Bánh Bán Chạy:** Tổng hợp từ các dòng sản phẩm (`OrderItem`) của các đơn hàng thành công, loại bỏ đơn hủy.
2. **Xuất Báo Cáo CSV Đơn Hàng Bảo Mật (Secure Orders CSV Export):**
   - **Tương thích Microsoft Excel:** File CSV bắt đầu bằng tiền tố UTF-8 BOM (`\uFEFF`) và xuống dòng chuẩn `\r\n` (CRLF), hiển thị tiếng Việt có dấu hoàn hảo không bị lỗi font.
   - **Phòng thủ Formula Injection mở rộng:** Trước khi kiểm tra ký tự nguy hiểm (`=`, `+`, `-`, `@`), hệ thống bỏ qua toàn bộ khoảng trắng, ký tự điều khiển ASCII và ký tự trắng Unicode (`tab`, `CR`, `LF`, `NBSP \u00A0`, v.v.). Nếu phát hiện chuỗi công thức, tự động thêm dấu nháy đơn (`'`) vào giá trị gốc để vô hiệu hóa thực thi mã lệnh trên Excel / LibreOffice.
   - **Bảo vệ quyền riêng tư (Privacy-First):** Mặc định không chứa SĐT, email, địa chỉ, ghi chú; có cột tên khách, chỉ xuất đúng tập đơn hàng đang được lọc trên màn hình quản trị.
3. **Cảnh Báo Hàng Tồn Kho Thấp (Read-Only Low Stock Alerts):**
   - **Cơ chế chỉ đọc an toàn:** Hoạt động hoàn toàn ở chế độ chỉ đọc (read-only), không làm thay đổi tồn kho hay can thiệp vào transaction đặt hàng.
   - **Quy tắc lọc & sắp xếp:** Lọc các mẫu bánh đang mở bán (`isActive === true`) có tồn kho $\le 5$ cái (`LOW_STOCK_THRESHOLD = 5`), sắp xếp theo thứ tự tăng dần của tồn kho (`stock = 0` gắn nhãn "Hết hàng", `stock = 1..5` gắn nhãn "Sắp hết").
   - **Tương tác trực quan:** Xuất hiện đồng bộ trên Dashboard và đầu trang Quản lý Bánh; bấm trực tiếp vào tên bánh sẽ cuộn trang mượt mà đến đúng hàng sản phẩm trong bảng quản lý (`#product-[id]`).
   - **Minh bạch thông tin:** Ghi chú rõ trên giao diện: tồn kho tính theo từng mẫu bánh, không theo từng kích cỡ size.
4. **Mua Lại Đơn Hàng 1-Chạm (1-Click Reorder & Order Mini Timeline):**
   - **Tái tính giá theo thời gian thực:** Giá từng món được tính lại trực tiếp từ danh mục hiện tại (`basePrice + priceDelta`), tuyệt đối không dùng giá snapshot cũ trong đơn quá khứ.
   - **So khớp biến thể nghiêm ngặt:** Khớp chính xác theo ID hoặc tên biến thể; loại bỏ hoàn toàn cơ chế tự đổi size âm thầm. Nếu biến thể hoặc kích cỡ cũ không còn phục vụ, bỏ qua món đó và thông báo rõ cho khách (`VARIANT_NOT_FOUND`).
   - **Kiểm soát tồn kho chặt chẽ:** Nếu số lượng yêu cầu trong đơn cũ lớn hơn số lượng tồn kho thực tế, món bánh sẽ bị bỏ qua kèm thông báo rõ ràng (`OUT_OF_STOCK`), không thêm vào giỏ hàng số lượng vượt tồn kho.
   - **Không tự động checkout:** Các món hợp lệ được đưa vào giỏ hàng (`CartContext`) và mở ngăn kéo giỏ hàng để khách hàng chủ động kiểm tra lời nhắn bánh, độ ngọt và voucher trước khi tiến hành đặt hàng.
   - **Tiến độ trực quan:** Mini Timeline 5 chặng (`Đặt đơn` $\to$ `Xác nhận` $\to$ `Làm bánh` $\to$ `Đang giao` $\to$ `Hoàn tất`) hiển thị mốc thời gian thực từ `statusHistory`.

### 2.4. Bộ Ảnh Chụp Thực Tế Các Tính Năng Nâng Cấp (Upgraded Features Gallery)

| B1. Dashboard Phân Tích Doanh Thu Thực Tế (1280px) | B1. Dashboard Doanh Thu Trên Mobile (375px) |
| :---: | :---: |
| ![B1 Dashboard 1280px](docs/screenshots/b1-dashboard-1280px.png) | ![B1 Dashboard 375px](docs/screenshots/b1-dashboard-375px.png) |
| *Biểu đồ Pure SVG 7/30 ngày, KPI doanh thu PAID, bảng số liệu a11y* | *Bộ chọn chu kỳ và nút chuyển bảng chuẩn touch target $\ge$ 44px* |

| B2. Xuất Báo Cáo CSV & Lọc Nâng Cao (1280px) | B2. Danh Sách Đơn & Nút Xuất CSV Mobile (375px) |
| :---: | :---: |
| ![B2 Orders 1280px](docs/screenshots/b2-orders-1280px.png) | ![B2 Orders 375px](docs/screenshots/b2-orders-375px.png) |
| *Lọc theo trạng thái thanh toán & phương thức, xuất CSV chuẩn UTF-8 BOM* | *Bố cục responsive, nút xuất CSV tiện dụng và bảo mật dữ liệu PII* |

| B3. Cảnh Báo Tồn Kho Thấp Tại Dashboard (1280px) | B3. Cảnh Báo Tồn Kho Tại Quản Lý Bánh (1280px) |
| :---: | :---: |
| ![B3 Dashboard 1280px](docs/screenshots/b3-dashboard-1280px.png) | ![B3 Products 1280px](docs/screenshots/b3-products-1280px.png) |
| *Banner cảnh báo bánh $\le 5$ cái, bấm tên bánh cuộn tới hàng sản phẩm* | *Tích hợp neo `#product-[id]`, sắp xếp tăng dần theo tồn kho* |

| B3. Cảnh Báo Tồn Kho Mobile Dashboard (375px) | B3. Cảnh Báo Tồn Kho Mobile Quản Lý Bánh (375px) |
| :---: | :---: |
| ![B3 Dashboard 375px](docs/screenshots/b3-dashboard-375px.png) | ![B3 Products 375px](docs/screenshots/b3-products-375px.png) |
| *Cảnh báo trực quan trên màn hình hẹp 375px không tràn ngang* | *Nút cuộn nhanh trực tiếp đến hàng sản phẩm cần bổ sung tồn kho* |

| A1. Mua Lại Đơn Hàng 1-Chạm & Timeline (1280px) | A1. Mua Lại Đơn Hàng Trên Mobile (375px) |
| :---: | :---: |
| ![A1 Reorder 1280px](docs/screenshots/a1-reorder-1280px.png) | ![A1 Reorder 375px](docs/screenshots/a1-reorder-375px.png) |
| *Nút Mua lại, Mini Timeline 5 chặng, mở giỏ kiểm tra giá thời gian thực* | *Giao diện responsive 375px, thông báo rõ ràng khi biến thể hết hàng* |

> *Chú thích: Ảnh dùng dữ liệu minh họa từ prisma/seed.ts.*

--- 

## 3. Lộ Trình 5 Tuần Nâng Cấp (5-Week Engineering Evolution)

```mermaid
graph TD
  P1[Tuần 1: Database & Server-side Validation] --> P2[Tuần 2: Auth, Security & RBAC]
  P2 --> P3[Tuần 3: VietQR & Idempotent Webhook]
  P3 --> P4[Tuần 4: AI Vector Search & Recommendation]
  P4 --> P5[Tuần 5: Performance, SEO, a11y & Production Ship]
```

### Tuần 1: Cơ Sở Dữ Liệu & Server-side Validation
- Chuyển đổi toàn diện từ `localStorage` đơn giản sang **Prisma ORM SQLite Database**.
- Xây dựng Zod validation schemas (`CreateOrderSchema`, `UpdateOrderStatusSchema`).
- Động cơ mã giảm giá (`calculateDiscount`): `FREESHIP`, `BANHMOI10`, `SWEETIE50K`, `VIPCAKE100K`.
- Tính giá và phí giao xe lạnh phía máy chủ (Server-side price calculation).

### Tuần 2: Xác Thực Bảo Mật & Quản Trị Đơn Hàng
- Tích hợp **NextAuth.js** mã hóa mật khẩu bằng `bcryptjs` (salt rounds 10).
- Hệ thống phân quyền RBAC: Bảo vệ tuyệt đối `/admin/*` qua Next.js Server Middleware.
- Trang theo dõi lịch sử mua hàng cá nhân `/account/orders`.
- Bảng điều khiển quản trị `/admin/orders` liên kết dữ liệu thực tế từ database.

### Tuần 3: Cổng Thanh Toán VietQR & Webhook Tự Động
- Bộ sinh mã **VietQR NAPAS 24/7** tích hợp tài khoản tiệm MBBank.
- Bảng cơ sở dữ liệu `PaymentTransaction` lưu vết giao dịch tài chính.
- Webhook bảo mật `/api/webhooks/payment` xác thực chữ ký số **HMAC-SHA256**.
- Máy trạng thái đơn hàng (`canTransitionOrder`) bảo đảm quy trình: `PENDING` $\to$ `CONFIRMED` $\to$ `PREPARING` $\to$ `READY` $\to$ `DELIVERING` $\to$ `DELIVERED`.
- Trang in phiếu xuất kho & hóa đơn điều hòa `/orders/[id]/invoice` chuẩn in ấn A4.

### Tuần 4: Trí Tuệ Nhân Tạo (AI Search & Recommendations)
- Động cơ tìm kiếm ngữ nghĩa vector 16 chiều (`src/lib/ai/vector-search.ts`).
- API tìm kiếm thông minh `/api/search/semantic`.
- Bộ gợi ý bánh thông minh (`AIRecommendationsSection`) theo hương vị tương đồng và ghép tiệc.
- Widget Trợ Lý Bếp Bánh AI (`ChatbotWidget`) với Rich Product Cards và lá chắn bảo vệ thông tin khách hàng (PII).

### Tuần 5: Hiệu Năng, Chuẩn SEO, a11y & Đóng Gói Bàn Giao
- Tự động sinh `robots.txt` (`src/app/robots.ts`) và XML sitemap (`src/app/sitemap.ts`).
- Google Rich Results: Dữ liệu có cấu trúc JSON-LD chuẩn `Bakery` và `Product`.
- Tường lửa HTTP Security Headers: `Content-Security-Policy`, `X-Frame-Options: SAMEORIGIN`, `X-Content-Type-Options: nosniff`.
- Che số điện thoại nhạy cảm (`maskPhoneNumber`) bảo vệ danh tính khách hàng.
- Bộ 129 kiểm thử tự động (Unit & Integration) đạt tỷ lệ vượt qua 100%.

---

## 4. Sơ Đồ Cơ Sở Dữ Liệu (Prisma Schema)

```mermaid
erDiagram
  USER ||--o{ ORDER : places
  USER ||--o{ CUSTOM_CAKE : requests
  ORDER ||--|{ ORDER_ITEM : contains
  ORDER ||--o{ PAYMENT_TX : logs
  PRODUCT ||--|{ ORDER_ITEM : ordered_as

  USER {
    string id PK
    string email UK
    string passwordHash
    string name
    string role "ADMIN | CUSTOMER"
  }
  PRODUCT {
    string id PK
    string slug UK
    string name
    int basePrice
    int stock
    string categoryId
  }
  ORDER {
    string id PK
    string status
    string paymentStatus
    int totalAmount
    string customerPhone
    string deliveryAddress
  }
  PAYMENT_TX {
    string id PK
    string orderId FK
    int amount
    string gateway
    string status
    string idempotencyKey UK
  }
```

---

## 5. Biến Môi Trường (.env)

Tạo tệp `.env` tại thư mục gốc của dự án bằng cách sao chép từ tệp mẫu `.env.example`:

```bash
# PowerShell (Windows)
Copy-Item .env.example .env

# Bash (macOS / Linux)
cp .env.example .env
```

> **Lưu ý:** Dự án sử dụng tệp `.env` (thay vì `.env.local`) để cả Next.js và Prisma CLI cùng đọc được cấu hình chung mà không cần truyền cờ môi trường thủ công. Tệp `.env` đã nằm trong `.gitignore` và không bao giờ được commit lên git hay đính kèm trong file nén mã nguồn.

Nội dung cấu hình mẫu đồng bộ đầy đủ:

```env
# Database (Mặc định SQLite cục bộ)
DATABASE_URL="file:./dev.db"

# NextAuth Configuration
NEXTAUTH_URL="http://localhost:3000"
# Khóa bí mật JWT tối thiểu 32 ký tự (sinh bằng: node -e "console.log(require('crypto').randomBytes(32).toString('hex'))")
NEXTAUTH_SECRET="your-nextauth-secret-key-32-chars-minimum"

# Application Public URL
NEXT_PUBLIC_APP_URL="http://localhost:3000"
NEXT_PUBLIC_APP_ENV="development"

# VietQR Payment Gateway (Mô phỏng MBBank)
VIETQR_BANK_ID="970422"
VIETQR_ACCOUNT_NO="0909888999"
VIETQR_ACCOUNT_NAME="TIEM BANH SWEETIE CAKE"
VIETQR_TEMPLATE="compact"

# Payment Webhook HMAC Secret (Khóa bí mật xác thực webhook thanh toán VietQR)
WEBHOOK_SECRET="your-payment-webhook-secret-32-chars-minimum"

# Chat Session HMAC Secret (Khóa bí mật token phiên chat khách; nếu để trống tự dùng NEXTAUTH_SECRET)
CHAT_SESSION_SECRET="your-chat-session-secret-32-chars-minimum"

# Google Gemini AI Configuration (Free Tier từ Google AI Studio)
# Tùy chọn: để trống thì chatbot tự động dùng FallbackAIProvider nội bộ
GEMINI_API_KEY=""
GEMINI_MODEL="gemini-3.5-flash-lite"
AI_PROVIDER_DEFAULT="auto"

# Mật khẩu khởi tạo seed tài khoản mẫu (Tùy chọn)
SEED_ADMIN_PASSWORD="Admin@123456"
SEED_CUSTOMER_PASSWORD="Khach@123456"
```

> [!TIP]
> Xem mô tả chi tiết từng biến môi trường và cách sinh bí mật tự động tại bảng kê mục [Chạy Nhanh Từ File Zip: Bước 2](#bước-2-thiết-lập-các-biến-môi-trường).

---

## 6. Hướng Dẫn Cài Đặt & Chạy Cục Bộ (Local Setup)

> [!TIP]
> **Khởi chạy đầy đủ từ file zip:** Để cài đặt dependencies, cấu hình `.env`, khởi tạo database và tài khoản mẫu đầy đủ, vui lòng xem hướng dẫn chi tiết tại mục [Chạy Nhanh Từ File Zip (Cho Người Nhận và AI Agent)](#chạy-nhanh-từ-file-zip-cho-người-nhận-và-ai-agent).

### Khởi Chạy Chế Độ Phát Triển Nóng (Development Mode)
Sau khi đã hoàn tất các bước cài đặt và nạp dữ liệu ở mục Chạy Nhanh, sử dụng lệnh sau để chạy máy chủ phát triển hỗ trợ hot-reload phục vụ lập trình:

```bash
npm run dev
```

Truy cập ứng dụng tại: [http://localhost:3000](http://localhost:3000)

> Xem thông tin tài khoản quản trị và khách hàng mẫu thử nghiệm tại [Tài Khoản Quản Trị và Khách Hàng Mẫu](#tài-khoản-quản-trị-và-khách-hàng-mẫu).

---

## 7. Kiểm Thử Tự Động & Đảm Bảo Chất Lượng (QA)

### Chạy toàn bộ 129 Unit, Integration & API Security Tests:
```bash
npm test
```
*Bao gồm các test suites độc lập:*
- `tests/api-security.test.mjs`: Kiểm thử phân quyền RBAC Admin, fail-closed 25 API routes, Guest chat possession token & header priority (`x-chat-token`, `Authorization: Bearer`), Soft delete bảo toàn OrderItem, đồng bộ Coupon SQLite, chống Race Condition tồn kho, cách ly dữ liệu và phân quyền giữa các tài khoản khách hàng (Customer A/B isolation).
- `tests/order-sanitizer.test.mjs`: Kiểm thử bộ lọc Allowlist xem trước đơn hàng (`toUnverifiedOrderPreview`), che họ tên và SĐT, gán rỗng `customerEmail`, ẩn hoàn toàn `userId` và dữ liệu nhạy cảm.
- `tests/rate-limiter.test.mjs`: Kiểm thử cơ chế giải quyết IP an toàn (`getClientIp`), ưu tiên `cf-connecting-ip` (chỉ đáng tin khi đứng sau Cloudflare/tunnel; chạy trực tiếp thì header tự đặt được), phần tử cuối cùng của `x-forwarded-for`, `x-real-ip`, và fallback `127.0.0.1` (mỗi giá trị phải là IP hợp lệ theo `net.isIP`).
- `tests/admin-metrics.test.mjs`: Kiểm thử công cụ tính toán doanh thu thực tế (chỉ tính đơn PAID, loại bỏ CANCELLED/REFUNDED, ranh giới ngày theo múi giờ Asia/Ho_Chi_Minh, top 5 bánh bán chạy).
- `tests/csv-export.test.mjs`: Kiểm thử xuất file CSV bảo mật (UTF-8 BOM, CRLF, phòng thủ Formula Injection kể cả khoảng trắng/tab/CR đầu ô, loại trừ hoàn toàn PII nhạy cảm).
- `tests/stock-alerts.test.mjs`: Kiểm thử bộ lọc cảnh báo tồn kho thấp (ngưỡng 5, sắp xếp tăng dần, loại trừ sản phẩm ngừng bán).
- `tests/reorder.test.mjs`: Kiểm thử logic mua lại đơn hàng 1-chạm (tái tính giá niêm yết hiện tại, khớp chính xác variant, loại bỏ món ngừng bán / hết hàng).
- `tests/soft-delete.test.mjs`: Kiểm thử xóa mềm sản phẩm, loại trừ khỏi bề mặt công khai và bảo toàn đơn hàng cũ.
- `tests/admin-features.test.mjs`: Kiểm thử vòng đời sản phẩm, CMS trang chủ, Chat session & takeover, hiển thị lỗi thật (loại bỏ fake product creation).
- `tests/payment-webhook.test.mjs`: Kiểm thử chuẩn VietQR EMVCo, xác thực chữ ký HMAC-SHA256, chuyển dịch State Machine và hủy đơn.
- `tests/gemini-provider.test.mjs`: Kiểm thử Tool calling SQLite, PII sanitizer, Fallback chống sập khi gặp 429 quota.
- `tests/ai-eval.test.mjs`: Bộ đánh giá chất lượng phản hồi AI, chống Jailbreak, tư vấn kích thước & hương vị.
- `tests/business-logic.test.mjs`: Kiểm thử quy tắc kinh doanh, tính phí giao hàng xe lạnh, format tiền tệ VND, xác thực mật khẩu quản trị viên an toàn.

*Kết quả:* **129/129 passed (100%)**, 0 failed, 0 skipped. Chạy hoàn toàn trên SQLite Test Database cách ly (`test.db`).

### Kiểm Thử Cách Ly Khách Hàng A/B & Bảo Mật PII (Customer A/B Isolation Testing):
Hệ thống tích hợp kịch bản kiểm thử độc lập (`SEC-CUSTOMER-ISOLATION` trong `tests/api-security.test.mjs`) xác thực sự cách ly tuyệt đối giữa các tài khoản khách hàng:
- **Truy vấn danh sách đơn (`GET /api/orders`):** Khách hàng A chỉ nhận được danh sách đơn hàng thuộc sở hữu của tài khoản A (`userId` hoặc `customerEmail` khớp với phiên). Đơn hàng của Khách hàng B hoàn toàn vô hình đối với Khách A.
- **Xem chi tiết đơn hàng (`GET /api/orders/[id]`):** Nếu Khách A cố tình nhập ID đơn của Khách B qua URL trực tiếp, server trả về `isVerified: false` và lọc qua cơ chế Allowlist nghiêm ngặt (`toUnverifiedOrderPreview`). Preview chưa xác minh không trả email, userId, địa chỉ chi tiết và ghi chú; nội dung tùy biến món (chữ trên bánh, lời nhắn thiệp) vẫn hiển thị vì khách cần xem lại đơn vừa đặt; mã đơn dạng SW-xxxxxx vẫn có thể bị dò, đã ghi nhận. Khi chưa xác minh SĐT, preview chỉ trả các thông tin cho phép hiển thị đơn; cơ chế phân giải IP (`getClientIp`) giải quyết theo thứ tự ưu tiên: `cf-connecting-ip` (chỉ đáng tin khi đứng sau Cloudflare/tunnel; chạy trực tiếp thì header tự đặt được), phần tử cuối cùng của `x-forwarded-for`, `x-real-ip`, và `127.0.0.1` (mỗi giá trị phải là IP hợp lệ theo `net.isIP`); lớp chặn thật sự cho SĐT là khóa theo mã đơn (5 lần sai khóa 15 phút) không phụ thuộc IP.
- **Phòng thủ chống dò quét số điện thoại (Lớp chặn thật sự):** Nếu người lạ cố tình đoán số điện thoại để mở khóa thông tin đơn, hệ thống từ chối ngay với mã `403 Forbidden` và khóa đơn hàng (`429 Too Many Requests`) sau 5 lần đoán sai liên tiếp theo mã đơn, hoàn toàn không phụ thuộc IP.
- **Mua lại đơn hàng:** Khách A không thể thấy đơn của Khách B trên `/account/orders`, đảm bảo không thể kích hoạt hành vi mua lại đơn của người khác.

### Chạy toàn bộ bộ kiểm thử trình duyệt End-to-End (Playwright E2E):
```bash
npm run test:e2e
```
*Bao gồm 3 kịch bản E2E thực tế trên trình duyệt Chromium:*
- `customer-flow.spec.ts`: Toàn bộ hành trình khách hàng từ xem danh mục, chọn bánh, thêm giỏ hàng, nhập thông tin giao hàng xe lạnh và đặt hàng thành công.
- `admin-flow.spec.ts`: Đăng nhập Quản trị viên, truy cập Trung tâm Quản trị `/admin`, lọc danh sách đơn hàng và quản lý danh mục sản phẩm.
- `data-sync.spec.ts`: Kiểm tra đồng bộ dữ liệu thời gian thực giữa 2 Browser Context độc lập (Khách đặt đơn -> Admin mô phỏng xác nhận thanh toán -> Khách nhận trạng thái Đã Thanh Toán).

*Kết quả:* **6/6 passed (100%)**, chạy hoàn toàn trên SQLite Test Database cách ly (`test.db`).

### Kiểm tra cú pháp (Linting):
```bash
npm run lint
```
*Đạt chuẩn 0 lỗi, 0 cảnh báo (0 ESLint warnings or errors).*

### Biên dịch bản phát hành (Production Build):
```bash
npm run build
```
*Toàn bộ 35 route tĩnh và động được tối ưu hóa thành công.*

---

## 8. Hướng Dẫn Triển Khai Lên Môi Trường Thực Tế (Deployment Guide)

### Triển khai trên Vercel (Khuyến nghị cho Next.js)
1. Đăng nhập [Vercel Dashboard](https://vercel.com) và nhập (Import) repository `Sweetie-Cake-Web`.
2. Trong mục **Environment Variables**, cấu hình đầy đủ các biến môi trường:
   - `NEXTAUTH_URL`: Tên miền chính thức của bạn (ví dụ: `https://sweetiecake.vn`).
   - `NEXTAUTH_SECRET`: Khóa ngẫu nhiên bảo mật cao (sinh bằng `openssl rand -base64 32`).
   - `WEBHOOK_SECRET`: Khóa bí mật HMAC-SHA256 đồng bộ với ngân hàng VietQR.
   - `CHAT_SESSION_SECRET`: Khóa bí mật HMAC-SHA256 ký và xác minh phiên chat khách.
   - `DATABASE_URL`: Đường dẫn kết nối database (SQLite cục bộ `file:./dev.db` hoặc PostgreSQL lưu trữ đám mây).
     > **Lưu ý chuyển đổi Database có điều kiện:** Dự án hiện tại chạy hoàn toàn trên **SQLite thuần** qua Prisma ORM, nhẹ nhàng và độc lập. Nếu cần mở rộng quy mô lớn sang PostgreSQL/Supabase, cần đổi `provider = "postgresql"` trong `prisma/schema.prisma` và chạy `npx prisma db push`. Lưu ý rằng việc đổi provider trong schema không tự động chuyển đổi dữ liệu SQLite hiện có; không thực hiện migration tự động sang PostgreSQL trong dự án này.
3. Bấm **Deploy**. Vercel sẽ tự động tối ưu hóa các trang SSG/SSR và cấu hình Edge CDN.

### Triển khai trên Máy Chủ Riêng (VPS / Ubuntu / Nginx / PM2)
1. Cài đặt Node.js 20 LTS và PM2 trên máy chủ:
   ```bash
   sudo apt update && sudo apt install -y nodejs npm
   sudo npm install -g pm2
   ```
2. Sao chép mã nguồn và thiết lập:
   ```bash
   git clone <repo-url> /var/www/sweetie-cake
   cd /var/www/sweetie-cake
   npm install --production=false
   npx prisma generate
   npx prisma db push
   npm run build
   ```
3. Khởi chạy bằng PM2:
   ```bash
   pm2 start npm --name "sweetie-cake" -- start
   pm2 save
   pm2 startup
   ```
4. Cấu hình Reverse Proxy Nginx với SSL Let's Encrypt trỏ về port 3000.

### Trình Diễn & Mở Rộng Ra Ngoài Bằng Tunnel (Cloudflare Tunnel, ngrok, localtunnel)

Khi cần mở web từ máy cục bộ ra Internet để trình diễn, nghiệm thu từ xa hoặc thử nghiệm thanh toán VietQR / Webhook:

1. **Tuyệt đối KHÔNG kích hoạt Demo Mode:**
   - Đảm bảo biến `NEXT_PUBLIC_DEMO_MODE` không đặt hoặc bằng `""` / `"false"` trong môi trường build.
   - Nếu trước đó từng build với `NEXT_PUBLIC_DEMO_MODE="true"`, phải xóa thư mục `.next` và build lại sạch sẽ.

2. **Đổi mật khẩu Quản trị viên mặc định trước khi mở tunnel:**
   - Chạy script đổi mật khẩu an toàn chạy cục bộ trên terminal:
     ```bash
     node scripts/reset-admin-password.mjs
     ```
   - Script tự động ẩn ký tự khi nhập, yêu cầu xác nhận 2 lần, từ chối mật khẩu ngắn hơn 10 ký tự hoặc trùng mật khẩu mặc định/mẫu, mã hóa 10 vòng bcryptjs và ghi vào cơ sở dữ liệu sau khi bạn xác nhận `(y/N)`. Tuyệt đối không in mật khẩu hay hash ra terminal.
   - *Lưu ý:* Nếu chạy lại `npx prisma db seed`, mật khẩu tài khoản quản trị sẽ bị đưa về mật khẩu mặc định của file seed.

3. **Biên dịch và chạy bản Production:**
   - Luôn sử dụng bản phát hành Production (`npm run build && npm run start`), tuyệt đối không dùng `npm run dev` khi mở tunnel ra mạng ngoài:
     ```bash
     npm run build
     npm run start
     ```
   - Khởi chạy tunnel (ví dụ Cloudflare Tunnel hoặc ngrok) trỏ đến cổng ứng dụng (mặc định 3000):
     ```bash
     cloudflared tunnel --url http://localhost:3000
     # hoặc
     ngrok http 3000
     ```

---

## 9. Bản Quyền & Giấy Phép
Dự án được phát triển riêng cho thương hiệu **Sweetie Cake - Haute Pâtisserie & Bakery**. Mọi quyền sở hữu trí tuệ về thiết kế giao diện, logo và công thức bánh thuộc về Sweetie Cake Studio.
