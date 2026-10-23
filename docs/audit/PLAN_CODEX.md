# Kế hoạch xử lý sau khi được duyệt

Phạm vi kế hoạch dựa trên `AUDIT_FINDINGS_CODEX.md`. Chưa thực hiện thay đổi mã nguồn. Giữ nguyên giao diện và kiến trúc hiện có; không dùng dịch vụ trả phí, không đẩy GitHub. Gói Playwright là mã nguồn mở miễn phí; E2E dùng test DB riêng và mock các kết nối ngoài.

## 1. UPDATE — sửa lỗi, bảo mật và đồng bộ

| Ưu tiên / bước | Mục tiêu | File dự kiến sửa | Rủi ro | Cách kiểm tra / tiêu chí đạt | Ước lượng |
|---|---|---|---|---|---|
| P0.1 | Loại bỏ bypass `x-dev-admin` khỏi mọi API sản phẩm; chỉ cấp quyền theo session ADMIN ở production. Nếu cần dev tooling thì khóa theo cấu hình dev chặt, không nhận header đơn lẻ. Rà soát các endpoint admin tương tự. | `src/app/api/products/route.ts`; `src/app/api/products/[id]/route.ts`; rà soát `src/app/api/admin/**`, `src/app/api/settings/homepage/route.ts`; `tests/admin-features.test.mjs` hoặc test API mới | Có thể ảnh hưởng workflow demo admin hiện dùng header trong dev. | API test không session/admin trả 403 trên production config, kể cả có `x-dev-admin`; ADMIN hợp lệ được phép. `npm test`, lint, build. | 2–3 giờ |
| P0.2 | Bảo vệ chat session: xác định cơ chế sở hữu phù hợp cho guest session, không trả trường PII thừa, không cho đọc session chỉ bằng ID lộ ra. | `src/app/api/chat/session/route.ts`; `src/components/chat/ChatbotWidget.tsx`; có thể `prisma/schema.prisma` nếu cần token/ownership | Có thể làm mất phiên chat cũ trong LocalStorage; nếu schema đổi cần migration riêng, không tự chạy migration trên DB người dùng. | API test: session khác/chưa xác thực không đọc được nội dung/điện thoại; session đúng tiếp tục hoạt động. Test dữ liệu cũ và mới. | 3–5 giờ |
| P0.3 | Sửa nút xác nhận thanh toán mô phỏng: không được báo đã thanh toán nếu webhook thất bại; dùng endpoint simulator đã ký phía server hoặc bỏ luồng mô phỏng khỏi trải nghiệm khách và chỉ giữ trong admin/dev. | `src/app/orders/[id]/page.tsx`; `src/app/api/admin/simulate-webhook/route.ts`; `src/app/api/webhooks/payment/route.ts`; `tests/payment-webhook.test.mjs` | Cần phân biệt chế độ mô phỏng và VietQR thật; không thay đổi webhook thật hoặc bí mật ký. | Test: lỗi chữ ký/endpoint lỗi giữ nguyên DB và UI ở unpaid, hiện lỗi; mô phỏng hợp lệ cập nhật DB idempotent. | 2–4 giờ |
| P1.1 | Yêu cầu đặt bánh chỉ báo thành công khi DB POST thành công; bỏ ghi yêu cầu giả vào LocalStorage và xử lý lỗi rõ ràng. Admin không cập nhật báo giá giả cục bộ nếu API thất bại. | `src/app/custom-cake/page.tsx`; `src/app/admin/custom-cakes/page.tsx`; `src/lib/storage.ts`; `tests/admin-features.test.mjs` | Người dùng hiện có bản yêu cầu LocalStorage cũ có thể không còn thấy sau khi chuyển DB-only. | Test API lỗi/timeout không hiện success, không tạo bản ghi giả; thành công trả ID DB thật và hiện trong Admin. | 2–3 giờ |
| P1.2 | Dùng Prisma DB làm nguồn coupon nhất quán cho giỏ, endpoint validate và checkout; kiểm tra `expiresAt`, `isActive`, min spend và giới hạn giảm. | `src/context/CartContext.tsx`; `src/app/api/coupons/validate/route.ts`; `src/app/api/coupons/route.ts`; `src/app/api/orders/route.ts`; có thể `src/components/layout/CartDrawer.tsx`, `src/app/cart/page.tsx`; tests business/API | Thay đổi cách tính có thể làm mã tĩnh cũ không còn áp dụng nếu chưa seed trong DB; phải xác định/seed coupon an toàn trong test DB. | Unit cho percent/fixed/max/min/expired; API test coupon DB tạo được, coupon hết hạn bị từ chối; subtotal/tổng phía server là chuẩn. | 3–5 giờ |
| P1.3 | Bỏ fallback dữ liệu mẫu/cache cho trạng thái DB lỗi ở lịch sử/theo dõi đơn; hiển thị trạng thái lỗi hoặc chỉ hiển thị cache có nhãn rõ, không khẳng định là DB mới nhất. | `src/app/orders/[id]/page.tsx`; `src/app/account/orders/page.tsx`; `src/lib/storage.ts`; tests | Có thể thay đổi hành vi demo/offline và lịch sử LocalStorage cũ. | Test API 500/401 và LocalStorage trống/cũ: không hiển thị đơn giả, có thông báo lỗi/đăng nhập phù hợp. | 2–3 giờ |
| P1.4 | Chống oversell bằng cập nhật kho nguyên tử có điều kiện trong transaction; trả lỗi khi không đủ tồn ở thời điểm commit. | `src/app/api/orders/route.ts`; `tests/payment-webhook.test.mjs` hoặc test order route riêng | SQLite transaction/concurrency có thể khác DB triển khai; không chạy kiểm thử tải trên DB thật. | API integration test hai đơn đồng thời với tồn 1: nhiều nhất một đơn thành công, stock không âm, transaction lỗi không tạo đơn dở dang. | 3–5 giờ |

