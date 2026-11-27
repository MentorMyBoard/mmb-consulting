/**
 * Zod schemas — used identically on client and server.
 * Client uses them for instant feedback; server uses them as a security gate.
 * Never trust the client-side validation alone.
 */
import { z } from 'zod';
import { driveFileId, isDriveFolderLink, youtubeId } from '@/lib/eventUtils';

/** Phone — permissive but bounded. Accepts +, digits, spaces, dashes, parens. */
const phoneRegex = /^[+]?[\d\s\-()]{7,20}$/;

/**
 * Honeypot — people leave it empty; bots tend to fill every field. Any value
 * passes validation on purpose: each API route checks it and answers a
 * filled one with a fake success, so bots never learn they were caught.
 */
const honeypotSchema = z.string().max(500).optional();

export const contactFormSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long')
    .regex(/^[\p{L}\s.'-]+$/u, 'Name contains invalid characters'),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(254, 'Email is too long'),

  company: z
    .string()
    .trim()
    .min(1, 'Organization is required')
    .max(200, 'Organization name is too long'),

  phone: z
    .string()
    .trim()
    .max(20, 'Phone number is too long')
    .refine(
      (val) => val.length === 0 || phoneRegex.test(val),
      'Please enter a valid phone number'
    ),

  requirement: z
    .string()
    .trim()
    .min(1, 'Please select a requirement')
    .max(100),

  message: z
    .string()
    .trim()
    .min(10, 'Please share at least a few sentences about your needs')
    .max(5000, 'Message is too long'),

  /** Cloudflare Turnstile token — optional in dev, validated server-side when present. */
  turnstileToken: z.string().optional(),

  /** Honeypot field — must stay empty. */
  website: honeypotSchema,
});

export type ContactFormInput = z.infer<typeof contactFormSchema>;

export const newsletterSchema = z.object({
  email: z.string().trim().toLowerCase().email('Please enter a valid email address'),
  website: honeypotSchema,
});

export type NewsletterInput = z.infer<typeof newsletterSchema>;

export const popupPositions = [
  'left-top',
  'left-bottom',
  'right-top',
  'right-bottom',
  'center-top',
  'center-bottom',
] as const;

/** data:image/<type>;base64,<payload> — produced by client-side canvas compression. */
const imageDataUriRegex = /^data:image\/(png|jpeg|jpg|webp);base64,/;

/** ~2MB of base64 — comfortably under MongoDB's 16MB document cap. */
const MAX_IMAGE_DATA_LENGTH = 2_800_000;

const popupBaseSchema = z.object({
  label: z.string({ error: 'Internal label is required' }).trim().min(1, 'Internal label is required').max(100, 'Label is too long'),

  orientation: z.enum(['portrait', 'landscape'], { error: 'Select an image orientation' }),

  width: z.coerce
    .number({ error: 'Width is required' })
    .int('Width must be a whole number')
    .min(50, 'Width must be at least 50px')
    .max(1600, 'Width must be 1600px or less'),

  height: z.coerce
    .number({ error: 'Height is required' })
    .int('Height must be a whole number')
    .min(50, 'Height must be at least 50px')
    .max(1600, 'Height must be 1600px or less'),

  position: z.enum(popupPositions, { error: 'Select where the popup appears on screen' }),

  buttonText: z.string().trim().max(50, 'Button text is too long').optional().or(z.literal('')),
  buttonUrl: z.string().trim().max(500, 'Button URL is too long').optional().or(z.literal('')),

  // No default here: Zod 4 applies defaults inside .partial(), so a default
  // would silently re-activate a popup on every edit that omits `active`.
  // The create schema adds the default instead.
  active: z.boolean().optional(),
});

function checkButtonAndUrl(
  data: { buttonText?: string; buttonUrl?: string },
  ctx: z.RefinementCtx,
) {
  const hasText = !!data.buttonText;
  const hasUrl = !!data.buttonUrl;

  if (hasText !== hasUrl) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Button text and button URL must both be set, or both left empty',
      path: ['buttonUrl'],
    });
  }

  if (hasUrl && !/^https?:\/\//i.test(data.buttonUrl!)) {
    ctx.addIssue({
      code: z.ZodIssueCode.custom,
      message: 'Button URL must start with http:// or https://',
      path: ['buttonUrl'],
    });
  }
}

export const popupCreateSchema = popupBaseSchema
  .extend({
    active: z.boolean().default(true),
    imageData: z
      .string({ error: 'Please upload an image' })
      .min(1, 'Please upload an image')
      .regex(imageDataUriRegex, 'Invalid image format')
      .refine(
        (val) => val.length <= MAX_IMAGE_DATA_LENGTH,
        'Image is too large even after compression — please use a smaller image',
      ),
  })
  .superRefine(checkButtonAndUrl);

export const popupUpdateSchema = popupBaseSchema
  .partial()
  .extend({
    imageData: z
      .string()
      .regex(imageDataUriRegex, 'Invalid image format')
      .refine(
        (val) => val.length <= MAX_IMAGE_DATA_LENGTH,
        'Image is too large even after compression — please use a smaller image',
      )
      .optional(),
  })
  .superRefine(checkButtonAndUrl);

