import React, { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, ArrowLeft, RefreshCw, KeyRound } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import './Auth.css';

export const ForgotPassword: React.FC = () => {
  const [email, setEmail] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const [isSubmitted, setIsSubmitted] = useState(false);
  const [cooldown, setCooldown] = useState(0);
  const [resendStatus, setResendStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle');
  const [resendMsg, setResendMsg] = useState('');

  const { resetPassword } = useAuth();

  // Scroll to top on error or submission
  useEffect(() => {
    if (error || isSubmitted) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  }, [error, isSubmitted]);

  // Resend cooldown timer
  useEffect(() => {
    if (cooldown <= 0) return;
    const timer = setInterval(() => {
      setCooldown((prev) => (prev > 0 ? prev - 1 : 0));
    }, 1000);
    return () => clearInterval(timer);
  }, [cooldown]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setResendStatus('idle');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your email address.');
      return;
    }

    // Basic email format validation
    const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
    if (!emailRegex.test(cleanEmail)) {
      setError('Please enter a valid email address.');
      return;
    }

    setLoading(true);
    const { error: resetErr } = await resetPassword(cleanEmail);
    setLoading(false);

    if (resetErr) {
      setError(resetErr);
    } else {
      setIsSubmitted(true);
      setCooldown(60); // 60s cooldown
    }
  };

  const handleResend = async () => {
    if (cooldown > 0) return;
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) return;

    setResendStatus('loading');
    const { error: resendErr } = await resetPassword(cleanEmail);
    if (resendErr) {
      setResendStatus('error');
      setResendMsg(resendErr);
    } else {
      setResendStatus('sent');
      setResendMsg(`A fresh password reset link has been dispatched to ${cleanEmail}.`);
      setCooldown(60);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-icon-badge" aria-hidden="true">
            <KeyRound size={28} className="auth-icon-badge__svg" />
          </div>
          <h1 className="auth-title">Reset password</h1>
          <p className="auth-subtitle">
            {isSubmitted
              ? 'Check your inbox for password reset instructions'
              : 'Enter your registered email and we’ll send you a secure reset link'}
          </p>
        </div>

        {isSubmitted ? (
          <div className="auth-success-box">
            <div className="auth-success-box__header">
              <CheckCircle2 size={20} className="text-emerald-600" />
              <span>Password Reset Link Sent</span>
            </div>

            <p className="auth-success-box__desc">
              We have sent a secure password reset link to <strong>{email.trim()}</strong>.
            </p>

            <div className="auth-success-box__steps">
              <ol>
                <li>Open the email account for <strong>{email.trim()}</strong></li>
                <li>Find the email from <strong>RISExEureka!</strong></li>
                <li>Check your <strong>Spam / Junk</strong> folder if not visible</li>
                <li>Click the <strong>Reset Password</strong> link inside the email</li>
              </ol>
            </div>

            {resendStatus === 'sent' && (
              <div className="auth-unconfirmed-box__success" style={{ marginBottom: '12px' }}>
                <CheckCircle2 size={16} />
                <span>{resendMsg}</span>
              </div>
            )}

            {resendStatus === 'error' && (
              <p className="auth-unconfirmed-box__error" style={{ marginBottom: '12px' }}>{resendMsg}</p>
            )}

            <div className="auth-resend-container">
              <button
                type="button"
                onClick={handleResend}
                disabled={cooldown > 0 || resendStatus === 'loading'}
                className="auth-resend-btn"
              >
                <RefreshCw size={14} className={resendStatus === 'loading' ? 'spin' : ''} />
                {resendStatus === 'loading'
                  ? 'Sending Link...'
                  : cooldown > 0
                  ? `Resend link in ${cooldown}s`
                  : 'Resend Reset Link'}
              </button>
            </div>

            <div style={{ marginTop: '16px' }}>
              <Link to="/login" className="btn btn--secondary w-full" style={{ width: '100%', justifyContent: 'center' }}>
                <ArrowLeft size={16} />
                Back to Sign in
              </Link>
            </div>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
            {error && (
              <div className="auth-error" role="alert">
                <AlertCircle size={16} style={{ flexShrink: 0 }} />
                <span>{error}</span>
              </div>
            )}

            <Input
              label="Email address"
              type="email"
              value={email}
              onChange={(e) => {
                setEmail(e.target.value);
                if (error) setError('');
              }}
              placeholder="you@example.com"
              autoComplete="email"
              required
              autoFocus
            />

            <Button type="submit" variant="primary" fullWidth loading={loading} icon={<Mail size={16} />}>
              Send Reset Link
            </Button>
          </form>
        )}

        {!isSubmitted && (
          <div className="auth-footer">
            <Link to="/login" className="auth-back-link">
              <ArrowLeft size={14} />
              <span>Back to Sign in</span>
            </Link>
          </div>
        )}
      </div>
    </div>
  );
};
