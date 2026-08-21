import { describe, it, expect } from 'vitest';
import {
  isValidEmail,
  isValidPhone,
  isValidUrl,
  sanitizeCsvCell,
  validateTeamMembers,
} from '../lib/validation';

describe('Validation Helpers', () => {
  describe('isValidEmail', () => {
    it('accepts valid email formats', () => {
      expect(isValidEmail('student@nrtec.ac.in')).toBe(true);
      expect(isValidEmail('founder.team+eureka@gmail.com')).toBe(true);
    });

    it('rejects invalid email formats', () => {
      expect(isValidEmail('plainaddress')).toBe(false);
      expect(isValidEmail('@missingusername.com')).toBe(false);
      expect(isValidEmail('username@.com')).toBe(false);
      expect(isValidEmail('')).toBe(false);
    });
  });

  describe('isValidPhone', () => {
    it('accepts valid Indian and international phone numbers', () => {
      expect(isValidPhone('9876543210')).toBe(true);
      expect(isValidPhone('+91 98765 43210')).toBe(true);
      expect(isValidPhone('+1-800-555-0199')).toBe(true);
    });

    it('rejects invalid numbers', () => {
      expect(isValidPhone('123')).toBe(false);
      expect(isValidPhone('abc-phone')).toBe(false);
    });
  });

  describe('isValidUrl', () => {
    it('accepts valid http and https urls', () => {
      expect(isValidUrl('https://docs.google.com/presentation/d/123')).toBe(true);
      expect(isValidUrl('http://my-startup.com')).toBe(true);
    });

    it('rejects malformed or javascript: urls', () => {
      expect(isValidUrl('not-a-url')).toBe(false);
      expect(isValidUrl('javascript:alert(1)')).toBe(false);
    });
  });

  describe('sanitizeCsvCell (CSV Formula Injection Protection)', () => {
    it('neutralizes formula injection characters', () => {
      expect(sanitizeCsvCell('=SUM(A1:A10)')).toBe("'=SUM(A1:A10)");
      expect(sanitizeCsvCell('+cmd|/C calc')).toBe("'+cmd|/C calc");
      expect(sanitizeCsvCell('-10+20')).toBe("'-10+20");
      expect(sanitizeCsvCell('@IMPORTXML')).toBe("'@IMPORTXML");
    });

    it('preserves clean values', () => {
      expect(sanitizeCsvCell('Clean Startup Name')).toBe('Clean Startup Name');
      expect(sanitizeCsvCell(123)).toBe('123');
      expect(sanitizeCsvCell(null)).toBe('');
    });
  });

  describe('validateTeamMembers', () => {
    it('validates required fields and catches duplicate emails', () => {
      const leaderEmail = 'leader@nrtec.ac.in';
      const members = [
        { fullName: 'Member 2', email: 'leader@nrtec.ac.in', phone: '9876543210' },
      ];

      const errors = validateTeamMembers(members, 2, leaderEmail);
      expect(errors['member2_email']).toBe('Duplicate email address');
    });

    it('passes for distinct valid members', () => {
      const leaderEmail = 'leader@nrtec.ac.in';
      const members = [
        { fullName: 'Member 2', email: 'member2@nrtec.ac.in', phone: '9876543210' },
      ];

      const errors = validateTeamMembers(members, 2, leaderEmail);
      expect(Object.keys(errors).length).toBe(0);
    });
  });
});
