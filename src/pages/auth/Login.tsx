import React, { useState, useEffect } from 'react';
import { Link, useNavigate, useLocation } from 'react-router-dom';
import { Mail, AlertCircle, CheckCircle2, RefreshCw } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import './Auth.css';

export const Login: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [isUnconfirmed, setIsUnconfirmed] = useState(false);
  const [resendStatus, setResendStatus] = useState<'idle' | 'loading' | 'sent' | 'error'>('idle');
  const [resendMsg, setResendMsg] = useState('');
  const [loading, setLoading] = useState(false);
  const [showResetSuccess, setShowResetSuccess] = useState(false);

  const { signIn, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  // Forward to /reset-password if incoming link contains resetPassword mode/oobCode
  useEffect(() => {
    const searchParams = new URLSearchParams(location.search);
    const mode = searchParams.get('mode');
    const oobCode = searchParams.get('oobCode');
    const resetSuccess = searchParams.get('resetSuccess') === 'true' || searchParams.get('completed') === 'true';

    if (resetSuccess) {
      setShowResetSuccess(true);
    } else if (mode === 'resetPassword' || (oobCode && mode !== 'verifyEmail')) {
      navigate(`/reset-password${location.search}`, { replace: true });
    }
  }, [location.search, navigate]);

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

  useEffect(() => {
    if (error || isUnconfirmed || showResetSuccess) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  }, [error, isUnconfirmed, showResetSuccess]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setIsUnconfirmed(false);
    setResendStatus('idle');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    const { error: authError } = await signIn(cleanEmail, password);
    setLoading(false);

    if (authError) {
      if (authError.toLowerCase().includes('email not confirmed')) {
        setIsUnconfirmed(true);
      } else {
        setError(authError);
      }
    } else {
      // Check if user is admin, judge, or participant
      const { data: userProfile } = await supabase
        .from('users')
        .select('role')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (userProfile?.role === 'admin') {
        navigate('/admin', { replace: true });
        return;
      }

      if (userProfile?.role === 'judge') {
        navigate('/judge', { replace: true });
        return;
      }

      if (from && from !== '/login' && from !== '/signup') {
        navigate(from, { replace: true });
      } else {
        navigate('/', { replace: true });
      }
    }
  };

  const handleResend = async () => {
    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail) {
      setError('Please enter your email address to resend confirmation.');
      return;
    }

    setResendStatus('loading');
    const { error: resendErr } = await resendVerificationEmail(cleanEmail);
    if (resendErr) {
      setResendStatus('error');
      setResendMsg(resendErr);
    } else {
      setResendStatus('sent');
      setResendMsg(`A fresh verification link has been sent to ${cleanEmail}. Please check your inbox and spam folder.`);
    }
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Sign in to manage your application</p>
        </div>

        {/* Detailed "Email Not Confirmed" Alert Box */}
        {isUnconfirmed && (
          <div className="auth-unconfirmed-box">
            <div className="auth-unconfirmed-box__header">
              <Mail size={18} />
              <span>Email Confirmation Required</span>
            </div>
            <p className="auth-unconfirmed-box__desc">
              Your account has been created, but your email address <strong>{email.trim()}</strong> has not been confirmed yet.
            </p>
            <div className="auth-unconfirmed-box__steps">
              <div className="auth-unconfirmed-box__steps-title">Steps to activate your account:</div>
              <ol>
                <li>Open your email inbox for <strong>{email.trim()}</strong></li>
                <li>Look for an email from <strong>RISExEureka!</strong></li>
                <li>Check your <strong>Spam / Junk</strong> folder if not in primary inbox</li>
                <li>Click the <strong>Verify Email</strong> button in the mail</li>
              </ol>
            </div>

            {resendStatus === 'sent' ? (
              <div className="auth-unconfirmed-box__success">
                <CheckCircle2 size={16} />
                <span>{resendMsg}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendStatus === 'loading'}
                className="auth-resend-btn"
              >
                <RefreshCw size={14} className={resendStatus === 'loading' ? 'spin' : ''} />
                {resendStatus === 'loading' ? 'Resending Link...' : 'Resend Confirmation Email'}
              </button>
            )}

            {resendStatus === 'error' && (
              <p className="auth-unconfirmed-box__error">{resendMsg}</p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
          {showResetSuccess && (
            <div className="auth-success-alert" role="status">
              <CheckCircle2 size={16} style={{ flexShrink: 0 }} />
              <span>Password reset successfully! Please sign in with your new password.</span>
            </div>
          )}

          {error && !isUnconfirmed && (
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
          />

          <div className="auth-field-group">
            <Input
              label="Password"
              type="password"
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (error) setError('');
              }}
              placeholder="Enter your password"
              autoComplete="current-password"
              required
            />
            <div className="auth-forgot-row">
              <Link to="/forgot-password" className="auth-link auth-forgot-link">
                Forgot password?
              </Link>
            </div>
          </div>

          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Sign in
          </Button>
        </form>

        <div className="auth-footer">
          <p>
            Don't have an account?{' '}
            <Link to="/signup" className="auth-link">Create one</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
