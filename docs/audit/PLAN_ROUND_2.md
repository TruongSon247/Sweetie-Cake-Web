# KẾ HOẠCH HÀNH ĐỘNG VÒNG 2 — SWEETIE CAKE WEB
## Nhánh: `fix/audit-round-2` (Tách từ `fix/audit-round-1`)

> **Mục tiêu:** Xử lý triệt để toàn bộ 100% các vấn đề bảo mật, toàn vẹn dữ liệu, kiểm thử và tài liệu được chỉ ra trong `docs/reviews/REVIEW_CODEX.md` theo các quyết định kỹ thuật chuẩn mực của Senior Full-stack + QA Engineer.  
> **Nguyên tắc bất di bất dịch:**  
> - 0 đồng phí: Chỉ dùng công cụ mã nguồn mở miễn phí.
> - Tuyệt đối không đọc, in, commit file `.env*`.
> - Không chạy lệnh phá hủy (`migrate reset`, `rm -rf`, xóa DB phát triển `dev.db`).
> - Mọi test ghi dữ liệu phải trỏ vào SQLite `test.db` độc lập; test tự động dừng ngay nếu phát hiện trỏ nhầm database khác.
> - Mỗi bước là 1 commit độc lập có thông điệp semantic, chạy `npm test`, `npm run lint`, `npm run build` kiểm tra trước khi chuyển bước.
> - Dừng tại các Checkpoint bắt buộc để người dùng nghiệm thu từng giai đoạn.

---

## PHẦN I: ĐỐI CHIẾU & XÁC MINH MÃ NGUỒN CÁC PHÁT HIỆN TỪ REVIEW_CODEX.MD