## 2. UPGRADE — cải tiến sau khi lỗi P0/P1 được xử lý

| Bước | Mục tiêu | File dự kiến | Chi phí | Kiểm tra | Ước lượng |
|---|---|---|---|---|---|
| U1 | Thêm Playwright E2E mã nguồn mở cho luồng khách: tìm bánh → chọn cấu hình → giỏ/voucher → checkout → theo dõi; mock thanh toán và Gemini, không gửi request dịch vụ bên ngoài. | `package.json`; `playwright.config.ts`; `tests/e2e/**` | **Miễn phí hoàn toàn** khi chạy cục bộ; không dùng dịch vụ cloud. | Headless Chromium trên test DB; test đạt trên CI/local; không có console/page error. | 4–6 giờ |
| U2 | Thêm luồng E2E admin: đăng nhập fixture ADMIN → thấy đơn → đổi trạng thái hợp lệ → kiểm tra trạng thái khách ở browser context thứ hai. | `tests/e2e/**`; có thể helper test auth/seed riêng | **Miễn phí hoàn toàn** nếu test local. | Hai browser context đọc cùng DB test; admin cập nhật thì khách thấy trạng thái DB mới khi polling/reload; customer không có quyền admin. | 3–5 giờ |
| U3 | Bổ sung review responsive/accessibility sau khi E2E ổn định; chỉ sửa các vấn đề tái hiện được và giữ phong cách Sweetie Cake. | Các trang/components thực tế phát hiện lỗi; dự kiến `src/app/**`, `src/components/**`, `src/app/globals.css` | **Miễn phí hoàn toàn**; dùng browser local và axe-core miễn phí nếu cần. | 375/768/1280px, zoom 200%, keyboard/focus, labels/ARIA, empty/loading/error, không tràn ngang. | 3–6 giờ |
| U4 | Ghi rõ hóa đơn email hiện là mô phỏng; không tích hợp nhà cung cấp email trả phí trong kế hoạch này. Có thể làm bản xem/in hóa đơn offline. | `src/lib/email/invoice-email.ts`; `README.md`; trang invoice nếu có mô tả gây hiểu nhầm | **Miễn phí hoàn toàn** cho tài liệu/in tại trình duyệt. Gửi email thật chưa nằm trong kế hoạch vì không đảm bảo miễn phí. | Kiểm tra không hiển thị “đã gửi” thật nếu chỉ log; xác minh in hóa đơn qua browser. | 1–2 giờ |

Không lên kế hoạch chuyển SQLite sang PostgreSQL, object storage, SMS/OTP hoặc dịch vụ AI/email trả phí. Các tích hợp bên ngoài chỉ được xem xét nếu có lựa chọn miễn phí được xác minh và bạn duyệt riêng.

## 3. Kế hoạch kiểm thử tự động

### Bộ test dự kiến bổ sung

