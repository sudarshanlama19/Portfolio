import React, { useState, useEffect } from 'react';
import { Lock, KeyRound, Check, X, ShieldAlert, ShieldCheck, Loader2, ServerOff } from 'lucide-react';
import { useOwner } from '../context/OwnerContext.tsx';

interface OwnerAuthModalProps {
  onSuccess?: () => void;
}

export const OwnerAuthModal: React.FC<OwnerAuthModalProps> = ({ onSuccess }) => {
  const {
    isAuthModalOpen,
    closeAuthModal,
    authStatus,
    login,
    setupPassword,
    refreshAuthStatus,
  } = useOwner();

  const [passwordInput, setPasswordInput] = useState('');
  const [confirmInput, setConfirmInput] = useState('');
  const [errorMsg, setErrorMsg] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);

  useEffect(() => {
    if (isAuthModalOpen) {
      setErrorMsg('');
      setPasswordInput('');
      setConfirmInput('');
      void refreshAuthStatus();
    }
  }, [isAuthModalOpen, refreshAuthStatus]);

  if (!isAuthModalOpen) return null;

  const isSetupMode = authStatus.backendAvailable && authStatus.setupRequired;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!authStatus.backendAvailable) {
      setErrorMsg('Owner sign-in requires the live Express backend API.');
      return;
    }

    if (!passwordInput.trim()) {
      setErrorMsg('Please enter a password.');
      return;
    }

    if (isSetupMode) {
      if (passwordInput.trim().length < 10) {
        setErrorMsg('Choose a strong password of at least 10 characters.');
        return;
      }
      if (passwordInput !== confirmInput) {
        setErrorMsg('Passwords do not match.');
        return;
      }
    }

    setIsSubmitting(true);
    setErrorMsg('');

    try {
      const result = isSetupMode
        ? await setupPassword(passwordInput)
        : await login(passwordInput);

      if (result.ok) {
        setPasswordInput('');
        setConfirmInput('');
        if (onSuccess) onSuccess();
      } else {
        setErrorMsg(result.error || 'Authentication failed.');
      }
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="auth-modal-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={closeAuthModal}
    >
      <div
        className="relative w-full max-w-md bg-[#121D36] border border-[#F5F5F0]/15 rounded-2xl p-6 sm:p-8 shadow-2xl text-[#F5F5F0]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between pb-4 border-b border-[#F5F5F0]/10">
          <div className="flex items-center gap-2.5">
            <div className="p-2 rounded-xl bg-[#172554] border border-[#8B5CF6]/40 text-[#B4A0FB]">
              {isSetupMode ? <ShieldCheck className="w-5 h-5" /> : <Lock className="w-5 h-5" />}
            </div>
            <div>
              <span className="text-[11px] font-medium tracking-wider uppercase text-[#B4A0FB]">
                {isSetupMode ? 'First-Run Setup' : 'Owner Verification'}
              </span>
              <h3 id="auth-modal-title" className="text-lg font-display font-medium text-[#F5F5F0]">
                {isSetupMode ? 'Create Owner Password' : 'Owner Sign In'}
              </h3>
            </div>
          </div>
          <button
            onClick={closeAuthModal}
            className="p-1.5 rounded-lg text-[#9AA6BD] hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/5 transition-colors cursor-pointer"
            aria-label="Close"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Status Info */}
        <div className="my-5 space-y-3">
          {!authStatus.checked ? (
            <div className="p-3 rounded-xl bg-[#0B1221] border border-[#F5F5F0]/10 text-xs text-[#CDD4E2] flex items-center gap-2">
              <Loader2 className="w-4 h-4 text-[#B4A0FB] animate-spin shrink-0" />
              <span>Checking backend authentication status...</span>
            </div>
          ) : !authStatus.backendAvailable ? (
            <div className="p-3 rounded-xl bg-amber-950/35 border border-amber-700/45 text-xs text-amber-200 flex items-start gap-2.5">
              <ServerOff className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                The Express backend is currently unreachable. On static-only hosting (such as GitHub Pages), owner login and inbox management are disabled until <code className="font-mono">VITE_API_BASE_URL</code> points to your running API server.
              </span>
            </div>
          ) : isSetupMode ? (
            <p className="text-xs sm:text-sm text-[#CDD4E2] leading-relaxed">
              No owner password has been set yet. Create one now to lock owner tools (it will be hashed with <code className="font-mono text-[#B4A0FB]">scrypt</code> on the server). Setting <code className="font-mono text-[#B4A0FB]">OWNER_PASSWORD</code> in your host environment overrides this fallback at any time.
            </p>
          ) : (
            <p className="text-xs sm:text-sm text-[#CDD4E2] leading-relaxed">
              Sign in to manage your profile photo and review encrypted contact inbox messages. Sessions are verified server-side and kept only in memory.
            </p>
          )}
        </div>

        {/* Form */}
        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="owner-password-input" className="text-xs font-medium text-[#CDD4E2] block mb-1.5">
              {isSetupMode ? 'New Owner Password' : 'Owner Password'}
            </label>
            <div className="relative">
              <input
                id="owner-password-input"
                type="password"
                autoComplete={isSetupMode ? 'new-password' : 'current-password'}
                autoFocus
                disabled={!authStatus.backendAvailable || isSubmitting}
                value={passwordInput}
                onChange={(e) => {
                  setPasswordInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder={isSetupMode ? 'Minimum 10 characters' : 'Enter owner password'}
                className="w-full px-4 py-2.5 pl-10 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/20 text-sm text-[#F5F5F0] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6] disabled:opacity-50"
              />
              <KeyRound className="w-4 h-4 text-[#9AA6BD] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
            </div>
          </div>

          {isSetupMode && (
            <div>
              <label htmlFor="owner-password-confirm" className="text-xs font-medium text-[#CDD4E2] block mb-1.5">
                Confirm Password
              </label>
              <input
                id="owner-password-confirm"
                type="password"
                autoComplete="new-password"
                disabled={isSubmitting}
                value={confirmInput}
                onChange={(e) => {
                  setConfirmInput(e.target.value);
                  setErrorMsg('');
                }}
                placeholder="Re-enter password"
                className="w-full px-4 py-2.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/20 text-sm text-[#F5F5F0] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6] disabled:opacity-50"
              />
            </div>
          )}

          {errorMsg && (
            <div className="p-2.5 rounded-lg bg-red-950/40 border border-red-800/60 text-red-200 text-xs flex items-center gap-2">
              <ShieldAlert className="w-4 h-4 shrink-0" />
              <span>{errorMsg}</span>
            </div>
          )}

          <div className="pt-2 flex items-center justify-end gap-2.5">
            <button
              type="button"
              onClick={closeAuthModal}
              className="px-4 py-2 rounded-lg text-xs font-medium text-[#A8B3C8] hover:text-[#F5F5F0] transition-colors cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={!authStatus.backendAvailable || isSubmitting || !authStatus.checked}
              className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-45 text-[#F5F5F0] text-xs font-semibold transition-all active:scale-95 cursor-pointer"
            >
              {isSubmitting ? <Loader2 className="w-4 h-4 animate-spin" /> : <Check className="w-4 h-4" />}
              <span>{isSetupMode ? 'Set Password & Sign In' : 'Sign In'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
