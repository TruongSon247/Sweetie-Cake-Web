# Kế hoạch nâng cấp tính năng Sweetie Cake

**Mục đích:** khảo sát hiện trạng và đề xuất phạm vi có thể hoàn tất trong ba tuần trước hạn đồ án. Đây là kế hoạch; chưa triển khai hay commit mã nguồn.

## 1. Phạm vi và cách khảo sát

- Đã đọc `AGENTS.md`, `README.md`, `docs/architecture/ARCHITECTURE.md`, `docs/PROGRESS.md`, `prisma/schema.prisma`, mã trong `src/` và các kịch bản liên quan trong `tests/`.
- Phiên bản theo `package.json`: Next.js 14.2.20, React 18.3.1, TypeScript 5.7.2, Tailwind 3.4.17, Prisma 6.19.3, SQLite, NextAuth 4.24.15, Playwright 1.64.1.
- Tạo SQLite riêng `prisma/test-codex.db` bằng schema hiện hành rồi seed hiện tại: 6 sản phẩm, 6 danh mục, 5 coupon, tài khoản demo và đơn/yêu cầu mẫu. Không sao chép `dev.db`, không dùng `prisma/test.db`. `prisma db push` ban đầu bị chặn khi tải engine; SQLite có sẵn được dùng để tạo schema rồi chạy `prisma/seed.ts` thành công.
- Chạy Next.js tại `http://localhost:3082`; 3081 đang được tiến trình khác dùng nên không truy cập/đụng đến. Chromium đã mở trang chủ, danh mục, chi tiết bánh, giỏ, thanh toán, lịch sử đơn, theo dõi đơn, đăng ký/đăng nhập, bánh riêng và các URL Admin. Storefront trả HTTP 200. Admin yêu cầu đăng nhập khi chưa có phiên.
- Phiên Admin bằng browser chưa xác minh được: các chunk `/auth/login` trả 404 trong lúc dev server dùng chung `.next` bị biên dịch đồng thời. Đã dừng server của lượt này để tránh ảnh hưởng agent khác. Nội dung màn Admin được đối chiếu từ component/API/test; không khẳng định đã thao tác bên trong phiên Admin.
- Không chạy `npm test`, lint, build hay E2E trong bước khảo sát; không sửa mã nguồn/Git. README ghi badge 89 test, tài liệu khác còn số 60/84. Cần chạy baseline trên harness cô lập mới chốt số lượng. Playwright hiện có 6 kịch bản E2E.

### Khảo sát từng trang

