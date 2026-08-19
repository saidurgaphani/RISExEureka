import React, { useState } from 'react';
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

  const { signIn, resendVerificationEmail } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();

  const from = (location.state as { from?: { pathname: string } })?.from?.pathname || '/dashboard';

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
      const { data: sessionData } = await supabase.auth.getSession();
      const currentUserId = sessionData?.session?.user?.id;
      if (currentUserId) {
        const { data: userProfile } = await supabase
          .from('users')
          .select('role')
          .eq('id', currentUserId)
          .single();

        if (userProfile?.role === 'admin') {
          navigate('/admin', { replace: true });
          return;
        }

        if (userProfile?.role === 'judge') {
          navigate('/judge', { replace: true });
          return;
        }

        const { data: teamData } = await supabase
          .from('teams')
          .select('id, application_status')
          .eq('leader_user_id', currentUserId)
          .maybeSingle();

        if (teamData && teamData.application_status !== 'draft') {
          navigate('/dashboard', { replace: true });
        } else {
          navigate('/register', { replace: true });
        }
      } else {
        navigate(from, { replace: true });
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
          <div className="auth-logo">
            <span className="auth-logo__text">RISE</span>
            <span className="auth-logo__accent">×</span>
            <span className="auth-logo__text">Eureka!</span>
          </div>
          <h1 className="auth-title">Welcome back</h1>
          <p className="auth-subtitle">Sign in to manage your application</p>
        </div>

        {/* Detailed "Email Not Confirmed" Alert Box */}
        {isUnconfirmed && (
          <div
            className="auth-unconfirmed-box"
            style={{
              background: '#fff8f6',
              border: '1px solid #fed7aa',
              borderRadius: '12px',
              padding: '16px',
              marginBottom: '20px',
              textAlign: 'left',
            }}
          >
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#c2410c', fontWeight: 700, fontSize: '0.9375rem', marginBottom: '8px' }}>
              <Mail size={18} />
              <span>Email Confirmation Required</span>
            </div>
            <p style={{ fontSize: '0.875rem', color: '#431407', lineHeight: 1.55, margin: '0 0 12px' }}>
              Your account has been created, but your email address <strong>{email.trim()}</strong> has not been confirmed yet.
            </p>
            <div style={{ background: '#ffffff', borderRadius: '8px', padding: '10px 12px', fontSize: '0.8125rem', color: '#7c2d12', marginBottom: '14px', border: '1px solid #ffedd5' }}>
              <div style={{ fontWeight: 600, marginBottom: '4px' }}>Steps to activate your account:</div>
              <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '4px' }}>
                <li>Open your email inbox for <strong>{email.trim()}</strong></li>
                <li>Look for an email from <strong>Supabase / RISExEureka!</strong></li>
                <li>Check your <strong>Spam / Junk</strong> folder if not in primary inbox</li>
                <li>Click the <strong>Confirm Email</strong> button in the mail</li>
              </ol>
            </div>

            {resendStatus === 'sent' ? (
              <div style={{ display: 'flex', alignItems: 'center', gap: '6px', color: '#15803d', fontSize: '0.8125rem', fontWeight: 600 }}>
                <CheckCircle2 size={16} />
                <span>{resendMsg}</span>
              </div>
            ) : (
              <button
                type="button"
                onClick={handleResend}
                disabled={resendStatus === 'loading'}
                style={{
                  background: '#ea580c',
                  color: '#ffffff',
                  border: 'none',
                  borderRadius: '6px',
                  padding: '8px 14px',
                  fontSize: '0.8125rem',
                  fontWeight: 600,
                  cursor: 'pointer',
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: '6px',
                  width: '100%',
                  justifyContent: 'center',
                }}
              >
                <RefreshCw size={14} className={resendStatus === 'loading' ? 'spin' : ''} />
                {resendStatus === 'loading' ? 'Resending Link...' : 'Resend Confirmation Email'}
              </button>
            )}

            {resendStatus === 'error' && (
              <p style={{ color: '#b91c1c', fontSize: '0.75rem', marginTop: '8px' }}>
                {resendMsg}
              </p>
            )}
          </div>
        )}

        <form onSubmit={handleSubmit} className="auth-form">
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
            onChange={(e) => setEmail(e.target.value)}
            placeholder="you@example.com"
            autoComplete="email"
            required
          />

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            placeholder="Enter your password"
            autoComplete="current-password"
            required
          />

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
