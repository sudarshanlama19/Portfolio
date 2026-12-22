import React, { useState, useEffect, useCallback, useRef } from 'react';
import {
  X,
  LogOut,
  Image as ImageIcon,
  Inbox,
  Server,
  Upload,
  RotateCcw,
  Trash2,
  Loader2,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
} from 'lucide-react';
import { useOwner } from '../context/OwnerContext.tsx';
import { apiUrl } from '../utils/api.ts';
import { compressImage, saveProfilePhoto, resetProfilePhoto } from '../utils/imageStorage.ts';
import { PERSONAL_INFO } from '../data/portfolioData.ts';

interface OwnerDashboardModalProps {
  profilePhoto: string;
  onProfilePhotoChange: (nextPhoto: string) => void;
}

interface InboxMessage {
  id: string;
  name: string;
  email: string;
  maskedEmail: string;
  subject: string;
  message: string | null;
  decryptionAvailable: boolean;
  deliveredVia: string;
  timestamp: string;
}

interface HealthInfo {
  status: string;
  storage: string;
  persistentStorage: boolean;
  aiConfigured: boolean;
  emailConfigured: boolean;
  serverTime: string;
}

export const OwnerDashboardModal: React.FC<OwnerDashboardModalProps> = ({
  profilePhoto,
  onProfilePhotoChange,
}) => {
  const { isOwner, isDashboardOpen, closeDashboard, sessionToken, authExpiresAt, logout } = useOwner();

  const [activeTab, setActiveTab] = useState<'photo' | 'inbox' | 'status'>('photo');
  const [previewPhoto, setPreviewPhoto] = useState<string | null>(null);
  const [photoStatus, setPhotoStatus] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [isSavingPhoto, setIsSavingPhoto] = useState(false);

  const [messages, setMessages] = useState<InboxMessage[]>([]);
  const [isLoadingInbox, setIsLoadingInbox] = useState(false);
  const [inboxError, setInboxError] = useState('');

  const [health, setHealth] = useState<HealthInfo | null>(null);
  const [isLoadingHealth, setIsLoadingHealth] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);

  const loadInbox = useCallback(async () => {
    if (!sessionToken) return;
    setIsLoadingInbox(true);
    setInboxError('');
    try {
      const res = await fetch(apiUrl('/api/contact/messages'), {
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.status === 401) {
        await logout();
        return;
      }
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        throw new Error(data?.error || 'Could not load inbox messages.');
      }
      setMessages(Array.isArray(data.messages) ? data.messages : []);
    } catch (err) {
      setInboxError((err as Error).message || 'Could not load inbox messages.');
    } finally {
      setIsLoadingInbox(false);
    }
  }, [sessionToken, logout]);

  const loadHealth = useCallback(async () => {
    setIsLoadingHealth(true);
    try {
      const res = await fetch(apiUrl('/api/health'));
      if (res.ok) {
        setHealth(await res.json());
      }
    } catch {
      setHealth(null);
    } finally {
      setIsLoadingHealth(false);
    }
  }, []);

  useEffect(() => {
    if (!isDashboardOpen || !isOwner) return;
    setPhotoStatus(null);
    setPreviewPhoto(null);
    if (activeTab === 'inbox') {
      void loadInbox();
    } else if (activeTab === 'status') {
      void loadHealth();
    }
  }, [isDashboardOpen, isOwner, activeTab, loadInbox, loadHealth]);

  if (!isDashboardOpen || !isOwner || !sessionToken) return null;

  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setPhotoStatus(null);

    if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) {
      setPhotoStatus({ type: 'error', text: 'Select a PNG, JPEG, or WebP image file.' });
      return;
    }

    if (file.size > 6 * 1024 * 1024) {
      setPhotoStatus({ type: 'error', text: 'Image must be 6 MB or smaller before optimization.' });
      return;
    }

    try {
      const optimized = await compressImage(file, 900);
      setPreviewPhoto(optimized);
    } catch (err) {
      setPhotoStatus({ type: 'error', text: (err as Error).message || 'Could not process image.' });
    }
  };

  const handleSavePhoto = async () => {
    if (!previewPhoto || !sessionToken) return;
    setIsSavingPhoto(true);
    setPhotoStatus(null);
    try {
      const result = await saveProfilePhoto(previewPhoto, sessionToken);
      onProfilePhotoChange(previewPhoto);
      setPreviewPhoto(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setPhotoStatus({
        type: 'success',
        text: `Saved to persistent ${result.storage === 'postgres' ? 'PostgreSQL' : 'server'} storage.`,
      });
    } catch (err) {
      setPhotoStatus({ type: 'error', text: (err as Error).message || 'Upload failed.' });
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const handleResetPhoto = async () => {
    if (!sessionToken) return;
    setIsSavingPhoto(true);
    setPhotoStatus(null);
    try {
      await resetProfilePhoto(sessionToken);
      onProfilePhotoChange(PERSONAL_INFO.profileImage);
      setPreviewPhoto(null);
      if (fileInputRef.current) fileInputRef.current.value = '';
      setPhotoStatus({ type: 'success', text: 'Reset to default bundled portfolio photo.' });
    } catch (err) {
      setPhotoStatus({ type: 'error', text: (err as Error).message || 'Reset failed.' });
    } finally {
      setIsSavingPhoto(false);
    }
  };

  const handleDeleteMessage = async (id: string) => {
    if (!sessionToken) return;
    try {
      const res = await fetch(apiUrl(`/api/contact/messages/${encodeURIComponent(id)}`), {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${sessionToken}` },
      });
      if (res.ok) {
        setMessages((prev) => prev.filter((m) => m.id !== id));
      }
    } catch {
      setInboxError('Could not delete message right now.');
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="owner-dashboard-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/85 backdrop-blur-md"
      onClick={closeDashboard}
    >
      <div
        className="relative w-full max-w-2xl max-h-[88vh] bg-[#121D36] border border-[#F5F5F0]/15 rounded-2xl shadow-2xl text-[#F5F5F0] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 bg-[#0B1221] border-b border-[#F5F5F0]/10 flex items-center justify-between gap-4 shrink-0">
          <div>
            <span className="text-[11px] font-medium uppercase tracking-wider text-[#B4A0FB]">
              Authenticated Session
            </span>
            <h3 id="owner-dashboard-title" className="text-lg font-display font-medium text-[#F5F5F0]">
              Owner Dashboard
            </h3>
          </div>

          <div className="flex items-center gap-2">
            <button
              onClick={() => void logout()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#172554] hover:bg-red-950/60 border border-[#F5F5F0]/15 text-xs text-[#CDD4E2] hover:text-red-200 transition-colors cursor-pointer"
            >
              <LogOut className="w-3.5 h-3.5" />
              <span>Sign Out</span>
            </button>
            <button
              onClick={closeDashboard}
              aria-label="Close dashboard"
              className="p-1.5 rounded-lg text-[#9AA6BD] hover:text-[#F5F5F0] hover:bg-[#F5F5F0]/5 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* Tabs */}
        <div className="px-6 pt-3 border-b border-[#F5F5F0]/10 flex items-center gap-2 shrink-0">
          {[
            { id: 'photo' as const, label: 'Profile Photo', icon: ImageIcon },
            { id: 'inbox' as const, label: 'Inbox', icon: Inbox },
            { id: 'status' as const, label: 'System Status', icon: Server },
          ].map((tab) => {
            const Icon = tab.icon;
            const active = activeTab === tab.id;
            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id)}
                className={`inline-flex items-center gap-1.5 px-3.5 py-2.5 text-xs font-medium border-b-2 transition-colors cursor-pointer ${
                  active
                    ? 'border-[#8B5CF6] text-[#F5F5F0]'
                    : 'border-transparent text-[#9AA6BD] hover:text-[#CDD4E2]'
                }`}
              >
                <Icon className="w-3.5 h-3.5" />
                <span>{tab.label}</span>
              </button>
            );
          })}
        </div>

        {/* Content */}
        <div className="p-6 overflow-y-auto flex-1 space-y-5">
          {activeTab === 'photo' && (
            <div className="space-y-5">
              <div className="flex flex-col sm:flex-row items-center gap-6">
                <div className="w-28 h-28 rounded-2xl overflow-hidden border border-[#8B5CF6]/60 bg-[#0B1221] shrink-0">
                  <img
                    src={previewPhoto || profilePhoto}
                    alt="Profile preview"
                    className="w-full h-full object-cover"
                  />
                </div>
                <div className="space-y-2 text-center sm:text-left">
                  <p className="text-sm font-medium text-[#F5F5F0]">
                    {previewPhoto ? 'Preview ready to save' : 'Current live profile photo'}
                  </p>
                  <p className="text-xs text-[#A8B3C8] leading-relaxed">
                    Accepts PNG (preserves transparency), JPEG, or WebP up to 4 MB after optimization. Stored server-side in PostgreSQL when configured.
                  </p>
                  <div className="pt-2 flex flex-wrap justify-center sm:justify-start gap-2">
                    <input
                      ref={fileInputRef}
                      type="file"
                      accept="image/png,image/jpeg,image/webp"
                      onChange={handleFileSelect}
                      className="hidden"
                      id="owner-photo-file"
                    />
                    <label
                      htmlFor="owner-photo-file"
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#172554] hover:bg-[#1E2E5C] border border-[#F5F5F0]/15 text-xs font-medium text-[#F5F5F0] cursor-pointer"
                    >
                      <Upload className="w-3.5 h-3.5 text-[#B4A0FB]" />
                      <span>Choose Image</span>
                    </label>
                    {previewPhoto && (
                      <button
                        onClick={handleSavePhoto}
                        disabled={isSavingPhoto}
                        className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#8B5CF6] hover:bg-[#7C3AED] disabled:opacity-50 text-xs font-semibold text-[#F5F5F0] cursor-pointer"
                      >
                        {isSavingPhoto ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <CheckCircle2 className="w-3.5 h-3.5" />}
                        <span>Save Photo</span>
                      </button>
                    )}
                    <button
                      onClick={handleResetPhoto}
                      disabled={isSavingPhoto}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-transparent hover:bg-[#F5F5F0]/[0.06] border border-[#F5F5F0]/15 text-xs text-[#CDD4E2] cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>Reset Default</span>
                    </button>
                  </div>
                </div>
              </div>

              {photoStatus && (
                <div
                  className={`p-3 rounded-lg border text-xs flex items-center gap-2 ${
                    photoStatus.type === 'success'
                      ? 'bg-[#172554]/70 border-[#8B5CF6]/45 text-[#F5F5F0]'
                      : 'bg-red-950/40 border-red-800/60 text-red-200'
                  }`}
                >
                  {photoStatus.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#B4A0FB] shrink-0" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0" />
                  )}
                  <span>{photoStatus.text}</span>
                </div>
              )}
            </div>
          )}

          {activeTab === 'inbox' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#A8B3C8]">
                  Encrypted contact messages ({messages.length})
                </p>
                <button
                  onClick={() => void loadInbox()}
                  disabled={isLoadingInbox}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/12 text-xs text-[#CDD4E2] hover:text-[#F5F5F0] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingInbox ? 'animate-spin' : ''}`} />
                  <span>Refresh</span>
                </button>
              </div>

              {inboxError && (
                <div className="p-3 rounded-lg bg-red-950/40 border border-red-800/60 text-red-200 text-xs">
                  {inboxError}
                </div>
              )}

              {isLoadingInbox ? (
                <div className="py-10 text-center text-xs text-[#9AA6BD] flex items-center justify-center gap-2">
                  <Loader2 className="w-4 h-4 animate-spin text-[#B4A0FB]" />
                  <span>Loading inbox...</span>
                </div>
              ) : messages.length === 0 ? (
                <div className="py-10 text-center text-xs text-[#9AA6BD] border border-dashed border-[#F5F5F0]/12 rounded-xl">
                  No messages stored yet.
                </div>
              ) : (
                <div className="space-y-3">
                  {messages.map((msg) => (
                    <div
                      key={msg.id}
                      className="p-4 rounded-xl bg-[#0B1221] border border-[#F5F5F0]/10 space-y-2"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="min-w-0">
                          <p className="text-sm font-medium text-[#F5F5F0] truncate">
                            {msg.subject || 'Portfolio Inquiry'}
                          </p>
                          <p className="text-xs text-[#9AA6BD] font-mono truncate">
                            {msg.name} · {msg.email}
                          </p>
                        </div>
                        <button
                          onClick={() => void handleDeleteMessage(msg.id)}
                          className="p-1.5 rounded-lg text-[#9AA6BD] hover:text-red-300 hover:bg-red-950/40 transition-colors cursor-pointer shrink-0"
                          aria-label="Delete message"
                          title="Delete message"
                        >
                          <Trash2 className="w-3.5 h-3.5" />
                        </button>
                      </div>

                      <p className="text-xs text-[#CDD4E2] whitespace-pre-wrap leading-relaxed">
                        {msg.decryptionAvailable
                          ? msg.message
                          : 'Encrypted with a previous CONTACT_SECRET key — cannot decrypt with the current runtime key.'}
                      </p>

                      <div className="flex items-center justify-between text-[11px] text-[#9AA6BD] font-mono pt-1 border-t border-[#F5F5F0]/[0.06]">
                        <span>via {msg.deliveredVia}</span>
                        <span>{new Date(msg.timestamp).toLocaleString()}</span>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}

          {activeTab === 'status' && (
            <div className="space-y-4">
              <div className="flex items-center justify-between">
                <p className="text-xs text-[#A8B3C8]">Live backend diagnostics</p>
                <button
                  onClick={() => void loadHealth()}
                  disabled={isLoadingHealth}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/12 text-xs text-[#CDD4E2] hover:text-[#F5F5F0] cursor-pointer"
                >
                  <RefreshCw className={`w-3.5 h-3.5 ${isLoadingHealth ? 'animate-spin' : ''}`} />
                  <span>Check</span>
                </button>
              </div>

              <dl className="divide-y divide-[#F5F5F0]/10 border-y border-[#F5F5F0]/10 text-xs">
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#9AA6BD]">Storage mode</dt>
                  <dd className="font-mono text-[#F5F5F0]">
                    {health ? (health.storage === 'postgres' ? 'PostgreSQL (persistent)' : 'Local file store') : 'Unknown'}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#9AA6BD]">Gemini AI configured</dt>
                  <dd className="font-mono text-[#F5F5F0]">
                    {health ? (health.aiConfigured ? 'Yes (server-side)' : 'No (using quick summary fallback)') : 'Unknown'}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#9AA6BD]">SMTP configured</dt>
                  <dd className="font-mono text-[#F5F5F0]">
                    {health ? (health.emailConfigured ? 'Yes' : 'No (FormSubmit / inbox fallback)') : 'Unknown'}
                  </dd>
                </div>
                <div className="py-3 flex justify-between gap-4">
                  <dt className="text-[#9AA6BD]">Session expires</dt>
                  <dd className="font-mono text-[#F5F5F0]">
                    {authExpiresAt ? new Date(authExpiresAt).toLocaleString() : 'Active'}
                  </dd>
                </div>
              </dl>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