| Trang | Đang có | Thiếu/giả lập | Điểm vướng | Kỳ vọng khi demo TMĐT |
|---|---|---|---|---|
| `/` | Hero, danh mục, sản phẩm nổi bật, CTA bánh riêng, câu chuyện, testimonial/FAQ, CMS config | Testimonial tĩnh; đăng ký nhận tin chưa nối | Ô email ưu đãi chưa có luồng nhận tin; có nội dung mẫu | CTA mua rõ, chính sách giao/đổi và sản phẩm thật |
| `/products` | Tìm keyword/semantic, danh mục, khoảng giá, nhãn, sort, mobile filter drawer | Semantic có thể fallback; không có review thật | Nhiều bộ lọc, thiếu danh sách yêu thích và dấu lọc đã áp dụng | Tìm/lọc ổn định, giá và tồn rõ |
| `/products/[slug]` | Ảnh, nguyên liệu/dị ứng, size/giá, độ ngọt, lời nhắn/nến/thẻ quà, gợi ý, thêm giỏ | `rating`/`reviewCount` là seed; không có review xác minh | Không lưu yêu thích/đánh giá | Tùy biến, giá/tồn chính xác, review đáng tin |
| `/cart` + CartDrawer | Cart local, sửa số lượng/xóa, coupon, tạm tính, checkout | localStorage; giá/coupon cuối cùng chỉ được server chốt ở checkout | Không đồng bộ thiết bị/tài khoản; coupon không còn phù hợp cần xử lý rõ | Giỏ bền, phí/giảm giá minh bạch |
| `/checkout` | Thông tin giao, ngày/giờ, ghi chú, VietQR/COD, tổng, tạo đơn | Thẻ/MoMo/ZaloPay/ATM chỉ là UI; schema có CARD nhưng không có gateway; email chỉ log console; ít lựa chọn tỉnh/thành | Nhập lại thông tin, địa chỉ tự do; dễ hiểu nhầm thanh toán thẻ là thật | Validate, lưu địa chỉ, tổng chuẩn, payment thật hoặc sandbox rõ |
| `/account/orders` | Lịch sử, tìm/lọc trạng thái, tra mã; guest thấy đơn cục bộ | Guest chỉ thấy đơn trên cùng thiết bị; customer lấy đơn qua API | Danh sách và tra cứu chung màn; chưa có mua lại/hồ sơ | Lịch sử đồng bộ, timeline, mua lại thuận tiện |
| `/orders/[id]` | Status history dạng timeline, polling 4 giây, QR; guest mở PII bằng số điện thoại | Bank webhook thật chưa nối; Admin simulation là sandbox | Polling liên tục; dễ nghĩ demo tự xác nhận chuyển khoản | Timeline rõ, PII được khóa, thanh toán minh bạch |
| `/orders/[id]/invoice` | Hóa đơn A4 snapshot và in | Email chưa gửi; HTML email trỏ localhost:3000 | In thủ công, link email sai môi trường | In/tải hóa đơn, thông tin đơn chính xác |
| `/auth/register` | Tạo account qua API: tên/email/phone/password | Chưa có xác minh email/reset password | Sau đăng ký vẫn đăng nhập riêng; không có profile | Auth, phục hồi tài khoản, lỗi rõ |
| `/auth/login` | Credentials, role CUSTOMER/ADMIN, quick-fill demo | Không reset password; quick-fill chỉ cho demo | Tài khoản demo dễ lẫn production | Login/logout/RBAC và callback đúng |
| `/auth/unauthorized` | Thông báo bị từ chối | Không có yêu cầu cấp quyền | Cần đường quay lại phù hợp | Không lộ Admin data, giải thích quyền |
| `/custom-cake` | Form nhiều bước, AI gợi ý, ảnh tham khảo, gửi yêu cầu/ngân sách | Gemini tùy key/quota/mạng, có fallback; request chưa phải đơn/quote xác nhận | Nhiều trường; khách không có trang theo dõi phản hồi | Form dễ dùng, báo giá/trạng thái có dấu vết |
| `/admin` | KPI, đơn gần đây, yêu cầu, AI insight, refresh 15 giây | `+18.4%` hardcode; tổng doanh thu cộng đơn unpaid; AI có thể fallback | Chưa có biểu đồ/kỳ; KPI tăng trưởng giả | KPI định nghĩa, doanh thu đúng, xu hướng và việc cần làm |
| `/admin/orders` | Tìm mã/tên/SĐT, lọc trạng thái, update status/payment, in, simulate webhook | Email thật/webhook bank thật chưa có | Chưa lọc ngày/đơn giao sắp tới/xuất báo cáo | Tìm/lọc, chuyển trạng thái an toàn, export |
| `/admin/products` | CRUD, ảnh, stock theo Product, soft-delete `isActive`, trợ lý mô tả | Stock chưa theo variant; ảnh lưu local | Chưa có cảnh báo tồn thấp/lọc nâng cao | Quản lý hàng tồn, soft-delete giữ lịch sử |
| `/admin/coupons` | Tạo/ngừng coupon, loại/giá trị/điều kiện/hạn | Chưa thống kê mức dùng | Khó biết coupon hiệu quả | Điều kiện rõ, kiểm chứng hiệu quả |
| `/admin/custom-cakes` | Xem request, báo giá, đổi status, ghi chú | Không thông báo khách; chưa có quote acceptance tạo đơn | Trao đổi ngoài hệ thống | Request → quote → duyệt/từ chối có dấu vết |
| `/admin/homepage` | CMS chỉnh hero/nội dung/announcement/FAQ/cửa hàng | SiteSetting lưu cấu hình nhưng không version/rollback | Lưu nhầm khó khôi phục | Preview và rollback cấu hình |
| `/admin/chats` + widget | Session HMAC token, AI/fallback, request staff, inbox/reply staff | Không push realtime; polling; Gemini phụ thuộc quota/key | Cần phân biệt bot/người, độ trễ poll | Hỗ trợ, bàn giao staff và riêng tư |