| Mã phát hiện | Nội dung Codex nêu | Kết quả tự xác minh qua đọc mã nguồn thực tế | Đánh giá tính chính xác của Codex |
| :--- | :--- | :--- | :--- |
| **SEC-NEW-01** | Các secret có fallback cố định; tên biến env lệch giữa code và README. | - [src/lib/chat-auth.ts:3-6](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/chat-auth.ts#L3-L6): fallback `"sweetie_cake_chat_guest_token_secret_key_2026"`.<br>- [src/lib/auth.ts:11-13](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/auth.ts#L11-L13): fallback `"sweetie_cake_dev_super_secret_jwt_key_2026_min32chars"`.<br>- [src/lib/payment/signature.ts:3](file:///s:/VSCode/Sweetie%20Cake%20Web/src/lib/payment/signature.ts#L3): fallback `"sweetie_webhook_secret_2026"`.<br>- Tên biến: [README.md:231](file:///s:/VSCode/Sweetie%20Cake%20Web/README.md#L231) ghi `PAYMENT_WEBHOOK_SECRET` nhưng code và [.env.example:14](file:///s:/VSCode/Sweetie%20Cake%20Web/.env.example#L14) dùng `WEBHOOK_SECRET`. | **Chính xác 100%.** Cần loại bỏ fallback tĩnh ở production (báo lỗi dừng tiến trình), ở dev/test tự sinh ngẫu nhiên khi khởi động, và thống nhất biến `WEBHOOK_SECRET`. |
| **TEST-NEW-01** | `test-db.mjs` sao chép `dev.backup.db` / `dev.db`; `npm test` chưa khóa cứng `DATABASE_URL` cho mọi tiến trình con. | - [tests/helpers/test-db.mjs:13-18](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/helpers/test-db.mjs#L13-L18): Gọi `fs.copyFileSync(source, testDbPath)`. Điều này có nguy cơ mang PII từ dev vào test.<br>- [package.json:10](file:///s:/VSCode/Sweetie%20Cake%20Web/package.json#L10): Lệnh test chạy thẳng `tsx --test` chưa có guard kiểm tra env trước khi nạp module. | **Chính xác 100%.** Cần khởi tạo `test.db` trực tiếp từ schema Prisma với fixture giả (0% PII), và thêm guard chặn đứng test nếu `DATABASE_URL` không phải file test. |
| **DATA-NEW-01** | Admin tạo sản phẩm: API lỗi vẫn lưu LocalStorage và báo thành công giả (`BUG-DATA-04`). | - [src/app/admin/products/page.tsx:247-294](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/admin/products/page.tsx#L247-L294): Lệnh `fetch` bọc trong `try {} catch {}` rỗng; nếu API trả lỗi hoặc văng exception, luồng code vẫn chạy xuống dòng 291 gọi `StorageService.saveProduct(newCake)`, đóng modal và bắn `toast.success`. | **Chính xác 100%.** Cần chặn luồng: chỉ báo thành công và đóng modal khi API trả về 200/201 `data.success === true`. Nếu lỗi phải hiển thị `toast.error` và giữ nguyên modal để admin không mất dữ liệu đã nhập. |
| **DATA-NEW-02** | Sản phẩm soft delete chỉ đổi stock 0/badge nhưng vẫn hiển thị ở danh mục, trang chủ, tìm kiếm, sitemap. | - [src/app/api/products/[id]/route.ts:58-66](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/%5Bid%5D/route.ts#L58-L66): Soft delete cập nhật `stock: 0, badge: "Đã ngừng bán"`.<br>- [src/app/api/products/route.ts:52-59](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/products/route.ts#L52-L59): Không lọc sản phẩm đã ngừng bán.<br>- [src/app/page.tsx:21-25](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/page.tsx#L21-L25): Query 8 bánh mới nhất không lọc.<br>- [src/app/api/search/semantic/route.ts:20-25](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/search/semantic/route.ts#L20-L25): Tìm kiếm vector vẫn nạp bánh đã ngừng bán.<br>- [src/app/sitemap.ts:32-37](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/sitemap.ts#L32-L37): Duyệt mảng tĩnh không cập nhật theo trạng thái DB. | **Chính xác 100%.** Cần cơ chế ẩn sản phẩm đã ngừng bán khỏi mọi bề mặt công khai (khách không tìm thấy, không thêm giỏ được), nhưng đơn hàng cũ của khách vẫn hiển thị được chi tiết bánh. |
| **DATA-NEW-03** | Schema công khai của `/api/custom-cakes` nhận trường `adminNotes` từ client. | - [src/app/api/custom-cakes/route.ts:22](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/route.ts#L22): `adminNotes: z.string().max(500).optional()`.<br>- [src/app/api/custom-cakes/route.ts:81](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/custom-cakes/route.ts#L81): `adminNotes: validated.adminNotes?.trim() || null`. Người dùng có thể tự chèn ghi chú giả mạo quản trị viên. | **Chính xác 100%.** Cần xóa `adminNotes` khỏi `CreateCustomCakeSchema`, gán cố định `null` khi tạo đơn mới qua POST công khai. Chỉ ADMIN mới được sửa qua PATCH. |
| **AUTH-NEW-01** | Chưa có bài test ma trận phân quyền phủ toàn bộ các route admin (đặc biệt: `simulate-webhook`, `ai/admin-assistant`, `POST coupon`). | - Các route [src/app/api/admin/simulate-webhook/route.ts:12](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/admin/simulate-webhook/route.ts#L12), [src/app/api/ai/admin-assistant/route.ts:11](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/ai/admin-assistant/route.ts#L11), [src/app/api/coupons/route.ts:37](file:///s:/VSCode/Sweetie%20Cake%20Web/src/app/api/coupons/route.ts#L37) đều đã có guard `role !== "ADMIN"`, nhưng trong `tests/api-security.test.mjs` chưa có case test trực tiếp gọi các route này với vai trò CUSTOMER và ANONYMOUS. | **Chính xác 100%.** Code đã có guard nhưng thiếu test xác minh. Cần lập ma trận test phân quyền và bổ sung đầy đủ. |
| **TEST-NEW-02** | Test `VERIFY-BUG-DATA-01` gọi lệnh xóa trực tiếp qua Prisma client, không qua route ứng dụng. | - [tests/api-security.test.mjs:205-278](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/api-security.test.mjs#L205-L278): Test này được viết ở vòng audit để chứng minh lỗi cũ (`deleteMany`), hiện tại đã sửa code nên test này chỉ chứng minh Prisma xóa được bản ghi, gây hiểu lầm. | **Chính xác 100%.** Cần thay thế bằng bài test gọi trực tiếp route handler `DELETE /api/products/[id]` để chứng minh API bảo toàn OrderItem thật sự. |
| **TEST-NEW-03** | Playwright E2E thiếu chiều sâu: admin chỉ kiểm tra heading, sync chỉ reload trang, customer thiếu tùy biến size/độ ngọt/chữ/voucher. | - [tests/e2e/admin-flow.spec.ts:42-45](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/e2e/admin-flow.spec.ts#L42-L45): Chỉ kiểm tra `Quản Lý Đơn Hàng` heading.<br>- [tests/e2e/data-sync.spec.ts:74](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/e2e/data-sync.spec.ts#L74): Gọi `await customerPage.reload();` thay vì đợi polling tự động.<br>- [tests/e2e/customer-flow.spec.ts](file:///s:/VSCode/Sweetie%20Cake%20Web/tests/e2e/customer-flow.spec.ts): Chưa chọn variant khác, chưa nhập chữ viết lên bánh, chưa áp dụng voucher. | **Chính xác 100%.** Cần nâng cấp kịch bản E2E kiểm tra tương tác sâu, chứng minh polling tự động mà không reload trang, và thêm listener bắt console error / pageerror. |
| **TEST-NEW-04** | Playwright tái dùng server cũ (`reuseExistingServer=true`) và không dọn dẹp dữ liệu test. | - [playwright.config.ts:25](file:///s:/VSCode/Sweetie%20Cake%20Web/playwright.config.ts#L25): `reuseExistingServer: !process.env.CI`. Trên máy dev có thể tái dùng server cũ đang chạy `dev.db`. | **Chính xác 100%.** Cần đặt `reuseExistingServer: false`, cô lập port và dọn dẹp dữ liệu tạo ra trong test. |
| **Phụ trợ: Token chat & Whitespace** | Token chat truyền qua query param; trailing whitespace ở PROGRESS.md và api-security.test.mjs. | - [src/components/chat/ChatbotWidget.tsx:92-94](file:///s:/VSCode/Sweetie%20Cake%20Web/src/components/chat/ChatbotWidget.tsx#L92-L94): Token gửi qua query string.<br>- `git diff --check`: Trailing whitespace tại `PROGRESS.md:5` và dòng trống cuối `tests/api-security.test.mjs:781`. | **Chính xác 100%.** Chuyển sang header `x-chat-token` và làm sạch whitespace. |

---

## PHẦN II: CHI TIẾT KẾ HOẠCH THỰC HIỆN VÒNG 2 (8 GIAI ĐOẠN)

### Giai đoạn 1: Loại Bỏ Secret Fallback Cố Định & Chuẩn Hóa Biến Môi Trường (SEC-NEW-01)
- **Files cần sửa:**
  - `src/lib/chat-auth.ts`: Hàm lấy secret sẽ kiểm tra `NODE_ENV`. Nếu `production` mà thiếu `CHAT_SESSION_SECRET` (hoặc `NEXTAUTH_SECRET`), ném ngoại lệ dừng khởi động hệ thống. Nếu `development`/`test`, tự động sinh chuỗi ngẫu nhiên bằng `crypto.randomBytes(32).toString("hex")` lưu trong bộ nhớ tiến trình nếu thiếu env.
  - `src/lib/auth.ts`: Trong `production`, nếu thiếu `NEXTAUTH_SECRET`, báo lỗi rõ ràng và dừng tiến trình. Trong dev/test, tự sinh secret ngẫu nhiên nếu thiếu.
  - `src/lib/payment/signature.ts`: Trong `production`, nếu thiếu `WEBHOOK_SECRET` (hỗ trợ đọc cả `PAYMENT_WEBHOOK_SECRET` làm alias), ném lỗi dừng tiến trình. Trong dev/test, tự sinh secret ngẫu nhiên hoặc dùng secret mock an toàn cho test.
  - `.env.example`: Đồng bộ rõ ràng 3 biến `NEXTAUTH_SECRET`, `WEBHOOK_SECRET`, `CHAT_SESSION_SECRET` kèm chú thích giá trị giả lập mẫu.
  - `README.md`: Thống nhất tên biến `WEBHOOK_SECRET`, bỏ tên cũ `PAYMENT_WEBHOOK_SECRET`.
- **Rủi ro:** Một số test case cũ gọi trực tiếp hàm mà không truyền secret có thể bị ảnh hưởng.
- **Cách kiểm soát & test:** Viết unit test chứng minh: ở production thiếu env thì throw Error; ở test/dev tự sinh ngẫu nhiên và ký/xác thực thành công.
- **Commit:** `fix(security): eliminate hardcoded fallback secrets and enforce runtime validation (SEC-NEW-01)`

---

### Giai đoạn 2: Cô Lập Tuyệt Đối Test Database & Tự Động Hóa Fixture (TEST-NEW-01)
- **Files cần sửa & tạo mới:**
  - `tests/helpers/seed-test-fixtures.mjs` (Tạo mới): Script tự động tạo bảng qua `prisma db push` trỏ `test.db` và nạp fixture mẫu (Admin `admin@sweetiecake.vn`, Customer `khachhang@sweetiecake.vn`, danh mục và 8 sản phẩm bánh mẫu). Hoàn toàn 0% phụ thuộc vào `dev.db` hay `dev.backup.db`.
  - `tests/helpers/test-db.mjs`: Xóa bỏ 100% logic sao chép `dev.backup.db` / `dev.db`. Thêm hàm `ensureTestDatabase()` kiểm tra và khởi tạo `prisma/test.db` bằng schema độc lập. Thêm **Guard Chống Phá Hủy**: Nếu `process.env.DATABASE_URL` không chứa chuỗi `test.db`, quăng lỗi nghiêm trọng `FATAL: DATABASE_URL must point to test.db! Refusing to run tests against production/development database!`.
  - `tests/helpers/run-tests.mjs` (Tạo mới): Trình điều phối test đa nền tảng, tự động gán `process.env.DATABASE_URL = "file:./test.db"` trước khi nạp bất kỳ module nào, sau đó chạy `tsx --test`.
  - `package.json`: Cập nhật `"test": "node tests/helpers/run-tests.mjs"`.
- **Rủi ro:** Quá trình `prisma db push` trên `test.db` cần đảm bảo không ảnh hưởng đến `dev.db`.
- **Cách kiểm soát & test:** Chạy thử khi xóa hẳn `prisma/test.db`; script phải tự khởi tạo lại từ đầu mà không cần đụng đến `dev.db`. Kiểm tra mã băm sha256 của `dev.db` trước và sau test để chứng minh nguyên vẹn 100%.
- **Commit:** `test(db): isolate test database generation from dev.db and enforce safety guard (TEST-NEW-01)`

🛑 **CHECKPOINT 1 [Bắt buộc dừng cho Người Dùng duyệt]:**  
*Sau khi hoàn thành Mục 1 & Mục 2, dừng lại để Bạn kiểm tra: Secret không còn giá trị mặc định đoán trước được; database `test.db` sinh độc lập từ schema, `dev.db` không bị suy suyển một byte nào.*

---

### Giai đoạn 3: Khắc Phục Lỗi Tạo Sản Phẩm Admin Thành Công Giả (DATA-NEW-01)
- **Files cần sửa:**
  - `src/app/admin/products/page.tsx`:
    - Tái cấu trúc hàm `handleSubmitProduct`: Bọc lời gọi API `POST /api/products` và `PUT /api/products/[id]`.
    - CHỈ KHI máy chủ phản hồi mã HTTP `200` hoặc `201` và `data.success === true`: Đóng modal (`setIsModalOpen(false)`), xóa sạch form state, gọi `loadProducts()` đồng bộ từ DB, và hiển thị `toast.success`.
    - KHI MÁY CHỦ BÁO LỖI (400, 403, 500) hoặc lỗi mạng: Giữ nguyên modal mở, giữ nguyên toàn bộ thông tin form để Admin không bị mất công nhập lại, hiển thị `toast.error("Không thể lưu sản phẩm", data.message || "Lỗi máy chủ...")`.
    - **Xóa bỏ hoàn toàn** đoạn code fallback `StorageService.saveProduct(newCake)` ở dòng 291-294 và `toast.success` giả mạo.
- **Rủi ro:** Khi mất mạng, sản phẩm không được lưu tạm (đây là hành vi chuẩn mực của ứng dụng thương mại điện tử đồng bộ database tập trung).
- **Cách kiểm soát & test:** Viết bài test API và E2E giả lập API trả về 500: kiểm tra giao diện hiển thị thông báo lỗi thật, form vẫn giữ nguyên, modal không đóng, và database không sinh bản ghi rác.
- **Commit:** `fix(admin): eliminate fake product creation fallback and display real error states (DATA-NEW-01)`

---

### Giai đoạn 4: Hoàn Thiện Soft Delete — Ẩn Triệt Để Khỏi Toàn Bộ Mặt Cửa Hàng (DATA-NEW-02)
- **Phân tích thiết kế kiến trúc & Điểm dừng lấy ý kiến Bạn:**
  - *Hiện tại:* Bảng `Product` trong `prisma/schema.prisma` chưa có cột `isActive Boolean @default(true)`. Khi soft delete ở vòng 1, ta đã đặt `stock: 0` và `badge: "Đã ngừng bán"`.
  - *Phương án A (Khuyến nghị chuẩn Enterprise):* Bổ sung trường `isActive Boolean @default(true)` vào `prisma/schema.prisma`. Khi Admin xóa mềm sản phẩm đã có đơn hàng: cập nhật `isActive: false`, `stock: 0`, `badge: "Đã ngừng bán"`. Mọi truy vấn công khai lọc theo `{ isActive: true }`.
  - *Phương án B (Không đổi schema):* Lọc ở mọi nơi theo điều kiện `{ stock: { gt: 0 }, badge: { not: "Đã ngừng bán" } }`. Nhược điểm: Bị ràng buộc logic nghiệp vụ vào chuỗi văn bản của huy hiệu badge.
  - *Ràng buộc của Bạn:* *"Nếu cần thêm trường isActive vào schema: DỪNG hỏi tôi, sao lưu bản copy prisma/dev.db, KHÔNG chạy migrate reset."*
- **Kế hoạch triển khai:**
  - Tạo bản sao lưu dự phòng: `copy prisma/dev.db prisma/dev.backup.v2.db`.
  - Dừng lại tại **Checkpoint 2** để Bạn xác nhận đồng ý thêm `isActive` vào schema hay chọn Phương án B.
  - Khi được duyệt: Cập nhật schema, áp dụng bằng `npx prisma db push --skip-generate` (an toàn, giữ nguyên toàn bộ dữ liệu hiện có).
  - Cập nhật bộ lọc ẩn sản phẩm tại:
    1. `src/app/api/products/route.ts`: Thêm điều kiện `isActive: true` (hoặc badge/stock) cho khách thông thường; Admin có tham số `includeArchived=true` để vẫn quản lý được bánh cũ.
    2. `src/app/page.tsx`: Bánh nổi bật trang chủ chỉ lấy sản phẩm đang kinh doanh.
    3. `src/app/api/search/semantic/route.ts`: Tìm kiếm ngữ nghĩa loại trừ bánh đã ngừng bán.
    4. `src/lib/ai/tools.ts`: AI Assistant (`checkStock`, `recommendCakes`) chỉ tư vấn bánh đang kinh doanh.
    5. `src/app/sitemap.ts`: Sitemap động chỉ index các sản phẩm đang bán.
    6. `src/app/products/[slug]/page.tsx`: Khách vào trực tiếp link bánh cũ đã ngừng bán sẽ thấy nhãn rõ ràng "Sản phẩm đã ngừng kinh doanh" và nút "Thêm vào giỏ" bị vô hiệu hóa.
- **Commit:** `fix(products): hide archived soft-deleted products from public storefront and catalog (DATA-NEW-02)`

🛑 **CHECKPOINT 2 [Bắt buộc dừng cho Người Dùng duyệt]:**  
*Dừng lại để Bạn quyết định việc bổ sung trường `isActive` vào `prisma/schema.prisma` và kiểm tra file backup `prisma/dev.backup.v2.db` trước khi áp dụng.*

---

### Giai đoạn 5: An Toàn Hóa Yêu Cầu Thiết Kế Bánh & Whitelist Client Fields (DATA-NEW-03)
- **Files cần sửa:**
  - `src/app/api/custom-cakes/route.ts`:
    - Xóa hoàn toàn `adminNotes` khỏi `CreateCustomCakeSchema`.
    - Khi tạo bản ghi mới trong `prisma.customCakeRequest.create`, gán cứng `adminNotes: null`.
    - Khách hàng vãng lai không thể chèn bất kỳ nội dung nào vào trường ghi chú quản trị.
  - `src/app/api/custom-cakes/[id]/route.ts`:
    - Chỉ cho phép phiên làm việc `session.user.role === "ADMIN"` cập nhật `adminNotes` và `quotedPrice` thông qua phương thức `PATCH`.
- **Rủi ro:** Không có.
- **Cách kiểm soát & test:** Viết test gửi POST kèm payload `{ adminNotes: "Hacked note" }` $\to$ kiểm tra DB xác nhận trường `adminNotes` vẫn là `null`.
- **Commit:** `fix(custom-cake): remove adminNotes from public schema and enforce server whitelist (DATA-NEW-03)`

---

### Giai đoạn 6: Rà Soát Toàn Bộ 25 API Route & Xây Dựng Ma Trận Test Phân Quyền (AUTH-NEW-01)
- **Bảng Ma Trận Phân Quyền Mục Tiêu (API RBAC Matrix):**

| Tuyến đường (Route) | Method | Khách vãng lai (Anonymous) | Khách đăng nhập (CUSTOMER) | Quản trị viên (ADMIN) |
| :--- | :--- | :---: | :---: | :---: |
| `/api/admin/chats` | `GET` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/admin/chats/[id]` | `GET`, `POST` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/admin/products/upload-image` | `POST` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/admin/simulate-webhook` | `POST` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/ai/admin-assistant` | `POST` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/coupons` | `GET` | 200 OK | 200 OK | 200 OK |
| `/api/coupons` | `POST` | 403 Forbidden | 403 Forbidden | 201 Created |
| `/api/custom-cakes` | `GET` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/custom-cakes` | `POST` | 200 OK | 200 OK | 200 OK |
| `/api/custom-cakes/[id]` | `PATCH` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/products` | `GET` | 200 OK | 200 OK | 200 OK |
| `/api/products` | `POST` | 403 Forbidden | 403 Forbidden | 201 Created |
| `/api/products/[id]` | `PUT`, `DELETE` | 403 Forbidden | 403 Forbidden | 200 OK |
| `/api/settings/homepage` | `PUT`, `POST` | 403 Forbidden | 403 Forbidden | 200 OK |

- **Công việc thực hiện:**
  - Bổ sung khối `try/catch` an toàn quanh `getServerSession(authOptions)` trên các route còn thiếu để chạy ổn định trong mọi môi trường gọi hàm trực tiếp.
  - Viết bộ test ma trận phân quyền hoàn chỉnh trong `tests/api-security.test.mjs`:
    * Kiểm tra 100% các endpoint nhạy cảm với phiên Anonymous và CUSTOMER session.
    * Xác nhận trả về `403 Forbidden`.
    * Xác nhận **Zero Side-Effects**: Số lượng voucher, số lượng sản phẩm, trạng thái thanh toán không hề bị thay đổi sau request bị từ chối.
- **Commit:** `test(security): add comprehensive RBAC permission matrix tests across all admin routes (AUTH-NEW-01)`

---

### Giai đoạn 7: Nâng Cấp Chiều Sâu Kiểm Thử & Loại Bỏ Test Pass Giả (TEST-NEW-02, 03, 04)
- **Files cần sửa:**
  - `tests/api-security.test.mjs`:
    - Thay thế test `VERIFY-BUG-DATA-01` (trước đây gọi `testPrisma.orderItem.deleteMany`) bằng bài test tích hợp thật: Gọi handler `DELETE /api/products/[id]` với session ADMIN, kiểm tra API trả về `{ success: true, archived: true }`, kiểm tra DB xác nhận sản phẩm được chuyển sang lưu trữ và toàn bộ `OrderItem` trong đơn hàng của khách vẫn còn nguyên vẹn 100%.
  - `tests/e2e/admin-flow.spec.ts`:
    - Nâng cấp test `TC-E2E-04`: Admin không chỉ xem tiêu đề, mà thực sự chọn một đơn hàng `pending`, bấm cập nhật trạng thái sang `preparing` (Đang làm bánh), kiểm tra badge đơn hàng chuyển màu và trạng thái mới hiển thị thành công.
  - `tests/e2e/data-sync.spec.ts`:
    - Nâng cấp test `TC-E2E-06`: **Loại bỏ lệnh `await customerPage.reload()`**.
    - Để cửa sổ khách hàng ở trạng thái tự nhiên, Admin bấm bắn webhook ở context 2.
    - Chờ trong vòng 4-6 giây (chu kỳ polling tự động), kiểm tra locator trạng thái trên `customerPage` tự động đổi sang `Đã thanh toán` nhờ hook polling realtime mà không cần F5 trình duyệt.
  - `tests/e2e/customer-flow.spec.ts`:
    - Nâng cấp test `TC-E2E-02`: Khách hàng chọn kích thước khác (Size 18cm thay vì mặc định 14cm), chọn mức độ ngọt 70%, nhập chữ viết bánh "Sinh Nhật Vui Vẻ Sweetie", áp dụng voucher `BANHMOI10`, kiểm tra dòng giảm giá xuất hiện, sau đó mới bấm đặt hàng.
    - Bổ sung listener kiểm tra console error và pageerror:
      ```ts
      page.on("console", (msg) => { if (msg.type() === "error") throw new Error(`Browser console error: ${msg.text()}`); });
      page.on("pageerror", (err) => { throw err; });
      ```
  - `playwright.config.ts`:
    - Đặt `reuseExistingServer: false` để luôn khởi chạy máy chủ kiểm thử Next.js mới toanh trỏ vào `test.db`.
    - Thêm cơ chế dọn dẹp (cleanup) các đơn hàng và dữ liệu phát sinh sau khi chạy xong test suite.
- **Commit:** `test(e2e): deepen Playwright scenarios with real status mutation, polling verification, and console guards (TEST-NEW-02/03/04)`

---

### Giai đoạn 8: Chuẩn Hóa Header Chat Token, Làm Sạch Whitespace & Đồng Bộ README
- **Files cần sửa:**
  - `src/components/chat/ChatbotWidget.tsx`: Chuyển việc gửi token từ query parameter sang HTTP Header `x-chat-token: savedToken`. URL tra cứu phiên chat chỉ còn `/api/chat/session?sessionId=...` trong sạch, không rò rỉ token vào log máy chủ.
  - `src/app/api/chat/session/route.ts`: Ưu tiên đọc token từ header `req.headers.get("x-chat-token")` hoặc `Authorization: Bearer <token>`.
  - `README.md`:
    - Thống nhất tên biến môi trường `WEBHOOK_SECRET`.
    - Xóa bỏ dòng lệnh `git push origin main`.
    - Làm rõ cấu hình database: Dự án hiện tại chạy hoàn toàn trên **SQLite thuần** qua Prisma ORM, nhẹ nhàng và độc lập; chỉ chuyển sang Postgres/Supabase khi mở rộng quy mô lớn (kèm ghi chú hướng dẫn `npx prisma db push`).
    - Cập nhật mô tả chính xác 100% về độ phủ của 75+ unit/integration tests và 6 Playwright E2E tests có chiều sâu.
  - Làm sạch trailing whitespace ở `docs/PROGRESS.md:5` và dòng trống cuối `tests/api-security.test.mjs:781`.
- **Commit:** `chore: transfer chat token to request headers, clean whitespace and align documentation`

---

## PHẦN III: DANH SÁCH CHECKPOINTS NGHIỆM THU CỦA BẠN

| Checkpoint | Nội dung dừng lại để Bạn kiểm tra | Tiêu chí nghiệm thu |
| :---: | :--- | :--- |
| **Checkpoint 1** | Sau Giai đoạn 1 & 2: Loại bỏ secret fallback & cô lập `test.db` | - Secret không còn chuỗi cố định đoán trước được.<br>- File `dev.db` không bị suy suyển (giữ nguyên dung lượng & checksum).<br>- Test runner tự động chặn nếu `DATABASE_URL` không phải file test. |
| **Checkpoint 2** | Trước Giai đoạn 4: Thêm trường `isActive` vào `prisma/schema.prisma` | - File sao lưu `prisma/dev.backup.v2.db` đã được tạo an toàn.<br>- Bạn xác nhận đồng ý bổ sung `isActive Boolean @default(true)` vào schema trước khi chạy `prisma db push`. |
| **Checkpoint 3 (Bàn Giao)** | Sau Giai đoạn 8: Hoàn tất toàn bộ 8 giai đoạn của Vòng 2 | - `npm run lint` đạt 0 lỗi, 0 cảnh báo.<br>- `npm test` 100% pass trên database cách ly.<br>- `npm run test:e2e` 100% pass với polling tự động và không có lỗi console.<br>- `npm run build` thành công 35/35 pages. |
