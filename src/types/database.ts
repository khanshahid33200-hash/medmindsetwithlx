export type AnnouncementStatus = 'draft' | 'published' | 'scheduled' | 'archived';
export type ContactStatus = 'unread' | 'read' | 'archived';
export type TestSeriesStatus = 'coming_soon' | 'active' | 'hidden';

export const PDF_CATEGORIES = [
  'Nursing Notes',
  'Pharmacology',
  'Community Health Nursing',
  'Previous Year Papers',
  'NORCET Preparation',
  'AIIMS Examination',
  'Guidelines and Protocols',
  'Other Study Materials',
] as const;

export const UPDATE_CATEGORIES = [
  'Recruitment Notification',
  'Examination Update',
  'Admit Card',
  'Answer Key',
  'Result Announcement',
  'Important Notice',
] as const;

export const CONTACT_CATEGORIES = [
  'Nursing Subject Doubt',
  'Study Material',
  'Examination Preparation',
  'Technical Support',
  'General Enquiry',
] as const;

export interface WebsiteSettings {
  id: string;
  site_name: string;
  tagline: string;
  logo_url: string | null;
  favicon_url: string | null;
  seo_title: string;
  seo_description: string;
  contact_email: string;
  contact_phone: string | null;
  contact_location: string | null;
  whatsapp_url: string;
  instagram_url: string;
  youtube_url: string;
  youtube_channel_handle: string;
  youtube_channel_id: string | null;
  footer_about: string;
  footer_copyright: string;
  last_youtube_sync_at: string | null;
  youtube_sync_status: string | null;
  youtube_sync_error: string | null;
  updated_at: string;
}

export interface HeroContent {
  eyebrow: string;
  heading: string;
  description: string;
  primaryButtonLabel: string;
  primaryButtonHref: string;
  teacherPhotoUrl: string | null;
  teacherCaption: string;
  teacherBrief: string;
  showYoutubeLink: boolean;
  showInstagramLink: boolean;
  showWhatsappLink: boolean;
}

export interface WhyChoosePoint {
  title: string;
  description: string;
}

export interface WhyChooseUsContent {
  eyebrow: string;
  heading: string;
  description: string;
  points: WhyChoosePoint[];
}

export interface CommunityContent {
  eyebrow: string;
  heading: string;
  description: string;
  youtubeDescription: string;
  instagramDescription: string;
  whatsappDescription: string;
}

export interface AboutIntroContent {
  heading: string;
  paragraphs: string[];
}

export interface FounderContent {
  heading: string;
  name: string;
  designation: string;
  photoUrl: string | null;
  airLabel: string;
  examsClearedLabel: string;
  paragraphs: string[];
}

export interface TeachingGroup {
  code: string;
  title: string;
  items: string[];
}

export interface WhatWeTeachContent {
  heading: string;
  groups: TeachingGroup[];
}

export interface SimpleSectionContent {
  heading: string;
  body: string;
}

export interface LegalSection {
  title: string;
  body: string;
}

export interface LegalDocumentContent {
  heading: string;
  lastUpdated: string;
  intro: string;
  sections: LegalSection[];
}

export interface EducationalCategory {
  id: string;
  name: string;
  slug: string;
  short_label: string | null;
  description: string;
  target_audience: string | null;
  display_order: number;
  is_enabled: boolean;
}

export interface PdfResource {
  id: string;
  title: string;
  description: string;
  category: string;
  drive_url: string;
  cover_image_url: string | null;
  display_order: number;
  is_published: boolean;
  created_at: string;
  updated_at: string;
}

export interface TestSeriesItem {
  id: string;
  title: string;
  slug: string;
  description: string;
  category: string;
  tests_count_label: string | null;
  access_info: string;
  external_url: string | null;
  status: TestSeriesStatus;
  is_visible: boolean;
  display_order: number;
  created_at: string;
  updated_at: string;
}

export interface Announcement {
  id: string;
  title: string;
  slug: string;
  summary: string;
  body: string;
  category_tag: string;
  external_url: string | null;
  image_url: string | null;
  status: AnnouncementStatus;
  is_pinned: boolean;
  published_at: string | null;
  scheduled_for: string | null;
  expires_at: string | null;
  created_at: string;
  updated_at: string;
}

export interface YouTubeVideo {
  id: string;
  youtube_video_id: string;
  title: string;
  description: string;
  thumbnail_url: string;
  watch_url: string;
  channel_id: string | null;
  category_id: string | null;
  published_at: string;
  is_featured: boolean;
  is_visible: boolean;
  show_on_homepage: boolean;
  is_community_awareness?: boolean;
  sync_source: 'rss' | 'api' | 'manual';
  last_synced_at: string;
}

export interface ContactMessage {
  id: string;
  name: string;
  email: string;
  phone: string | null;
  subject: string;
  category: string;
  message: string;
  status: ContactStatus;
  created_at: string;
  updated_at: string;
}

export interface AdminProfile {
  id: string;
  user_id: string;
  email: string;
  full_name: string;
  role: 'super_admin';
  is_active: boolean;
}

export interface HomePageData {
  settings: WebsiteSettings;
  hero: HeroContent;
  whyChooseUs: WhyChooseUsContent;
  community: CommunityContent;
  categories: EducationalCategory[];
  latestVideos: YouTubeVideo[];
  featuredVideos: YouTubeVideo[];
  communityAwarenessVideos: YouTubeVideo[];
  testSeries: TestSeriesItem[];
  announcements: Announcement[];
}

export interface AboutPageData {
  settings: WebsiteSettings;
  intro: AboutIntroContent;
  founder: FounderContent;
  whatWeTeach: WhatWeTeachContent;
  mission: SimpleSectionContent;
  vision: SimpleSectionContent;
}
