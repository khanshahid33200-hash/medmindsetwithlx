import { z } from 'zod';
import { CONTACT_CATEGORIES, PDF_CATEGORIES } from '@/types/database';

export function slugify(input: string): string {
  return input
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

export const safeUrlSchema = z
  .string()
  .trim()
  .refine(
    (val) => {
      if (!val) return true;
      if (val.startsWith('/')) return true;
      try {
        const parsed = new URL(val);
        return parsed.protocol === 'https:' || parsed.protocol === 'http:';
      } catch {
        return false;
      }
    },
    { message: 'Must be a valid relative path (/...) or http/https URL' }
  );

export const googleDriveUrlSchema = z
  .string()
  .trim()
  .url('Please enter a valid Google Drive URL')
  .refine(
    (val) => {
      try {
        const parsed = new URL(val);
        const host = parsed.hostname.toLowerCase();
        return (
          parsed.protocol === 'https:' &&
          (host === 'drive.google.com' ||
            host === 'docs.google.com' ||
            host.endsWith('.drive.google.com'))
        );
      } catch {
        return false;
      }
    },
    {
      message:
        'Must be a valid https://drive.google.com or https://docs.google.com sharing link',
    }
  );

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Please enter your full name').max(120),
  email: z.string().trim().email('Please enter a valid email address').max(180),
  phone: z
    .string()
    .trim()
    .max(30)
    .optional()
    .or(z.literal('')),
  category: z.enum(CONTACT_CATEGORIES).default('General Enquiry'),
  subject: z.string().trim().min(2, 'Please enter a subject').max(200),
  message: z
    .string()
    .trim()
    .min(10, 'Please enter at least 10 characters in your message')
    .max(4000),
  website: z.string().max(100).optional(), // Honeypot field
  startedAt: z.number().optional(),
});

export const categorySchema = z.object({
  id: z.string().uuid().optional(),
  name: z.string().trim().min(2).max(80),
  slug: z.string().trim().min(2).max(80).optional(),
  short_label: z.string().trim().max(80).nullable().optional(),
  description: z.string().trim().max(500).default(''),
  target_audience: z.string().trim().max(120).nullable().optional(),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
  is_enabled: z.boolean().default(true),
});

export const pdfResourceSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3, 'Please enter a PDF title').max(200),
  description: z.string().trim().max(600).default(''),
  category: z.string().trim().min(2).max(80).default(PDF_CATEGORIES[0]),
  drive_url: googleDriveUrlSchema,
  cover_image_url: safeUrlSchema.nullable().optional(),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
  is_published: z.boolean().default(true),
});

export const testSeriesSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().min(2).max(200).optional(),
  description: z.string().trim().max(600).default(''),
  category: z.string().trim().min(2).max(100).default('AIIMS NORCET'),
  tests_count_label: z.string().trim().max(80).nullable().optional(),
  access_info: z.string().trim().max(120).default('Coming Soon'),
  external_url: safeUrlSchema.nullable().optional(),
  status: z.enum(['coming_soon', 'active', 'hidden']).default('coming_soon'),
  is_visible: z.boolean().default(true),
  display_order: z.coerce.number().int().min(0).max(999).default(0),
});

export const announcementSchema = z.object({
  id: z.string().uuid().optional(),
  title: z.string().trim().min(3).max(200),
  slug: z.string().trim().min(2).max(200).optional(),
  summary: z.string().trim().max(500).default(''),
  body: z.string().trim().min(5).max(10000),
  category_tag: z.string().trim().min(2).max(60).default('Recruitment Notification'),
  external_url: safeUrlSchema.nullable().optional(),
  image_url: safeUrlSchema.nullable().optional(),
  status: z.enum(['draft', 'published', 'scheduled', 'archived']).default('draft'),
  is_pinned: z.boolean().default(false),
  published_at: z.string().nullable().optional(),
  scheduled_for: z.string().nullable().optional(),
  expires_at: z.string().nullable().optional(),
});

export const websiteSettingsSchema = z.object({
  site_name: z.string().trim().min(2).max(120),
  tagline: z.string().trim().max(200),
  logo_url: safeUrlSchema.nullable().optional(),
  favicon_url: safeUrlSchema.nullable().optional(),
  seo_title: z.string().trim().min(5).max(160),
  seo_description: z.string().trim().min(10).max(320),
  contact_email: z.string().trim().email().max(180),
  contact_phone: z.string().trim().max(40).nullable().optional(),
  contact_location: z.string().trim().max(120).nullable().optional(),
  whatsapp_url: safeUrlSchema,
  instagram_url: safeUrlSchema,
  youtube_url: safeUrlSchema,
  youtube_channel_handle: z.string().trim().min(2).max(100),
  youtube_channel_id: z.string().trim().max(100).nullable().optional(),
  footer_about: z.string().trim().max(600),
  footer_copyright: z.string().trim().max(200),
});
