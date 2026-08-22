import React, { useState, useEffect, useRef } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { KeyRound, AlertCircle, CheckCircle2, Eye, EyeOff, ArrowLeft, ShieldCheck, Loader2 } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Button } from '../../components/ui/Button';
import './Auth.css';

export const ResetPassword: React.FC = () => {
  const location = useLocation();
  const navigate = useNavigate();
  const { verifyResetCode, confirmResetPassword } = useAuth();

  const [oobCode, setOobCode] = useState<string | null>(null);
  const [targetEmail, setTargetEmail] = useState<string>('');
  const [verifying, setVerifying] = useState(true);
  const [codeError, setCodeError] = useState<string | null>(null);

  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [formError, setFormError] = useState('');
  const [loading, setLoading] = useState(false);
  const [resetSuccess, setResetSuccess] = useState(false);

  const verifiedCodeRef = useRef<string | null>(null);

  useEffect(() => {
    if (resetSuccess) return;

    const searchParams = new URLSearchParams(location.search);
    const code = searchParams.get('oobCode');

    if (!code) {
      setVerifying(false);
      const isFromFirebase =
        document.referrer.includes('firebase') ||
        document.referrer.includes('google') ||
        searchParams.get('completed') === 'true' ||
        searchParams.get('resetSuccess') === 'true';

      if (isFromFirebase) {
        setResetSuccess(true);
      } else {
        setCodeError('no-code');
      }
      return;
    }

    if (verifiedCodeRef.current === code) {
      // Already verified this exact code
      return;
    }

    setOobCode(code);

    let isMounted = true;
    const checkCode = async () => {
      setVerifying(true);
      const { email, error } = await verifyResetCode(code);
      if (!isMounted) return;

      setVerifying(false);
      if (error) {
        setCodeError(error);
      } else if (email) {
        verifiedCodeRef.current = code;
        setTargetEmail(email);
        setCodeError(null);
      }
    };

    checkCode();

    return () => {
      isMounted = false;
    };
  }, [location.search, verifyResetCode, resetSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError('');

    if (!oobCode) {
      setFormError('Invalid reset session. Please request a new reset link.');
      return;
    }

    if (!password || !confirmPassword) {
      setFormError('Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      setFormError('Password must be at least 6 characters long.');
      return;
    }

    if (password !== confirmPassword) {
      setFormError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const { error: resetErr } = await confirmResetPassword(oobCode, password);
    setLoading(false);

    if (resetErr) {
      setFormError(resetErr);
    } else {
      setCodeError(null);
      setVerifying(false);
      setResetSuccess(true);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon-badge" aria-hidden="true">
            <KeyRound size={28} className="auth-icon-badge__svg" />
          </div>
          <h1 className="auth-title">
            {resetSuccess ? 'Password Updated!' : 'Create new password'}
          </h1>
          <p className="auth-subtitle">
            {resetSuccess
              ? 'Your password has been changed successfully'
              : targetEmail
              ? `Resetting password for ${targetEmail}`
              : 'Choose a strong, secure new password'}
          </p>
        </div>

        {resetSuccess ? (
          <div className="auth-success-box">
            <div className="auth-success-box__header">
              <ShieldCheck size={22} className="text-emerald-600" />
              <span>Password Updated!</span>
            </div>
            <p className="auth-success-box__desc">
              Your password has been reset successfully. You can now use your new password to sign in.
            </p>
            <Button
              variant="primary"
              fullWidth
              onClick={() => navigate('/login', { replace: true, state: { resetSuccess: true } })}
            >
              Sign In Now
            </Button>
          </div>
        ) : verifying ? (
          <div className="auth-status-box auth-status-box--loading">
            <Loader2 size={32} className="spin text-primary" style={{ margin: '0 auto 12px' }} />
            <p style={{ fontWeight: 600, color: 'var(--color-ink-deep)' }}>Verifying security link...</p>
            <p style={{ fontSize: '13px', color: 'var(--color-steel)' }}>Please wait while we validate your reset code.</p>
          </div>
        ) : codeError === 'no-code' ? (
          <div className="auth-status-box" style={{ background: 'var(--color-surface-soft)', border: '1px solid var(--color-border)', textAlign: 'center' }}>
            <p style={{ fontWeight: 600, color: 'var(--color-ink-deep)', marginBottom: '8px', fontSize: '15px' }}>
              Ready to Sign In?
            </p>
            <p className="auth-status-box__desc" style={{ marginBottom: '16px' }}>
              If you have already changed your password on the reset page, you can now sign in with your new password.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <Button
                variant="primary"
                fullWidth
                onClick={() => navigate('/login', { replace: true })}
              >
                Proceed to Sign In
              </Button>
              <Link to="/forgot-password" className="auth-back-link" style={{ justifyContent: 'center', marginTop: '4px' }}>
                <ArrowLeft size={14} />
                <span>Request a new reset link</span>
              </Link>
            </div>
          </div>
        ) : codeError ? (
          <div className="auth-status-box auth-status-box--error">
            <div className="auth-error" role="alert" style={{ marginBottom: '16px' }}>
              <AlertCircle size={18} style={{ flexShrink: 0 }} />
              <span>{codeError}</span>
            </div>
            <p className="auth-status-box__desc">
              Password reset links are only valid for a limited time and can only be used once.
            </p>
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px', marginTop: '16px' }}>
              <Button
                variant="primary"
                fullWidth
                onClick={() => navigate('/forgot-password')}
              >
                Request a new reset link
              </Button>
              <Link to="/login" className="auth-back-link" style={{ justifyContent: 'center', marginTop: '8px' }}>
                <ArrowLeft size={14} />
                <span>Back to Sign in</span>
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            {formError && (
              <div className="auth-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{formError}</span>
              </div>
            )}

            {/* New Password */}
            <div className="input-field">
              <label htmlFor="reset-new-password" className="input-field__label">
                New Password
              </label>
              <div className="auth-password-wrapper">
                <input
                  id="reset-new-password"
                  type={showPassword ? 'text' : 'password'}
                  className="input-field__input auth-password-input"
                  value={password}
                  onChange={(e) => {
                    setPassword(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Enter new password (min. 6 characters)"
                  autoComplete="new-password"
                  required
                  autoFocus
                />
                <button
                  type="button"
                  onClick={() => setShowPassword(!showPassword)}
                  className="auth-password-toggle-btn"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Confirm Password */}
            <div className="input-field">
              <label htmlFor="reset-confirm-password" className="input-field__label">
                Confirm New Password
              </label>
              <div className="auth-password-wrapper">
                <input
                  id="reset-confirm-password"
                  type={showConfirmPassword ? 'text' : 'password'}
                  className="input-field__input auth-password-input"
                  value={confirmPassword}
                  onChange={(e) => {
                    setConfirmPassword(e.target.value);
                    if (formError) setFormError('');
                  }}
                  placeholder="Confirm new password"
                  autoComplete="new-password"
                  required
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                  className="auth-password-toggle-btn"
                  aria-label={showConfirmPassword ? 'Hide password' : 'Show password'}
                >
                  {showConfirmPassword ? <EyeOff size={16} /> : <Eye size={16} />}
                </button>
              </div>
            </div>

            {/* Helper checklist */}
            <div className="auth-password-checklist">
              <div className={`auth-checklist-item ${password.length >= 6 ? 'auth-checklist-item--valid' : ''}`}>
                <CheckCircle2 size={13} />
                <span>At least 6 characters</span>
              </div>
              <div className={`auth-checklist-item ${password && password === confirmPassword ? 'auth-checklist-item--valid' : ''}`}>
                <CheckCircle2 size={13} />
                <span>Passwords match</span>
              </div>
            </div>

            <Button type="submit" variant="primary" fullWidth loading={loading}>
              Reset Password
            </Button>

            <div className="auth-footer" style={{ marginTop: '8px' }}>
              <Link to="/login" className="auth-back-link" style={{ justifyContent: 'center' }}>
                <ArrowLeft size={14} />
                <span>Back to Sign in</span>
              </Link>
            </div>
          </form>
        )}
      </div>
    </div>
  );
};
