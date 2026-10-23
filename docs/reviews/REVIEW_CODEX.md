# Review Codex — `fix/audit-round-1`

Ngày review: 2026-10-22  
Phạm vi: so sánh `fix/audit-round-1` với `main` (`git diff main...fix/audit-round-1`); chỉ đọc mã và chạy lệnh kiểm tra. Không sửa mã nguồn, không đọc nội dung `.env*`, không commit/push.

## Tóm tắt

Nhánh đã xử lý phần lớn lỗi được liệt kê trong hai báo cáo audit, gồm kiểm tra quyền admin thay cho header giả, giữ OrderItem khi xóa sản phẩm, bỏ một số fallback LocalStorage giả thành công, kiểm tra quyền hủy đơn theo số điện thoại và cập nhật tồn kho có điều kiện trong transaction. Tuy vậy vẫn còn lỗi nghiêm trọng: các HMAC/NextAuth secret có giá trị fallback cố định; bộ test có thể sao chép DB phát triển chứa PII vào `test.db`; và trang admin vẫn báo tạo sản phẩm thành công sau khi API thất bại nhờ lưu LocalStorage. Một số phần soft-delete, quyền trên từng API, E2E và hướng dẫn README chưa được chứng minh đầy đủ.

## Phạm vi và lệnh đã kiểm tra

- Đã đọc `AGENTS.md`, `docs/audit/PLAN_ANTIGRAVITY.md`, `docs/audit/AUDIT_FINDINGS_ANTIGRAVITY.md`, `docs/audit/AUDIT_FINDINGS_CODEX.md`, package/config liên quan và các file nguồn/test được dẫn dưới đây.
- Nhánh hiện tại: `fix/audit-round-1`, HEAD `db4c74b`; nhánh gốc `main`, merge-base `da26a3f`; diff gồm 39 file, khoảng 1842 dòng thêm và 411 dòng xóa.
- `git diff --check main...HEAD` phát hiện whitespace: `docs/PROGRESS.md:5` (trailing whitespace) và `tests/api-security.test.mjs:781` (dòng trống thừa cuối file).
- Đã chạy `npm test` với `DATABASE_URL=file:./test.db` để cô lập khỏi DB phát triển; `npm run lint`; `npm run build`; `npm run test:e2e`. Các kết quả thật ở cuối tài liệu.
- Không chạy kiểm tra trình duyệt thủ công, responsive 375/768/1280, accessibility, hiệu năng hay SEO chuyên sâu: chưa xác minh.

## Đối chiếu các phát hiện audit