1. **Unit:** bảng giá theo variant/quantity, coupon phần trăm/cố định/giới hạn/tối thiểu/hết hạn, state machine (vai trò ADMIN/CUSTOMER, trạng thái kết thúc), kiểm tra quy tắc client/server không lệch.
2. **API integration:** không quyền/role ADMIN cho product/coupon/custom cake/admin assistant; header dev giả bị từ chối; customer không được đổi trạng thái ngoài hủy; xác minh SĐT/lockout; webhook thiếu/sai/đúng chữ ký, thiếu tiền, idempotency; đặt bánh thất bại không ghi dữ liệu; kho cạnh tranh; chat session khác chủ không đọc được.
3. **Playwright E2E khách:** sản phẩm → tùy chỉnh (size/độ ngọt/chữ/nến/thiệp) → giỏ → voucher DB → checkout validate → đơn DB → theo dõi/che PII → hủy hợp lệ; mock VietQR, không giao dịch tiền thật.
4. **Playwright E2E admin và đồng bộ hai browser:** login fixture → xem đơn DB → đổi trạng thái hợp lệ → customer context khác tải lại/poll và thấy cùng trạng thái; thử endpoint admin bằng customer và xác nhận 403.
5. **UI/a11y smoke:** viewport 375, 768, 1280; bàn phím; labels/focus; loading/error/empty; console/page errors. Không coi build tĩnh là thay thế kiểm tra browser.

### Lệnh và tiêu chí đạt

- `npm test` — toàn bộ unit/API integration pass, 0 fail, 0 skipped.
- `npm run lint` — 0 warning/error.
- `npm run build` — compile/type check thành công, sinh các trang dự kiến.
- `npx playwright test` — E2E khách/admin pass trên test DB riêng; 0 console/page errors; không chạm DB phát triển.
- Mọi test payment/AI dùng mock local; không gọi ngân hàng, Gemini, email provider hay dịch vụ tính phí.

Hiện package chưa có script Playwright và cấu hình test DB riêng; bước đầu triển khai phải tạo fixture/schema tách biệt, bảo đảm tuyệt đối không trỏ test vào `prisma/dev.db` trước khi chạy test ghi dữ liệu.

## 4. Trình tự, điểm dừng và cam kết thực hiện

- Sau P0.1–P0.3: chạy kiểm thử/lint/build, gửi kết quả để bạn kiểm tra quyền admin và mô phỏng thanh toán bằng tay.
- Sau P1.1–P1.4: chạy API/unit/concurrency tests và kiểm tra lại dữ liệu giữa customer/admin; điểm dừng kiểm tra thủ công trước các thay đổi UI rộng hơn.
- Sau U1–U3: chạy bộ E2E/viewport; bàn giao danh sách test và ghi chú các trạng thái chưa xác minh.
- Mỗi bước sẽ là thay đổi nhỏ, cập nhật test, chạy `npm test`, lint, build (và E2E liên quan); tối đa 3 lần tự khắc phục khi test fail, sau đó dừng/báo kết quả. Commit riêng theo từng bước nếu bạn duyệt Giai đoạn C. Không push lên GitHub.

## 5. Quyết định cần bạn duyệt

1. **Quyền admin ở môi trường development:** khuyến nghị bỏ header `x-dev-admin` làm cơ chế xác thực và yêu cầu session ADMIN; có thể giữ fixture login chỉ cho test DB tách biệt. Lựa chọn khác: giữ bypass local-only nhưng chỉ khi bind localhost và không bao giờ cho phép trên production.
2. **Chat guest:** khuyến nghị khóa session với token sở hữu ngẫu nhiên riêng và chỉ trả dữ liệu tối thiểu; lựa chọn khác là yêu cầu đăng nhập trước khi dùng chat lưu lịch sử.
3. **Thanh toán:** khuyến nghị giữ simulator trong Admin/dev dùng route ký phía server, còn trang khách không tự xác nhận thanh toán. Nếu bạn muốn giữ nút demo khách, cần xác nhận rõ nhãn “mô phỏng” và không cập nhật DB như giao dịch thật.
4. **Voucher tĩnh cũ:** khuyến nghị chỉ dùng voucher có trong DB; các mã mẫu sẽ cần được seed vào test/dev DB bằng script không phá dữ liệu. Nếu mã tĩnh cần tiếp tục hoạt động ở production, cần quy tắc ưu tiên rõ.
5. **Xác minh SĐT:** theo giới hạn miễn phí, khuyến nghị yêu cầu khớp toàn số và không tích hợp SMS OTP. Nếu bắt buộc OTP, cần chọn nhà cung cấp và ngân sách riêng; bước đó không nằm trong kế hoạch miễn phí này.
