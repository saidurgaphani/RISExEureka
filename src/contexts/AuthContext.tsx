import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  createUserWithEmailAndPassword,
  signInWithEmailAndPassword,
  sendEmailVerification,
  sendPasswordResetEmail,
  signOut as firebaseSignOut,
  onAuthStateChanged,
  updateProfile,
} from 'firebase/auth';
import type { User as FirebaseUser } from 'firebase/auth';
import { auth } from '../lib/firebase';
import { supabase } from '../lib/supabase';
import type { User as AppUser, UserRole } from '../lib/database.types';

// Helper to cleanly format Firebase authentication errors into clear, friendly messages
export function formatAuthError(err: any, fallbackMessage: string): string {
  if (!err) return fallbackMessage;

  const code = err.code || '';
  const msg = err.message || '';

  if (code === 'auth/network-request-failed' || msg.includes('network-request-failed') || msg.includes('Failed to fetch')) {
    return 'Unable to connect to the authentication server. Please check your internet connection and try again.';
  }
  if (code === 'auth/email-already-in-use' || msg.includes('email-already-in-use')) {
    return 'This email address is already registered. Please sign in instead.';
  }
  if (code === 'auth/user-not-found' || code === 'auth/wrong-password' || code === 'auth/invalid-credential' || msg.includes('invalid-credential')) {
    return 'Invalid email or password. Please verify your credentials and try again.';
  }
  if (code === 'auth/weak-password' || msg.includes('weak-password')) {
    return 'Password is too weak. Please use at least 6 characters.';
  }
  if (code === 'auth/invalid-email' || msg.includes('invalid-email')) {
    return 'Please enter a valid email address.';
  }
  if (code === 'auth/too-many-requests' || msg.includes('too-many-requests')) {
    return 'Access has been temporarily disabled due to multiple failed attempts. Please try again later or reset your password.';
  }
  if (code === 'auth/user-disabled' || msg.includes('user-disabled')) {
    return 'This account has been deactivated. Please contact support.';
  }
  if (code === 'auth/popup-closed-by-user') {
    return 'Sign in was cancelled before completion.';
  }
  if (code === 'auth/operation-not-allowed') {
    return 'Email authentication is currently unavailable. Please contact the administrator.';
  }
  if (code === 'auth/requires-recent-login') {
    return 'For security reasons, please log in again before continuing.';
  }

  // Strip generic "Firebase: Error (auth/...)" prefix if present
  if (typeof msg === 'string') {
    const match = msg.match(/^Firebase:\s*Error\s*\(([^)]+)\)\.?$/i);
    if (match) {
      return fallbackMessage;
    }
    const cleanMsg = msg.replace(/^Firebase:\s*Error\s*(\([^)]+\))?:\s*/i, '').trim();
    if (cleanMsg) return cleanMsg;
  }

  return fallbackMessage;
}

interface AuthContextType {
  user: FirebaseUser | null;
  appUser: AppUser | null;
  loading: boolean;
  signUp: (email: string, password: string, fullName: string) => Promise<{ error: string | null; needsEmailConfirmation?: boolean }>;
  signIn: (email: string, password: string) => Promise<{ error: string | null }>;
  resendVerificationEmail: (email?: string) => Promise<{ error: string | null }>;
  resetPassword: (email: string) => Promise<{ error: string | null }>;
  signOut: () => Promise<void>;
  isAdmin: boolean;
  isJudge: boolean;
}

const AuthContext = createContext<AuthContextType | undefined>(undefined);

export const useAuth = () => {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
};