| Nguồn/ID | Kết quả review | Bằng chứng và ghi chú |
|---|---|---|
| Antigravity `BUG-SEC-01` / Codex `BUG-SEC-01` — header giả cấp admin | Đã sửa phần mã, độ phủ kiểm tra còn thiếu | Không còn `x-dev-admin` trong `src/app/api`; các route admin hiện dùng kiểm tra session/role. `tests/api-security.test.mjs:19-123` chủ yếu thử anonymous/header giả, chưa chứng minh CUSTOMER bị từ chối trên mọi route. Chưa thấy test trực tiếp cho `/api/admin/simulate-webhook`, `/api/ai/admin-assistant`, và POST coupon. |
| Antigravity `BUG-SEC-02` / Codex `BUG-SEC-02` — chat lộ dữ liệu đơn | Sửa một phần; còn lỗi secret nghiêm trọng | Token sở hữu và masking nằm tại `src/app/api/chat/session/route.ts:34-64`. Nhưng `src/lib/chat-auth.ts:3-6` dùng fallback secret hardcode nếu thiếu env; token truyền qua query string tại `src/components/ChatbotWidget.tsx:92-96,170-175` có thể lọt vào log/URL history. |
| Antigravity `BUG-PAY-01` / Codex `BUG-PAY-01` — giả thanh toán từ client | Phần client đã sửa; simulator cần siết cấu hình/test | `src/app/orders/[id]/page.tsx:303-341` chỉ hiển thị thao tác giả lập cho admin và báo lỗi thay vì tự chuyển local order sang paid. Webhook kiểm tra chữ ký tại `src/app/api/webhooks/payment/route.ts:30-54`; tuy nhiên simulator không có test route trực tiếp và secret có fallback cố định (xem SEC-NEW-01). |
| Antigravity `BUG-DATA-01` — xóa sản phẩm làm mất OrderItem | Đã sửa, soft-delete chưa hoàn chỉnh | `src/app/api/products/[id]/route.ts:53-73` giữ sản phẩm có OrderItem và đặt tồn kho 0/badge ngừng bán. Nhưng không ẩn nó khỏi truy vấn danh mục/trang chủ (DATA-NEW-02). |
| Codex `BUG-DATA-01` — custom cake báo thành công giả | Đã sửa theo code hiện tại | Nhánh cập nhật luồng custom cake; test API tương ứng nằm trong `tests/api-security.test.mjs` (xem phần test). Không thấy fallback local success ở luồng đã rà soát. |
| Antigravity `BUG-DATA-02` / Codex `BUG-DATA-02` — voucher database | Đã sửa theo code/test | Voucher kiểm tra DB, ngày hết hạn và trạng thái; có đường fallback dữ liệu tĩnh khi không có trong DB theo thiết kế hiện tại. `tests/api-security.test.mjs` có trường hợp voucher DB hợp lệ/hết hạn/ngừng hoạt động/fallback. |
| Codex `BUG-DATA-03` — fallback đơn hàng LocalStorage | Đã sửa theo code/test | `StorageService` không còn seed `INITIAL_ORDERS`; trang đơn trả 404 khi không tìm thấy đơn. Có kiểm tra trong test security (SEC-11). |
| Antigravity `BUG-DATA-04` — admin tạo sản phẩm giả | Chưa sửa | `src/app/admin/products/page.tsx:257-294`: khi POST API thất bại, vẫn tạo `newCake`, gọi `StorageService.saveProduct(newCake)` tại 291-294, đóng modal và báo thành công. Thao tác này không tạo sản phẩm trong DB; dữ liệu khách/admin không nhất quán. |
| Antigravity `BUG-STOCK-01` / Codex `BUG-STOCK-01` — race tồn kho | Đã sửa và có test cạnh tranh | `src/app/api/orders/route.ts:212-230,290-299` dùng cập nhật có điều kiện trong transaction; test `tests/api-security.test.mjs:648-779` chạy hai yêu cầu đồng thời và kỳ vọng một thành công, một thất bại, tồn kho bằng 0. |
| Antigravity `UPG-AUTH-01` — dò đơn bằng số điện thoại không khớp chính xác | Đã sửa theo code | So khớp đầy đủ số điện thoại tại `src/app/api/orders/[id]/route.ts:87-97` và `src/app/api/orders/[id]/status/route.ts:91-99`; limiter vẫn lưu trong bộ nhớ tiến trình, chưa chứng minh hiệu quả khi chạy nhiều instance. |
| Antigravity `UPG-SIM-01` — ghi rõ mô phỏng | Đã làm một phần | Có nhãn/disclaimer ở giao diện admin; email ghi log mô phỏng. Cấu hình secret vẫn yếu và luồng simulator chưa có API test trực tiếp. |
| Antigravity `UPG-TEST-01` — Playwright | Đã thêm nhưng độ sâu chưa đạt mô tả | Sáu E2E chạy qua, nhưng nhiều test chỉ xác nhận heading; đồng bộ kiểm tra sau reload thay vì chứng minh polling (TEST-NEW-03). |
| Antigravity `UPG-UI-01` — aria/focus | Có thay đổi nhỏ, chưa xác minh toàn diện | Một số thay đổi UI/accessibility được đưa vào nhánh; chưa có kiểm tra bàn phím, screen reader hoặc viewport 375/768/1280. |

## Phát hiện mới hoặc còn tồn tại

