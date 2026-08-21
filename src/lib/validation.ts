/**
 * Validation & Sanitization Helpers
 * Centralized schema validation, regexes, character constraints, and CSV injection protection.
 */

export const REGEX = {
  EMAIL: /^[^\s@]+@[^\s@]+\.[^\s@]+$/,
  PHONE: /^[\d\s+\-()]{7,15}$/,
  HTTP_URL: /^https?:\/\/.+/i,
};

export const LIMITS = {
  TEAM_NAME_MAX: 100,
  FULL_NAME_MAX: 100,
  COLLEGE_MAX: 150,
  CITY_MAX: 100,
  PROBLEM_MAX: 2000,
  SOLUTION_MAX: 2000,
  CUSTOMERS_MAX: 1500,
  USP_MAX: 1500,
  TRACTION_MAX: 1500,
  MODEL_MAX: 1500,
};

/**
 * Neutralizes CSV/Excel formula injection.
 * If a cell string starts with =, +, -, @, \t, or \r, prefixes with a single quote.
 */
export function sanitizeCsvCell(value: unknown): string {
  if (value === null || value === undefined) return '';
  const str = String(value).trim();
  if (/^[=+\-@\t\r]/.test(str)) {
    return `'${str}`;
  }
  return str;
}

/**
 * Validates whether a URL is a valid web link.
 */
export function isValidUrl(url: string): boolean {
  if (!url || !url.trim()) return false;
  try {
    const parsed = new URL(url.trim());
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}

/**
 * Validates an email address.
 */
export function isValidEmail(email: string): boolean {
  return Boolean(email && REGEX.EMAIL.test(email.trim()));
}

/**
 * Validates a phone number.
 */
export function isValidPhone(phone: string): boolean {
  return Boolean(phone && REGEX.PHONE.test(phone.trim()));
}

/**
 * Validates team members list.
 */
export function validateTeamMembers(
  members: Array<{ fullName?: string; email?: string; phone?: string }>,
  teamSize: number,
  leaderEmail: string
): Record<string, string> {
  const errors: Record<string, string> = {};
  const seenEmails = new Set<string>([leaderEmail.trim().toLowerCase()]);

  for (let i = 0; i < teamSize - 1; i++) {
    const mem = members[i];
    const prefix = `member${i + 2}`;

    if (!mem || !mem.fullName || !mem.fullName.trim()) {
      errors[`${prefix}_fullName`] = 'Full name is required';
    }

    if (!mem || !mem.email || !mem.email.trim()) {
      errors[`${prefix}_email`] = 'Email is required';
    } else if (!isValidEmail(mem.email)) {
      errors[`${prefix}_email`] = 'Invalid email format';
    } else {
      const cleanEmail = mem.email.trim().toLowerCase();
      if (seenEmails.has(cleanEmail)) {
        errors[`${prefix}_email`] = 'Duplicate email address';
      } else {
        seenEmails.add(cleanEmail);
      }
    }

    if (!mem || !mem.phone || !mem.phone.trim()) {
      errors[`${prefix}_phone`] = 'Phone number is required';
    } else if (!isValidPhone(mem.phone)) {
      errors[`${prefix}_phone`] = 'Invalid phone number (7-15 digits)';
    }
  }

  return errors;
}
