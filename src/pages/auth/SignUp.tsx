import React, { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useAuth } from '../../contexts/AuthContext';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import './Auth.css';

export const SignUp: React.FC = () => {
  const [fullName, setFullName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const [loading, setLoading] = useState(false);
  const { signUp } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const cleanEmail = email.trim().toLowerCase();
    const cleanName = fullName.trim();

    if (!cleanName || !cleanEmail || !password || !confirmPassword) {
      setError('Please fill in all fields.');
      return;
    }

    if (password.length < 6) {
      setError('Password must be at least 6 characters.');
      return;
    }

    if (password !== confirmPassword) {
      setError('Passwords do not match.');
      return;
    }

    setLoading(true);
    const { error: authError, needsEmailConfirmation } = await signUp(cleanEmail, password, cleanName);
    setLoading(false);

    if (authError) {
      setError(authError);
    } else if (needsEmailConfirmation) {
      setSuccessMessage('Registration successful! Please check your email inbox to confirm your account and log in.');
    } else {
      navigate('/register', { replace: true });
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
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Apply to pitch your startup at Eureka! 2026</p>
        </div>

        {successMessage ? (
          <div className="auth-success-box" style={{ padding: '24px 18px', textAlign: 'left', background: '#f0fdf4', border: '1px solid #bbf7d0', borderRadius: '14px' }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: '8px', color: '#15803d', marginBottom: '10px', fontSize: '1.05rem', fontWeight: 700 }}>
              <span style={{ fontSize: '1.25rem' }}>✉️</span>
              <span>Verification Email Sent</span>
            </div>
            <p style={{ color: '#166534', fontSize: '0.875rem', lineHeight: 1.6, marginBottom: '14px' }}>
              We have sent an activation link to <strong>{email.trim()}</strong>. Please follow these steps to activate your account:
            </p>
            <div style={{ background: '#ffffff', borderRadius: '8px', padding: '12px 14px', fontSize: '0.8125rem', color: '#14532d', marginBottom: '18px', border: '1px solid #dcfce7' }}>
              <ol style={{ margin: 0, paddingLeft: '18px', display: 'flex', flexDirection: 'column', gap: '6px' }}>
                <li>Open your email inbox for <strong>{email.trim()}</strong></li>
                <li>Look for the confirmation message from <strong>Supabase / RISExEureka!</strong></li>
                <li>Check your <strong>Spam / Junk</strong> or <strong>Promotions</strong> tab if not found</li>
                <li>Click the <strong>Confirm your mail</strong> button</li>
              </ol>
            </div>
            <Button variant="primary" fullWidth onClick={() => navigate('/login')}>
              Go to Sign In
            </Button>
          </div>
        ) : (
          <form onSubmit={handleSubmit} className="auth-form">
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <Input
            label="Full name"
            type="text"
            value={fullName}
            onChange={(e) => setFullName(e.target.value)}
            placeholder="Your full name"
            autoComplete="name"
            required
          />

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
            placeholder="At least 6 characters"
            autoComplete="new-password"
            required
          />

          <Input
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            placeholder="Confirm your password"
            autoComplete="new-password"
            required
          />

          <Button type="submit" variant="primary" fullWidth loading={loading}>
            Create account
          </Button>
        </form>
        )}

        <div className="auth-footer">
          <p>
            Already have an account?{' '}
            <Link to="/login" className="auth-link">Sign in</Link>
          </p>
        </div>
      </div>
    </div>
  );
};
