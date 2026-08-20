import React from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuth } from '../contexts/AuthContext';
import { supabase } from '../lib/supabase';
import { AuthLoadingSkeleton } from './AuthLoadingSkeleton';

/**
 * =============================================================================
 * Route Guard Architecture
 * =============================================================================
 *
 * SECURITY INVARIANT: No guard ever renders `children` until:
 *   1. `loading === false` (auth state fully resolved)
 *   2. All role checks pass
 *
 * While loading, a neutral AuthLoadingSkeleton is shown — it reveals nothing
 * about the target page structure (no admin sidebar, no judge panel, etc.).
 *
 * Guards:
 *   - AuthenticatedRoute : Any logged-in user (participant, admin, judge)
 *   - AdminRoute         : Admin-only pages
 *   - JudgeRoute         : Judge-only pages
 *   - PublicOnlyRoute    : Pages that logged-in users should be redirected away from
 * =============================================================================
 */

interface RouteGuardProps {
  children: React.ReactNode;
}

// ---------------------------------------------------------------------------
// AuthenticatedRoute — requires any authenticated user
// Unauthenticated → /login (with return-to state)
// ---------------------------------------------------------------------------
export const AuthenticatedRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { user, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  return <>{children}</>;
};

// ---------------------------------------------------------------------------
// AdminRoute — requires authenticated user with role === 'admin'
// Unauthenticated → /unauthorized
// Wrong role      → /unauthorized
// ---------------------------------------------------------------------------
export const AdminRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { user, appUser, loading } = useAuth();

  if (loading) {
    return <AuthLoadingSkeleton />;
  }

  if (!user || appUser?.role !== 'admin') {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

// ---------------------------------------------------------------------------
// JudgeRoute — requires authenticated user with role === 'judge'
// Unauthenticated → /unauthorized
// Wrong role      → /unauthorized
// ---------------------------------------------------------------------------
export const JudgeRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { user, appUser, loading } = useAuth();

  if (loading) {
    return <AuthLoadingSkeleton />;
  }

  if (!user || appUser?.role !== 'judge') {
    return <Navigate to="/unauthorized" replace />;
  }

  return <>{children}</>;
};

// ---------------------------------------------------------------------------
// PublicOnlyRoute — for pages like /login, /signup
// If user is already authenticated, redirect to their role-appropriate dashboard.
// ---------------------------------------------------------------------------
export const PublicOnlyRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { user, appUser, loading } = useAuth();

  if (loading) {
    return <AuthLoadingSkeleton />;
  }

  if (user) {
    // Redirect to role-appropriate destination
    switch (appUser?.role) {
      case 'admin':
        return <Navigate to="/admin" replace />;
      case 'judge':
        return <Navigate to="/judge" replace />;
      default:
        return <Navigate to="/dashboard" replace />;
    }
  }

  return <>{children}</>;
};

// ---------------------------------------------------------------------------
// ParticipantRoute — requires authenticated participant
// Unauthenticated → /login
// Admin           → /admin
// Judge           → /judge
// ---------------------------------------------------------------------------
export const ParticipantRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { user, appUser, loading } = useAuth();
  const location = useLocation();

  if (loading) {
    return <AuthLoadingSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (appUser?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (appUser?.role === 'judge') {
    return <Navigate to="/judge" replace />;
  }

  return <>{children}</>;
};

// ---------------------------------------------------------------------------
// RegistrationRoute — for /register and /register/review
// If already submitted → immediately redirect to /dashboard
// Admin / Judge        → redirect to /admin or /judge
// Unauthenticated      → redirect to /login
// ---------------------------------------------------------------------------
export const RegistrationRoute: React.FC<RouteGuardProps> = ({ children }) => {
  const { user, appUser, loading } = useAuth();
  const location = useLocation();
  const [teamStatus, setTeamStatus] = React.useState<'checking' | 'can_register' | 'already_registered'>('checking');

  React.useEffect(() => {
    if (loading) return;

    if (!user) {
      setTeamStatus('can_register');
      return;
    }

    if (appUser?.role === 'admin' || appUser?.role === 'judge') {
      setTeamStatus('can_register');
      return;
    }

    let isMounted = true;

    const checkRegistrationStatus = async () => {
      try {
        let uid = appUser?.id;
        if (!uid && user.email) {
          const cleanEmail = user.email.trim().toLowerCase();
          const { data } = await supabase
            .from('users')
            .select('id')
            .eq('email', cleanEmail)
            .maybeSingle();
          if (data?.id) uid = data.id;
        }

        if (!uid) {
          if (isMounted) setTeamStatus('can_register');
          return;
        }

        const { data: team } = await supabase
          .from('teams')
          .select('application_status')
          .eq('leader_user_id', uid)
          .maybeSingle();

        if (isMounted) {
          if (team && team.application_status !== 'draft') {
            setTeamStatus('already_registered');
          } else {
            setTeamStatus('can_register');
          }
        }
      } catch (err) {
        console.error('Error checking registration status:', err);
        if (isMounted) setTeamStatus('can_register');
      }
    };

    checkRegistrationStatus();

    return () => {
      isMounted = false;
    };
  }, [user, appUser, loading]);

  if (loading || (user && teamStatus === 'checking')) {
    return <AuthLoadingSkeleton />;
  }

  if (!user) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (appUser?.role === 'admin') {
    return <Navigate to="/admin" replace />;
  }

  if (appUser?.role === 'judge') {
    return <Navigate to="/judge" replace />;
  }

  if (teamStatus === 'already_registered') {
    return <Navigate to="/dashboard" replace />;
  }

  return <>{children}</>;
};

// Legacy default export kept for any straggling imports
export const ProtectedRoute = AuthenticatedRoute;
export default ProtectedRoute;