### Hiện trạng đáng chú ý

- Product rating/reviewCount hiện là dữ liệu mẫu; không trình bày như review khách xác minh.
- Dashboard đang cộng `totalAmount` trừ đơn hủy nhưng vẫn tính đơn unpaid; nhãn `+18.4%` viết cứng.
- Payment enum `COD | VIETQR | CARD`; lựa chọn thẻ chưa có gateway. VietQR webhook có HMAC-SHA256 và idempotency; không thay đổi phần đó trong MVP.
- Email invoice trả `simulated: true`, chỉ log console. Admin orders API trả PII cho role Admin.
- `Product.stock` là tồn cấp Product, không phải từng size/variant.
- Giữ selector E2E: placeholder checkout, heading/buttton hiện tại, `tbody tr`, select trạng thái thứ hai trong row. Chỉ thêm `aria-label`/role cho control mới.

## 2. Bất biến bắt buộc cho mọi tính năng

1. API Admin mới phải tự xác thực role tại server và fail-closed; không dựa vào ẩn nút hoặc state client.
2. Giá/coupon/phí/stock luôn do server tính; tạo đơn trong transaction hiện tại và kiểm tra `isActive`/stock. Không tin tổng client.
3. Soft delete tiếp tục bằng `isActive`; không xóa Product có OrderItem, không đổi snapshot lịch sử.
4. Giữ webhook HMAC + idempotency; UI không tự gắn PAID. Chưa mở payment thẻ thật.
5. Tra cứu guest yêu cầu số điện thoại đúng; không đưa PII vào URL/localStorage mới/analytics/CSV mặc định/Gemini. Giữ chat token và PII sanitizer.
6. Không thêm secret dự phòng trong source/test/config. Test dùng secret giả trong process env và DB thử.
7. Mỗi tính năng thêm unit/API test quyền, sai input/IDOR và boundary; thêm E2E cho flow; giữ selector hiện tại.

## 3. Đề xuất tính năng

Ước lượng một người: S ≤ 0,5 ngày; M 1–2 ngày; L ≥3 ngày. Chi phí là thư viện/dịch vụ mới. Hạng mục cần API/schema vượt ngoài phạm vi hiện chỉ UI theo AGENTS phải được duyệt riêng trước implementation.

### A — Website khách

**A1. Mua lại từ lịch sử đơn**
- Demo: đưa món còn bán từ đơn cũ vào giỏ, cảnh báo món/size hết hoặc đã ngừng; khách tự duyệt checkout.
- Scope: `src/app/account/orders/page.tsx`, `src/context/CartContext.tsx`, mapper client; dùng API orders/products hiện có.
- Schema: không. Chi phí: 0, không thư viện. Công sức: M. Rủi ro: trung bình vì variant/giá/tồn có thể đổi.
- E2E: seed order → mua lại → cart → checkout. Verify ownership server-side; không tự đặt đơn; POST cuối phải tính giá/coupon/stock trong transaction; test inactive/variant cũ/IDOR. Snapshot cũ không dùng làm giá mới.

