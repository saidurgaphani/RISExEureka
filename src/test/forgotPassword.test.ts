import { describe, it, expect } from 'vitest';
import { formatAuthError } from '../contexts/AuthContext';

describe('Forgot & Reset Password Auth Error Formatting', () => {
  it('formats expired action code error cleanly', () => {
    const error = { code: 'auth/expired-action-code', message: 'Action code is expired.' };
    const formatted = formatAuthError(error, 'Fallback message');
    expect(formatted).toBe('This password reset link has expired. Please request a new one.');
  });

  it('formats invalid action code error cleanly', () => {
    const error = { code: 'auth/invalid-action-code', message: 'Action code is invalid.' };
    const formatted = formatAuthError(error, 'Fallback message');
    expect(formatted).toBe('This password reset link is invalid or has already been used. Please request a new one.');
  });

  it('formats weak password error cleanly', () => {
    const error = { code: 'auth/weak-password', message: 'Weak password.' };
    const formatted = formatAuthError(error, 'Fallback message');
    expect(formatted).toBe('Password is too weak. Please use at least 6 characters.');
  });

  it('formats user-not-found / invalid credentials cleanly', () => {
    const error = { code: 'auth/user-not-found', message: 'User not found.' };
    const formatted = formatAuthError(error, 'Fallback message');
    expect(formatted).toBe('Invalid email or password. Please verify your credentials and try again.');
  });

  it('strips Firebase raw error wrapping cleanly', () => {
    const error = { message: 'Firebase: Error (auth/custom-reset-error): Custom failure reason.' };
    const formatted = formatAuthError(error, 'Default fallback');
    expect(formatted).toBe('Custom failure reason.');
  });
});

describe('Forgot & Reset Password Validation Rules', () => {
  it('validates email format correctly', () => {
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    expect(emailRegex.test('test@example.com')).toBe(true);
    expect(emailRegex.test('user.name+tag@sub.domain.org')).toBe(true);
    expect(emailRegex.test('invalid-email')).toBe(false);
    expect(emailRegex.test('invalid@')).toBe(false);
    expect(emailRegex.test('@domain.com')).toBe(false);
  });

  it('validates password length threshold', () => {
    const isValidLength = (pwd: string) => pwd.length >= 6;
    expect(isValidLength('12345')).toBe(false);
    expect(isValidLength('123456')).toBe(true);
    expect(isValidLength('StrongP@ssw0rd!')).toBe(true);
  });

  it('validates password match condition', () => {
    const checkMatch = (p1: string, p2: string) => p1 === p2 && p1.length > 0;
    expect(checkMatch('Secret123', 'Secret123')).toBe(true);
    expect(checkMatch('Secret123', 'Secret456')).toBe(false);
  });
});
