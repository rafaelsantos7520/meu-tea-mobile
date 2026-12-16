import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import { createAppointmentApi, updateAppointmentApi } from '@/api/endpoints';
import { AppointmentCategory } from '@/api/types';
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { Card } from '@/components/acolher/Card';
import { ChipOption, ChipSelector } from '@/components/acolher/ChipSelector';
import { DateTimeField } from '@/components/acolher/DateTimeField';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, spacing } from '@/theme/tokens';
import { parseIsoDate, toIsoDate } from '@/utils/date';
import { scheduleLocalReminder } from '@/utils/notifications';

const CATEGORY_OPTIONS: ChipOption<AppointmentCategory>[] = [
  { label: 'Terapia', value: 'therapy' },
  { label: 'Consulta', value: 'consultation' },
  { label: 'Exame', value: 'exam' },
];

const SPECIALTIES_BY_CATEGORY: Record<AppointmentCategory, string[]> = {
  therapy: [
    'Fonoaudiologia',
    'Terapia ABA',
    'Psicologia',
    'Terapia Ocupacional',
    'Fisioterapia',
    'Musicoterapia',
    'Outra',
  ],
  consultation: [
    'Neuropediatra',
    'Pediatra',
    'Psiquiatra Infantil',
    'Dentista',
    'Oftalmologista',
    'Outro profissional',
  ],
  exam: ['Audiometria', 'BERA', 'Eletroencefalograma', 'Exame de Sangue', 'Outro exame'],
};

const WEEKDAYS: ChipOption<number>[] = [
  { label: 'Dom', value: 0 },
  { label: 'Seg', value: 1 },
  { label: 'Ter', value: 2 },
  { label: 'Qua', value: 3 },
  { label: 'Qui', value: 4 },
  { label: 'Sex', value: 5 },
  { label: 'Sáb', value: 6 },
];

const REMINDER_OPTIONS: ChipOption<number>[] = [
  { label: '15 min antes', value: 15 },
  { label: '30 min antes', value: 30 },
  { label: '1 hora antes', value: 60 },
  { label: '1 dia antes', value: 1440 },
];