**A2. Yêu thích (MVP dự phòng nếu còn giờ)**
- Demo: toggle ProductCard và trang `/favorites`.
- Scope: `ProductCard.tsx`, Navbar, page mới. Bản MVP localStorage; không đồng bộ tài khoản/thiết bị.
- Schema: không nếu localStorage. Đồng bộ cần bảng `Favorite(userId, productId, createdAt)` unique và API account.
- Chi phí: 0. Công sức: M local, L sync. Rủi ro: thấp bản local; mất khi xóa browser data.
- E2E: lưu/bỏ/tải lại/keyboard/mobile. Không lưu PII/token; filter sản phẩm inactive. Bản sync phải fail-closed và test IDOR.

**A3. Profile và sổ địa chỉ**
- Demo: sửa tên/phone, địa chỉ mặc định, chọn địa chỉ ở checkout; không sửa địa chỉ snapshot cũ.
- Scope: `/account/profile`, checkout, APIs `/api/account/profile` + `/api/account/addresses`, Prisma Address.
- Schema: có; chỉ thêm bảng `Address` và index/FK, không drop/rename User/Order. Backup `dev.db`, migrate `test-codex.db` trước.
- Chi phí: 0. Công sức: L. Rủi ro: trung bình do PII/quyền sở hữu/địa chỉ mặc định.
- E2E: 401, user A/B isolation, CRUD/default và Order cũ không đổi. Filter bằng userId từ session, không nhận owner từ request.

**A4. Review có xác minh và moderation**
- Demo: chỉ đơn đã giao mới review; pending, Admin duyệt/ẩn; rating aggregate lấy từ review approved.
- Scope: product detail, review component, `/admin/reviews`, APIs user/Admin, Prisma Review.
- Schema: có; thêm bảng Review `PENDING` mặc định, unique theo OrderItem/user; chỉ add table/index.
- Chi phí: 0. Công sức: L. Rủi ro: cao do spam, PII/XSS, review giả.
- E2E: chỉ delivered, pending không public, duplicate/IDOR/XSS/admin moderation. Verify ownership/status server-side; React escaping; client không gửi aggregate.

**A5. Polish tìm kiếm/lọc**
- Demo: trạng thái bộ lọc, clear all, kết hợp facet, kết quả và query URL chia sẻ.
- Scope: `src/app/products/page.tsx`, filter drawer; giữ API tìm kiếm.
- Schema: không. Chi phí: 0. Công sức: S–M. Rủi ro: thấp UI, trung bình nếu đổi semantic search.
- E2E: filter + clear + empty + URL, selectors hiện còn nguyên. Không tin client price/stock khi checkout; sanitizer vẫn áp dụng nếu query gửi Gemini. Lọc cơ bản đã có nên ưu tiên thấp.

### B — Admin

**B1. Dashboard chart/KPI có định nghĩa thật (MVP)**
- Demo: doanh thu/đơn theo 7/30 ngày, KPI chờ; bỏ `+18.4%` hardcode. Doanh thu là PAID, không gồm CANCELLED/REFUNDED; COD chỉ khi xác nhận thanh toán.
- Scope: `src/app/admin/page.tsx`, helper `src/lib/admin-metrics.ts`, SVG/CSS. Dùng orders hiện dashboard đã lấy; nếu dữ liệu lớn thì API aggregate Admin-only là phase sau.
- Schema: không. Chi phí: 0, không chart lib. Công sức: M. Rủi ro: trung bình do định nghĩa/UTC/ngày và tổng nhầm.
- E2E: dashboard/chart, empty/loading/error, mobile; unit cases PAID/UNPAID/CANCELLED/REFUNDED và boundary. Route `/admin` fail-closed; không render ở khách.

**B2. Export CSV theo filter (MVP)**
- Demo: xuất đúng kết quả đang lọc, mở bằng Excel, UTF-8.
- Scope: `src/app/admin/orders/page.tsx`, helper CSV `src/lib/`; dùng list đã tải, không API mới.
- Schema: không. Chi phí: 0, browser Blob APIs. Công sức: S–M. Rủi ro: trung bình do formula injection/PII.
- E2E: đúng filter, Unicode/quote/newline/formula `= + - @`, download. Chỉ Admin; mặc định bỏ phone/email/address/note, chỉ mã/ngày/tổng/số item/payment/order status. Không fetch vòng qua RBAC.

