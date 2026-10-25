import test from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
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

test("CSV Export - sanitizeCsvCell neutralizes formula injection with leading whitespace, control characters and Unicode spaces", () => {
  // Tab before '='
  assert.strictEqual(sanitizeCsvCell("\t=1+1"), "'\t=1+1");

  // Spaces before '+'
  assert.strictEqual(sanitizeCsvCell("   +cmd|' /C calc'!A0"), "'   +cmd|' /C calc'!A0");

  // CR LF before '-'
  assert.strictEqual(sanitizeCsvCell("\r\n-5*5"), "\"'\r\n-5*5\"");

  // Lone LF before formula characters (=, +, -, @)
  assert.strictEqual(sanitizeCsvCell("\n=1+1"), "\"'\n=1+1\"");
  assert.strictEqual(sanitizeCsvCell("\n+cmd|' /C calc'!A0"), "\"'\n+cmd|' /C calc'!A0\"");
  assert.strictEqual(sanitizeCsvCell("\n-5*5"), "\"'\n-5*5\"");
  assert.strictEqual(sanitizeCsvCell("\n@SUM(A1:B10)"), "\"'\n@SUM(A1:B10)\"");

  // Zero-width characters (U+200B ZERO WIDTH SPACE, U+FEFF ZERO WIDTH NO-BREAK SPACE / BOM)
  assert.strictEqual(sanitizeCsvCell("\u200B=1+1"), "'\u200B=1+1");
  assert.strictEqual(sanitizeCsvCell("\uFEFF=1+1"), "'\uFEFF=1+1");
  assert.strictEqual(sanitizeCsvCell("\u200B-5*5"), "'\u200B-5*5");
  assert.strictEqual(sanitizeCsvCell("\uFEFF@SUM(A1:B10)"), "'\uFEFF@SUM(A1:B10)");
  assert.strictEqual(sanitizeCsvCell("\u200B\uFEFF+calc"), "'\u200B\uFEFF+calc");

  // Non-breaking space (NBSP) before '@'
  assert.strictEqual(sanitizeCsvCell("\u00A0@SUM(A1:B10)"), "'\u00A0@SUM(A1:B10)");

  // Combination of space, tab, CR, LF before '='
  assert.strictEqual(sanitizeCsvCell(" \t\r\n =2+2"), "\"' \\t\\r\\n =2+2\"".replace("\\t", "\t").replace("\\r\\n", "\r\n"));

  // Combination with quotes and dangerous prefix
  assert.strictEqual(sanitizeCsvCell("  =cmd,\"calc\""), "\"'  =cmd,\"\"calc\"\"\"");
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

test("CSV Export - writes sample CSV to temp file and reads back to verify BOM, CRLF, escaping, and no PII", () => {
  const secretPhone = "0934567890";
  const secretEmail = "secret_customer@sweetie.vn";
  const secretAddress = "123 Đường Số 1, Phường Tân Phú";
  const secretNotes = "Giao lúc 2 giờ, để trước cửa nhà";

  const ordersToExport = [
    {
      id: "TEST-EXPORT-01",
      createdAt: "2026-10-25T08:30:00.000Z",
      customer: {
        fullName: 'Nguyễn "Hoa" Mai',
        phone: secretPhone,
        email: secretEmail,
      },
      delivery: {
        address: secretAddress,
        ward: "Phường 5",
        district: "Quận 3",
        city: "Hồ Chí Minh",
        notes: secretNotes,
      },
      items: [
        { productName: 'Bánh Mousse Dâu, "Size L"', quantity: 2 },
      ],
      totalAmount: 520000,
      paymentMethod: "vietqr",
      paymentStatus: "paid",
      status: "delivered",
    },
    {
      id: "TEST-EXPORT-02",
      createdAt: "2026-10-25T09:15:00.000Z",
      customer: {
        fullName: "Trần Văn Bình",
      },
      items: [
        { productName: "Bánh Tiramisu Ý", quantity: 1 },
      ],
      totalAmount: 280000,
      paymentMethod: "cod",
      paymentStatus: "unpaid",
      status: "pending",
    },
  ];

  const csvContent = generateOrdersCsv(ordersToExport);

  // Write to a temporary file
  const tempFilePath = path.join(os.tmpdir(), `sweetie-test-export-${Date.now()}.csv`);
  fs.writeFileSync(tempFilePath, csvContent, "utf8");

  try {
    // Read raw buffer to check UTF-8 BOM bytes (0xEF, 0xBB, 0xBF)
    const rawBuffer = fs.readFileSync(tempFilePath);
    assert.strictEqual(rawBuffer[0], 0xEF, "First byte must be 0xEF");
    assert.strictEqual(rawBuffer[1], 0xBB, "Second byte must be 0xBB");
    assert.strictEqual(rawBuffer[2], 0xBF, "Third byte must be 0xBF");

    // Read file text
    const fileText = fs.readFileSync(tempFilePath, "utf8");

    // 1. Check BOM character at index 0
    assert.strictEqual(fileText.charCodeAt(0), 0xFEFF, "Must have BOM character");

    // 2. Check line endings are strict CRLF (\r\n)
    const textWithoutBOM = fileText.slice(1);
    const crlfLines = textWithoutBOM.split("\r\n");
    assert.strictEqual(crlfLines.length, 3, "Must have exactly 3 lines: header + 2 orders");
    // Ensure no lone LF exists (strict CRLF validation via lookbehind regex)
    assert.strictEqual(/(?<!\r)\n/.test(textWithoutBOM), false, "Must strictly use CRLF for line breaks without any lone LF");

    // 3. Check escaping: quotes in name 'Nguyễn "Hoa" Mai' -> 'Nguyễn ""Hoa"" Mai'
    assert.ok(fileText.includes('"Nguyễn ""Hoa"" Mai"'), "Double quotes inside fields must be escaped with double quotes");

    // 4. Check exact orders present
    assert.ok(fileText.includes("TEST-EXPORT-01"));
    assert.ok(fileText.includes("TEST-EXPORT-02"));

    // 5. Strictly confirm NO PII columns or values exist
    assert.ok(!fileText.includes(secretPhone), "Must NOT contain customer phone");
    assert.ok(!fileText.includes(secretEmail), "Must NOT contain customer email");
    assert.ok(!fileText.includes(secretAddress), "Must NOT contain street address");
    assert.ok(!fileText.includes(secretNotes), "Must NOT contain customer notes");
    assert.ok(!fileText.includes("Số Điện Thoại"), "Header must not have phone column");
    assert.ok(!fileText.includes("Email"), "Header must not have email column");
    assert.ok(!fileText.includes("Địa Chỉ"), "Header must not have address column");
    assert.ok(!fileText.includes("Ghi Chú"), "Header must not have notes column");
  } finally {
    // Clean up temporary file
    if (fs.existsSync(tempFilePath)) {
      fs.unlinkSync(tempFilePath);
    }
  }
});
