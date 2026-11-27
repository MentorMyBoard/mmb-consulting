/**
 * Zoho CRM (India data center) integration — Lead capture via OAuth2 refresh-token flow.
 * All functions are best-effort: they log errors but never throw, so a Zoho outage
 * cannot break the contact, newsletter or IPO-lead flows.
 *
 * Duplicates: every push first looks the email address up. A new address
 * becomes a new Lead; a known address gets a Note on its existing Lead
 * instead (contact / IPO), or is left alone (newsletter re-subscribe).
 */

const ZOHO_AUTH_URL = 'https://accounts.zoho.in/oauth/v2/token';
const ZOHO_API_BASE = 'https://www.zohoapis.in/crm/v2';

// Module-level token cache — valid for ~1 hour per serverless instance
let cachedToken: { value: string; expiresAt: number } | null = null;

async function getAccessToken(): Promise<string | null> {
  const clientId = process.env.ZOHO_CLIENT_ID;
  const clientSecret = process.env.ZOHO_CLIENT_SECRET;
  const refreshToken = process.env.ZOHO_REFRESH_TOKEN;

  if (!clientId || !clientSecret || !refreshToken) return null;

  // Reuse cached token with a 5-minute buffer before expiry
  if (cachedToken && Date.now() < cachedToken.expiresAt - 5 * 60 * 1000) {
    return cachedToken.value;
  }

  try {
    const params = new URLSearchParams({
      grant_type: 'refresh_token',
      client_id: clientId,
      client_secret: clientSecret,
      refresh_token: refreshToken,
    });

    const res = await fetch(ZOHO_AUTH_URL, {
      method: 'POST',
      headers: { 'Content-Type': 'application/x-www-form-urlencoded' },
      body: params,
    });
    if (!res.ok) {
      console.error('[zoho] token refresh HTTP error:', res.status);
      return null;
    }

    const data = await res.json();
    if (!data.access_token) {
      console.error('[zoho] token refresh returned no access_token:', data.error ?? 'unknown error');
      return null;
    }

    cachedToken = {
      value: data.access_token as string,
      expiresAt: Date.now() + ((data.expires_in as number) ?? 3600) * 1000,
    };

    return cachedToken.value;
  } catch (err) {
    console.error('[zoho] token refresh failed:', err);
    return null;
  }
}

function splitName(fullName: string): { First_Name?: string; Last_Name: string } {
  const parts = fullName.trim().split(/\s+/);
  if (parts.length === 1) return { Last_Name: parts[0] };
  const Last_Name = parts.pop()!;
  return { First_Name: parts.join(' '), Last_Name };
}

async function zohoFetch(token: string, path: string, init?: RequestInit) {
  const res = await fetch(`${ZOHO_API_BASE}${path}`, {
    ...init,
    headers: {
      Authorization: `Zoho-oauthtoken ${token}`,
      'Content-Type': 'application/json',
      ...init?.headers,
    },
  });
  // 204 = search with no matches
  const body = res.status === 204 ? null : await res.json().catch(() => null);
  return { res, body };
}

/** Id of the Lead with this email, or null if none (or the lookup failed). */
async function findLeadId(token: string, email: string): Promise<string | null> {
  try {
    const { res, body } = await zohoFetch(token, `/Leads/search?email=${encodeURIComponent(email)}`);
    if (!res.ok) {
      console.error('[zoho] lead search failed:', res.status, body?.code ?? '');
      return null;
    }
    return (body?.data?.[0]?.id as string | undefined) ?? null;
  } catch (err) {
    console.error('[zoho] lead search error:', err);
    return null;
  }
}

async function createLead(token: string, lead: Record<string, unknown>): Promise<void> {
  try {
    const { res, body } = await zohoFetch(token, '/Leads', {
      method: 'POST',
      body: JSON.stringify({ data: [lead] }),
    });
    if (!res.ok) {
      console.error('[zoho] create lead failed:', res.status, body?.data?.[0]?.code ?? body?.code ?? '');
    } else {
      console.log('[zoho] lead created:', body?.data?.[0]?.details?.id ?? 'unknown id');
    }
  } catch (err) {
    console.error('[zoho] create lead error:', err);
  }
}

