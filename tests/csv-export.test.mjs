import test from "node:test";
import assert from "node:assert/strict";
import {
  sanitizeCsvCell,
  generateOrdersCsv,
} from "../src/lib/csv-export.ts";

test("CSV Export - sanitizeCsvCell escapes formula injection characters", () => {
  // Test formula injection triggers: =, +, -, @
  assert.strictEqual(sanitizeCsvCell("=1+1"), "'=1+1");
  assert.strictEqual(sanitizeCsvCell("+cmd|' /C calc'!A0"), "'+cmd|' /C calc'!A0");
  assert.strictEqual(sanitizeCsvCell("-5*5"), "'-5*5");
  assert.strictEqual(sanitizeCsvCell("@SUM(A1:B10)"), "'@SUM(A1:B10)");

  // Standard safe strings should remain unquoted if no special characters
  assert.strictEqual(sanitizeCsvCell("SW-849201"), "SW-849201");
  assert.strictEqual(sanitizeCsvCell("Nguyễn Văn A"), "Nguyễn Văn A");
  assert.strictEqual(sanitizeCsvCell(350000), "350000");
  assert.strictEqual(sanitizeCsvCell(0), "0");
  assert.strictEqual(sanitizeCsvCell(null), "");
  assert.strictEqual(sanitizeCsvCell(undefined), "");
});

test("CSV Export - sanitizeCsvCell complies with RFC 4180 quote wrapping and escaping", () => {
  // Strings with comma
  assert.strictEqual(sanitizeCsvCell("Hà Nội, Việt Nam"), '"Hà Nội, Việt Nam"');

  // Strings with double quotes
  assert.strictEqual(sanitizeCsvCell('Khách "VIP" Thân Thiết'), '"Khách ""VIP"" Thân Thiết"');

  // Strings with newlines
  assert.strictEqual(sanitizeCsvCell("Dòng 1\nDòng 2"), '"Dòng 1\nDòng 2"');

  // Formula injection AND comma/quotes
  assert.strictEqual(sanitizeCsvCell('=cmd,"calc"'), '"\'=cmd,""calc"""');
});

test("CSV Export - generateOrdersCsv begins with UTF-8 BOM and preserves Vietnamese diacritics", () => {
  const mockOrders = [
    {
      id: "SW-001",
      createdAt: "2026-10-25T10:00:00.000Z",
      customer: {
        fullName: "Trần Thị Ánh Tuyết",
        phone: "0901234567",
        email: "tuyet@example.com",
      },
      delivery: {
        address: "789 Lê Lợi",
        ward: "Bến Thành",
        district: "Quận 1",
        city: "Hồ Chí Minh",
        notes: "Giao tận tay",
      },
      items: [
        { productName: "Bánh Kem Dâu Tây Thượng Hạng", quantity: 2 },
      ],
      totalAmount: 700000,
      paymentMethod: "vietqr",
      paymentStatus: "paid",
      status: "delivered",
    },
  ];

  const csv = generateOrdersCsv(mockOrders);

  // 1. Starts with UTF-8 BOM
  assert.ok(csv.startsWith("\uFEFF"), "CSV must start with UTF-8 BOM (\\uFEFF)");

  // 2. Contains Vietnamese characters accurately
  assert.ok(csv.includes("Trần Thị Ánh Tuyết"));
  assert.ok(csv.includes("Chuyển khoản VietQR"));
  assert.ok(csv.includes("Đã thanh toán"));
  assert.ok(csv.includes("Đã giao thành công"));

  // 3. Header contains correct columns
  assert.ok(csv.includes("Mã Đơn Hàng,Ngày Đặt,Khách Hàng,Số Món,Tổng Tiền (VND),Phương Thức Thanh Toán,Trạng Thái Thanh Toán,Trạng Thái Đơn Hàng"));
});

test("CSV Export - strictly omits sensitive PII (phone, email, full address, notes)", () => {
  const sensitivePhone = "0987654321";
  const sensitiveEmail = "private_customer_42@secretmail.vn";
  const sensitiveAddress = "Căn hộ Penthouse 402, Tòa nhà Bitexco";
  const sensitiveNote = "Mật mã mở cửa nhà riêng là 1234";

  const mockOrders = [
    {
      id: "SW-SECURE-99",
      createdAt: "2026-10-25T12:00:00.000Z",
      customer: {
        fullName: "Lê Hoàng Nam",
        phone: sensitivePhone,
        email: sensitiveEmail,
      },
      delivery: {
        address: sensitiveAddress,
        ward: "Phường 1",
        district: "Quận 4",
        city: "TP.HCM",
        notes: sensitiveNote,
      },
      items: [{ productName: "Bánh Tiramisu", quantity: 1 }],
      totalAmount: 320000,
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      status: "pending",
    },
  ];

  const csv = generateOrdersCsv(mockOrders);

  // None of the sensitive PII must be present in the CSV
  assert.ok(!csv.includes(sensitivePhone), "CSV must not contain phone number");
  assert.ok(!csv.includes(sensitiveEmail), "CSV must not contain email");
  assert.ok(!csv.includes(sensitiveAddress), "CSV must not contain delivery address");
  assert.ok(!csv.includes(sensitiveNote), "CSV must not contain customer notes");

  // But non-sensitive metadata is present
  assert.ok(csv.includes("SW-SECURE-99"));
  assert.ok(csv.includes("Lê Hoàng Nam"));
  assert.ok(csv.includes("320000"));
});

test("CSV Export - exports exactly the filtered set of orders provided", () => {
  const orders = [
    {
      id: "ORD-01",
      createdAt: "2026-10-25T01:00:00.000Z",
      customer: { fullName: "A" },
      items: [{ quantity: 1 }],
      totalAmount: 100000,
      paymentMethod: "cod",
      paymentStatus: "paid",
      status: "delivered",
    },
    {
      id: "ORD-02",
      createdAt: "2026-10-25T02:00:00.000Z",
      customer: { fullName: "B" },
      items: [{ quantity: 3 }],
      totalAmount: 300000,
      paymentMethod: "vietqr",
      paymentStatus: "paid",
      status: "delivered",
    },
  ];

  const csv = generateOrdersCsv(orders);
  const lines = csv.replace("\uFEFF", "").trim().split("\r\n");

  // 1 header row + 2 data rows = 3 lines
  assert.strictEqual(lines.length, 3);
  assert.ok(lines[1].includes("ORD-01"));
  assert.ok(lines[2].includes("ORD-02"));
});
