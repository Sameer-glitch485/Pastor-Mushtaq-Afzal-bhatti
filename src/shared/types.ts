export type PublishStatus = 'draft' | 'published';

export type MessageCategory =
  | 'Bible Message'
  | 'Sermon'
  | 'Worship'
  | 'Prayer'
  | 'Special Message';

export type VideoSource = 'youtube' | 'upload' | 'none';

export type EventType =
  | 'Bible Preaching'
  | 'Worship Service'
  | 'Prayer Meeting'
  | 'Church Program'
  | 'Special Christian Event';

export type EventState = 'upcoming' | 'completed' | 'cancelled';

export type RequestStatus = 'new' | 'in_progress' | 'completed';

export type InvitationStatus =
  | 'new'
  | 'contacted'
  | 'accepted'
  | 'declined'
  | 'completed';

export const MESSAGE_CATEGORIES: MessageCategory[] = [
  'Bible Message',
  'Sermon',
  'Worship',
  'Prayer',
  'Special Message',
];

export const EVENT_TYPES: EventType[] = [
  'Bible Preaching',
  'Worship Service',
  'Prayer Meeting',
  'Church Program',
  'Special Christian Event',
];

export const PHOTO_CATEGORIES: string[] = [
  'Preaching',
  'Worship',
  'Prayer Gathering',
  'Community Service',
  'Church Visit',
  'Special Event',
  'Ministry',
];

export const INVITATION_SERVICES: string[] = [
  'Bible preaching / sharing a message',
  'Worship service',
  'Prayer meeting',
  'Church program',
  'Special Christian event',
  'Other ministry service',
];

export interface MinistrySectionItem {
  id: string;
  title: string;
  summary: string;
  details: string;
}

export interface MinistryProfile {
  leader_name: string;
  ministry_type: string;
  base_city: string;
  short_intro: string;
  personal_introduction: string;
  education_degree: string;
  education_subject: string;
  education_institution: string;
  education_year: string;
  show_education: boolean;
  ministry_history: string;
  show_ministry_history: boolean;
  additional_details: string;
  show_additional_details: boolean;
  ministry_sections: MinistrySectionItem[];
  updated_at: string;
}

export interface PublicMinistryProfile {
  leader_name: string;
  ministry_type: string;
  base_city: string;
  short_intro: string;
  personal_introduction: string;
  education: {
    degree: string;
    subject: string;
    institution: string;
    year: string;
  } | null;
  ministry_history: string | null;
  additional_details: string | null;
  ministry_sections: MinistrySectionItem[];
  updated_at: string;
}

export interface PublicPhone {
  id: 'phone1' | 'phone2';
  display: string;
  tel: string;
  whatsapp_enabled: boolean;
  whatsapp_number: string;
}

export interface SiteSettings {
  brand_name: string;
  tagline: string;
  base_city: string;
  phone1_display: string;
  phone1_raw: string;
  phone1_show: boolean;
  phone1_whatsapp: boolean;
  phone2_display: string;
  phone2_raw: string;
  phone2_show: boolean;
  phone2_whatsapp: boolean;
  public_email: string;
  email_verified: boolean;
  show_email: boolean;
  logo_url: string;
  logo_alt: string;
  use_uploaded_logo: boolean;
  poster_url: string;
  show_poster_on_home: boolean;
  show_poster_on_about: boolean;
  scripture_text: string;
  scripture_reference: string;
  updated_at: string;
}

export interface PublicSiteSettings {
  brand_name: string;
  tagline: string;
  base_city: string;
  phones: PublicPhone[];
  verified_email: string | null;
  logo_url: string | null;
  logo_alt: string;
  use_uploaded_logo: boolean;
  poster_url: string;
  show_poster_on_home: boolean;
  show_poster_on_about: boolean;
  scripture_text: string;
  scripture_reference: string;
  push_configured: boolean;
  vapid_public_key: string | null;
}

export interface VideoMessage {
  id: number;
  slug: string;
  title: string;
  description: string;
  published_date: string;
  bible_reference: string;
  category: MessageCategory;
  video_source: VideoSource;
  youtube_url: string;
  youtube_id: string;
  video_file_url: string;
  thumbnail_url: string;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
}

export interface PhotoItem {
  id: number;
  image_url: string;
  caption: string;
  photo_date: string;
  location: string;
  category: string;
  alt_text: string;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
}

export interface DailyUpdate {
  id: number;
  slug: string;
  title: string;
  content: string;
  update_date: string;
  photo_url: string;
  photo_alt: string;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
}

export interface MinistryEvent {
  id: number;
  slug: string;
  title: string;
  description: string;
  event_date: string;
  event_time: string;
  location: string;
  host_organizer: string;
  event_type: EventType;
  event_state: EventState;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
}

export interface HelpServiceUpdate {
  id: number;
  slug: string;
  title: string;
  content: string;
  activity_date: string;
  location: string;
  photo_url: string;
  photo_alt: string;
  status: PublishStatus;
  created_at: string;
  updated_at: string;
}

export interface PrayerRequest {
  id: number;
  name: string;
  contact_info: string;
  message: string;
  consent: boolean;
  workflow_status: RequestStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface PastorInvitation {
  id: number;
  requester_name: string;
  organization: string;
  contact_number: string;
  email: string;
  city: string;
  venue: string;
  requested_service: string;
  preferred_date: string;
  preferred_time: string;
  additional_message: string;
  consent: boolean;
  workflow_status: InvitationStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface ContactMessage {
  id: number;
  name: string;
  contact_info: string;
  subject: string;
  message: string;
  consent: boolean;
  workflow_status: RequestStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface HelpInquiry {
  id: number;
  name: string;
  contact_info: string;
  city: string;
  message: string;
  consent: boolean;
  workflow_status: RequestStatus;
  admin_notes: string;
  created_at: string;
  updated_at: string;
}

export interface AdminOverviewStats {
  published_messages: number;
  draft_messages: number;
  published_photos: number;
  draft_photos: number;
  published_updates: number;
  draft_updates: number;
  upcoming_events: number;
  total_events: number;
  published_help_updates: number;
  new_prayer_requests: number;
  total_prayer_requests: number;
  new_invitations: number;
  total_invitations: number;
  new_contact_messages: number;
  total_contact_messages: number;
  new_help_inquiries: number;
  total_help_inquiries: number;
  push_subscriptions: number;
  push_configured: boolean;
  persistent_media_storage: boolean;
  gcs_bucket_name: string;
}

export interface AuthStatus {
  needs_setup: boolean;
  env_override: boolean;
  suggested_username: string;
  authenticated: boolean;
  username: string | null;
}
