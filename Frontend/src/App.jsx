import React, { useCallback, useEffect, useRef, useState } from 'react';
import { AlertCircle } from 'lucide-react';
import { supabase } from './lib/supabase';
import { useTheme } from './hooks/useTheme';
import { useDeviceState } from './hooks/useDeviceState';
import { useViewerHeartbeat } from './hooks/useViewerHeartbeat';
import { Header } from './components/Header';
import { AuthScreen } from './components/AuthScreen';
import { DashboardTab } from './components/DashboardTab';
import { PixelStudioTab } from './components/PixelStudioTab';
import { DevicesOtaTab } from './components/DevicesOtaTab';
import { SettingsTab } from './components/SettingsTab';
import { PairingModal } from './components/PairingModal';
import { FactoryResetModal } from './components/FactoryResetModal';
import { Toast } from './components/Toast';

export default function App() {
  const { isDark, toggleTheme } = useTheme();
  const [session, setSession] = useState(null);
  const [authReady, setAuthReady] = useState(!supabase);
  const [sandboxMode, setSandboxMode] = useState(false);
  const [activeTab, setActiveTab] = useState('dashboard');
  const [diffuserOn, setDiffuserOn] = useState(true);
  const [pairingOpen, setPairingOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);
  const [toast, setToast] = useState(null);
  const toastTimerRef = useRef(null);

  const showToast = useCallback((message, type = 'info') => {
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    setToast({ message, type, id: Date.now() });
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 2800);
  }, []);

  // Hydrate Supabase Auth session and listen for sign-in / sign-out events
  useEffect(() => {
    if (!supabase) {
      setAuthReady(true);
      return undefined;
    }

    let active = true;
    supabase.auth.getSession().then(({ data }) => {
      if (!active) return;
      setSession(data?.session ?? null);
      if (data?.session) setSandboxMode(false);
      setAuthReady(true);
    });

    const { data: listener } = supabase.auth.onAuthStateChange((_event, nextSession) => {
      setSession(nextSession ?? null);
      if (nextSession) {
        setSandboxMode(false);
      }
    });

    return () => {
      active = false;
      listener?.subscription?.unsubscribe();
    };
  }, []);

  const isAuthenticated = Boolean(session);
  const isSandbox = !isAuthenticated && sandboxMode;

  const {
    device,
    slots,
    syncError,
    aiQuotaLeft,
    otaProgress,
    updateDeviceState,
    pushAnimationSlot,
    createPairingCode,
    generateAiAnimation,
    deployOtaUpdate,
    requestFactoryReset,
  } = useDeviceState({ isSandbox, session, showToast });

  // Simplified Adaptive Polling Heartbeat (3 s active / 2 min idle, no night mode)
  useViewerHeartbeat({
    enabled: isAuthenticated && !isSandbox && Boolean(device.id),
    deviceId: device.id,
  });

  const handleSignOut = async () => {
    if (supabase) {
      await supabase.auth.signOut();
    }
    setSession(null);
    setSandboxMode(false);
    setActiveTab('dashboard');
    showToast('Signed out successfully');
  };

  if (!authReady) {
    return (
      <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b1120] flex items-center justify-center">
        <div className="w-8 h-8 rounded-full border-2 border-sky-500 border-t-transparent animate-spin" />
      </div>
    );
  }

  // Show Login Screen if unauthenticated and not in explicit Sandbox demo mode
  if (!isAuthenticated && !isSandbox) {
    return (
      <>
        <AuthScreen
          isDark={isDark}
          onToggleTheme={toggleTheme}
          onEnterSandbox={() => {
            setSandboxMode(true);
            showToast('Entered interactive Sandbox demo mode');
          }}
          showToast={showToast}
        />
        <Toast toast={toast} />
      </>
    );
  }

  return (
    <div className="min-h-screen bg-[#f8fafc] dark:bg-[#0b1120] text-slate-900 dark:text-white flex flex-col">
      <Header
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        isDark={isDark}
        onToggleTheme={toggleTheme}
        isSandbox={isSandbox}
        isOnline={device.online}
        isAuthenticated={isAuthenticated}
        hasDevice={Boolean(device.id)}
        onSignOut={handleSignOut}
        onOpenAuth={() => setSandboxMode(false)}
      />

      <main className="flex-1 w-full max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-7">
        {/* Non-blocking notice if authenticated Supabase tables aren't provisioned yet */}
        {isAuthenticated && syncError && (
          <div className="mb-5 flex items-start gap-2.5 p-3.5 rounded-xl border border-amber-300/80 dark:border-amber-500/30 bg-amber-50 dark:bg-amber-500/10 text-xs text-amber-800 dark:text-amber-300">
            <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{syncError}</span>
          </div>
        )}

        {activeTab === 'dashboard' && (
          <DashboardTab
            device={device}
            slots={slots}
            diffuserOn={diffuserOn}
            onToggleDiffuser={() => setDiffuserOn((d) => !d)}
            onUpdateDevice={updateDeviceState}
            onEditInStudio={() => setActiveTab('studio')}
            showToast={showToast}
          />
        )}

        {activeTab === 'studio' && (
          <PixelStudioTab
            slots={slots}
            initialSlotId={device.activeSlot}
            diffuserOn={diffuserOn}
            onToggleDiffuser={() => setDiffuserOn((d) => !d)}
            brightness={device.brightness}
            aiQuotaLeft={aiQuotaLeft}
            isSandbox={isSandbox}
            onPushSlot={pushAnimationSlot}
            onGenerateAi={generateAiAnimation}
            showToast={showToast}
          />
        )}

        {activeTab === 'devices' && (
          <DevicesOtaTab
            device={device}
            otaProgress={otaProgress}
            onOpenPairing={() => setPairingOpen(true)}
            onDeployOta={deployOtaUpdate}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsTab
            device={device}
            session={session}
            isSandbox={isSandbox}
            onUpdateDevice={updateDeviceState}
            onOpenFactoryReset={() => setResetOpen(true)}
            onSignOut={handleSignOut}
            onOpenAuth={() => setSandboxMode(false)}
          />
        )}
      </main>

      <PairingModal
        isOpen={pairingOpen}
        onClose={() => setPairingOpen(false)}
        onCreateCode={createPairingCode}
        isSandbox={isSandbox}
        showToast={showToast}
      />

      <FactoryResetModal
        isOpen={resetOpen}
        onClose={() => setResetOpen(false)}
        onConfirm={requestFactoryReset}
      />

      <Toast toast={toast} />
    </div>
  );
}