export type PopupCreateInput = z.infer<typeof popupCreateSchema>;
export type PopupUpdateInput = z.infer<typeof popupUpdateSchema>;

export const analyticsEventSchema = z.object({
  type: z.enum(['page_view', 'popup_click', 'form_submit']),
  popupId: z.string().optional(),
  path: z.string().trim().max(200).optional(),
});

export type AnalyticsEventInput = z.infer<typeof analyticsEventSchema>;

export const ipoLeadSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(100, 'Name is too long')
    .regex(/^[\p{L}\s.'-]+$/u, 'Name contains invalid characters'),

  email: z
    .string()
    .trim()
    .toLowerCase()
    .email('Please enter a valid email address')
    .max(254, 'Email is too long'),

  phone: z
    .string()
    .trim()
    .min(7, 'Please enter a valid phone number')
    .max(20, 'Phone number is too long')
    .regex(/^[+]?[\d\s\-()]{7,20}$/, 'Please enter a valid phone number'),

  company: z.string().trim().max(200, 'Company name is too long').optional().or(z.literal('')),
  role: z.string().trim().max(100, 'Role is too long').optional().or(z.literal('')),

  /** Honeypot field — must stay empty. */
  website: honeypotSchema,
});

export type IpoLeadInput = z.infer<typeof ipoLeadSchema>;

export const ipoSettingsSchema = z.object({
  consultNowUrl: z
    .string()
    .trim()
    .max(500, 'URL is too long')
    .refine((val) => val === '' || /^https?:\/\//i.test(val), 'URL must start with http:// or https://'),
});

export type IpoSettingsInput = z.infer<typeof ipoSettingsSchema>;

// ---- Events ----

function driveLinkError(link: string): string | null {
  if (isDriveFolderLink(link)) return 'is a Drive folder link — open the photo and copy its own share link';
  if (!driveFileId(link)) return 'is not a Google Drive file link';
  return null;
}

/** One link per entry; each must parse, and the error names the offending line. */
const driveLinkList = (max: number, field: string) =>
  z
    .array(z.string().trim().min(1).max(500))
    .max(max, `Add at most ${max} ${field}`)
    .superRefine((links, ctx) => {
      links.forEach((link, i) => {
        const problem = driveLinkError(link);
        if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `${field}, line ${i + 1} ${problem}` });
      });
    });

const youtubeLinkList = z
  .array(z.string().trim().min(1).max(500))
  .max(20, 'Add at most 20 videos')
  .superRefine((links, ctx) => {
    links.forEach((link, i) => {
      if (!youtubeId(link)) {
        ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Videos, line ${i + 1} is not a YouTube video link` });
      }
    });
  });

const eventBaseSchema = z.object({
  title: z.string().trim().min(3, 'Event name must be at least 3 characters').max(150, 'Event name is too long'),
  category: z.string().trim().max(60, 'Category is too long').optional().or(z.literal('')),
  eventDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Pick the event date'),
  location: z.string().trim().max(150, 'Location is too long').optional().or(z.literal('')),
  coverImage: z
    .string()
    .trim()
    .max(500, 'Cover image link is too long')
    .optional()
    .or(z.literal(''))
    .superRefine((link, ctx) => {
      const problem = link ? driveLinkError(link) : null;
      if (problem) ctx.addIssue({ code: z.ZodIssueCode.custom, message: `Cover image ${problem}` });
    }),
  shortDescription: z
    .string()
    .trim()
    .min(20, 'Short description must be at least 20 characters')
    .max(300, 'Short description must be 300 characters or less'),
  overview: z
    .string()
    .trim()
    .min(20, '"What we did" must be at least 20 characters')
    .max(8000, '"What we did" is too long'),
  highlights: z.array(z.string().trim().min(1).max(300, 'Each highlight must be 300 characters or less')).max(20, 'Add at most 20 highlights'),
  photos: driveLinkList(60, 'Photos'),
  videos: youtubeLinkList,
  // Default lives on the create schema only — see the note on popup `active`.
  published: z.boolean().optional(),
});

export const eventSchema = eventBaseSchema.extend({ published: z.boolean().default(true) });

export const eventUpdateSchema = eventBaseSchema.partial();

export type EventInput = z.infer<typeof eventSchema>;
export type EventUpdateInput = z.infer<typeof eventUpdateSchema>;

export const eventReviewSchema = z.object({
  name: z
    .string()
    .trim()
    .min(2, 'Name must be at least 2 characters')
    .max(80, 'Name is too long')
    .regex(/^[\p{L}\s.'-]+$/u, 'Name contains invalid characters'),
  rating: z.coerce
    .number({ error: 'Choose a star rating' })
    .int('Choose a star rating')
    .min(1, 'Choose a star rating')
    .max(5, 'Choose a star rating'),
  comment: z
    .string()
    .trim()
    .min(10, 'Please write at least a sentence about your experience')
    .max(1000, 'Please keep it under 1000 characters'),
  website: honeypotSchema,
});

export type EventReviewInput = z.infer<typeof eventReviewSchema>;
