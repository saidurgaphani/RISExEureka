import React, { useState, useEffect } from 'react';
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

  useEffect(() => {
    if (error || successMessage) {
      window.scrollTo({ top: 0, left: 0, behavior: 'smooth' });
    }
  }, [error, successMessage]);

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
          <h1 className="auth-title">Create your account</h1>
          <p className="auth-subtitle">Apply to pitch your startup at Eureka! 2026</p>
        </div>

        {successMessage ? (
          <div className="auth-success-box">
            <div className="auth-success-box__header">
              <span className="auth-success-box__icon">✉️</span>
              <span>Verification Email Sent</span>
            </div>
            <p className="auth-success-box__desc">
              We have sent an activation link to <strong>{email.trim()}</strong>. Please follow these steps to activate your account:
            </p>
            <div className="auth-success-box__steps">
              <ol>
                <li>Open your email inbox for <strong>{email.trim()}</strong></li>
                <li>Look for the confirmation message from <strong>RISExEureka!</strong></li>
                <li>Check your <strong>Spam / Junk</strong> or <strong>Promotions</strong> tab if not found</li>
                <li>Click the <strong>Verify Email</strong> button</li>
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
            onChange={(e) => {
              setFullName(e.target.value);
              if (error) setError('');
            }}
            placeholder="Your full name"
            autoComplete="name"
            required
          />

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

          <Input
            label="Password"
            type="password"
            value={password}
            onChange={(e) => {
              setPassword(e.target.value);
              if (error) setError('');
            }}
            placeholder="At least 6 characters"
            autoComplete="new-password"
            required
          />

          <Input
            label="Confirm password"
            type="password"
            value={confirmPassword}
            onChange={(e) => {
              setConfirmPassword(e.target.value);
              if (error) setError('');
            }}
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
