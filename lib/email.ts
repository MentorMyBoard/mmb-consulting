/**
 * Email service — Brevo (formerly Sendinblue) transactional email.
 *
 * Uses Brevo's REST API directly via fetch — no SDK dependency.
 *   - Contact submission: notification to the business inbox + confirmation to the submitter
 *   - Go for IPO lead: notification to the business inbox
 *   - Newsletter sign-up: welcome email with an unsubscribe link
 */
import { render } from '@react-email/components';
import ContactNotification from '../emails/ContactNotification';
import ContactConfirmation from '../emails/ContactConfirmation';
import { siteConfig } from '../content/site';
import { escapeHtml } from './sanitize';

const BREVO_API_KEY   = process.env.BREVO_API_KEY;
const EMAIL_FROM      = process.env.EMAIL_FROM || 'MentorMyBoard <no-reply@mentormyboard.com>';
const EMAIL_TO_BIZ    = process.env.EMAIL_TO_BUSINESS || siteConfig.contact.email;
const EMAIL_CC        = process.env.EMAIL_CC_INTERNAL;

if (!BREVO_API_KEY) {
  console.warn('[email] BREVO_API_KEY is not set — emails will be logged to console, not sent.');
}

/** Parse "Name <email>" or plain "email" into { name, email } */
function parseSender(raw: string): { name: string; email: string } {
  const m = raw.match(/^(.+?)\s*<(.+?)>$/);
  return m ? { name: m[1].trim(), email: m[2].trim() } : { name: raw, email: raw };
}

type SendParams = {
  to: string;
  toName?: string;
  replyTo?: string;
  cc?: string;
  subject: string;
  html: string;
  refId?: string;
  headers?: Record<string, string>;
};

async function sendBrevoEmail(p: SendParams): Promise<{ ok: boolean; error?: string }> {
  if (!BREVO_API_KEY) return { ok: true }; // dev fallback — already logged above

  const sender = parseSender(EMAIL_FROM);

  const body: Record<string, unknown> = {
    sender,
    to:      [{ email: p.to, name: p.toName ?? p.to }],
    subject: p.subject,
    htmlContent: p.html,
  };

  if (p.replyTo) body.replyTo = { email: p.replyTo };
  if (p.cc)      body.cc      = [{ email: p.cc }];
  const headers = { ...p.headers, ...(p.refId ? { 'X-Entity-Ref-ID': p.refId } : {}) };
  if (Object.keys(headers).length) body.headers = headers;

  try {
    const res = await fetch('https://api.brevo.com/v3/smtp/email', {
      method: 'POST',
      headers: {
        'api-key': BREVO_API_KEY,
        'Content-Type': 'application/json',
        'Accept': 'application/json',
      },
      body: JSON.stringify(body),
    });

    if (!res.ok) {
      const text = await res.text();
      return { ok: false, error: `Brevo ${res.status}: ${text}` };
    }
    return { ok: true };
  } catch (err) {
    return { ok: false, error: String(err) };
  }
}

export type ContactPayload = {
  id: string;
  name: string;
  email: string;
  company: string;
  phone: string;
  requirement: string;
  message: string;
  submittedAt: Date;
};

export async function sendContactEmails(payload: ContactPayload): Promise<{
  notification: { ok: boolean; error?: string };
  confirmation: { ok: boolean; error?: string };
}> {
  const [notificationHtml, confirmationHtml] = await Promise.all([
    render(ContactNotification({ ...payload })),
    render(ContactConfirmation({ name: payload.name, requirement: payload.requirement })),
  ]);

  // Dev mode — no API key
  if (!BREVO_API_KEY) {
    console.log('\n--- [DEV EMAIL] Business notification ---');
    console.log({ to: EMAIL_TO_BIZ, subject: `New Inquiry — ${payload.requirement} — ${payload.name}`, payload });
    console.log('--- [DEV EMAIL] User confirmation ---');
    console.log({ to: payload.email, subject: `We've received your inquiry — ${siteConfig.name}` });
    return { notification: { ok: true }, confirmation: { ok: true } };
  }

  const [notificationResult, confirmationResult] = await Promise.allSettled([
    sendBrevoEmail({
      to:      EMAIL_TO_BIZ,
      toName:  'MentorMyBoard Team',
      replyTo: payload.email,
      cc:      EMAIL_CC,
      subject: `New Inquiry — ${payload.requirement} — ${payload.name}`,
      html:    notificationHtml,
      refId:   payload.id,
    }),
    sendBrevoEmail({
      to:      payload.email,
      toName:  payload.name,
      subject: `We've received your inquiry — ${siteConfig.name}`,
      html:    confirmationHtml,
      refId:   payload.id,
    }),
  ]);

  const notification = notificationResult.status === 'fulfilled'
    ? notificationResult.value
    : { ok: false, error: String(notificationResult.reason) };

  const confirmation = confirmationResult.status === 'fulfilled'
    ? confirmationResult.value
    : { ok: false, error: String(confirmationResult.reason) };

  if (!notification.ok) console.error('[email] business notification failed:', notification.error);
  if (!confirmation.ok) console.error('[email] user confirmation failed:', confirmation.error);

  return { notification, confirmation };
}