export default function NewAppointmentScreen() {
  const router = useRouter();
  const params = useLocalSearchParams<{
    id?: string;
    category?: AppointmentCategory;
    title?: string;
    is_recurring?: string;
    day_of_week?: string;
    date?: string;
    time?: string;
    reminder_minutes?: string;
    location_or_professional?: string;
    notes?: string;
  }>();
  const { activeChild } = useAuth();

  const editingId = params.id ? Number.parseInt(params.id, 10) : null;
  const isEditing = editingId !== null && !Number.isNaN(editingId);

  const initialCategory: AppointmentCategory =
    params.category === 'consultation' || params.category === 'exam' || params.category === 'therapy'
      ? params.category
      : 'therapy';

  const initialPresets = SPECIALTIES_BY_CATEGORY[initialCategory];
  const paramTitle = params.title ?? '';
  const matchesPreset = paramTitle !== '' && initialPresets.includes(paramTitle);
  const fallbackCustomOption = initialPresets[initialPresets.length - 1];

  const initialIso = params.date || toIsoDate(new Date());
  const initialDayOfWeek =
    params.day_of_week !== undefined && params.day_of_week !== ''
      ? Number.parseInt(params.day_of_week, 10)
      : parseIsoDate(initialIso).getDay();

  const [category, setCategory] = useState<AppointmentCategory>(initialCategory);
  const [selectedPreset, setSelectedPreset] = useState<string>(
    paramTitle
      ? matchesPreset
        ? paramTitle
        : fallbackCustomOption
      : initialPresets[0]
  );
  const [customTitle, setCustomTitle] = useState(paramTitle && !matchesPreset ? paramTitle : '');
  const [dayOfWeek, setDayOfWeek] = useState<number>(initialDayOfWeek);
  const [isRecurring, setIsRecurring] = useState(
    params.is_recurring !== undefined ? params.is_recurring === '1' : initialCategory === 'therapy'
  );
  const [dateInput, setDateInput] = useState(initialIso);
  const [timeInput, setTimeInput] = useState(params.time || '14:30');
  const [reminderMinutes, setReminderMinutes] = useState<number>(
    params.reminder_minutes ? Number.parseInt(params.reminder_minutes, 10) : 30
  );
  const [locationOrPro, setLocationOrPro] = useState(params.location_or_professional ?? '');
  const [notes, setNotes] = useState(params.notes ?? '');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const presets = SPECIALTIES_BY_CATEGORY[category];
  const isCustomSelected =
    selectedPreset === 'Outra' ||
    selectedPreset === 'Outro profissional' ||
    selectedPreset === 'Outro exame';

  const handleCategoryChange = (next: AppointmentCategory) => {
    setCategory(next);
    setSelectedPreset(SPECIALTIES_BY_CATEGORY[next][0]);
    setCustomTitle('');
    setIsRecurring(next === 'therapy');
  };

  const handleSave = async () => {
    if (!activeChild) return;
    setError(null);

    const finalTitle =
      customTitle.trim() || (isCustomSelected ? '' : selectedPreset);

    if (!finalTitle) {
      setError('Informe a especialidade, profissional ou exame.');
      return;
    }

    if (!/^\d{2}:\d{2}$/.test(timeInput.trim())) {
      setError('Informe o horário no formato HH:MM (ex.: 14:30).');
      return;
    }

    const recurring = category === 'therapy' ? isRecurring : false;

    setLoading(true);
    try {
      const payload = {
        category,
        title: finalTitle,
        is_recurring: recurring,
        day_of_week: recurring ? dayOfWeek : null,
        date: dateInput.trim() || toIsoDate(new Date()),
        time: timeInput.trim(),
        reminder_minutes: reminderMinutes,
        location_or_professional: locationOrPro.trim() || null,
        notes: notes.trim() || null,
      };

      if (isEditing && editingId !== null) {
        await updateAppointmentApi(editingId, payload);
      } else {
        await createAppointmentApi(activeChild.id, payload);
      }

      if (!payload.is_recurring && payload.date) {
        const [hourStr, minStr] = payload.time.split(':');
        const target = parseIsoDate(payload.date);
        target.setHours(Number(hourStr) || 0, Number(minStr) || 0, 0, 0);
        const triggerDate = new Date(target.getTime() - payload.reminder_minutes * 60_000);
        await scheduleLocalReminder({
          title: `${payload.title} às ${payload.time}`,
          body: payload.location_or_professional || 'Lembrete de compromisso agendado.',
          triggerDate,
        });
      }

      router.back();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          contentContainerStyle={styles.content}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="interactive"
          automaticallyAdjustKeyboardInsets
        >
          <ScreenHeader title={isEditing ? 'Editar compromisso' : 'Novo compromisso'} />

          {error ? <FeedbackBanner message={error} tone="error" /> : null}

          <View style={styles.section}>
            <Text style={styles.label}>Categoria</Text>
            <ChipSelector
              options={CATEGORY_OPTIONS}
              selected={category}
              onSelect={handleCategoryChange}
            />
          </View>

          <View style={styles.section}>
            <Text style={styles.label}>
              {category === 'therapy'
                ? 'Especialidade'
                : category === 'consultation'
                  ? 'Profissional ou especialidade'
                  : 'Tipo de exame'}
            </Text>
            <ChipSelector
              options={presets.map((p) => ({ label: p, value: p }))}
              selected={selectedPreset}
              onSelect={setSelectedPreset}
            />
          </View>

          {(category !== 'therapy' || isCustomSelected) ? (
            <AppInput
              label={
                category === 'therapy'
                  ? 'Qual terapia?'
                  : category === 'consultation'
                    ? 'Ou digite o profissional / especialidade'
                    : 'Qual exame?'
              }
              leftIcon={category === 'exam' ? 'biotech' : 'person-search'}
              placeholder={
                category === 'therapy'
                  ? 'Ex.: Equoterapia, Psicopedagogia...'
                  : category === 'consultation'
                    ? 'Ex.: Dr. Marcos Silva · Geneticista'
                    : 'Ex.: Ressonância, Hemograma...'
              }
              value={customTitle}
              onChangeText={setCustomTitle}
            />
          ) : null}

          {category === 'therapy' ? (
            <Card style={styles.switchCard}>
              <View style={styles.switchRow}>
                <View style={styles.flex}>
                  <Text style={styles.switchTitle}>Repetir toda semana</Text>
                  <Text style={styles.switchSub}>
                    Aparece automaticamente na agenda semanal
                  </Text>
                </View>
                <Switch
                  value={isRecurring}
                  onValueChange={setIsRecurring}
                  trackColor={{ true: colors.primary, false: colors.outlineVariant }}
                />
              </View>
            </Card>
          ) : null}

          {category === 'therapy' && isRecurring ? (
            <View style={styles.section}>
              <Text style={styles.label}>Dia da semana</Text>
              <ChipSelector options={WEEKDAYS} selected={dayOfWeek} onSelect={setDayOfWeek} />
            </View>
          ) : (
            <DateTimeField
              label="Data"
              mode="date"
              value={dateInput}
              onChange={setDateInput}
            />
          )}

          <DateTimeField
            label="Horário"
            mode="time"
            value={timeInput}
            onChange={setTimeInput}
          />

          <View style={styles.section}>
            <Text style={styles.label}>Lembrete</Text>
            <ChipSelector
              options={REMINDER_OPTIONS}
              selected={reminderMinutes}
              onSelect={setReminderMinutes}
            />
          </View>

          <AppInput
            label={
              category === 'consultation'
                ? 'Clínica ou endereço (opcional)'
                : category === 'exam'
                  ? 'Laboratório ou local (opcional)'
                  : 'Local ou profissional (opcional)'
            }
            leftIcon="location-on"
            placeholder="Ex.: Dra. Camila Rocha · Sala 3"
            value={locationOrPro}
            onChangeText={setLocationOrPro}
          />

          <AppInput
            label={
              category === 'exam'
                ? 'Preparo ou pedido médico (opcional)'
                : 'Observações (opcional)'
            }
            leftIcon="notes"
            placeholder="Ex.: Levar exames anteriores e carteirinha"
            value={notes}
            onChangeText={setNotes}
            multiline
          />

          <AppButton
            title={isEditing ? 'Salvar alterações' : 'Salvar compromisso'}
            onPress={handleSave}
            loading={loading}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
  content: {
    flexGrow: 1,
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.lg,
    gap: spacing.lg,
  },
  section: {
    gap: spacing.sm,
  },
  label: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  switchCard: {
    padding: spacing.md,
  },
  switchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.md,
  },
  switchTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  switchSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
});
