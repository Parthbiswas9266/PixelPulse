import React from 'react';
import { fireEvent, render, screen, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

// Mock Supabase client so tests run deterministically offline without network calls
vi.mock('../lib/supabase', async () => {
  const actual = await vi.importActual('../lib/supabase');
  return {
    ...actual,
    isSupabaseConfigured: false,
    supabase: null,
  };
});

import App from '../App';

describe('PixelPulse App smoke tests', () => {
  beforeEach(() => {
    window.localStorage.clear();
    window.sessionStorage.clear();
    document.documentElement.classList.add('dark');
  });

  it('renders auth screen, enters sandbox mode, toggles theme, and navigates all 4 tabs', async () => {
    render(<App />);

    // Auth screen renders OAuth buttons, Remember me checkbox (default checked), and Sandbox CTA
    expect(screen.getByText(/Continue with Google/i)).toBeInTheDocument();
    expect(screen.getByText(/Continue with GitHub/i)).toBeInTheDocument();
    const rememberBox = screen.getByRole('checkbox');
    expect(rememberBox).toBeChecked();

    // Enter Sandbox mode
    fireEvent.click(screen.getByRole('button', { name: /Try Interactive Sandbox/i }));

    // Dashboard tab renders with SANDBOX pill and NO telemetry strip
    await waitFor(() => {
      expect(screen.getByText('Live Enclosure Preview')).toBeInTheDocument();
    });
    expect(screen.getByText('SANDBOX')).toBeInTheDocument();
    expect(screen.queryByText('WI-FI RSSI')).not.toBeInTheDocument();

    // Toggle Dark -> Light -> Dark theme
    const themeToggle = screen.getByRole('button', { name: /Switch to Light Mode/i });
    fireEvent.click(themeToggle);
    expect(document.documentElement.classList.contains('dark')).toBe(false);
    expect(window.localStorage.getItem('pixelpulse_theme')).toBe('light');

    fireEvent.click(screen.getByRole('button', { name: /Switch to Dark Mode/i }));
    expect(document.documentElement.classList.contains('dark')).toBe(true);
    expect(window.localStorage.getItem('pixelpulse_theme')).toBe('dark');

    // Navigate to Pixel Studio
    fireEvent.click(screen.getAllByRole('button', { name: /Pixel Studio/i })[0]);
    expect(screen.getByText('8×8 Interactive Canvas')).toBeInTheDocument();

    // Navigate to Devices & OTA — telemetry strip lives exclusively here
    fireEvent.click(screen.getAllByRole('button', { name: /Devices & OTA/i })[0]);
    expect(screen.getByText('Devices & Firmware OTA')).toBeInTheDocument();
    expect(screen.getByText('WI-FI RSSI')).toBeInTheDocument();
    expect(screen.getByText('OTA SLOT')).toBeInTheDocument();

    // Navigate to Settings
    fireEvent.click(screen.getAllByRole('button', { name: /Settings/i })[0]);
    expect(screen.getByText('Device & App Settings')).toBeInTheDocument();
  });
});
