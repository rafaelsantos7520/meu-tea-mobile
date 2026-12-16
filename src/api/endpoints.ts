import { apiClient } from './client';
import {
  Appointment,
  AppointmentCategory,
  AppointmentsRangeResponse,
  AppNotification,
  Article,
  ArticleTopic,
  AuthResponse,
  Child,
  DashboardResponse,
  DiaryCategory,
  DiaryEntry,
  GrowthRecord,
  GrowthResponse,
  MedicalRecord,
  MedicalRecordType,
  Medication,
  MedicationsResponse,
  MedicationSummary,
  NotificationsResponse,
  SupportLevel,
  User,
} from './types';

export interface RNFileUpload {
  uri: string;
  name: string;
  type: string;
}

// Auth
export async function registerApi(payload: {
  name: string;
  email: string;
  password: string;
  device_name?: string;
}): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/register', payload);
  return data;
}

export async function loginApi(payload: {
  email: string;
  password: string;
  device_name?: string;
}): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>('/auth/login', payload);
  return data;
}

export async function oauthLoginApi(
  provider: 'google' | 'apple',
  payload: { id_token: string; name?: string; device_name?: string }
): Promise<AuthResponse> {
  const { data } = await apiClient.post<AuthResponse>(`/auth/oauth/${provider}`, payload);
  return data;
}

export async function logoutApi(): Promise<void> {
  await apiClient.post('/auth/logout');
}

export async function forgotPasswordApi(email: string): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>('/auth/forgot-password', { email });
  return data;
}

export async function resetPasswordApi(payload: {
  email: string;
  token: string;
  password: string;
  password_confirmation: string;
}): Promise<{ message: string }> {
  const { data } = await apiClient.post<{ message: string }>('/auth/reset-password', payload);
  return data;
}

// Guardian profile
export async function getMeApi(): Promise<User> {
  const { data } = await apiClient.get<{ data: User }>('/me');
  return data.data;
}

export async function updateMeApi(payload: { name: string; email: string }): Promise<User> {
  const { data } = await apiClient.put<{ data: User }>('/me', payload);
  return data.data;
}

export async function updatePasswordApi(payload: {
  current_password?: string;
  password: string;
  password_confirmation: string;
}): Promise<{ message: string }> {
  const { data } = await apiClient.put<{ message: string }>('/me/password', payload);
  return data;
}

// Children
export async function listChildrenApi(): Promise<Child[]> {
  const { data } = await apiClient.get<{ data: Child[] }>('/children');
  return data.data;
}

export async function createChildApi(payload: {
  name: string;
  age_years?: number | null;
  birth_date?: string | null;
  weight_kg?: number | null;
  height_cm?: number | null;
  support_level?: SupportLevel | null;
  allergies?: string[];
}): Promise<Child> {
  const { data } = await apiClient.post<{ data: Child }>('/children', payload);
  return data.data;
}

export async function updateChildApi(
  childId: number,
  payload: {
    name?: string;
    age_years?: number | null;
    birth_date?: string | null;
    weight_kg?: number | null;
    height_cm?: number | null;
    support_level?: SupportLevel | null;
  }
): Promise<Child> {
  const { data } = await apiClient.put<{ data: Child }>(`/children/${childId}`, payload);
  return data.data;
}