**B3. Cảnh báo stock thấp chỉ đọc (MVP)**
- Demo: danh sách bánh `stock ≤5`, link đến sản phẩm; nối trực quan với đặt hàng làm giảm stock.
- Scope: Admin dashboard/products, dùng field Product.stock.
- Schema: không, không thay stock. Chi phí: 0. Công sức: S. Rủi ro: trung bình vì stock theo Product chứ không size; gọi là cảnh báo tham khảo.
- E2E: ngưỡng 0/5/6 và inactive; data qua Admin API hiện tại. Widget không tự sửa kho, không đổi transaction đặt hàng.

**B4. Thao tác nhiều đơn**
- Demo: chọn nhiều và update status, từng kết quả.
- Scope: Admin orders và có thể batch API; state machine/schema hiện hữu.
- Schema: không. Chi phí: 0. Công sức: M. Rủi ro: cao vì race/transition sai ảnh hưởng nhiều đơn.
- E2E: role, transition invalid, race/partial failure, không tự đổi paymentStatus. Mỗi đơn phải chạy lại `canTransitionOrder` server-side. Không MVP.

**B5. Admin audit log**
- Demo: actor/thời gian/action và before-after cho giá/coupon/status/CMS.
- Scope: các Admin API ghi log, page audit mới, Prisma AdminAuditLog.
- Schema: có, append-only; không ghi password/hash/token/raw PII; chỉ thêm table/index.
- Chi phí: 0. Công sức: L. Rủi ro: cao vì log nhân đôi dữ liệu nhạy cảm/ghi thiếu.
- E2E: Admin-only, append-only, redaction và phủ mọi API update. Không MVP.

**B6. Quản lý tài khoản/role**
- Demo: danh sách khách, khóa/role.
- Scope: API `/api/admin/users`, page mới, NextAuth/session lifecycle.
- Schema: có thể không cần nhưng phải đổi auth/role behavior.
- Chi phí: 0. Công sức: L. Rủi ro: cao do mở quyền Admin/PII/thu hồi session.
- E2E: matrix 401/403, self-demotion, stale session, IDOR. Ngoài phạm vi hiện tại; không làm.

### C — Hạ tầng tính năng

