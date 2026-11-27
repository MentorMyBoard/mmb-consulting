# MentorMyBoard — Consulting Website

The website for **MentorMyBoard (MMB)** at **consulting.mentormyboard.com** — board advisory, governance, investment banking, and legal/compliance consulting.

Built with **Next.js 16 (App Router)**, **TypeScript**, **MongoDB (Mongoose 8)**, **Zod 4**, **Tailwind CSS**, **Framer Motion**, **Brevo** (email) and **Zoho CRM**.

---

## What the site does

- **Homepage** — services, founders, advisory board, testimonials, partners ticker, contact form.
- **Go for IPO** (`/go-for-ipo`) — interactive IPO primer and quiz, unlocked by a short lead form.
- **Events & Success Stories** (`/events`, `/events/<slug>`) — event write-ups managed from admin; photos are Google Drive links, videos are YouTube links, visitors can leave star ratings.
- **Contact form** — Zod validation, sanitisation, rate limiting, honeypot, Cloudflare Turnstile (when configured), MongoDB storage, emails to the team and the visitor, Zoho CRM lead.
- **Newsletter** — footer sign-up with a welcome email and signed one-click unsubscribe links.
- **Promo popups** — managed from admin; images are served from `/popup-image/<id>` so they don't bloat the page.
- **Admin** (`/admin`) — submissions, popups, analytics (IST days), Go for IPO leads (CSV export), events and reviews.

---

## Project structure

```
app/
  layout.tsx                 Root layout — metadata, fonts, icon font subset, providers
  page.tsx                   Homepage
  go-for-ipo/page.tsx        Go for IPO primer (cached; refreshed when the Consult Now link changes)
  events/                    Events list and event detail pages
  newsletter/unsubscribe/    Unsubscribe confirmation page
  og/route.tsx               Generated social-share images (/og?page=home|ipo|events)
  popup-image/[id]/route.ts  Promo popup images (cached for a year, versioned)
  sitemap.ts, robots.ts
  admin/                     Admin pages (Basic Auth via proxy.ts)
  api/                       Contact, newsletter, IPO lead, reviews, analytics, admin APIs

components/                  Page sections, admin tools, events UI, shared UI
content/                     Editable copy — see "Updating content"
lib/                         Database, email, Zoho, rate limiting, validation, SEO helpers
models/                      Mongoose schemas
emails/                      React Email templates for the contact form
public/                      Optimised images (WebP), logo, favicon
proxy.ts                     Admin Basic Auth, login lockout, cross-site write protection
next.config.js               Security headers, Content-Security-Policy (report-only), caching
vercel.json                  Function region (Mumbai, bom1) and timeouts
```

---

## Quick start

```bash
npm install
cp .env.example .env.local   # then fill in the values
npm run dev
```

Other scripts: `npm run build`, `npm start`, `npm run lint`, `npm run type-check`.

### Environment variables

| Variable | Required | Notes |
|---|---|---|
| `NEXT_PUBLIC_SITE_URL` | Yes | `https://consulting.mentormyboard.com` — used for canonical URLs, sitemap and share links |
| `MONGODB_URI` | Yes | MongoDB Atlas connection string |
| `MONGODB_DB_NAME` | No | Defaults to the database in the URI |
| `BREVO_API_KEY` | Yes (prod) | Without it, emails are logged to the console instead of sent |
| `EMAIL_FROM` | Yes (prod) | A verified Brevo sender |
| `EMAIL_TO_BUSINESS` | Yes | Inbox for enquiries and Go for IPO leads |
| `EMAIL_CC_INTERNAL` | No | Optional CC |
| `UNSUBSCRIBE_SECRET` | Yes (prod) | Long random string that signs newsletter unsubscribe links |
| `UPSTASH_REDIS_REST_URL` / `_TOKEN` | Yes (prod) | Shared rate limits; without them limits reset per server instance |
| `ADMIN_USERNAME` / `ADMIN_PASSWORD` | Yes | Admin login — use a long random password |
| `NEXT_PUBLIC_TURNSTILE_SITE_KEY` / `TURNSTILE_SECRET_KEY` | Recommended | Set both together to turn on the CAPTCHA |
| `ZOHO_CLIENT_ID` / `_SECRET` / `_REFRESH_TOKEN` | No | Zoho CRM (India DC); scopes `ZohoCRM.modules.leads.ALL,ZohoCRM.modules.notes.CREATE` |
| `NEXT_PUBLIC_WHATSAPP_NUMBER` | Yes | E.164 without `+`, e.g. `919876543210` |

Never put real values in `.env.example` — it is committed to git.

---

## Deploying to Vercel

1. Set all environment variables in **Project Settings → Environment Variables**.
2. Push to `main`; Vercel builds and deploys automatically.
3. `vercel.json` runs server functions in Mumbai (`bom1`). Keep the MongoDB Atlas cluster in the same region (AWS Mumbai, `ap-south-1`) for fast database calls.

---

## Updating content (no code changes needed)

| What to change | File |
|---|---|
| Site name, contact details, WhatsApp number, navigation, footer links | `content/site.ts` |
| Services | `content/services.ts` |
| Founders and advisory board | `content/founders.ts` |
| Testimonials, hero stats, contact form dropdown | `content/testimonials.ts` |
| Partner logos | `content/partners.ts` + `public/partners/` |
| Events, popups, Consult Now link | Admin area |

**Images:** add WebP files sized for where they appear (about 2× the display size). Partner logos ~288 px wide, under 20 KB. Large photos slow the site for visitors on mobile data.

**Icons:** the Material Symbols font is loaded with only the icons the site uses. When you add an icon, add its name to `MATERIAL_ICONS` in `app/layout.tsx`.

---

## Security notes

- Forms are validated with Zod and sanitised before reaching the database.
- Rate limits: 5 form submissions per IP per 10 minutes; 120 analytics pings per IP per 10 minutes; admin login locks for 15 minutes after 10 wrong passwords.
- Admin API writes are rejected when they come from another website or without a JSON body.
- Security headers are set in `next.config.js`, including a Content-Security-Policy in report-only mode. Once the browser console shows no CSP violations, switch it to enforcing.

---

## License

Private — all rights reserved © MentorMyBoard.