/** Minimal branded wrapper for the plain transactional emails below. */
function simpleEmailHtml(heading: string, bodyHtml: string, footerHtml = ''): string {
  return `<!doctype html><html><body style="margin:0;padding:32px 0;background:#F3F0EB;font-family:Arial,sans-serif;color:#1C1E23">
<div style="max-width:600px;margin:0 auto;background:#FDFCFA">
  <div style="background:#0C183A;padding:28px 36px">
    <div style="color:#FDFCFA;font-family:Georgia,serif;font-size:24px;font-weight:700">${escapeHtml(siteConfig.name)}</div>
    <div style="color:#F99F1B;font-size:11px;letter-spacing:.2em;text-transform:uppercase;margin-top:4px">${escapeHtml(heading)}</div>
  </div>
  <div style="padding:32px 36px;font-size:15px;line-height:1.7">${bodyHtml}</div>
  ${footerHtml ? `<div style="padding:18px 36px;border-top:1px solid #DCD7CF;font-size:12px;color:#4B525F">${footerHtml}</div>` : ''}
</div></body></html>`;
}

export type IpoLeadPayload = {
  name: string;
  email: string;
  phone: string;
  company?: string;
  role?: string;
};

/** Tell the team a Go for IPO lead arrived. Best-effort: logs on failure, never throws. */
export async function sendIpoLeadNotification(lead: IpoLeadPayload): Promise<{ ok: boolean; error?: string }> {
  const rows: [string, string | undefined][] = [
    ['Name', lead.name],
    ['Email', lead.email],
    ['Phone', lead.phone],
    ['Company', lead.company],
    ['Role', lead.role],
  ];
  const table = rows
    .filter(([, v]) => v)
    .map(
      ([k, v]) =>
        `<tr><td style="padding:6px 16px 6px 0;color:#4B525F;font-size:12px;text-transform:uppercase;letter-spacing:.12em">${k}</td><td style="padding:6px 0">${escapeHtml(v!)}</td></tr>`,
    )
    .join('');
  const html = simpleEmailHtml(
    'New Go for IPO lead',
    `<p style="margin:0 0 16px">A visitor unlocked the Go for IPO quiz and shared their details.</p><table style="border-collapse:collapse">${table}</table>`,
    `See every lead in the admin area: ${escapeHtml(siteConfig.url)}/admin/ipo-leads`,
  );
  const subject = `New Go for IPO lead — ${lead.name}`;

  if (!BREVO_API_KEY) {
    console.log('\n--- [DEV EMAIL] IPO lead notification ---');
    console.log({ to: EMAIL_TO_BIZ, subject, lead });
    return { ok: true };
  }

  const result = await sendBrevoEmail({
    to: EMAIL_TO_BIZ,
    toName: 'MentorMyBoard Team',
    replyTo: lead.email,
    cc: EMAIL_CC,
    subject,
    html,
  });
  if (!result.ok) console.error('[email] IPO lead notification failed:', result.error);
  return result;
}

/**
 * Welcome a new newsletter subscriber, with an unsubscribe link in the body
 * and List-Unsubscribe headers so mail apps show their own unsubscribe button.
 */
export async function sendNewsletterWelcome(
  email: string,
  unsubscribeUrl: string,
  oneClickUrl: string,
): Promise<{ ok: boolean; error?: string }> {
  const html = simpleEmailHtml(
    'Strategic Brief — Quarterly',
    `<p style="margin:0 0 16px">Thank you for subscribing to the ${escapeHtml(siteConfig.name)} Strategic Brief.</p>
<p style="margin:0 0 16px">Once a quarter we will send you our perspective on board governance, IPO readiness and regulatory change in India. We will not share your email address.</p>`,
    `You are receiving this because ${escapeHtml(email)} was subscribed on ${escapeHtml(siteConfig.url)}.
If that wasn't you, or you change your mind: <a href="${escapeHtml(unsubscribeUrl)}" style="color:#0C183A">unsubscribe</a>.`,
  );
  const subject = `Welcome to the ${siteConfig.name} Strategic Brief`;

  if (!BREVO_API_KEY) {
    console.log('\n--- [DEV EMAIL] Newsletter welcome ---');
    console.log({ to: email, subject, unsubscribeUrl });
    return { ok: true };
  }

  const result = await sendBrevoEmail({
    to: email,
    subject,
    html,
    headers: {
      'List-Unsubscribe': `<${oneClickUrl}>`,
      'List-Unsubscribe-Post': 'List-Unsubscribe=One-Click',
    },
  });
  if (!result.ok) console.error('[email] newsletter welcome failed:', result.error);
  return result;
}