### Nghiêm trọng

| ID | Khu vực | Phát hiện và bằng chứng | Cách tái hiện |
|---|---|---|---|
| SEC-NEW-01 | Secret / chat / thanh toán | **Lỗi thật trong code.** `src/lib/chat-auth.ts:3-6`, `src/lib/auth.ts:11-13`, `src/lib/payment/signature.ts:1-4` đều có giá trị secret fallback cố định (giá trị không được chép vào báo cáo). Webhook công khai xác minh qua helper tại `src/app/api/webhooks/payment/route.ts:30-54`; simulator ký request tại `src/app/api/admin/simulate-webhook/route.ts:66-81`. Nếu triển khai thiếu biến môi trường tương ứng, secret đã biết từ mã cho phép giả token chat/chữ ký webhook; NextAuth cũng rơi về secret yếu đã biết. **Chưa xác minh** env của môi trường triển khai vì không đọc `.env*`. README hướng dẫn `PAYMENT_WEBHOOK_SECRET` (`README.md:231-236`), trong khi code đọc `WEBHOOK_SECRET`. | Chạy ứng dụng trong môi trường không khai báo secret (chỉ ở môi trường thử nghiệm cô lập), tạo chữ ký/token bằng fallback đã biết rồi gọi webhook/chat; không thử trên production. |
| TEST-NEW-01 | Cách ly dữ liệu test | **Rủi ro thật trong mã test.** `tests/helpers/test-db.mjs:6-21` khi thiếu `test.db` sẽ sao chép `dev.backup.db`, nếu không có thì `dev.db`, sang `test.db`. Có thể đưa dữ liệu phát triển/PII vào test và chạy test trên bản sao đó. `npm test` không đặt DATABASE_URL chung cho mọi tiến trình; helper chỉ áp dụng trong tiến trình test dùng helper, các test legacy dùng singleton Prisma khác có nguy cơ trỏ DB theo cấu hình môi trường. Lượt chạy review đã đặt `DATABASE_URL=file:./test.db`; không xác minh tình trạng dữ liệu bên trong DB. | Trong bản sao repo không có `test.db`, chạy test helper; kiểm tra nó tạo DB từ backup/dev. Không chạy thử trên dữ liệu thật. |

### Nên sửa