export const AuthProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [user, setUser] = useState<FirebaseUser | null>(null);
  const [appUser, setAppUser] = useState<AppUser | null>(null);
  const [loading, setLoading] = useState(true);

  // Sync / Fetch user profile from Supabase
  const syncAndFetchAppUser = async (firebaseUser: FirebaseUser): Promise<AppUser | null> => {
    try {
      const cleanEmail = firebaseUser.email?.trim().toLowerCase();
      if (!cleanEmail) return null;

      // 1. Try to fetch existing user profile by email
      const { data: existingUser } = await supabase
        .from('users')
        .select('*')
        .eq('email', cleanEmail)
        .maybeSingle();

      if (existingUser) {
        setAppUser(existingUser as AppUser);
        return existingUser as AppUser;
      }

      // 2. If not found, insert new profile
      const newUser: Partial<AppUser> = {
        email: cleanEmail,
        full_name: firebaseUser.displayName || 'Participant',
        role: 'participant' as UserRole,
      };

      const { data: createdUser, error: insertErr } = await supabase
        .from('users')
        .insert(newUser)
        .select()
        .single();

      if (createdUser) {
        setAppUser(createdUser as AppUser);
        return createdUser as AppUser;
      } else if (insertErr) {
        console.error('Error inserting user to Supabase:', insertErr);
      }
    } catch (err) {
      console.error('Error syncing user profile:', err);
    }
    return null;
  };

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      setUser(firebaseUser);
      if (firebaseUser) {
        await syncAndFetchAppUser(firebaseUser);
      } else {
        setAppUser(null);
      }
      setLoading(false);
    });

    return () => unsubscribe();
  }, []);

  // Sign up with Firebase & send email verification link
  const signUp = async (email: string, password: string, fullName: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const userCredential = await createUserWithEmailAndPassword(auth, cleanEmail, password);
      
      // Update display name in Firebase
      if (fullName) {
        await updateProfile(userCredential.user, { displayName: fullName });
      }

      // Send Firebase email verification
      const actionCodeSettings = {
        url: `${window.location.origin}/login`,
        handleCodeInApp: true,
      };
      await sendEmailVerification(userCredential.user, actionCodeSettings);

      // Create profile in database
      const { error: dbErr } = await supabase.from('users').upsert({
        email: cleanEmail,
        full_name: fullName,
        role: 'participant' as UserRole,
      }, { onConflict: 'email' });

      if (dbErr) {
        console.error('Database user upsert error on signup:', dbErr);
      }

      // Sign out until verified
      await firebaseSignOut(auth);
      setUser(null);
      setAppUser(null);

      return { error: null, needsEmailConfirmation: true };
    } catch (err: any) {
      console.error('Firebase SignUp Error:', err);
      return { error: formatAuthError(err, 'Failed to create account. Please try again.') };
    }
  };

  // Sign in with Firebase and enforce email verification
  const signIn = async (email: string, password: string) => {
    try {
      const cleanEmail = email.trim().toLowerCase();
      const userCredential = await signInWithEmailAndPassword(auth, cleanEmail, password);

      // Check if email is verified
      if (!userCredential.user.emailVerified) {
        return {
          error: 'Email not confirmed. Please check your inbox and confirm your email before logging in.',
        };
      }

      await syncAndFetchAppUser(userCredential.user);
      return { error: null };
    } catch (err: any) {
      console.error('Firebase SignIn Error:', err);
      return { error: formatAuthError(err, 'Invalid email or password.') };
    }
  };

  // Resend verification email link
  const resendVerificationEmail = async (targetEmail?: string) => {
    try {
      const actionCodeSettings = {
        url: `${window.location.origin}/login`,
        handleCodeInApp: true,
      };

      if (auth.currentUser) {
        await sendEmailVerification(auth.currentUser, actionCodeSettings);
        return { error: null };
      }

      if (targetEmail) {
        await sendPasswordResetEmail(auth, targetEmail.trim().toLowerCase(), actionCodeSettings);
      }
      return { error: null };
    } catch (err: any) {
      console.error('Firebase Resend Verification Error:', err);
      return { error: formatAuthError(err, 'Failed to resend confirmation email.') };
    }
  };

  // Password reset email
  const resetPassword = async (email: string) => {
    try {
      const actionCodeSettings = {
        url: `${window.location.origin}/login`,
        handleCodeInApp: true,
      };
      await sendPasswordResetEmail(auth, email.trim().toLowerCase(), actionCodeSettings);
      return { error: null };
    } catch (err: any) {
      console.error('Firebase Reset Password Error:', err);
      return { error: formatAuthError(err, 'Failed to send password reset email.') };
    }
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
    setUser(null);
    setAppUser(null);
  };

  return (
    <AuthContext.Provider
      value={{
        user,
        appUser,
        loading,
        signUp,
        signIn,
        resendVerificationEmail,
        resetPassword,
        signOut,
        isAdmin: appUser?.role === 'admin',
        isJudge: appUser?.role === 'judge',
      }}
    >
      {children}
    </AuthContext.Provider>
  );
};
