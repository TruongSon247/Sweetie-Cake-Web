# Sweetie Cake - Haute Pâtisserie & Bakery E-Commerce Platform

> Website thương mại điện tử tiệm bánh kem tươi cao cấp phong cách Pháp và Hàn Quốc. Xây dựng bằng **Next.js (App Router)**, **React**, **TypeScript**, **Tailwind CSS**, tích hợp quy trình đặt bánh cá nhân hóa, thanh toán **VietQR** động và **Bảng Quản Trị (Admin Dashboard)** toàn diện.

---

## 1. Tổng Quan Kiến Trúc & Công Nghệ

- **Framework**: [Next.js 14 (App Router)](https://nextjs.org/) với kiến trúc Server & Client Components tối ưu.
- **Ngôn ngữ**: [TypeScript](https://www.typescriptlang.org/) chế độ Strict Mode, bảo đảm an toàn kiểu dữ liệu.
- **Styling & Design System**: [Tailwind CSS](https://tailwindcss.com/) với bảng màu Warm Luxury Bakery:
  - `Chocolate Brown` (`#3D2314`, `#2B1810`)
  - `Cream / Ivory` (`#FAF6F0`, `#FFFDF9`)
  - `Pastel Pink / Rose Gold` (`#D9777F`, `#F7E6E8`)
  - `Gold Honey` (`#C99A45`, `#F3E3B6`)
  - Phông chữ tiêu đề biên tập: `Playfair Display`
  - Phông chữ giao diện & số: `Plus Jakarta Sans`
- **Bộ Icon**: [Lucide React](https://lucide.dev/).
- **Quản lý trạng thái & Lưu trữ**:
  - `CartContext`: Giỏ hàng tương tác, đồng bộ hóa `localStorage`, tự động tính toán phí giao xe lạnh (Free ship từ 500.000 ₫) và chiết khấu voucher.
  - `AuthContext`: Quản lý phiên người dùng và chuyển đổi vai trò Khách hàng / Quản trị viên (Admin).
  - `ToastContext`: Hệ thống thông báo toast nổi mượt mà.
  - `StorageService`: Tầng truy cập dữ liệu đồng bộ đơn hàng, yêu cầu thiết kế bánh và danh mục sản phẩm.

---

## 2. Các Trang & Tính Năng Đã Triển Khai

### A. Trang Chủ (`/`)
- **Thanh thông báo (Announcement Bar)**: Khuyến mãi vận chuyển hỏa tốc điều hòa (`FREESHIP`), hotline và nút chuyển quyền xem (Khách hàng & Quản trị viên).
- **Header & Navbar**: Logo nhận diện thương hiệu, menu điều hướng, thanh tìm kiếm thông minh, biểu tượng giỏ hàng với huy hiệu số lượng động.
- **Hero Section**: Ảnh chụp nghệ thuật bánh kem tươi cao cấp, lời giới thiệu và các nút kêu gọi hành động (CTA).
- **Danh Mục Bánh (Category Grid)**: 6 phân loại bánh đặc trưng (Bánh Sinh Nhật, Bánh Cưới & Kỷ Niệm, Mousse & Entremet Tráng Gương, Bánh Healthy Ăn Kiêng, Bánh Bento Mini, Set Tiệc Cupcake).
- **Sản Phẩm Bán Chạy & Nổi Bật (Featured Products)**: Bộ lọc tab danh mục tức thì với thẻ sản phẩm cao cấp, xếp hạng sao và nút chọn mua nhanh.
- **Thiết Kế Bánh Riêng Độc Bản (Custom Cake CTA)**: Quy trình 4 bước cá nhân hóa bánh sinh nhật và sự kiện.
- **Câu Chuyện Thương Hiệu (Brand Story)**: Cam kết 100% bơ sữa Pháp Paysan Breton & Elle & Vire, socola Valrhona và dâu tươi VietGAP.
- **Đánh Giá Khách Hàng Thực Tế (Testimonials)**: Trải nghiệm thực tế từ các bữa tiệc sinh nhật và lễ cưới.
- **Giải Đáp Thắc Mắc (FAQ)**: Accordion tương tác giải đáp đặt trước, vận chuyển xe lạnh và chính sách đổi trả.
- **Footer**: Thông tin 2 chi nhánh tại TP.HCM & Hà Nội, đăng ký bản tin nhận voucher 10%, các cổng thanh toán hỗ trợ.

### B. Danh Mục Sản Phẩm (`/products`)
- Lưới sản phẩm tương thích đa màn hình (Mobile, Tablet, Desktop).
- Thanh tìm kiếm sản phẩm theo tên, hương vị, nguyên liệu.
- Bộ lọc đa chiều: Theo danh mục, khoảng giá, đặc điểm (Bán chạy, Mới ra mắt, Healthy).
- Sắp xếp linh hoạt: Nổi bật, Giá tăng/giảm, Đánh giá cao nhất.
- Ngăn lọc dạng drawer tiện lợi trên điện thoại di động.

### C. Chi Tiết Bánh (`/products/[slug]`)
- Thư viện ảnh sản phẩm chất lượng cao với thumbnails chọn ảnh.
- **Tính lại giá theo thời gian thực (Live Recalculation)** dựa trên kích thước:
  - Size 14cm (2-4 người)
  - Size 18cm (6-8 người)
  - Size 22cm (10-14 người)
- **Tùy chỉnh độ ngọt**: 30% (Ít ngọt), 50% (Tiêu chuẩn), 70% (Đậm đà).
- **Viết chữ lên bánh (Free Custom Lettering)**: Ô nhập tối đa 30 ký tự.
- **Tùy chọn nến sinh nhật tặng kèm**: Nến pastel, nến xoắn nghệ thuật, nến số tuổi.
- **Thiệp viết tay thủ công**: Nhập lời chúc gửi người thương.
- Bảng thông tin chi tiết: Thành phần nguyên liệu chọn lọc, thông tin cảnh báo dị ứng, hướng dẫn bảo quản tủ mát 2-6°C.
- Gợi ý sản phẩm cùng danh mục.

### D. Thiết Kế Bánh Theo Yêu Cầu (`/custom-cake`)
- Biểu mẫu thiết kế bánh độc bản tương tác:
  - Chọn dịp kỷ niệm (Sinh nhật, Tiệc cưới, Doanh nghiệp...)
  - Số tầng bánh (1 tầng, 2 tầng nghệ thuật, 3 tầng đại tiệc) và khẩu phần khách
  - Hương vị cốt bánh & nhân kem
  - Kiểu phủ & phong cách trang trí (Kem bơ Hàn Quốc, Fondant 3D, Dát vàng 24k...)
  - Lời chúc viết lên bánh
  - **Tải ảnh mẫu tham khảo (Image Upload Preview)**
  - Chọn ngày & khung giờ giao mong muốn
- **Bảng dự toán chi phí tự động theo thời gian thực**.
- Tạo mã yêu cầu và lưu vào hệ thống để thợ bánh duyệt báo giá trong Quản trị viên.

### E. Giỏ Hàng (`/cart` & Slide-in Drawer)
- Ngăn giỏ hàng trượt (Slide-in Drawer) hiển thị ngay khi bấm mua bánh.
- Thanh tiến độ Miễn phí vận chuyển (Freeship bar 500k).
- Bộ tăng giảm số lượng, xoá món bánh.
- **Áp dụng mã giảm giá hợp lệ**:
  - `BANHMOI10`: Giảm 10% tối đa 100.000 ₫ cho đơn từ 200.000 ₫
  - `SWEETIE50K`: Giảm trực tiếp 50.000 ₫ cho đơn từ 400.000 ₫
  - `FREESHIP`: Miễn phí vận chuyển từ 300.000 ₫
  - `VIPCAKE100K`: Giảm 100.000 ₫ cho đơn từ 1.000.000 ₫
- Bảng tổng kết chi phí rõ ràng và minh bạch.

### F. Thanh Toán (`/checkout`)
- Quy trình 4 bước tinh gọn:
  1. Thông tin người nhận bánh (Họ tên, SĐT, Email)
  2. Địa chỉ nhận hàng chi tiết tại TP.HCM hoặc Hà Nội
  3. Lựa chọn ngày giao và khung giờ (có tùy chọn Giao hỏa tốc 2 giờ)
  4. Phương thức thanh toán: **VietQR tự động**, **Tiền mặt khi nhận bánh (COD)**, hoặc **Thẻ / Ví điện tử**.
- Phòng chống gửi đơn trùng lặp và xác thực phía máy chủ.

### G. Xác Nhận & Theo Dõi Đơn Hàng (`/orders/[id]`)
- Hiệu ứng pháo giấy ăn mừng đặt hàng thành công (**Canvas Confetti**).
- **Tiến trình vòng đời đơn hàng trực quan**:
  `Chờ xác nhận` &rarr; `Đã xác nhận` &rarr; `Đang làm bánh` &rarr; `Bánh hoàn thành` &rarr; `Đang giao hàng` &rarr; `Đã giao hàng`.
- **Mã VietQR động**: Tạo mã chuyển khoản chuẩn ngân hàng MBBank chứa sẵn số tiền và nội dung đơn hàng để khách quét và thanh toán tức thì.
- Nút mô phỏng xác nhận thanh toán trực tuyến.
- Hỗ trợ in / xuất hóa đơn bán hàng.
- Nút hủy đơn hàng dành cho khách khi đơn đang ở trạng thái chờ xác nhận.

### H. Bảng Quản Trị Hệ Thống (`/admin`)
- **Tường lửa kiểm tra quyền truy cập (Authorization Gatekeeper)**.
- **Tổng quan KPI**: Doanh thu, số lượng đơn, bánh đang nướng tại bếp, yêu cầu báo giá.
- **Quản lý đơn hàng (`/admin/orders`)**:
  - Cập nhật trực tiếp trạng thái tiến độ làm bánh
  - Chuyển đổi trạng thái thanh toán (Chưa thanh toán / Đã thanh toán)
  - Lọc theo từng giai đoạn đơn hàng
- **Quản lý sản phẩm bánh (`/admin/products`)**:
  - Thêm mẫu bánh mới vào menu với hình ảnh và biến thể
  - Cảnh báo tồn kho sắp hết bánh
  - Xóa sản phẩm
- **Quản lý yêu cầu bánh theo mẫu (`/admin/custom-cakes`)**:
  - Xem ảnh mẫu khách gửi
  - Điền giá báo chính thức và ghi chú nội bộ cho nghệ nhân làm bánh
- **Quản lý mã ưu đãi (`/admin/coupons`)**:
  - Tạo mới các chương trình khuyến mãi theo % hoặc số tiền cố định

---

## 3. Hướng Dẫn Cài Đặt & Khởi Chạy

### Yêu Cầu Môi Trường
- **Node.js**: Phiên bản 18+ hoặc 20+ LTS
- **npm** hoặc **yarn** / **pnpm**

### Cài Đặt Gói Phụ Thuộc
```bash
npm install
```

### Chạy Môi Trường Phát Triển (Development)
```bash
npm run dev
```
Truy cập ứng dụng tại: `http://localhost:3000`

### Biên Dịch Sản Phẩm (Production Build)
```bash
npm run build
npm run start
```

### Chạy Kiểm Thử Tự Động (Unit & Integration Tests)
```bash
npm run test
# hoặc
npx tsx --test tests/business-logic.test.mjs
```

---

## 4. Bảo Mật & Tối Ưu Hóa (Security & Performance)

1. **Bảo toàn dữ liệu giá (Data Integrity)**: Toàn bộ đơn giá và chiết khấu được tính toán dựa trên dữ liệu sản phẩm chuẩn từ server và bảng mã coupon, ngăn chặn người dùng chỉnh sửa giá từ trình duyệt.
2. **Quyền truy cập Quản trị viên**: Bảo vệ đường dẫn `/admin/*` qua lớp kiểm tra quyền hạn thực tế.
3. **Phân định trạng thái rõ ràng**: Trạng thái thanh toán (`PaymentStatus`) được tách biệt hoàn toàn khỏi trạng thái hoàn thành đơn (`OrderStatus`).
4. **Tối ưu hình ảnh**: Sử dụng Next.js Image với `sizes` responsive, hỗ trợ định dạng hiện đại.
5. **SEO & Khả năng tiếp cận (Accessibility)**:
   - Thẻ `meta title`, `description`, `keywords`, OpenGraph vi_VN.
   - Cấu trúc ngữ nghĩa HTML5, nhãn form rõ ràng và hỗ trợ điều hướng bàn phím.
