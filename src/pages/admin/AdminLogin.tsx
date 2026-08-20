import React, { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Shield, Lock } from 'lucide-react';
import { useAuth } from '../../contexts/AuthContext';
import { supabase } from '../../lib/supabase';
import { Input } from '../../components/ui/Input';
import { Button } from '../../components/ui/Button';
import '../auth/Auth.css';

export const AdminLogin: React.FC = () => {
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const { signIn, signOut } = useAuth();
  const navigate = useNavigate();

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError('');

    const cleanEmail = email.trim().toLowerCase();
    if (!cleanEmail || !password) {
      setError('Please fill in all fields.');
      return;
    }

    setLoading(true);
    const { error: authError } = await signIn(cleanEmail, password);

    if (authError) {
      setLoading(false);
      setError(authError);
      return;
    }

    // Verify admin role before redirect — never send a non-admin to /admin
    const { data: profile } = await supabase
      .from('users')
      .select('role')
      .eq('email', cleanEmail)
      .maybeSingle();

    if (profile?.role !== 'admin') {
      await signOut();
      setLoading(false);
      setError('Access denied. This portal is for authorized administrators only.');
      return;
    }

    setLoading(false);
    navigate('/admin', { replace: true });
  };

  return (
    <div className="auth-page">
      <div className="auth-card">
        <div className="auth-header">
          <div className="auth-logo">
            <Shield size={32} className="text-primary" />
          </div>
          <h1 className="auth-title">Admin Portal</h1>
          <p className="auth-subtitle">Sign in with authorized administrator credentials</p>
        </div>

        <form onSubmit={handleSubmit} className="auth-form">
          {error && (
            <div className="auth-error" role="alert">
              {error}
            </div>
          )}

          <Input
            label="Admin Email"
            type="email"
            value={email}
            onChange={(e) => {
              setEmail(e.target.value);
              if (error) setError('');
            }}
            placeholder="admin@risexeureka.com"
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
            placeholder="Enter admin password"
            autoComplete="current-password"
            required
          />

          <Button
            type="submit"
            variant="primary"
            fullWidth
            loading={loading}
            icon={<Lock size={16} />}
          >
            Access Admin Console
          </Button>
        </form>
      </div>
    </div>
  );
};
