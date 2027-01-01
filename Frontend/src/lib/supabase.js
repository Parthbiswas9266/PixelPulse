import { createClient } from '@supabase/supabase-js';

const supabaseUrl = import.meta.env.VITE_SUPABASE_URL;
const supabaseAnonKey = import.meta.env.VITE_SUPABASE_ANON_KEY;

export const REMEMBER_ME_KEY = 'pixelpulse_remember_me';

export const isSupabaseConfigured = Boolean(
  supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes('your-project-ref') &&
    !supabaseAnonKey.includes('your-supabase-anon-key')
);

/**
 * Reads the persisted "Remember me" preference (defaults to true).
 */
export function getRememberMe() {
  try {
    return window.localStorage.getItem(REMEMBER_ME_KEY) !== 'false';
  } catch {
    return true;
  }
}

/**
 * Updates the "Remember me" preference.
 * When set to false, clears any Supabase auth tokens from localStorage so
 * closing the tab/browser signs the user out cleanly.
 */
export function setRememberMe(remember) {
  try {
    window.localStorage.setItem(REMEMBER_ME_KEY, remember ? 'true' : 'false');
    if (!remember) {
      const keysToRemove = [];
      for (let i = 0; i < window.localStorage.length; i += 1) {
        const key = window.localStorage.key(i);
        if (key && key.startsWith('sb-')) {
          keysToRemove.push(key);
        }
      }
      keysToRemove.forEach((key) => window.localStorage.removeItem(key));
    }
  } catch {
    // Ignore storage access errors in restricted browser contexts.
  }
}

/**
 * Adaptive Supabase Auth storage adapter:
 * - Remember Me ON  -> localStorage (survives browser restarts)
 * - Remember Me OFF -> sessionStorage (cleared when the tab/browser closes)
 */
export const adaptiveAuthStorage = {
  getItem(key) {
    try {
      if (getRememberMe()) {
        return (
          window.localStorage.getItem(key) ??
          window.sessionStorage.getItem(key)
        );
      }
      return window.sessionStorage.getItem(key);
    } catch {
      return null;
    }
  },
  setItem(key, value) {
    try {
      if (getRememberMe()) {
        window.localStorage.setItem(key, value);
        window.sessionStorage.removeItem(key);
      } else {
        window.sessionStorage.setItem(key, value);
        window.localStorage.removeItem(key);
      }
    } catch {
      // Ignore storage quota/access errors.
    }
  },
  removeItem(key) {
    try {
      window.localStorage.removeItem(key);
      window.sessionStorage.removeItem(key);
    } catch {
      // Ignore storage errors.
    }
  },
};

export const supabase = isSupabaseConfigured
  ? createClient(supabaseUrl, supabaseAnonKey, {
      auth: {
        storage: adaptiveAuthStorage,
        persistSession: true,
        autoRefreshToken: true,
        detectSessionInUrl: true,
      },
    })
  : null;
