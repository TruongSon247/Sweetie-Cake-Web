import { formatVND } from "@/lib/formatters";

export interface InvoiceEmailPayload {
  orderId: string;
  customerName: string;
  customerEmail: string;
  deliveryDate: string;
  deliveryTimeSlot: string;
  address: string;
  items: Array<{
    productName: string;
    variantName: string;
    quantity: number;
    totalPrice: number;
  }>;
  totalAmount: number;
  paymentMethod: string;
  paymentStatus: string;
}

/**
 * Generate responsive HTML email for order confirmation
 */
export function generateInvoiceEmailHtml(data: InvoiceEmailPayload): string {
  const itemsHtml = data.items
    .map(
      (item) => `
      <tr>
        <td style="padding: 10px 0; border-bottom: 1px solid #f0eae1;">
          <strong style="color: #4a2c11; font-size: 14px;">${item.productName}</strong><br>
          <span style="color: #8c827a; font-size: 12px;">Quy cách: ${item.variantName}</span>
        </td>
        <td style="padding: 10px 0; border-bottom: 1px solid #f0eae1; text-align: center; color: #555; font-size: 13px;">
          x${item.quantity}
        </td>
        <td style="padding: 10px 0; border-bottom: 1px solid #f0eae1; text-align: right; color: #4a2c11; font-weight: bold; font-size: 13px;">
          ${formatVND(item.totalPrice)}
        </td>
      </tr>
    `
    )
    .join("");

  return `
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Xác Nhận Đơn Hàng #${data.orderId} - Sweetie Cake</title>
</head>
<body style="margin: 0; padding: 20px; background-color: #faf8f5; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif;">
  <table width="100%" border="0" cellspacing="0" cellpadding="0">
    <tr>
      <td align="center">
        <table width="600" border="0" cellspacing="0" cellpadding="0" style="background-color: #ffffff; border-radius: 20px; overflow: hidden; box-shadow: 0 4px 15px rgba(74, 44, 17, 0.05); border: 1px solid #efe8df;">
          <!-- Header -->
          <tr>
            <td style="background-color: #4a2c11; padding: 30px; text-align: center;">
              <h1 style="color: #f7e7ce; margin: 0; font-family: Georgia, serif; font-size: 26px; letter-spacing: 1px;">Sweetie Cake</h1>
              <p style="color: #d4a373; margin: 5px 0 0 0; font-size: 11px; text-transform: uppercase; letter-spacing: 2px;">Boutique Pâtisserie Française</p>
            </td>
          </tr>
          
          <!-- Content Body -->
          <tr>
            <td style="padding: 30px 40px;">
              <h2 style="color: #4a2c11; font-family: Georgia, serif; font-size: 20px; margin-top: 0;">Xác Nhận Đơn Bánh Tươi #${data.orderId}</h2>
              <p style="color: #666; font-size: 14px; line-height: 1.6;">
                Kính gửi <strong>${data.customerName}</strong>,<br>
                Sweetie Cake xin chân thành cảm ơn bạn đã gửi trọn niềm tin cho dịp kỷ niệm ngọt ngào này. Nghệ nhân của tiệm đã tiếp nhận đơn và đang chuẩn bị những mẻ bánh nướng tươi thượng hạng nhất!
              </p>

              <!-- Delivery info box -->
              <div style="background-color: #fdfaf6; border: 1px solid #f2e8dc; border-radius: 12px; padding: 15px 20px; margin: 20px 0;">
                <p style="margin: 4px 0; font-size: 13px; color: #4a2c11;"><strong>Khung giờ giao:</strong> ${data.deliveryTimeSlot} - Ngày ${data.deliveryDate}</p>
                <p style="margin: 4px 0; font-size: 13px; color: #666;"><strong>Địa chỉ nhận:</strong> ${data.address}</p>
                <p style="margin: 4px 0; font-size: 13px; color: #666;"><strong>Thanh toán:</strong> ${data.paymentMethod} (${data.paymentStatus})</p>
              </div>

              <!-- Items Table -->
              <table width="100%" border="0" cellspacing="0" cellpadding="0" style="margin: 20px 0;">
                <thead>
                  <tr style="border-bottom: 2px solid #4a2c11;">
                    <th align="left" style="padding-bottom: 8px; color: #4a2c11; font-size: 12px; text-transform: uppercase;">Sản Phẩm</th>
                    <th align="center" style="padding-bottom: 8px; color: #4a2c11; font-size: 12px; text-transform: uppercase;">SL</th>
                    <th align="right" style="padding-bottom: 8px; color: #4a2c11; font-size: 12px; text-transform: uppercase;">Thành Tiền</th>
                  </tr>
                </thead>
                <tbody>
                  ${itemsHtml}
                </tbody>
              </table>

              <!-- Total -->
              <div style="text-align: right; margin-top: 15px; padding-top: 15px; border-top: 1px solid #eee;">
                <p style="margin: 0; font-size: 14px; color: #666;">Tổng tiền thanh toán:</p>
                <p style="margin: 5px 0 0 0; font-size: 22px; font-weight: bold; color: #4a2c11; font-family: Georgia, serif;">${formatVND(data.totalAmount)}</p>
              </div>

              <!-- Button CTA -->
              <div style="text-align: center; margin: 35px 0 15px 0;">
                <a href="http://localhost:3000/orders/${data.orderId}" style="display: inline-block; background-color: #4a2c11; color: #ffffff; padding: 12px 28px; border-radius: 12px; font-weight: bold; font-size: 13px; text-decoration: none;">
                  Theo Dõi Lộ Trình Xe Lạnh &rarr;
                </a>
              </div>
            </td>
          </tr>

          <!-- Footer -->
          <tr>
            <td style="background-color: #faf6f0; padding: 20px; text-align: center; border-top: 1px solid #efe8df; font-size: 11px; color: #8c827a;">
              <p style="margin: 0;">Sweetie Cake Boutique &bull; Số 18 Tràng Tiền, Hoàn Kiếm, Hà Nội &bull; Hotline: 1900 8888</p>
              <p style="margin: 4px 0 0 0;">Bảo quản ngăn mát 2°C - 6°C ngay khi nhận bánh để giữ trọn vẹn lớp kem tươi động vật.</p>
            </td>
          </tr>
        </table>
      </td>
    </tr>
  </table>
</body>
</html>
`;
}

/**
 * Send or simulate sending order confirmation email
 */
export async function sendOrderConfirmationEmail(payload: InvoiceEmailPayload): Promise<{
  success: boolean;
  message: string;
  simulated?: boolean;
}> {
  try {
    const html = generateInvoiceEmailHtml(payload);

    // In local development or when SMTP is not configured, safely log to console
    console.log(
      `📧 [INVOICE EMAIL] Sent to ${payload.customerEmail} for Order #${payload.orderId} (${formatVND(
        payload.totalAmount
      )})`
    );

    return {
      success: true,
      message: `Hóa đơn đã được gửi tới email ${payload.customerEmail}`,
      simulated: true,
    };
  } catch (error) {
    console.error("sendOrderConfirmationEmail error:", error);
    return {
      success: false,
      message: "Không thể gửi email hóa đơn.",
    };
  }
}
