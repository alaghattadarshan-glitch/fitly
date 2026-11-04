export function cn(...classes: (string | undefined | null | false)[]): string {
  return classes.filter(Boolean).join(" ");
}

export function formatMeasurement(value: number, unit: "cm" | "in" = "cm"): string {
  if (unit === "in") {
    return `${(value / 2.54).toFixed(1)} in`;
  }
  return `${Math.round(value)} cm`;
}

/**
 * Validates that an internal redirect URL is safe to prevent open redirect vulnerabilities.
 * Ensures the path starts with a single '/' and does not contain protocol specifiers or host slashes.
 */
export function isSafeRedirectPath(path: string | null | undefined): boolean {
  if (!path || typeof path !== "string") return false;
  const trimmed = path.trim();
  // Must start with a single slash, not double slash or backslash
  if (!trimmed.startsWith("/") || trimmed.startsWith("//") || trimmed.startsWith("/\\")) {
    return false;
  }
  // Must not contain colon (to prevent protocol schemes like javascript: or https:)
  if (trimmed.includes(":") || trimmed.includes("\\")) {
    return false;
  }
  return true;
}

/**
 * Standard email format validator
 */
export function isValidEmail(email: string): boolean {
  if (!email || typeof email !== "string") return false;
  const emailRegex = /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;
  return emailRegex.test(email.trim());
}

export interface PasswordValidationResult {
  isValid: boolean;
  hasMinLength: boolean;
  hasUpperCase: boolean;
  hasLowerCase: boolean;
  hasNumber: boolean;
  hasSpecialChar: boolean;
  errors: string[];
}

/**
 * Password strength and security enforcement
 * Enforces: >=8 chars, uppercase, lowercase, number, special char
 */
export function validatePassword(password: string): PasswordValidationResult {
  const hasMinLength = password.length >= 8;
  const hasUpperCase = /[A-Z]/.test(password);
  const hasLowerCase = /[a-z]/.test(password);
  const hasNumber = /[0-9]/.test(password);
  const hasSpecialChar = /[!@#$%^&*()_+\-=[\]{};':"\\|,.<>/?~`]/.test(password);

  const errors: string[] = [];
  if (!hasMinLength) errors.push("At least 8 characters long");
  if (!hasUpperCase) errors.push("At least 1 uppercase letter");
  if (!hasLowerCase) errors.push("At least 1 lowercase letter");
  if (!hasNumber) errors.push("At least 1 number");
  if (!hasSpecialChar) errors.push("At least 1 special character (!@#$%...)");

  return {
    isValid: hasMinLength && hasUpperCase && hasLowerCase && hasNumber && hasSpecialChar,
    hasMinLength,
    hasUpperCase,
    hasLowerCase,
    hasNumber,
    hasSpecialChar,
    errors,
  };
}
