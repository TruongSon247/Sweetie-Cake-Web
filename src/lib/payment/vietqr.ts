export interface VietQRConfig {
  bankBin: string; // 970422 for MBBank
  bankName: string;
  accountNumber: string;
  accountName: string;
}

export const BAKERY_BANK_CONFIG: VietQRConfig = {
  bankBin: "970422",
  bankName: "MBBank (Ngân hàng Quân Đội)",
  accountNumber: "0909888999",
  accountName: "SWEETIE CAKE BOUTIQUE",
};

/**
 * Generate standard Quick Link VietQR image URL
 */
export function getVietQrImageUrl(orderId: string, amount: number): string {
  const cleanId = encodeURIComponent(orderId.trim().toUpperCase());
  const cleanAmount = Math.max(0, Math.round(amount));
  return `https://img.vietqr.io/image/${BAKERY_BANK_CONFIG.bankBin}-${BAKERY_BANK_CONFIG.accountNumber}-compact2.png?amount=${cleanAmount}&addInfo=${cleanId}&accountName=${encodeURIComponent(
    BAKERY_BANK_CONFIG.accountName
  )}`;
}

/**
 * CRC-16/CCITT-FALSE calculation for standard EMVCo QR payload
 */
function calculateCRC16(data: string): string {
  let crc = 0xffff;
  for (let i = 0; i < data.length; i++) {
    crc ^= data.charCodeAt(i) << 8;
    for (let j = 0; j < 8; j++) {
      if ((crc & 0x8000) !== 0) {
        crc = ((crc << 1) ^ 0x1021) & 0xffff;
      } else {
        crc = (crc << 1) & 0xffff;
      }
    }
  }
  return crc.toString(16).toUpperCase().padStart(4, "0");
}

function formatTLV(tag: string, value: string): string {
  const len = value.length.toString().padStart(2, "0");
  return `${tag}${len}${value}`;
}

/**
 * Generate official NAPAS 247 EMVCo QR String payload
 */
export function generateVietQrEMVCo(orderId: string, amount: number): string {
  const cleanOrderId = orderId.trim().toUpperCase();
  const cleanAmount = Math.max(0, Math.round(amount)).toString();

  // Tag 00: Payload Format Indicator
  let payload = formatTLV("00", "01");
  // Tag 01: Point of Initiation Method (12 = Dynamic QR)
  payload += formatTLV("01", "12");

  // Tag 38: Merchant Account Information (NAPAS)
  const napasAcquirer = formatTLV("00", "A000000727"); // NAPAS AID
  const bnftService = formatTLV("01", formatTLV("00", BAKERY_BANK_CONFIG.bankBin) + formatTLV("01", BAKERY_BANK_CONFIG.accountNumber));
  const serviceCode = formatTLV("02", "QRIBFTTA"); // Fast transfer 24/7
  const tag38Value = napasAcquirer + bnftService + serviceCode;
  payload += formatTLV("38", tag38Value);

  // Tag 53: Transaction Currency (704 = VND)
  payload += formatTLV("53", "704");
  // Tag 54: Transaction Amount
  payload += formatTLV("54", cleanAmount);
  // Tag 58: Country Code (VN)
  payload += formatTLV("58", "VN");

  // Tag 62: Additional Data Field (Bill / Order Reference)
  const tag62Value = formatTLV("01", cleanOrderId) + formatTLV("08", cleanOrderId);
  payload += formatTLV("62", tag62Value);

  // Tag 63: CRC calculation
  const toChecksum = payload + "6304";
  const checksum = calculateCRC16(toChecksum);
  return toChecksum + checksum;
}

/**
 * Extract Order ID (SW-XXXXXX) from a bank transaction transfer description
 */
export function extractOrderIdFromDescription(description: string): string | null {
  if (!description) return null;
  const match = description.match(/SW-\d{6}/i);
  return match ? match[0].toUpperCase() : null;
}
