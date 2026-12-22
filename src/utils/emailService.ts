import emailjs from '@emailjs/browser';
import { PERSONAL_INFO } from '../data/portfolioData.ts';
import { apiUrl } from './api.ts';

export interface EmailData {
  name: string;
  email: string;
  subject?: string;
  message: string;
  botField?: string;
}

export interface EmailJSConfig {
  serviceId: string;
  templateId: string;
  publicKey: string;
}

export interface DeliveryResult {
  success: boolean;
  emailDelivered: boolean;
  savedToInbox: boolean;
  method: string;
  message: string;
}

function isValidEmailJSValue(value: unknown): value is string {
  if (typeof value !== 'string') return false;
  const trimmed = value.trim();
  // Real EmailJS IDs/keys are non-numeric strings of realistic length
  return trimmed.length >= 5 && !/^\d+$/.test(trimmed);
}

export function getEmailJSConfig(): EmailJSConfig {
  const envService = import.meta.env.VITE_EMAILJS_SERVICE_ID as string | undefined;
  const envTemplate = import.meta.env.VITE_EMAILJS_TEMPLATE_ID as string | undefined;
  const envPublic = import.meta.env.VITE_EMAILJS_PUBLIC_KEY as string | undefined;

  return {
    serviceId: isValidEmailJSValue(envService) ? envService.trim() : '',
    templateId: isValidEmailJSValue(envTemplate) ? envTemplate.trim() : '',
    publicKey: isValidEmailJSValue(envPublic) ? envPublic.trim() : '',
  };
}

/**
 * Sends a contact message with honest delivery verification:
 * 1. Express backend (/api/contact) when reachable (preferred on full-stack hosting).
 * 2. EmailJS browser SDK (when VITE_EMAILJS_* env vars are configured — ideal on static hosts).
 * 3. FormSubmit AJAX fallback (only verified when HTTP 200 and success !== 'false').
 *
 * Throws an error if no channel actually delivered or stored the message.
 */
export async function sendContactMessage(data: EmailData): Promise<DeliveryResult> {
  // 1. Preferred: Express backend route (SMTP + FormSubmit + encrypted PostgreSQL/file inbox)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 12000);
    const res = await fetch(apiUrl('/api/contact'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      signal: controller.signal,
      body: JSON.stringify(data),
    });
    clearTimeout(timer);

    const json = (await res.json().catch(() => null)) as {
      success?: boolean;
      emailDelivered?: boolean;
      savedToInbox?: boolean;
      deliveredVia?: string;
      message?: string;
      error?: string;
    } | null;

    if (res.ok && json?.success) {
      return {
        success: true,
        emailDelivered: Boolean(json.emailDelivered),
        savedToInbox: Boolean(json.savedToInbox),
        method: json.deliveredVia || 'server',
        message:
          json.message ||
          (json.emailDelivered
            ? 'Your message was delivered successfully.'
            : 'Your message was saved securely in the encrypted inbox.'),
      };
    }

    // If the backend returned a clear validation or rate-limit error, surface it immediately
    if (res.status === 400 || res.status === 429) {
      const msg = json?.error || 'Please check your message details and try again.';
      const validationErr = new Error(msg);
      validationErr.name = 'ClientValidationError';
      throw validationErr;
    }
  } catch (err) {
    if (err instanceof Error && err.name === 'ClientValidationError') {
      throw err;
    }
    // Backend unavailable (e.g., static-only hosting) — continue to browser-side options
  }

  // 2. EmailJS browser SDK (if valid public keys are configured at build time)
  const emailConfig = getEmailJSConfig();
  if (emailConfig.serviceId && emailConfig.templateId && emailConfig.publicKey) {
    try {
      emailjs.init({ publicKey: emailConfig.publicKey });

      const templateParams = {
        from_name: data.name,
        from_email: data.email,
        reply_to: data.email,
        subject: data.subject || `Portfolio Message from ${data.name}`,
        message: data.message,
        to_email: PERSONAL_INFO.email,
      };

      await emailjs.send(emailConfig.serviceId, emailConfig.templateId, templateParams, {
        publicKey: emailConfig.publicKey,
      });

      return {
        success: true,
        emailDelivered: true,
        savedToInbox: false,
        method: 'emailjs',
        message: 'Your message was delivered via EmailJS.',
      };
    } catch {
      // Proceed to FormSubmit check
    }
  }

  // 3. FormSubmit AJAX fallback (only claim success when confirmed by JSON response)
  try {
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    const gatewayRes = await fetch(
      `https://formsubmit.co/ajax/${encodeURIComponent(PERSONAL_INFO.email)}`,
      {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        signal: controller.signal,
        body: JSON.stringify({
          name: data.name,
          email: data.email,
          _subject: data.subject || `Portfolio Message from ${data.name}`,
          message: data.message,
        }),
      }
    );
    clearTimeout(timer);

    if (gatewayRes.ok) {
      const json = (await gatewayRes.json().catch(() => null)) as { success?: string | boolean } | null;
      if (json && (json.success === true || json.success === 'true')) {
        return {
          success: true,
          emailDelivered: true,
          savedToInbox: false,
          method: 'formsubmit',
          message: 'Your message was delivered via FormSubmit.',
        };
      }
    }
  } catch {
    // Fall through to honest failure error
  }

  throw new Error('Could not send your message automatically right now. Please use the email app button or WhatsApp.');
}