/** Needs the ZohoCRM.modules.notes.CREATE scope; without it the note is skipped and logged. */
async function addNote(token: string, leadId: string, title: string, content: string): Promise<void> {
  try {
    const { res, body } = await zohoFetch(token, `/Leads/${leadId}/Notes`, {
      method: 'POST',
      body: JSON.stringify({ data: [{ Note_Title: title, Note_Content: content }] }),
    });
    if (!res.ok) console.error('[zoho] add note failed:', res.status, body?.data?.[0]?.code ?? body?.code ?? '');
  } catch (err) {
    console.error('[zoho] add note error:', err);
  }
}

/** New lead for an unknown email; a note on the existing lead for a known one. */
async function createOrAnnotate(
  email: string,
  lead: Record<string, unknown>,
  note: { title: string; content: string },
): Promise<void> {
  const token = await getAccessToken();
  if (!token) return; // Zoho not configured — skip silently

  const existingId = await findLeadId(token, email);
  if (existingId) await addNote(token, existingId, note.title, note.content);
  else await createLead(token, lead);
}

export async function pushContactToZoho(data: {
  name: string;
  email: string;
  company?: string;
  phone?: string;
  requirement?: string;
  message?: string;
}): Promise<void> {
  const { First_Name, Last_Name } = splitName(data.name);

  const descriptionParts: string[] = [];
  if (data.requirement) descriptionParts.push(`Requirement: ${data.requirement}`);
  if (data.message) descriptionParts.push(`Message:\n${data.message}`);
  const description = descriptionParts.join('\n\n');

  const lead: Record<string, unknown> = {
    Last_Name,
    Email: data.email,
    Company: data.company || 'Not specified',
    Lead_Source: 'Website',
    Lead_Status: 'Not Contacted',
  };

  if (First_Name) lead.First_Name = First_Name;
  if (data.phone) lead.Phone = data.phone;
  if (description) lead.Description = description;

  await createOrAnnotate(data.email, lead, {
    title: `New website enquiry${data.requirement ? ` — ${data.requirement}` : ''}`,
    content: [`From: ${data.name}${data.company ? `, ${data.company}` : ''}`, data.phone && `Phone: ${data.phone}`, description]
      .filter(Boolean)
      .join('\n'),
  });
}

export async function pushIpoLeadToZoho(data: {
  name: string;
  email: string;
  phone: string;
  company?: string;
  role?: string;
}): Promise<void> {
  const { First_Name, Last_Name } = splitName(data.name);

  const lead: Record<string, unknown> = {
    Last_Name,
    Email: data.email,
    Phone: data.phone,
    Company: data.company || 'Not specified',
    Lead_Source: 'Go for IPO',
    Lead_Status: 'Not Contacted',
    Description: `Unlocked the Go for IPO quiz on the website.${data.role ? `\nRole: ${data.role}` : ''}`,
  };
  if (First_Name) lead.First_Name = First_Name;
  if (data.role) lead.Designation = data.role;

  await createOrAnnotate(data.email, lead, {
    title: 'Go for IPO — quiz unlocked',
    content: [`Name: ${data.name}`, `Phone: ${data.phone}`, data.company && `Company: ${data.company}`, data.role && `Role: ${data.role}`]
      .filter(Boolean)
      .join('\n'),
  });
}

/** Newsletter: create a lead only for an address Zoho doesn't know yet. */
export async function pushNewsletterToZoho(email: string): Promise<void> {
  const token = await getAccessToken();
  if (!token) return;

  if (await findLeadId(token, email)) return;

  await createLead(token, {
    Last_Name: 'Subscriber',
    Email: email,
    Company: 'Not specified',
    Lead_Source: 'Newsletter',
    Lead_Status: 'Not Contacted',
    Description: 'Newsletter subscriber — website footer.',
  });
}