| ID | Khu vực | Phát hiện và bằng chứng | Cách tái hiện |
|---|---|---|---|
| DATA-NEW-01 | Admin sản phẩm / LocalStorage | **Lỗi thật, audit `BUG-DATA-04` chưa được xử lý.** `src/app/admin/products/page.tsx:257-294`: API lỗi vẫn lưu sản phẩm vào LocalStorage và báo thành công. | Làm POST tạo sản phẩm thất bại (ví dụ backend trả 500), quan sát thông báo thành công; tải lại/đăng nhập ở trình duyệt khác sẽ không thấy sản phẩm trong DB. |
| DATA-NEW-02 | Soft delete / storefront | **Lỗi thật về tính nhất quán hiển thị.** `src/app/api/products/[id]/route.ts:53-73` chỉ đặt stock 0 và badge khi có OrderItem; không đánh dấu ẩn. `src/app/api/products/route.ts:41-59` trả toàn bộ sản phẩm; `src/app/page.tsx:21-25` lấy 8 sản phẩm mới nhất. Sản phẩm ngừng bán có thể vẫn hiện công khai; API đơn hàng từ chối vì tồn kho. | Xóa mềm một sản phẩm đã có đơn, mở lại API danh sách/trang chủ và kiểm tra sản phẩm còn xuất hiện hay không. |
| DATA-NEW-03 | Custom cake / quyền dữ liệu | **Lỗi thật.** Route public `src/app/api/custom-cakes/route.ts:7-23` cho phép schema nhận `adminNotes`, rồi ghi giá trị client gửi vào DB tại 56-82. Người dùng có thể chèn nội dung giả mạo ghi chú nội bộ cho admin. | POST custom cake công khai với `adminNotes` do client tự đặt; kiểm tra bản ghi/hiển thị admin. |
| AUTH-NEW-01 | Phân quyền API | **Độ phủ chưa đủ để khẳng định toàn bộ route an toàn.** Đã xác nhận một số route admin dùng guard, nhưng test không rà CUSTOMER session qua từng route. Thiếu test rõ cho simulator webhook, AI admin assistant và POST coupon. Đây là khoảng trống kiểm chứng; chưa kết luận các route đó đều có lỗ hổng. | Lập danh sách mọi `src/app/api/**/route.ts`, gọi từng method với anonymous, CUSTOMER, ADMIN; xác nhận status và không có side effect khi bị từ chối. |
| TEST-NEW-02 | Test API bảo mật | **Test gây hiểu nhầm/pass giả một phần.** `tests/api-security.test.mjs:205-278`, test mang tên xác minh lỗi dữ liệu trực tiếp gọi `testPrisma.orderItem.deleteMany` rồi kiểm tra count bằng 0. Nó chứng minh câu lệnh xóa hoạt động, không gọi route ứng dụng hay bảo vệ dữ liệu; có thể làm tổng số test xanh trông tốt hơn. Route bảo toàn OrderItem có test riêng ở 280-369. | Đọc test; đối chiếu test trực tiếp gọi route với test chỉ gọi Prisma helper. |
| TEST-NEW-03 | Playwright / tuyên bố README | **Đề xuất nâng chất lượng kiểm thử.** `tests/e2e/admin-flow.spec.ts:30-47` test ghi là lọc trạng thái nhưng chỉ login/kiểm tra heading; `tests/e2e/customer-flow.spec.ts:23-85` chỉ luồng bánh mặc định, không kiểm tra size/độ ngọt/chữ/nến/thiệp/coupon/lỗi; `tests/e2e/data-sync.spec.ts:72-81` đợi rồi reload customer, nên không chứng minh polling tự cập nhật. E2E chưa kiểm tra console/pageerror hoặc nhiều viewport. | Chạy E2E hiện tại rồi đối chiếu thao tác thật với tên/khẳng định trong README. |
| TEST-NEW-04 | Playwright / fixture | **Rủi ro độ tin cậy test.** `playwright.config.ts:23-34` dùng `next start` và `reuseExistingServer: !process.env.CI`, nên máy dev có thể tái sử dụng server cũ; cấu hình không seed fixture riêng và test orders không được dọn cuối lượt. Kết quả phụ thuộc trạng thái DB/server. | Chạy lặp với DB sạch, server đang chạy phiên bản khác và server mới; so sánh kết quả. |
| DOC-NEW-01 | README / triển khai | **Tài liệu không khớp code.** README `231-236` nêu `PAYMENT_WEBHOOK_SECRET`, code đọc `WEBHOOK_SECRET`; README `227-230` có lệnh `git push origin main` dù review không thực hiện push. README đề cập Postgres/Supabase/PlanetScale nhưng `prisma/schema.prisma:2` vẫn khai báo SQLite; không thấy hướng dẫn migration tương ứng. | So sánh tên biến và provider trong source với mục deploy README. |

### Cải thiện

| ID | Khu vực | Phát hiện và bằng chứng | Cách tái hiện |
|---|---|---|---|
| REPO-NEW-01 | File có thể commit | `git ls-files` với mẫu `.env*`, `test.db`, `dev.db` chỉ trả `.env.example`, đã được track từ nhánh gốc; không thấy DB được track. `.gitignore` bỏ qua `.env*.local`, `.env`, `.env.production` và `*.db`, nhưng `.env.example` không bị bỏ qua. Theo yêu cầu không đọc nội dung `.env*`; không đánh giá được liệu ví dụ có chứa secret. `test.db`, `dev.db`, `dev.backup.db` hiện bị ignore. | `git ls-files` theo các mẫu tên; kiểm tra `git status --short --ignored` mà không mở nội dung file. |
| REPO-NEW-02 | Whitespace | `git diff --check main...HEAD` báo trailing whitespace ở `docs/PROGRESS.md:5` và dòng trống cuối `tests/api-security.test.mjs:781`. | Chạy lại `git diff --check main...HEAD`. |
| QA-NEW-01 | Responsive/a11y/performance/SEO | Chưa xác minh: không thực hiện browser audit thủ công, Lighthouse, keyboard/screen-reader hay viewport 375/768/1280. Không coi đây là lỗi đã tái hiện. | Kiểm tra từng viewport, bàn phím, nhãn biểu mẫu, ảnh/metadata và hiệu năng sau khi có môi trường test ổn định. |