**C1. Email invoice thật**
- Demo: gửi invoice/tracking thật thay log console.
- Scope: `src/lib/email/invoice-email.ts`, provider adapter, config; webhook/order integration và retry nếu cần.
- Schema: không với sync; outbox tin cậy cần bảng mới.
- Chi phí: SDK Resend; free hiện công bố $0 với 3.000 email/tháng/100 mỗi ngày; cần account/API key/domain xác minh và phải tránh bật pay-as-you-go. [Resend pricing](https://resend.com/pricing). Không mặc định rằng free tier sẽ không đổi.
- Công sức: M. Rủi ro: cao — truyền tên/email/địa chỉ đơn ra bên thứ ba, key/DNS/retry/deliverability/HTML injection.
- E2E: mock provider, idempotency không gửi trùng, escape HTML, không gửi raw payload. Giữ HMAC/idempotency. Không MVP do PII và DNS/quota.

**C2. In-app notifications**
- Demo: bell khi đơn đổi trạng thái, quote gửi hoặc chat phản hồi.
- Scope: notification model, API đọc/đánh dấu, trigger order/custom cake/chat, UI; polling đủ, không cần websocket.
- Schema: có, thêm bảng Notification userId/type/reference/readAt; tránh lưu PII lặp. Backup/migrate thử.
- Chi phí: 0. Công sức: L. Rủi ro: trung bình-cao do lộ chéo người dùng/duplicate event.
- E2E: ownership, role, unread/read, idempotent event, polling. Không MVP.

## 4. Xếp hạng và chọn phạm vi

Điểm demo 1–5; ưu tiên tương đối = demo / (công sức + rủi ro), không phải metric kinh doanh.

| Hạng | Mục | Demo | Công sức | Rủi ro | Ưu tiên | Lý do |
|---:|---|---:|---|---|---:|---|
| 1 | B3 stock alert | 3 | S | Trung bình | 4.5 | Trực quan, read-only, dùng field có sẵn |
| 2 | B2 CSV | 4 | S–M | Trung bình | 4.0 | Admin thực tế, không DB/API mới |
| 3 | B1 KPI/chart | 5 | M | Trung bình | 3.5 | Demo mạnh, sửa số liệu sai/ghi cứng |
| 4 | A2 favorites local | 3 | M | Thấp | 3.3 | Storefront rõ, không migration |
| 5 | A1 reorder | 4 | M | Trung bình | 3.0 | Nối lịch sử với mua mới, cần check catalog |
| 6 | A5 filter polish | 3 | S–M | Thấp | 2.8 | Hữu ích nhưng chức năng cơ bản đã có |
| 7 | A3 sổ địa chỉ | 4 | L | Trung bình | 1.8 | Có ích, song cần migration/PII |
| 8 | C1 email | 4 | M | Cao | 1.7 | Cần domain/key và truyền PII |
| 9 | C2 notifications | 4 | L | Cao | 1.4 | Nhiều event/ownership, polling đã đủ |
| 10 | A4 reviews | 5 | L | Cao | 1.3 | Giá trị nhưng moderation/chống giả mạo nặng |
| 11 | B4 bulk status | 3 | M | Cao | 1.2 | Tăng tốc nhưng dễ chuyển nhầm trạng thái |
| 12 | B5 audit log | 4 | L | Cao | 1.1 | Tác động demo thấp, nhiều điểm ghi |
| 13 | B6 user/role admin | 3 | L | Cao | 0.8 | Rủi ro quyền cao hơn lợi ích |

### MVP khuyến nghị

Chọn **B1 dashboard chart/KPI, B2 CSV, B3 cảnh báo stock thấp, A1 mua lại**. Tổng ước lượng 6–8 ngày code, 3–4 ngày QA/feedback; còn buffer trong hai tuần. B1/B3 cùng dashboard nhưng commit độc lập; B2 chỉ dùng filter orders hiện có; A1 độc lập Admin và không tự đặt đơn. Không đổi schema.

**Nếu còn thời gian:** chọn A2 favorites local hoặc A5 filter polish (tối đa một). Không thêm sync favorites/addresses/reviews nếu không thay hạng mục MVP.

**Không nên làm:** review thật (moderation/verified purchase/XSS), thanh toán thẻ thật (gateway, secret, webhook/idempotency mới), email thật (PII/DNS/quota), user/role management (ảnh hưởng NextAuth), bulk status (race), audit log/notifications (schema, nhiều điểm ghi). Tracking và filter cơ bản đã có; không viết lại. Không hứa chatbot/Gemini luôn realtime.

## 5. Migration/backup/rollback schema (chỉ nếu được duyệt, chưa chạy)

MVP không đổi schema. Nếu sau này duyệt A3/A4/B5/C2:

1. Dừng app giữ SQLite handle; copy byte-for-byte `prisma/dev.db` sang file backup mới trước migration, xác nhận hash/kích thước trước-sau. Không chỉnh backup.
2. Chỉ add table/index/nullable/default-safe column; không drop/rename/backfill trong release đầu. Tạo DB trắng `test-codex.db` từ schema, seed và thử migration/test ở đó trước.
3. Dùng Prisma 6.19.3, không `--accept-data-loss`; kiểm tra migration bằng bản sao backup riêng, không live `dev.db`.
4. Chỉ sau phê duyệt mới migrate dev: xác minh backup, dừng server, migrate, kiểm login/orders/coupons/webhook/stock và số bản ghi; giữ backup ngoài runtime.
5. Rollback: dừng app, giữ DB lỗi để điều tra, phục hồi từ backup đã xác minh. Giữ `main` nguyên vẹn; không reset/clean/force; ưu tiên migration chỉ thêm bảng để code cũ đọc tiếp được.

## 6. Lộ trình thực hiện 2 tuần sau khi chọn

**Điều kiện:** người dùng trả `ĐỒNG Ý` + mã tính năng; tạo `feat/feature-upgrade`; baseline và harness cô lập cho `file:./test-codex.db`, cổng 3082. Không commit/push trong phiên khảo sát này.

### E2E phải tách DB/cổng trước

`playwright.config.ts` hiện cố định `localhost:3005`; webServer gọi `setup-test-db.mjs` để xóa/recreate `prisma/test.db`; `e2e-global-setup` cũng yêu cầu `test.db`. Do đó **không chạy `npm run test:e2e` hiện tại trong workspace có agent khác**. Trước MVP cần một commit harness riêng: lấy DB/port qua env có allowlist `test-codex.db`, cấm `dev.db` và `test.db`, không xóa DB khác; xác minh hash `dev.db` trước/sau; giữ fixture và selector cũ. Nếu harness chưa đạt, dừng trước E2E.

| Bước/commit riêng | Công việc nhỏ và đạt khi | Điểm dừng/rollback |
|---|---|---|
| 0 `test: isolate feature e2e database and port` | Test runner dùng riêng DB/3082, từ chối DB không allowlist, fixture và selector cũ không đổi | Dừng để xem harness/hash trước feature; revert riêng nếu không cô lập |
| 1 `feat: admin dashboard metrics` | Helper tính ngày/PAID đúng; bỏ growth tĩnh nếu thiếu dữ liệu kỳ so; chart có text fallback/loading/error/mobile | Duyệt ca PAID/UNPAID/CANCELLED/REFUNDED; revert riêng |
| 2 `feat: export filtered admin orders csv` | Đúng tập lọc, cột tối thiểu, UTF-8, neutralize formula, download | Duyệt CSV mẫu đã giảm PII; revert riêng |
| 3 `feat: low stock admin alerts` | Ngưỡng rõ, active products, link đúng, chỉ đọc | Duyệt ngưỡng/microcopy; revert riêng |
| 4 `feat: reorder from account history` | Dựng cart từ selectedVariantId/customization, kiểm catalog/active/variant, báo món lỗi, không tự checkout | Duyệt order fixture → cart → checkout; revert riêng |
| 5 cleanup UI nếu cần | 375/768/1280, keyboard/focus, loading/empty/error, reduced motion; selector cũ giữ nguyên | Chỉ nhận thay đổi có test/quan sát browser chứng minh |

**Mỗi bước UI sau harness phải chạy:** `npm run lint`, `npx tsc --noEmit`, `npm test`, `npm run build`, `npm run test:e2e` trên DB/port đã cô lập, và tự kiểm Playwright browser `localhost:3082` với `test-codex.db`. Tiêu chí đạt: mọi lệnh exit 0; test nghiệp vụ/security không giảm baseline; 6 E2E cũ pass với selector cũ; test mới cho hành vi/quyền; không console/page error mới; hash `dev.db`/`test.db` không đổi. Chạy tuần tự; nếu đỏ, dừng sửa trước bước sau.

Commit mỗi tính năng riêng, hủy bằng revert đúng commit; `main` giữ nguyên. Chỉ tạo tag `v1.0` nếu chưa có và sau duyệt; không reset history. UI không cần feature flag nếu link/nút chỉ xuất hiện khi hoàn tất; tránh bật nửa chừng schema/API.

## 7. Chờ quyết định

Chưa đổi source, schema, tests, config, branch, commit hay push. Trả lời **`ĐỒNG Ý` kèm mã** (ví dụ `B1, B2, B3, A1`) để khóa phạm vi. Nếu chọn migration, email hoặc thanh toán thật, cần nói rõ muốn mở ngoại lệ phạm vi và điều kiện tài khoản/dịch vụ trước khi triển khai.
