/**
 * Password validation logic for Sweetie Cake administration scripts.
 */

export const FORBIDDEN_PASSWORDS = [
  "admin@123456",
  "admin123",
  "admin_secure_password_placeholder_2026",
  "khach@123456",
  "customer123",
  "customer_secure_password_placeholder_2026",
  "1234567890",
  "password123",
];

/**
 * Validates a new administrator password according to project security policies.
 * - Non-empty string
 * - At least 10 characters long
 * - Must not match default or placeholder passwords
 *
 * @param {unknown} password
 * @returns {{ valid: boolean, error?: string }}
 */
export function validateAdminPassword(password) {
  if (typeof password !== "string" || !password.trim()) {
    return { valid: false, error: "Mật khẩu không được để trống." };
  }

  const trimmed = password.trim();

  if (trimmed.length < 10) {
    return { valid: false, error: "Mật khẩu phải có độ dài tối thiểu 10 ký tự." };
  }

  if (FORBIDDEN_PASSWORDS.includes(trimmed.toLowerCase())) {
    return {
      valid: false,
      error: "Không được sử dụng mật khẩu mặc định hoặc mật khẩu mẫu của dự án.",
    };
  }

  return { valid: true };
}

