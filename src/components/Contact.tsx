import React, { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Mail, Github, Linkedin, Instagram, Copy, Check, ArrowUpRight, Settings, CheckCircle2, AlertCircle } from 'lucide-react';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { sendEmailWithEmailJS, getEmailJSConfig, saveEmailJSConfig, EmailJSConfig } from '../utils/emailService.ts';
import { fadeInSlideUp, defaultViewport } from './MotionWrappers.tsx';
import { Magnetic } from './Magnetic.tsx';

export const Contact: React.FC = () => {
  const [formData, setFormData] = useState({
    name: '',
    email: '',
    subject: '',
    message: '',
  });
  const [honeypot, setHoneypot] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [statusMessage, setStatusMessage] = useState<{
    type: 'success' | 'error';
    text: string;
    details?: string;
  } | null>(null);
  const [copiedEmail, setCopiedEmail] = useState(false);

  const [showConfig, setShowConfig] = useState(false);
  const [emailConfig, setEmailConfig] = useState<EmailJSConfig>({
    serviceId: '',
    templateId: '',
    publicKey: '',
  });

  useEffect(() => {
    setEmailConfig(getEmailJSConfig());
  }, []);

  const handleSaveConfig = (e: React.FormEvent) => {
    e.preventDefault();
    saveEmailJSConfig(emailConfig);
    setShowConfig(false);
    setStatusMessage({
      type: 'success',
      text: 'Email settings saved.',
      details: 'Credentials are stored locally in your browser.',
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!formData.name || !formData.email || !formData.message) return;

    setIsSubmitting(true);
    setStatusMessage(null);

    try {
      const timeoutPromise = new Promise<{ success: boolean; method: string; message: string }>((_, reject) =>
        setTimeout(() => reject(new Error('Network request timed out')), 4500)
      );

      const result = await Promise.race([
        sendEmailWithEmailJS({ ...formData, botField: honeypot } as any, emailConfig),
        timeoutPromise,
      ]);

      if (result.success) {
        setStatusMessage({
          type: 'success',
          text: 'Message sent.',
          details: result.message || `Your note has been forwarded to ${PERSONAL_INFO.email}.`,
        });
        setFormData({ name: '', email: '', subject: '', message: '' });
        setHoneypot('');
      }
    } catch {
      const subject = encodeURIComponent(formData.subject || `Message from ${formData.name}`);
      const body = encodeURIComponent(
        `Hi Sudarshan,\n\nName: ${formData.name}\nEmail: ${formData.email}\n\nMessage:\n${formData.message}`
      );
      window.location.href = `mailto:${PERSONAL_INFO.email}?subject=${subject}&body=${body}`;

      setStatusMessage({
        type: 'success',
        text: 'Ready to send in your email app.',
        details: `Your default email client was opened with your message addressed to ${PERSONAL_INFO.email}.`,
      });
    } finally {
      setIsSubmitting(false);
    }
  };

  const copyEmail = () => {
    navigator.clipboard.writeText(PERSONAL_INFO.email);
    setCopiedEmail(true);
    setTimeout(() => setCopiedEmail(false), 2000);
  };

  const socials = [
    { label: 'GitHub', handle: 'github.com/sudarshanlama19', href: PERSONAL_INFO.socials.github, icon: Github },
    { label: 'LinkedIn', handle: 'in/sudarshan-lama', href: PERSONAL_INFO.socials.linkedin, icon: Linkedin },
    { label: 'Instagram', handle: '@_lama_sudarshan', href: PERSONAL_INFO.socials.instagram, icon: Instagram },
  ];

  return (
    <section
      id="contact"
      className="py-24 md:py-28 relative bg-[#0F182D] border-t border-[#F5F5F0]/[0.06] scroll-mt-10"
    >
      <div className="max-w-6xl mx-auto px-6 md:px-10">
        <motion.div
          initial="hidden"
          whileInView="visible"
          viewport={defaultViewport}
          variants={fadeInSlideUp}
          className="max-w-2xl mb-14"
        >
          <p className="text-sm font-medium text-[#B4A0FB] mb-2">
            Contact
          </p>
          <h2 className="text-3xl sm:text-4xl md:text-5xl font-display font-medium tracking-tight text-[#F5F5F0]">
            Get in touch
          </h2>
          <p className="mt-3 text-sm sm:text-base text-[#A8B3C8]">
            If you have a project idea, question, or just want to say hello, feel free to write directly.
          </p>
        </motion.div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-start">
          {/* Left Column: Direct Details */}
          <div className="lg:col-span-5 space-y-6">
            <div className="divide-y divide-[#F5F5F0]/[0.1] border-y border-[#F5F5F0]/[0.1]">
              <div className="py-4 flex items-center justify-between gap-3">
                <div className="min-w-0">
                  <span className="text-xs text-[#9AA6BD] block">Email</span>
                  <a
                    href={`mailto:${PERSONAL_INFO.email}`}
                    className="text-sm font-medium text-[#F5F5F0] hover:text-[#C4B5FD] transition-colors truncate block"
                  >
                    {PERSONAL_INFO.email}
                  </a>
                </div>
                <button
                  onClick={copyEmail}
                  className="p-2 rounded-lg text-[#A8B3C8] hover:text-[#F5F5F0] border border-[#F5F5F0]/15 hover:border-[#8B5CF6]/55 transition-colors cursor-pointer shrink-0"
                  title="Copy email"
                  aria-label="Copy email address"
                >
                  {copiedEmail ? <Check className="w-4 h-4 text-[#B4A0FB]" /> : <Copy className="w-4 h-4" />}
                </button>
              </div>

              <a
                href="https://wa.me/9779744690125"
                target="_blank"
                rel="noopener noreferrer"
                className="py-4 flex items-center justify-between gap-3 group"
              >
                <div>
                  <span className="text-xs text-[#9AA6BD] block">WhatsApp</span>
                  <span className="font-mono text-sm text-[#F5F5F0] group-hover:text-[#C4B5FD] transition-colors tabular-nums">
                    +977 9744690125
                  </span>
                </div>
                <ArrowUpRight className="w-4 h-4 text-[#9AA6BD] group-hover:text-[#B4A0FB] transition-colors" />
              </a>

              <div className="py-4">
                <span className="text-xs text-[#9AA6BD] block">Location</span>
                <span className="text-sm text-[#F5F5F0]">
                  Budhanilkantha, Kathmandu, Nepal
                </span>
              </div>
            </div>

            <div>
              <span className="text-xs text-[#9AA6BD] block mb-3">Profiles</span>
              <div className="space-y-1">
                {socials.map((item) => {
                  const Icon = item.icon;
                  return (
                    <a
                      key={item.label}
                      href={item.href}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="flex items-center justify-between py-2.5 px-3 -mx-3 rounded-lg hover:bg-[#F5F5F0]/[0.05] transition-colors group"
                    >
                      <span className="flex items-center gap-3 text-sm text-[#F5F5F0]">
                        <Icon className="w-4 h-4 text-[#B4A0FB]" />
                        <span>{item.label}</span>
                      </span>
                      <span className="text-xs text-[#9AA6BD] group-hover:text-[#CDD4E2] font-mono">
                        {item.handle}
                      </span>
                    </a>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Right Column: Clean Contact Form */}
          <div className="lg:col-span-7">
            <div className="p-6 sm:p-8 rounded-2xl bg-[#121D36] border border-[#F5F5F0]/[0.08]">
              <div className="flex items-center justify-between pb-4 mb-6 border-b border-[#F5F5F0]/[0.08]">
                <div className="flex items-center gap-2 text-sm font-medium text-[#F5F5F0]">
                  <Mail className="w-4 h-4 text-[#A78BFA]" />
                  <span>Send a direct message</span>
                </div>
                <button
                  onClick={() => setShowConfig(!showConfig)}
                  className="p-1.5 rounded-lg text-[#9AA6BD] hover:text-[#F5F5F0] transition-colors cursor-pointer"
                  title="Configure EmailJS delivery"
                  aria-label="Configure email delivery"
                >
                  <Settings className="w-4 h-4" />
                </button>
              </div>

              {showConfig && (
                <form onSubmit={handleSaveConfig} className="mb-6 p-4 rounded-xl bg-[#0B1221] border border-[#F5F5F0]/[0.12] space-y-3">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-medium text-[#F5F5F0]">EmailJS Settings</span>
                    <button
                      type="button"
                      onClick={() => setShowConfig(false)}
                      className="text-[#9AA6BD] hover:text-[#F5F5F0] cursor-pointer"
                    >
                      Close
                    </button>
                  </div>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
                    <input
                      type="text"
                      value={emailConfig.serviceId}
                      onChange={(e) => setEmailConfig({ ...emailConfig, serviceId: e.target.value })}
                      placeholder="Service ID"
                      className="w-full px-3 py-2 rounded-lg bg-[#121D36] border border-[#F5F5F0]/15 text-xs text-[#F5F5F0] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
                    />
                    <input
                      type="text"
                      value={emailConfig.templateId}
                      onChange={(e) => setEmailConfig({ ...emailConfig, templateId: e.target.value })}
                      placeholder="Template ID"
                      className="w-full px-3 py-2 rounded-lg bg-[#121D36] border border-[#F5F5F0]/15 text-xs text-[#F5F5F0] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
                    />
                    <input
                      type="text"
                      value={emailConfig.publicKey}
                      onChange={(e) => setEmailConfig({ ...emailConfig, publicKey: e.target.value })}
                      placeholder="Public Key"
                      className="w-full px-3 py-2 rounded-lg bg-[#121D36] border border-[#F5F5F0]/15 text-xs text-[#F5F5F0] placeholder-[#94A3B8] focus:outline-none focus:border-[#8B5CF6]"
                    />
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="submit"
                      className="px-3.5 py-1.5 bg-[#8B5CF6] hover:bg-[#7C3AED] text-[#F5F5F0] text-xs font-medium rounded-lg cursor-pointer"
                    >
                      Save
                    </button>
                  </div>
                </form>
              )}

              {statusMessage && (
                <div
                  className={`mb-5 p-4 rounded-xl border text-sm flex items-start gap-3 ${
                    statusMessage.type === 'success'
                      ? 'bg-[#172554]/70 border-[#8B5CF6]/40 text-[#F5F5F0]'
                      : 'bg-red-950/30 border-red-800/50 text-red-200'
                  }`}
                >
                  {statusMessage.type === 'success' ? (
                    <CheckCircle2 className="w-4 h-4 text-[#A78BFA] shrink-0 mt-0.5" />
                  ) : (
                    <AlertCircle className="w-4 h-4 text-red-400 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <p className="font-medium">{statusMessage.text}</p>
                    {statusMessage.details && (
                      <p className="text-xs mt-1 text-[#9BA5BA]">{statusMessage.details}</p>
                    )}
                  </div>
                </div>
              )}

              <form onSubmit={handleSubmit} className="space-y-4">
                <input
                  type="text"
                  name="botField"
                  value={honeypot}
                  onChange={(e) => setHoneypot(e.target.value)}
                  tabIndex={-1}
                  autoComplete="off"
                  className="hidden"
                  aria-hidden="true"
                />

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label htmlFor="user-name" className="text-xs font-medium text-[#CDD4E2] block mb-1.5">
                      Name
                    </label>
                    <input
                      id="user-name"
                      type="text"
                      required
                      value={formData.name}
                      onChange={(e) => setFormData({ ...formData, name: e.target.value })}
                      placeholder="Your name"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/18 text-[#F5F5F0] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#8B5CF6] transition-colors"
                    />
                  </div>

                  <div>
                    <label htmlFor="user-email" className="text-xs font-medium text-[#CDD4E2] block mb-1.5">
                      Email
                    </label>
                    <input
                      id="user-email"
                      type="email"
                      required
                      value={formData.email}
                      onChange={(e) => setFormData({ ...formData, email: e.target.value })}
                      placeholder="you@example.com"
                      className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/18 text-[#F5F5F0] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#8B5CF6] transition-colors"
                    />
                  </div>
                </div>

                <div>
                  <label htmlFor="user-subject" className="text-xs font-medium text-[#CDD4E2] block mb-1.5">
                    Subject
                  </label>
                  <input
                    id="user-subject"
                    type="text"
                    value={formData.subject}
                    onChange={(e) => setFormData({ ...formData, subject: e.target.value })}
                    placeholder="What is this about?"
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/18 text-[#F5F5F0] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#8B5CF6] transition-colors"
                  />
                </div>

                <div>
                  <label htmlFor="user-msg" className="text-xs font-medium text-[#CDD4E2] block mb-1.5">
                    Message
                  </label>
                  <textarea
                    id="user-msg"
                    rows={4}
                    required
                    value={formData.message}
                    onChange={(e) => setFormData({ ...formData, message: e.target.value })}
                    placeholder="Write your message..."
                    className="w-full px-3.5 py-2.5 rounded-lg bg-[#0B1221] border border-[#F5F5F0]/18 text-[#F5F5F0] placeholder-[#94A3B8] text-sm focus:outline-none focus:border-[#8B5CF6] transition-colors resize-none"
                  />
                </div>

                <div className="pt-1 flex flex-col sm:flex-row gap-3">
                  <Magnetic strength={0.14} className="flex-1">
                    <button
                      type="submit"
                      disabled={isSubmitting}
                      className="w-full py-3 px-5 bg-[#8B5CF6] hover:bg-[#7C3AED] active:scale-[0.98] disabled:opacity-50 text-[#F5F5F0] font-semibold rounded-lg text-sm transition-all cursor-pointer"
                    >
                      {isSubmitting ? 'Sending...' : 'Send message'}
                    </button>
                  </Magnetic>

                  <a
                    href={`https://wa.me/9779744690125${formData.message ? `?text=${encodeURIComponent(`Hi Sudarshan,\nName: ${formData.name || 'Friend'}\n\n${formData.message}`)}` : ''}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="py-3 px-5 rounded-lg bg-transparent hover:bg-[#F5F5F0]/[0.07] border border-[#F5F5F0]/20 hover:border-[#8B5CF6]/55 text-[#F5F5F0] text-sm font-medium transition-all text-center whitespace-nowrap"
                  >
                    WhatsApp instead
                  </a>
                </div>
              </form>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
};