## README và độ phủ E2E

README `199-208` mô tả customer journey, lọc admin và đồng bộ realtime, đồng thời ghi 6/6 E2E. Số lượng 6 test được xác nhận thật trong lần chạy này; mô tả chức năng kiểm thử rộng hơn những assertion đang có. E2E đồng bộ hiện reload trình duyệt nên chưa chứng minh polling/realtime. README còn đề xuất chạy E2E trước lint/build; cấu hình dùng `next start`, và lần chạy thành công ở đây được thực hiện sau build. Chưa thử trình tự trên checkout sạch không có `.next`.

## Kiểm tra file nhạy cảm và trạng thái repo

Không đọc nội dung `.env*`. Theo `git ls-files`, `.env.example` đã tồn tại trong `main`; không có `test.db`/`dev.db` được track. `test.db` đã hiện diện/ignored trước khi chạy lệnh kiểm tra; không xóa hoặc thay đổi DB. Build tạo `.next` và E2E tạo `test-results`, cả hai ignored. Các file audit/plan Antigravity và Codex đã có trạng thái untracked trước khi review bắt đầu. Chỉ tạo `docs/REVIEW_CODEX.md` trong lượt review này; không sửa mã nguồn, không commit, không push.

## Output lệnh thực tế

Các lệnh test/build cần quyền tiến trình ngoài sandbox sau khi sandbox trả `spawn EPERM`; lần chạy lại được chấp thuận và hoàn tất. `npm test` và E2E dùng `DATABASE_URL=file:./test.db`.

### `npm test`

Kết thúc thành công:

```text
ℹ tests 75
ℹ suites 0
ℹ pass 75
ℹ fail 0
ℹ cancelled 0
ℹ skipped 0
ℹ todo 0
ℹ duration_ms 1338.9575
```

### `npm run lint`

```text
> next lint
✔ No ESLint warnings or errors
```

### `npm run build`

Kết thúc thành công:

```text
✓ Compiled successfully
Linting and checking validity of types ...
✓ Generating static pages (35/35)
```

Build liệt kê 35 route/page. Next thông báo tên `.env.local` và `.env` được nạp; nội dung không được mở hoặc in.

### `npm run test:e2e`

```text
Running 6 tests using 1 worker
ok 1 ... Admin dashboard
ok 2 ... Admin orders heading
ok 3 ... Admin products page
ok 4 ... catalog
ok 5 ... customer checkout
ok 6 ... data sync
6 passed (26.6s)
```

Có cảnh báo môi trường `NO_COLOR`/`FORCE_COLOR`; không làm test thất bại. Output hiển thị tóm tắt trên; nội dung cụ thể từng test nằm trong file spec và được nhận xét ở bảng trên.

## Kết luận review

Nhánh chưa nên được xem là đã đóng toàn bộ audit cho tới khi xử lý secret fallback và cô lập DB test an toàn, sửa nhánh LocalStorage thành công giả ở admin sản phẩm, hoàn chỉnh quy tắc ẩn sản phẩm soft-delete, và thêm kiểm tra phân quyền/luồng simulator trực tiếp. Các lỗi còn lại về E2E và README cần điều chỉnh để mô tả đúng phạm vi test/chạy triển khai. Đây là review chỉ đọc; chưa thay đổi bất kỳ mã nguồn nào.
