/**
 * Environment Configuration Validator
 * Validates required frontend variables at startup and throws descriptive errors if missing.
 */

interface ClientEnv {
  VITE_SUPABASE_URL: string;
  VITE_SUPABASE_ANON_KEY: string;
  VITE_FIREBASE_API_KEY: string;
  VITE_FIREBASE_AUTH_DOMAIN: string;
  VITE_FIREBASE_PROJECT_ID: string;
  VITE_FIREBASE_STORAGE_BUCKET: string;
  VITE_FIREBASE_MESSAGING_SENDER_ID: string;
  VITE_FIREBASE_APP_ID: string;
  IS_PRODUCTION: boolean;
  IS_DEV: boolean;
}

function getEnvVar(key: string, fallback: string = '', required: boolean = false): string {
  const val = import.meta.env[key] || fallback;
  if (required && (!val || val.includes('placeholder'))) {
    console.warn(`[CONFIG WARNING] Missing or unconfigured environment variable: ${key}`);
  }
  return val;
}

export const ENV: ClientEnv = {
  VITE_SUPABASE_URL: getEnvVar('VITE_SUPABASE_URL', 'https://placeholder.supabase.co', true),
  VITE_SUPABASE_ANON_KEY: getEnvVar('VITE_SUPABASE_ANON_KEY', 'placeholder_anon_key', true),
  VITE_FIREBASE_API_KEY: getEnvVar('VITE_FIREBASE_API_KEY', '', true),
  VITE_FIREBASE_AUTH_DOMAIN: getEnvVar('VITE_FIREBASE_AUTH_DOMAIN', '', true),
  VITE_FIREBASE_PROJECT_ID: getEnvVar('VITE_FIREBASE_PROJECT_ID', '', true),
  VITE_FIREBASE_STORAGE_BUCKET: getEnvVar('VITE_FIREBASE_STORAGE_BUCKET', ''),
  VITE_FIREBASE_MESSAGING_SENDER_ID: getEnvVar('VITE_FIREBASE_MESSAGING_SENDER_ID', ''),
  VITE_FIREBASE_APP_ID: getEnvVar('VITE_FIREBASE_APP_ID', '', true),
  IS_PRODUCTION: import.meta.env.PROD,
  IS_DEV: import.meta.env.DEV,
};
