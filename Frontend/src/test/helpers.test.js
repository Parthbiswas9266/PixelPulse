import { beforeEach, describe, expect, it } from 'vitest';
import {
  REMEMBER_ME_KEY,
  adaptiveAuthStorage,
  getRememberMe,
  setRememberMe,
} from '../lib/supabase';
import {
  createEmptyFrame,
  decodeHex384ToFrame,
  encodeFrameToHex384,
  formatTimer,
  formatUptime,
  generatePairingCodeString,
} from '../utils/matrixPatterns';

describe('Remember Me storage adapter', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
  });

  it('defaults to remember me enabled and stores sessions in localStorage', () => {
    expect(getRememberMe()).toBe(true);
    adaptiveAuthStorage.setItem('sb-test-auth-token', 'token-local');

    expect(window.localStorage.getItem('sb-test-auth-token')).toBe('token-local');
    expect(window.sessionStorage.getItem('sb-test-auth-token')).toBeNull();
    expect(adaptiveAuthStorage.getItem('sb-test-auth-token')).toBe('token-local');
  });

  it('switches to sessionStorage and clears sb-* keys from localStorage when unchecked', () => {
    window.localStorage.setItem('sb-old-auth-token', 'stale');
    setRememberMe(false);

    expect(window.localStorage.getItem(REMEMBER_ME_KEY)).toBe('false');
    expect(getRememberMe()).toBe(false);
    expect(window.localStorage.getItem('sb-old-auth-token')).toBeNull();

    adaptiveAuthStorage.setItem('sb-new-auth-token', 'token-session');
    expect(window.sessionStorage.getItem('sb-new-auth-token')).toBe('token-session');
    expect(window.localStorage.getItem('sb-new-auth-token')).toBeNull();
    expect(adaptiveAuthStorage.getItem('sb-new-auth-token')).toBe('token-session');

    adaptiveAuthStorage.removeItem('sb-new-auth-token');
    expect(window.sessionStorage.getItem('sb-new-auth-token')).toBeNull();
  });
});

describe('Matrix & formatting helpers', () => {
  it('round-trips a 64-pixel frame to/from a 384-char RGB hex string', () => {
    const frame = createEmptyFrame();
    frame[0] = '#38bdf8';
    frame[27] = '#F43F5E';
    frame[63] = '#ffffff';

    const hex = encodeFrameToHex384(frame);
    expect(hex).toHaveLength(384);
    expect(hex).toMatch(/^[0-9a-f]{384}$/);

    const decoded = decodeHex384ToFrame(hex);
    expect(decoded).toHaveLength(64);
    expect(decoded[0]).toBe('#38bdf8');
    expect(decoded[27]).toBe('#f43f5e');
    expect(decoded[63]).toBe('#ffffff');
    expect(decoded[1]).toBe('');
  });

  it('generates pairing codes matching ^[A-Z0-9]{4}-[A-Z0-9]{4}$', () => {
    for (let i = 0; i < 20; i += 1) {
      expect(generatePairingCodeString()).toMatch(/^[A-Z0-9]{4}-[A-Z0-9]{4}$/);
    }
  });

  it('formats uptime and timers cleanly', () => {
    expect(formatUptime(4 * 86400 + 12 * 3600)).toBe('4d 12h');
    expect(formatUptime(3660)).toBe('1h 1m');
    expect(formatUptime(null)).toBe('—');
    expect(formatTimer(1500)).toBe('25:00');
    expect(formatTimer(65)).toBe('01:05');
  });
});