export async function uploadChildPhotoApi(childId: number, file: RNFileUpload): Promise<Child> {
  const formData = new FormData();
  formData.append('photo', file as unknown as Blob);
  const { data } = await apiClient.post<{ data: Child }>(`/children/${childId}/photo`, formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return data.data;
}

export async function updateAllergiesApi(childId: number, allergies: string[]): Promise<Child> {
  const { data } = await apiClient.put<{ data: Child }>(`/children/${childId}/allergies`, { allergies });
  return data.data;
}

// Dashboard
export async function getDashboardApi(childId: number, date?: string): Promise<DashboardResponse> {
  const { data } = await apiClient.get<DashboardResponse>(`/children/${childId}/dashboard`, {
    params: date ? { date } : undefined,
  });
  return data;
}

// Appointments
export async function listAppointmentsApi(
  childId: number,
  start: string,
  end: string
): Promise<AppointmentsRangeResponse> {
  const { data } = await apiClient.get<AppointmentsRangeResponse>(`/children/${childId}/appointments`, {
    params: { start, end },
  });
  return data;
}

export async function createAppointmentApi(
  childId: number,
  payload: {
    category: AppointmentCategory;
    title: string;
    is_recurring: boolean;
    day_of_week?: number | null;
    date?: string | null;
    ends_on?: string | null;
    time: string;
    reminder_minutes: number;
    location_or_professional?: string | null;
    notes?: string | null;
  }
): Promise<Appointment> {
  const { data } = await apiClient.post<{ data: Appointment }>(`/children/${childId}/appointments`, payload);
  return data.data;
}

export async function updateAppointmentApi(
  appointmentId: number,
  payload: {
    category: AppointmentCategory;
    title: string;
    is_recurring: boolean;
    day_of_week?: number | null;
    date?: string | null;
    ends_on?: string | null;
    time: string;
    reminder_minutes: number;
    location_or_professional?: string | null;
    notes?: string | null;
  }
): Promise<Appointment> {
  const { data } = await apiClient.put<{ data: Appointment }>(`/appointments/${appointmentId}`, payload);
  return data.data;
}

export async function deleteAppointmentApi(appointmentId: number): Promise<void> {
  await apiClient.delete(`/appointments/${appointmentId}`);
}

// Health - Medications
export async function listMedicationsApi(childId: number, date?: string): Promise<MedicationsResponse> {
  const { data } = await apiClient.get<MedicationsResponse>(`/children/${childId}/medications`, {
    params: date ? { date } : undefined,
  });
  return data;
}

export async function createMedicationApi(
  childId: number,
  payload: {
    name: string;
    dosage?: string | null;
    scheduled_time: string;
    is_continuous?: boolean;
    instructions?: string | null;
  }
): Promise<Medication> {
  const { data } = await apiClient.post<{ data: Medication }>(`/children/${childId}/medications`, payload);
  return data.data;
}

export async function deleteMedicationApi(medicationId: number): Promise<void> {
  await apiClient.delete(`/medications/${medicationId}`);
}

export async function toggleMedicationDoseApi(
  medicationId: number,
  date?: string
): Promise<{ medication_id: number; dose_date: string; taken: boolean; summary: MedicationSummary }> {
  const { data } = await apiClient.post<{
    medication_id: number;
    dose_date: string;
    taken: boolean;
    summary: MedicationSummary;
  }>(`/medications/${medicationId}/doses/toggle`, date ? { date } : {});
  return data;
}

// Health - Medical Records
export async function listMedicalRecordsApi(
  childId: number,
  type?: MedicalRecordType
): Promise<MedicalRecord[]> {
  const { data } = await apiClient.get<{ data: MedicalRecord[] }>(`/children/${childId}/medical-records`, {
    params: type ? { type } : undefined,
  });
  return data.data;
}

export async function createMedicalRecordApi(
  childId: number,
  payload: {
    type: MedicalRecordType;
    title: string;
    record_date: string;
    location?: string | null;
    notes?: string | null;
    file?: RNFileUpload | null;
  }
): Promise<MedicalRecord> {
  const formData = new FormData();
  formData.append('type', payload.type);
  formData.append('title', payload.title);
  formData.append('record_date', payload.record_date);
  if (payload.location) formData.append('location', payload.location);
  if (payload.notes) formData.append('notes', payload.notes);
  if (payload.file) formData.append('file', payload.file as unknown as Blob);

  const { data } = await apiClient.post<{ data: MedicalRecord }>(
    `/children/${childId}/medical-records`,
    formData,
    { headers: { 'Content-Type': 'multipart/form-data' } }
  );
  return data.data;
}

export async function deleteMedicalRecordApi(recordId: number): Promise<void> {
  await apiClient.delete(`/medical-records/${recordId}`);
}

// Health - Growth & Diary
export async function listGrowthApi(childId: number): Promise<GrowthResponse> {
  const { data } = await apiClient.get<GrowthResponse>(`/children/${childId}/growth`);
  return data;
}

export async function createGrowthApi(
  childId: number,
  payload: {
    recorded_at: string;
    weight_kg?: number | null;
    height_cm?: number | null;
    notes?: string | null;
  }
): Promise<GrowthRecord> {
  const { data } = await apiClient.post<{ data: GrowthRecord }>(`/children/${childId}/growth`, payload);
  return data.data;
}

export async function listDiaryEntriesApi(
  childId: number,
  category?: DiaryCategory
): Promise<DiaryEntry[]> {
  const { data } = await apiClient.get<{ data: DiaryEntry[] }>(`/children/${childId}/diary-entries`, {
    params: category ? { category } : undefined,
  });
  return data.data;
}

export async function createDiaryEntryApi(
  childId: number,
  payload: {
    entry_date: string;
    category: DiaryCategory;
    content: string;
  }
): Promise<DiaryEntry> {
  const { data } = await apiClient.post<{ data: DiaryEntry }>(`/children/${childId}/diary-entries`, payload);
  return data.data;
}

export async function deleteDiaryEntryApi(entryId: number): Promise<void> {
  await apiClient.delete(`/diary-entries/${entryId}`);
}

// Articles
export async function listArticlesApi(params?: {
  topic?: ArticleTopic;
  bookmarked?: boolean;
  featured?: boolean;
}): Promise<Article[]> {
  const { data } = await apiClient.get<{ data: Article[] }>('/articles', {
    params: {
      ...(params?.topic ? { topic: params.topic } : {}),
      ...(params?.bookmarked ? { bookmarked: 1 } : {}),
      ...(params?.featured ? { featured: 1 } : {}),
    },
  });
  return data.data;
}

export async function getArticleApi(articleId: number): Promise<Article> {
  const { data } = await apiClient.get<{ data: Article }>(`/articles/${articleId}`);
  return data.data;
}

export async function bookmarkArticleApi(articleId: number): Promise<void> {
  await apiClient.post(`/articles/${articleId}/bookmark`);
}

export async function unbookmarkArticleApi(articleId: number): Promise<void> {
  await apiClient.delete(`/articles/${articleId}/bookmark`);
}

// Notifications
export async function listNotificationsApi(): Promise<NotificationsResponse> {
  const { data } = await apiClient.get<NotificationsResponse>('/notifications');
  return data;
}

export async function markNotificationReadApi(notificationId: number): Promise<AppNotification> {
  const { data } = await apiClient.post<{ data: AppNotification }>(`/notifications/${notificationId}/read`);
  return data.data;
}

export async function markAllNotificationsReadApi(): Promise<void> {
  await apiClient.post('/notifications/mark-all-read');
}

export async function registerDeviceApi(payload: {
  token: string;
  platform: 'ios' | 'android' | 'web';
}): Promise<void> {
  await apiClient.post('/me/devices', payload);
}

export async function unregisterDeviceApi(token: string): Promise<void> {
  await apiClient.delete(`/me/devices/${encodeURIComponent(token)}`);
}
