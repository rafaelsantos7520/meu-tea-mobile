import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { Image } from 'expo-image';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { ComponentRef, useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  RefreshControl,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import { getDashboardApi } from '@/api/endpoints';
import { DashboardResponse } from '@/api/types';
import { AvatarCircle } from '@/components/acolher/AvatarCircle';
import { Card } from '@/components/acolher/Card';
import { EmptyState } from '@/components/acolher/EmptyState';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { SpotlightTour, TourStep } from '@/components/acolher/SpotlightTour';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing } from '@/theme/tokens';
import { formatReminderLabel } from '@/utils/date';
import { getSecureItem, setSecureItem } from '@/utils/storage';

const HOME_TOUR_STORAGE_KEY = 'acolher_home_tour_v1';

const TOPIC_LABELS: Record<string, string> = {
  'voce-sabia': 'Você sabia?',
  direitos: 'Direitos e Leis',
  tratamentos: 'Tratamentos',
};

export default function HomeScreen() {
  const router = useRouter();
  const { user, activeChild } = useAuth();

  const [dashboard, setDashboard] = useState<DashboardResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [tourVisible, setTourVisible] = useState(false);

  const headerLeftRef = useRef<ComponentRef<typeof View> | null>(null);
  const bellRef = useRef<ComponentRef<typeof View> | null>(null);
  const appointmentsRef = useRef<ComponentRef<typeof View> | null>(null);
  const healthRef = useRef<ComponentRef<typeof View> | null>(null);

  const tourSteps = useMemo<TourStep[]>(
    () => [
      {
        id: 'profile',
        targetRef: headerLeftRef,
        title: 'Perfil e dados da criança',
        description:
          'Toque aqui para acessar seu perfil, trocar de criança ou atualizar alergias e nível de suporte.',
      },
      {
        id: 'notifications',
        targetRef: bellRef,
        title: 'Avisos e lembretes',
        description:
          'Aqui ficam os alertas de terapias, horários de medicação e novos conteúdos publicados.',
      },
      {
        id: 'appointments',
        targetRef: appointmentsRef,
        title: 'Compromissos de hoje',
        description:
          'Veja as terapias e consultas do dia. Se estiver livre, você pode adicionar um novo horário direto daqui.',
      },
      {
        id: 'health',
        targetRef: healthRef,
        title: 'Saúde e remédios',
        description:
          'Acompanhe as doses tomadas hoje, medidas de peso e altura e os exames salvos.',
      },
    ],
    []
  );

  const loadDashboard = useCallback(
    async (isRefresh = false) => {
      if (!activeChild) return;
      if (isRefresh) {
        setRefreshing(true);
      } else {
        setLoading(true);
      }
      setError(null);

      try {
        const data = await getDashboardApi(activeChild.id);
        setDashboard(data);
      } catch (err) {
        setError(extractApiError(err));
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [activeChild]
  );

  useFocusEffect(
    useCallback(() => {
      loadDashboard();
    }, [loadDashboard])
  );

  useEffect(() => {
    if (loading || !dashboard) return;
    let active = true;
    getSecureItem(HOME_TOUR_STORAGE_KEY).then((seen) => {
      if (active && !seen) {
        setTourVisible(true);
      }
    });
    return () => {
      active = false;
    };
  }, [loading, dashboard]);

  const handleFinishTour = useCallback(() => {
    setTourVisible(false);
    setSecureItem(HOME_TOUR_STORAGE_KEY, '1');
  }, []);

  const firstName = user?.name.split(' ')[0] ?? 'Responsável';
  const medSummary = dashboard?.medications_summary;
  const growth = dashboard?.growth_summary;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView
        contentContainerStyle={styles.content}
        refreshControl={
          <RefreshControl refreshing={refreshing} onRefresh={() => loadDashboard(true)} />
        }
      >
        <View style={styles.header}>
          <View ref={headerLeftRef} collapsable={false} style={styles.headerLeftWrap}>
            <Pressable onPress={() => router.push('/profile')} style={styles.headerLeft}>
              <AvatarCircle
                name={activeChild?.name ?? firstName}
                uri={activeChild?.photo_url}
                size={48}
              />
              <View>
                <Text style={styles.greeting}>Olá, {firstName}</Text>
                <Text style={styles.childCaption}>
                  Rotina de {activeChild?.name ?? 'sua criança'}
                </Text>
              </View>
            </Pressable>
          </View>

          <View style={styles.headerActions}>
            <Pressable
              onPress={() => setTourVisible(true)}
              style={styles.bellButton}
              accessibilityLabel="Ver tutorial da tela inicial"
            >
              <MaterialIcons name="help-outline" size={22} color={colors.primary} />
            </Pressable>

            <View ref={bellRef} collapsable={false}>
              <Pressable
                onPress={() => router.push('/notifications')}
                style={styles.bellButton}
              >
                <MaterialIcons name="notifications" size={24} color={colors.onSurface} />
                {(dashboard?.unread_notifications_count ?? 0) > 0 ? (
                  <View style={styles.bellBadge}>
                    <Text style={styles.bellBadgeText}>
                      {dashboard!.unread_notifications_count > 9
                        ? '9+'
                        : dashboard!.unread_notifications_count}
                    </Text>
                  </View>
                ) : null}
              </Pressable>
            </View>
          </View>
        </View>

        {error ? <FeedbackBanner message={error} tone="error" /> : null}

        {loading && !dashboard ? (
          <View style={styles.loadingBox}>
            <ActivityIndicator size="large" color={colors.primary} />
          </View>
        ) : (
          <>
            {/* Compromissos de hoje */}
            <View ref={appointmentsRef} collapsable={false} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Compromissos de hoje</Text>
                <Pressable onPress={() => router.push('/(tabs)/agenda')}>
                  <Text style={styles.sectionAction}>Ver agenda</Text>
                </Pressable>
              </View>

              {dashboard && dashboard.appointments.length > 0 ? (
                <View style={styles.listGap}>
                  {dashboard.appointments.map((item) => {
                    const isGreen = item.category === 'consultation';
                    const thumb = isGreen
                      ? require('../../../assets/images/stitch/inicio_2.jpg')
                      : require('../../../assets/images/stitch/inicio_1.jpg');
                    return (
                      <Card key={`${item.id}-${item.occurrence_date}`} style={styles.appointmentCard}>
                        <View style={styles.appointmentRow}>
                          <Image source={thumb} style={styles.appointmentThumb} contentFit="cover" />
                          <View style={styles.appointmentBody}>
                            <View style={styles.appointmentTop}>
                              <View
                                style={[
                                  styles.timeBadge,
                                  {
                                    backgroundColor: isGreen
                                      ? colors.teaGreenSoft
                                      : colors.teaBlueSoft,
                                  },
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
                              <View style={styles.reminderRow}>
                                <MaterialIcons
                                  name="notifications-active"
                                  size={15}
                                  color={colors.onSurfaceVariant}
                                />
                                <Text style={styles.reminderText}>
                                  {formatReminderLabel(item.reminder_minutes)}
                                </Text>
                              </View>
                            </View>
                            <Text style={styles.cardTitle}>{item.title}</Text>
                            {item.location_or_professional ? (
                              <Text style={styles.cardSubtitle}>
                                {item.location_or_professional}
                              </Text>
                            ) : null}
                          </View>
                        </View>
                      </Card>
                    );
                  })}
                </View>
              ) : (
                <EmptyState
                  icon="event-available"
                  title="Dia livre hoje"
                  description="Nenhum compromisso marcado para hoje. Que tal adicionar uma terapia ou consulta?"
                  actionLabel="Adicionar compromisso"
                  onAction={() => router.push('/new-appointment')}
                />
              )}
            </View>

            {/* Saúde e remédios */}
            <View ref={healthRef} collapsable={false} style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Saúde e remédios</Text>
                <Pressable onPress={() => router.push('/(tabs)/health')}>
                  <Text style={styles.sectionAction}>Ver tudo</Text>
                </Pressable>
              </View>

              <View style={styles.twoColGrid}>
                <Pressable style={styles.gridItem} onPress={() => router.push('/(tabs)/health')}>
                  <Card style={styles.summaryCard}>
                    <View style={[styles.iconBox, { backgroundColor: colors.teaBlueSoft }]}>
                      <MaterialIcons name="medication" size={22} color={colors.teaBlue} />
                    </View>
                    <Text style={styles.summaryLabel}>Remédios hoje</Text>
                    <Text style={styles.summaryValue}>
                      {medSummary
                        ? `${medSummary.taken_count} de ${medSummary.total_count} tomados`
                        : '0 de 0'}
                    </Text>
                    <Text style={styles.summaryHint}>
                      {medSummary?.next_dose_time
                        ? `Próximo às ${medSummary.next_dose_time}`
                        : 'Tudo em dia'}
                    </Text>
                  </Card>
                </Pressable>

                <Pressable style={styles.gridItem} onPress={() => router.push('/(tabs)/health')}>
                  <Card style={styles.summaryCard}>
                    <View style={[styles.iconBox, { backgroundColor: colors.teaGreenSoft }]}>
                      <MaterialIcons name="trending-up" size={22} color={colors.teaGreen} />
                    </View>
                    <Text style={styles.summaryLabel}>Evolução</Text>
                    <Text style={styles.summaryValue}>
                      {growth?.weight_kg ? `${String(growth.weight_kg).replace('.', ',')} kg` : '-- kg'}
                      {' · '}
                      {growth?.height_cm ? `${growth.height_cm} cm` : '-- cm'}
                    </Text>
                    <Text style={styles.summaryHint}>
                      {growth?.medical_records_count ?? 0}{' '}
                      {(growth?.medical_records_count ?? 0) === 1 ? 'exame salvo' : 'exames salvos'}
                    </Text>
                  </Card>
                </Pressable>
              </View>
            </View>

            {/* Notícias sobre TEA */}
            <View style={styles.section}>
              <View style={styles.sectionHeader}>
                <Text style={styles.sectionTitle}>Notícias sobre TEA</Text>
                <Pressable onPress={() => router.push('/(tabs)/news')}>
                  <Text style={styles.sectionAction}>Explorar</Text>
                </Pressable>
              </View>

              <View style={styles.listGap}>
                {(dashboard?.featured_articles ?? []).map((article) => (
                  <Pressable key={article.id} onPress={() => router.push('/(tabs)/news')}>
                    <Card style={styles.articleCard}>
                      <View style={styles.articleMetaRow}>
                        <Text style={styles.articleTopic}>
                          {TOPIC_LABELS[article.topic] ?? article.topic} · {article.read_time_minutes} min
                        </Text>
                      </View>
                      <Text style={styles.articleTitle}>{article.title}</Text>
                    </Card>
                  </Pressable>
                ))}
              </View>
            </View>
          </>
        )}
      </ScrollView>

      <SpotlightTour
        visible={tourVisible}
        steps={tourSteps}
        onFinish={handleFinishTour}
      />
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.lg,
    paddingBottom: spacing.section,
    gap: spacing.xl,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  headerLeftWrap: {
    flex: 1,
  },
  headerLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  greeting: {
    fontFamily: fonts.headlineBold,
    fontSize: 22,
    color: colors.onSurface,
  },
  childCaption: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  bellButton: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: `${colors.outlineVariant}66`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bellBadge: {
    position: 'absolute',
    top: 4,
    right: 4,
    minWidth: 18,
    height: 18,
    borderRadius: radius.full,
    backgroundColor: colors.error,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: 4,
  },
  bellBadgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: 10,
    color: colors.onError,
  },
  loadingBox: {
    paddingVertical: spacing.section,
    alignItems: 'center',
  },
  section: {
    gap: spacing.md,
  },
  sectionHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  sectionTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 18,
    color: colors.onSurface,
  },
  sectionAction: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  listGap: {
    gap: spacing.md,
  },
  appointmentCard: {
    padding: spacing.md,
  },
  appointmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  appointmentThumb: {
    width: 68,
    height: 68,
    borderRadius: radius.md,
    backgroundColor: colors.teaBlueSoft,
  },
  appointmentBody: {
    flex: 1,
    gap: spacing.xs,
  },
  appointmentTop: {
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
  reminderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
  },
  reminderText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  cardTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 17,
    color: colors.onSurface,
  },
  cardSubtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  twoColGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  gridItem: {
    flex: 1,
  },
  summaryCard: {
    gap: spacing.xs,
    flex: 1,
  },
  iconBox: {
    width: 40,
    height: 40,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.xs,
  },
  summaryLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  summaryValue: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  summaryHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  articleCard: {
    gap: spacing.xs,
  },
  articleMetaRow: {
    flexDirection: 'row',
    alignItems: 'center',
  },
  articleTopic: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.primary,
  },
  articleTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    lineHeight: 22,
    color: colors.onSurface,
  },
});
