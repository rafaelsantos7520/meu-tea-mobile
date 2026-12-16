export type SupportLevel = 'level_1' | 'level_2' | 'level_3';
export type AppointmentCategory = 'therapy' | 'consultation' | 'exam';
export type MedicalRecordType = 'exam' | 'prescription';
export type DiaryCategory = 'communication' | 'autonomy' | 'feeding' | 'sleep' | 'behavior';
export type ArticleTopic = 'voce-sabia' | 'direitos' | 'tratamentos';
export type NotificationType = 'appointment_reminder' | 'medication_reminder' | 'article_published';

export interface Child {
  id: number;
  name: string;
  photo_url: string | null;
  age_years: number | null;
  birth_date: string | null;
  weight_kg: number | null;
  height_cm: number | null;
  support_level: SupportLevel | null;
  support_level_label: string | null;
  allergies?: string[];
  created_at?: string;
  updated_at?: string;
}

export interface User {
  id: number;
  name: string;
  email: string;
  avatar_url: string | null;
  oauth_provider: 'google' | 'apple' | null;
  has_password: boolean;
  children?: Child[];
  created_at: string;
}

export interface AuthResponse {
  user: User;
  token: string;
  is_new_user?: boolean;
}

export interface Appointment {
  id: number;
  child_id: number;
  category: AppointmentCategory;
  title: string;
  is_recurring: boolean;
  day_of_week: number | null;
  date: string | null;
  ends_on: string | null;
  time: string;
  reminder_minutes: number;
  location_or_professional: string | null;
  notes: string | null;
}

export interface AppointmentOccurrence extends Appointment {
  occurrence_date: string;
}

export interface AppointmentsRangeResponse {
  start: string;
  end: string;
  occurrences: AppointmentOccurrence[];
  days_with_appointments: Record<string, AppointmentCategory[]>;
}

export interface Medication {
  id: number;
  child_id: number;
  name: string;
  dosage: string | null;
  scheduled_time: string;
  is_continuous: boolean;
  instructions: string | null;
  is_active: boolean;
  taken_today: boolean;
  created_at: string;
}

export interface MedicationSummary {
  taken_count: number;
  total_count: number;
  next_dose_time: string | null;
}

export interface MedicationsResponse {
  date: string;
  summary: MedicationSummary;
  medications: Medication[];
}

export interface MedicalRecord {
  id: number;
  child_id: number;
  type: MedicalRecordType;
  title: string;
  record_date: string;
  location: string | null;
  notes: string | null;
  has_file: boolean;
  file_name: string | null;
  file_mime_type: string | null;
  file_size: number | null;
  download_url: string | null;
  created_at: string;
}

export interface GrowthRecord {
  id: number;
  child_id: number;
  recorded_at: string;
  weight_kg: number | null;
  height_cm: number | null;
  notes: string | null;
  created_at: string;
}

export interface GrowthResponse {
  current: {
    weight_kg: number | null;
    height_cm: number | null;
    weight_delta_month: number | null;
  };
  records: GrowthRecord[];
}

export interface DiaryEntry {
  id: number;
  child_id: number;
  entry_date: string;
  category: DiaryCategory;
  content: string;
  created_at: string;
}

export interface Article {
  id: number;
  slug: string;
  topic: ArticleTopic;
  title: string;
  summary: string;
  body: string | null;
  key_points: string[];
  read_time_minutes: number;
  icon: string;
  is_featured: boolean;
  is_bookmarked: boolean;
  published_at: string | null;
}

export interface AppNotification {
  id: number;
  child_id: number | null;
  type: NotificationType;
  title: string;
  body: string;
  data: Record<string, unknown> | null;
  is_read: boolean;
  read_at: string | null;
  created_at: string;
}

export interface NotificationsResponse {
  unread_count: number;
  today: AppNotification[];
  earlier: AppNotification[];
}

export interface DashboardResponse {
  date: string;
  child: Child;
  appointments: AppointmentOccurrence[];
  medications_summary: MedicationSummary;
  growth_summary: {
    weight_kg: number | null;
    height_cm: number | null;
    weight_delta_month: number | null;
    medical_records_count: number;
  };
  featured_articles: Article[];
  unread_notifications_count: number;
}
