import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useMemo, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import { deleteAppointmentApi, listAppointmentsApi } from '@/api/endpoints';
import { AppointmentsRangeResponse } from '@/api/types';
import { Card } from '@/components/acolher/Card';
import { EmptyState } from '@/components/acolher/EmptyState';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing } from '@/theme/tokens';
import {
  addDays,
  formatFullDayLabel,
  formatMonthYear,
  formatReminderLabel,
  formatWeekRange,
  startOfWeekSunday,
  toIsoDate,
  weekdayShort,
} from '@/utils/date';

export default function AgendaScreen() {
  const router = useRouter();
  const { activeChild } = useAuth();

  const [weekStart, setWeekStart] = useState(() => startOfWeekSunday(new Date()));
  const [selectedIso, setSelectedIso] = useState(() => toIsoDate(new Date()));
  const [schedule, setSchedule] = useState<AppointmentsRangeResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const weekDays = useMemo(
    () => Array.from({ length: 7 }, (_, i) => addDays(weekStart, i)),
    [weekStart]
  );

  const weekEnd = weekDays[6];

  const loadSchedule = useCallback(async () => {
    if (!activeChild) return;
    setLoading(true);
    setError(null);
    try {
      const data = await listAppointmentsApi(
        activeChild.id,
        toIsoDate(weekStart),
        toIsoDate(weekEnd)
      );
      setSchedule(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [activeChild, weekStart, weekEnd]);

  useFocusEffect(
    useCallback(() => {
      loadSchedule();
    }, [loadSchedule])
  );

  const selectedDateObj = useMemo(
    () => weekDays.find((d) => toIsoDate(d) === selectedIso) ?? weekDays[0],
    [weekDays, selectedIso]
  );

  const dayOccurrences = useMemo(
    () => (schedule?.occurrences ?? []).filter((o) => o.occurrence_date === selectedIso),
    [schedule, selectedIso]
  );

  const shiftWeek = (deltaDays: number) => {
    const nextStart = addDays(weekStart, deltaDays);
    setWeekStart(nextStart);
    setSelectedIso(toIsoDate(nextStart));
  };

  const handleDelete = (appointmentId: number, title: string) => {
    Alert.alert('Remover compromisso', `Deseja excluir "${title}" da agenda?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteAppointmentApi(appointmentId);
            await loadSchedule();
          } catch (err) {
            setError(extractApiError(err));
          }
        },
      },
    ]);
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.monthLabel}>{formatMonthYear(weekStart)}</Text>
            <Text style={styles.title}>Agenda</Text>
          </View>
          <Pressable
            onPress={() => router.push(`/new-appointment?date=${selectedIso}`)}
            style={styles.addBtn}
          >
            <MaterialIcons name="add" size={18} color={colors.onPrimary} />
            <Text style={styles.addBtnText}>Novo</Text>
          </Pressable>
        </View>

        <Card style={styles.calendarCard}>
          <View style={styles.weekNav}>
            <Pressable onPress={() => shiftWeek(-7)} style={styles.navIconBtn}>
              <MaterialIcons name="chevron-left" size={22} color={colors.onSurfaceVariant} />
            </Pressable>
            <Text style={styles.weekRangeLabel}>{formatWeekRange(weekStart, weekEnd)}</Text>
            <Pressable onPress={() => shiftWeek(7)} style={styles.navIconBtn}>
              <MaterialIcons name="chevron-right" size={22} color={colors.onSurfaceVariant} />
            </Pressable>
          </View>

          <View style={styles.daysGrid}>
            {weekDays.map((day) => {
              const iso = toIsoDate(day);
              const selected = iso === selectedIso;
              const categories = schedule?.days_with_appointments[iso] ?? [];
              const dotColor = selected
                ? colors.onPrimary
                : categories.includes('consultation')
                  ? colors.teaGreen
                  : categories.length > 0
                    ? colors.teaBlue
                    : 'transparent';

              return (
                <Pressable
                  key={iso}
                  onPress={() => setSelectedIso(iso)}
                  style={[styles.dayPill, selected ? styles.dayPillActive : null]}
                >
                  <Text style={[styles.dayWeek, selected ? styles.dayTextActive : null]}>
                    {weekdayShort(day.getDay())}
                  </Text>
                  <Text style={[styles.dayNum, selected ? styles.dayTextActive : null]}>
                    {day.getDate()}
                  </Text>
                  <View style={[styles.dot, { backgroundColor: dotColor }]} />
                </Pressable>
              );
            })}
          </View>
        </Card>

        {error ? <FeedbackBanner message={error} tone="error" /> : null}

        <View style={styles.listHeader}>
          <Text style={styles.dayLabel}>{formatFullDayLabel(selectedDateObj)}</Text>
          <Text style={styles.countLabel}>
            {dayOccurrences.length === 1
              ? '1 compromisso'
              : `${dayOccurrences.length} compromissos`}
          </Text>
        </View>

        {loading && !schedule ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : dayOccurrences.length === 0 ? (
          <EmptyState
            icon="event-available"
            title="Dia livre"
            description="Nenhum compromisso ou terapia marcado para este dia."
            actionLabel="Adicionar compromisso"
            onAction={() => router.push(`/new-appointment?date=${selectedIso}`)}
          />
        ) : (
          <View style={styles.listGap}>
            {dayOccurrences.map((item) => {
              const isGreen = item.category === 'consultation';
              const thumb = isGreen
                ? require('../../../assets/images/stitch/agenda_2.jpg')
                : require('../../../assets/images/stitch/agenda_1.jpg');
              return (
                <Card key={`${item.id}-${item.occurrence_date}`} style={styles.itemCard}>
                  <View style={styles.itemRow}>
                    <Image source={thumb} style={styles.itemThumb} contentFit="cover" />
                    <View style={styles.itemBody}>
                      <View style={styles.itemTop}>
                        <View
                          style={[
                            styles.timeBadge,
                            { backgroundColor: isGreen ? colors.teaGreenSoft : colors.teaBlueSoft },
                          ]}
                        >
                          <Text
                            style={[
                              styles.timeText,
                              { color: isGreen ? colors.teaGreen : colors.teaBlue },
                            ]}
                          >
                            {item.time}
                          </Text>
                        </View>

                        <View style={styles.itemMetaRight}>
                          <MaterialIcons
                            name="notifications-active"
                            size={15}
                            color={colors.onSurfaceVariant}
                          />
                          <Text style={styles.reminderText}>
                            {formatReminderLabel(item.reminder_minutes)}
                          </Text>
                          <Pressable
                            onPress={() =>
                              router.push({
                                pathname: '/new-appointment',
                                params: {
                                  id: String(item.id),
                                  category: item.category,
                                  title: item.title,
                                  is_recurring: item.is_recurring ? '1' : '0',
                                  day_of_week:
                                    item.day_of_week !== null ? String(item.day_of_week) : '',
                                  date: item.date ?? item.occurrence_date,
                                  time: item.time,
                                  reminder_minutes: String(item.reminder_minutes),
                                  location_or_professional: item.location_or_professional ?? '',
                                  notes: item.notes ?? '',
                                },
                              })
                            }
                            hitSlop={8}
                            style={styles.actionBtn}
                          >
                            <MaterialIcons name="edit" size={20} color={colors.primary} />
                          </Pressable>
                          <Pressable
                            onPress={() => handleDelete(item.id, item.title)}
                            hitSlop={8}
                            style={styles.actionBtn}
                          >
                            <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                          </Pressable>
                        </View>
                      </View>

                      <Text style={styles.itemTitle}>{item.title}</Text>
                      {item.location_or_professional ? (
                        <Text style={styles.itemSub}>{item.location_or_professional}</Text>
                      ) : null}
                      {item.is_recurring ? (
                        <Text style={styles.recurringTag}>Repete toda semana</Text>
                      ) : null}
                      {item.notes ? <Text style={styles.itemNotes}>{item.notes}</Text> : null}
                    </View>
                  </View>
                </Card>
              );
            })}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.lg,
    paddingBottom: spacing.section,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  monthLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  title: {
    fontFamily: fonts.headlineBold,
    fontSize: 28,
    color: colors.onSurface,
  },
  addBtn: {
    minHeight: 44,
    paddingHorizontal: spacing.lg,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  addBtnText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.onPrimary,
  },
  calendarCard: {
    padding: spacing.md,
    gap: spacing.md,
  },
  weekNav: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navIconBtn: {
    width: 36,
    height: 36,
    borderRadius: radius.full,
    alignItems: 'center',
    justifyContent: 'center',
  },
  weekRangeLabel: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  daysGrid: {
    flexDirection: 'row',
    gap: spacing.xs,
  },
  dayPill: {
    flex: 1,
    paddingVertical: spacing.sm,
    borderRadius: radius.md,
    alignItems: 'center',
    gap: 4,
  },
  dayPillActive: {
    backgroundColor: colors.primary,
  },
  dayWeek: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  dayNum: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  dayTextActive: {
    color: colors.onPrimary,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  listHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  dayLabel: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 18,
    color: colors.onSurface,
  },
  countLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  listGap: {
    gap: spacing.md,
  },
  itemCard: {
    padding: spacing.md,
  },
  itemRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  itemThumb: {
    width: 72,
    height: 72,
    borderRadius: radius.md,
    backgroundColor: colors.teaBlueSoft,
  },
  itemBody: {
    flex: 1,
    gap: spacing.xs,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: spacing.xs,
  },
  timeBadge: {
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  timeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
  },
  itemMetaRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  reminderText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  actionBtn: {
    marginLeft: spacing.sm,
  },
  itemTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 17,
    color: colors.onSurface,
  },
  itemSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  recurringTag: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.primary,
  },
  itemNotes: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
});
