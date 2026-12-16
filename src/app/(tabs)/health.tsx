import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect, useRouter } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Alert,
  KeyboardAvoidingView,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import {
  createGrowthApi,
  deleteDiaryEntryApi,
  deleteMedicalRecordApi,
  deleteMedicationApi,
  listDiaryEntriesApi,
  listGrowthApi,
  listMedicalRecordsApi,
  listMedicationsApi,
  toggleMedicationDoseApi,
  updateAllergiesApi,
} from '@/api/endpoints';
import {
  DiaryCategory,
  DiaryEntry,
  GrowthResponse,
  MedicalRecord,
  MedicationsResponse,
} from '@/api/types';
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { Card } from '@/components/acolher/Card';
import { EmptyState } from '@/components/acolher/EmptyState';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing } from '@/theme/tokens';
import { formatBrDate, toIsoDate } from '@/utils/date';

type HealthTab = 'medications' | 'records' | 'growth';

const DIARY_LABELS: Record<DiaryCategory, string> = {
  communication: 'Comunicação',
  autonomy: 'Autonomia',
  feeding: 'Alimentação',
  sleep: 'Sono',
  behavior: 'Comportamento',
};

export default function HealthScreen() {
  const router = useRouter();
  const { activeChild, refreshMe } = useAuth();

  const [activeTab, setActiveTab] = useState<HealthTab>('medications');
  const [medData, setMedData] = useState<MedicationsResponse | null>(null);
  const [records, setRecords] = useState<MedicalRecord[]>([]);
  const [growth, setGrowth] = useState<GrowthResponse | null>(null);
  const [diaryEntries, setDiaryEntries] = useState<DiaryEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  // Allergies modal
  const [allergiesModalOpen, setAllergiesModalOpen] = useState(false);
  const [allergiesText, setAllergiesText] = useState('');
  const [savingAllergies, setSavingAllergies] = useState(false);

  // Growth modal
  const [growthModalOpen, setGrowthModalOpen] = useState(false);
  const [weightInput, setWeightInput] = useState('');
  const [heightInput, setHeightInput] = useState('');
  const [savingGrowth, setSavingGrowth] = useState(false);

  const loadAll = useCallback(async () => {
    if (!activeChild) return;
    setLoading(true);
    setError(null);
    try {
      if (activeTab === 'medications') {
        setMedData(await listMedicationsApi(activeChild.id));
      } else if (activeTab === 'records') {
        setRecords(await listMedicalRecordsApi(activeChild.id));
      } else {
        const [growthRes, diaryRes] = await Promise.all([
          listGrowthApi(activeChild.id),
          listDiaryEntriesApi(activeChild.id),
        ]);
        setGrowth(growthRes);
        setDiaryEntries(diaryRes);
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [activeChild, activeTab]);

  useFocusEffect(
    useCallback(() => {
      loadAll();
    }, [loadAll])
  );

  const handleToggleDose = async (medicationId: number) => {
    try {
      const res = await toggleMedicationDoseApi(medicationId);
      setMedData((prev) =>
        prev
          ? {
              ...prev,
              summary: res.summary,
              medications: prev.medications.map((m) =>
                m.id === medicationId ? { ...m, taken_today: res.taken } : m
              ),
            }
          : prev
      );
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleDeleteMedication = (id: number, name: string) => {
    Alert.alert('Remover medicação', `Deseja remover "${name}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMedicationApi(id);
            await loadAll();
          } catch (err) {
            setError(extractApiError(err));
          }
        },
      },
    ]);
  };

  const handleDeleteRecord = (id: number, title: string) => {
    Alert.alert('Remover documento', `Deseja excluir "${title}"?`, [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteMedicalRecordApi(id);
            await loadAll();
          } catch (err) {
            setError(extractApiError(err));
          }
        },
      },
    ]);
  };

  const handleDeleteDiary = (id: number) => {
    Alert.alert('Remover registro', 'Deseja excluir esta entrada do diário?', [
      { text: 'Cancelar', style: 'cancel' },
      {
        text: 'Remover',
        style: 'destructive',
        onPress: async () => {
          try {
            await deleteDiaryEntryApi(id);
            await loadAll();
          } catch (err) {
            setError(extractApiError(err));
          }
        },
      },
    ]);
  };

  const openAllergiesModal = () => {
    setAllergiesText((activeChild?.allergies ?? []).join(', '));
    setAllergiesModalOpen(true);
  };

  const handleSaveAllergies = async () => {
    if (!activeChild) return;
    setSavingAllergies(true);
    try {
      const items = allergiesText
        .split(',')
        .map((s) => s.trim())
        .filter(Boolean);
      await updateAllergiesApi(activeChild.id, items);
      await refreshMe();
      setAllergiesModalOpen(false);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingAllergies(false);
    }
  };

  const handleSaveGrowth = async () => {
    if (!activeChild) return;
    const w = weightInput.trim() ? Number.parseFloat(weightInput.trim().replace(',', '.')) : null;
    const h = heightInput.trim() ? Number.parseFloat(heightInput.trim().replace(',', '.')) : null;

    if ((w === null || Number.isNaN(w)) && (h === null || Number.isNaN(h))) {
      setError('Informe ao menos peso ou altura.');
      return;
    }

    setSavingGrowth(true);
    try {
      await createGrowthApi(activeChild.id, {
        recorded_at: toIsoDate(new Date()),
        weight_kg: w !== null && !Number.isNaN(w) ? w : null,
        height_cm: h !== null && !Number.isNaN(h) ? h : null,
      });
      await Promise.all([loadAll(), refreshMe()]);
      setWeightInput('');
      setHeightInput('');
      setGrowthModalOpen(false);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setSavingGrowth(false);
    }
  };

  const summary = medData?.summary;
  const progressPct =
    summary && summary.total_count > 0
      ? Math.round((summary.taken_count / summary.total_count) * 100)
      : 0;

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.caption}>{activeChild?.name ?? 'Criança'} · Acompanhamento</Text>
            <Text style={styles.title}>Saúde</Text>
          </View>
          <Pressable
            onPress={() =>
              router.push(
                activeTab === 'records'
                  ? '/new-health-record?type=exame'
                  : activeTab === 'growth'
                    ? '/new-health-record?type=diario'
                    : '/new-health-record?type=remedio'
              )
            }
            style={styles.addBtn}
          >
            <MaterialIcons name="add" size={18} color={colors.onPrimary} />
            <Text style={styles.addBtnText}>Novo</Text>
          </Pressable>
        </View>

        <View style={styles.segmentedBar}>
          {(
            [
              { key: 'medications', label: 'Remédios' },
              { key: 'records', label: 'Exames' },
              { key: 'growth', label: 'Evolução' },
            ] as const
          ).map((tab) => {
            const active = activeTab === tab.key;
            return (
              <Pressable
                key={tab.key}
                onPress={() => setActiveTab(tab.key)}
                style={[styles.segmentBtn, active ? styles.segmentBtnActive : null]}
              >
                <Text style={[styles.segmentText, active ? styles.segmentTextActive : null]}>
                  {tab.label}
                </Text>
              </Pressable>
            );
          })}
        </View>

        {error ? <FeedbackBanner message={error} tone="error" /> : null}

        {loading && !medData ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : activeTab === 'medications' ? (
          <View style={styles.tabGap}>
            <Card style={styles.progressCard}>
              <View style={styles.progressTop}>
                <View style={styles.progressLeft}>
                  <MaterialIcons name="medication" size={22} color={colors.primary} />
                  <View>
                    <Text style={styles.progressTitle}>Doses de hoje</Text>
                    <Text style={styles.progressCount}>
                      {summary
                        ? `${summary.taken_count} de ${summary.total_count} ${
                            summary.taken_count === 1 ? 'tomada' : 'tomadas'
                          }`
                        : '0 de 0'}
                    </Text>
                  </View>
                </View>
                {summary?.next_dose_time ? (
                  <View style={styles.nextTimeBadge}>
                    <Text style={styles.nextTimeText}>{summary.next_dose_time}</Text>
                  </View>
                ) : null}
              </View>
              <View style={styles.progressTrack}>
                <View style={[styles.progressFill, { width: `${progressPct}%` }]} />
              </View>
            </Card>

            <Text style={styles.sectionTitle}>Prescrições ativas</Text>
            {(medData?.medications ?? []).length === 0 ? (
              <EmptyState
                icon="medication"
                title="Nenhuma medicação cadastrada"
                description="Adicione os remédios ou suplementos de uso contínuo para acompanhar as doses diárias."
                actionLabel="Adicionar medicação"
                onAction={() => router.push('/new-health-record?type=remedio')}
              />
            ) : (
              medData!.medications.map((med) => (
                <Card key={med.id} style={styles.medCard}>
                  <View style={styles.medRow}>
                    <Pressable onPress={() => handleToggleDose(med.id)} style={styles.medToggleArea}>
                      <MaterialIcons
                        name={med.taken_today ? 'check-circle' : 'radio-button-unchecked'}
                        size={28}
                        color={med.taken_today ? colors.teaGreen : colors.outline}
                      />
                      <View style={styles.medInfo}>
                        <View style={styles.medBadges}>
                          <Text style={styles.medTime}>{med.scheduled_time}</Text>
                          <View
                            style={[
                              styles.statusPill,
                              {
                                backgroundColor: med.taken_today
                                  ? colors.teaGreenSoft
                                  : colors.teaYellowSoft,
                              },
                            ]}
                          >
                            <Text
                              style={[
                                styles.statusPillText,
                                { color: med.taken_today ? colors.teaGreen : colors.teaYellow },
                              ]}
                            >
                              {med.taken_today ? 'Tomado' : 'Pendente'}
                            </Text>
                          </View>
                        </View>
                        <Text style={styles.medName}>{med.name}</Text>
                        {med.dosage || med.instructions ? (
                          <Text style={styles.medDesc}>
                            {[med.dosage, med.instructions].filter(Boolean).join(' · ')}
                          </Text>
                        ) : null}
                      </View>
                    </Pressable>
                    <Pressable
                      onPress={() => handleDeleteMedication(med.id, med.name)}
                      hitSlop={8}
                    >
                      <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                    </Pressable>
                  </View>
                </Card>
              ))
            )}

            <Pressable onPress={openAllergiesModal}>
              <Card style={styles.allergiesCard}>
                <View style={styles.allergiesTop}>
                  <View style={styles.allergiesTitleRow}>
                    <MaterialIcons name="shield" size={20} color={colors.teaYellow} />
                    <Text style={styles.sectionTitle}>Alergias e restrições</Text>
                  </View>
                  <Text style={styles.editLink}>Editar</Text>
                </View>
                <Text style={styles.allergiesValue}>
                  {activeChild?.allergies && activeChild.allergies.length > 0
                    ? activeChild.allergies.join(' · ')
                    : 'Nenhuma alergia registrada'}
                </Text>
              </Card>
            </Pressable>
          </View>
        ) : activeTab === 'records' ? (
          <View style={styles.tabGap}>
            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Documentos salvos</Text>
              <Text style={styles.countLabel}>
                {records.length} {records.length === 1 ? 'arquivo' : 'arquivos'}
              </Text>
            </View>

            {records.length === 0 ? (
              <EmptyState
                icon="upload-file"
                title="Nenhum exame ou receita"
                description="Guarde laudos, exames e receitas em PDF ou foto sempre à mão."
                actionLabel="Adicionar exame"
                onAction={() => router.push('/new-health-record?type=exame')}
              />
            ) : (
              records.map((rec) => (
                <Card key={rec.id} style={styles.recordCard}>
                  <View style={styles.recordHeader}>
                    <View style={styles.recordBadge}>
                      <Text style={styles.recordBadgeText}>
                        {rec.type === 'exam' ? 'Exame' : 'Receita'} · {formatBrDate(rec.record_date)}
                      </Text>
                    </View>
                    <Pressable onPress={() => handleDeleteRecord(rec.id, rec.title)} hitSlop={8}>
                      <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                    </Pressable>
                  </View>
                  <Text style={styles.recordTitle}>{rec.title}</Text>
                  {rec.location || rec.notes ? (
                    <Text style={styles.recordSub}>
                      {[rec.location, rec.notes].filter(Boolean).join(' · ')}
                    </Text>
                  ) : null}
                  {rec.has_file && rec.file_name ? (
                    <View style={styles.fileChip}>
                      <MaterialIcons name="attach-file" size={16} color={colors.primary} />
                      <Text style={styles.fileChipText} numberOfLines={1}>
                        {rec.file_name}
                      </Text>
                    </View>
                  ) : null}
                </Card>
              ))
            )}
          </View>
        ) : (
          <View style={styles.tabGap}>
            <View style={styles.twoColGrid}>
              <Card style={styles.growthCard}>
                <MaterialIcons name="monitor-weight" size={22} color={colors.primary} />
                <Text style={styles.growthLabel}>Peso atual</Text>
                <Text style={styles.growthValue}>
                  {growth?.current.weight_kg !== null && growth?.current.weight_kg !== undefined
                    ? `${String(growth.current.weight_kg).replace('.', ',')} kg`
                    : '-- kg'}
                </Text>
                {growth?.current.weight_delta_month !== null &&
                growth?.current.weight_delta_month !== undefined ? (
                  <Text style={styles.growthHint}>
                    {growth.current.weight_delta_month >= 0 ? '+' : ''}
                    {String(growth.current.weight_delta_month).replace('.', ',')} kg este mês
                  </Text>
                ) : null}
              </Card>

              <Card style={styles.growthCard}>
                <MaterialIcons name="straighten" size={22} color={colors.teaGreen} />
                <Text style={styles.growthLabel}>Altura</Text>
                <Text style={styles.growthValue}>
                  {growth?.current.height_cm !== null && growth?.current.height_cm !== undefined
                    ? `${growth.current.height_cm} cm`
                    : '-- cm'}
                </Text>
                <Pressable onPress={() => setGrowthModalOpen(true)}>
                  <Text style={styles.editLink}>Atualizar medidas</Text>
                </Pressable>
              </Card>
            </View>

            <View style={styles.rowBetween}>
              <Text style={styles.sectionTitle}>Diário de evolução</Text>
              <Pressable onPress={() => router.push('/new-health-record?type=diario')}>
                <Text style={styles.editLink}>Escrever</Text>
              </Pressable>
            </View>

            {diaryEntries.length === 0 ? (
              <EmptyState
                icon="edit-note"
                title="Diário vazio"
                description="Registre avanços na comunicação, sono, alimentação ou comportamento."
                actionLabel="Escrever no diário"
                onAction={() => router.push('/new-health-record?type=diario')}
              />
            ) : (
              diaryEntries.map((entry) => (
                <Card key={entry.id} style={styles.diaryCard}>
                  <View style={styles.recordHeader}>
                    <View style={styles.diaryMeta}>
                      <View style={styles.diaryBadge}>
                        <Text style={styles.diaryBadgeText}>
                          {DIARY_LABELS[entry.category]}
                        </Text>
                      </View>
                      <Text style={styles.diaryDate}>{formatBrDate(entry.entry_date)}</Text>
                    </View>
                    <Pressable onPress={() => handleDeleteDiary(entry.id)} hitSlop={8}>
                      <MaterialIcons name="delete-outline" size={20} color={colors.error} />
                    </Pressable>
                  </View>
                  <Text style={styles.diaryContent}>{entry.content}</Text>
                </Card>
              ))
            )}
          </View>
        )}
      </ScrollView>

      {/* Allergies Modal */}
      <Modal
        visible={allergiesModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setAllergiesModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Alergias e restrições</Text>
            <AppInput
              label="Separe por vírgula"
              placeholder="Ex.: Lactose, Corante amarelo"
              value={allergiesText}
              onChangeText={setAllergiesText}
            />
            <View style={styles.modalActions}>
              <AppButton
                title="Cancelar"
                variant="outline"
                onPress={() => setAllergiesModalOpen(false)}
                style={styles.flex}
              />
              <AppButton
                title="Salvar"
                onPress={handleSaveAllergies}
                loading={savingAllergies}
                style={styles.flex}
              />
            </View>
          </Card>
        </KeyboardAvoidingView>
      </Modal>

      {/* Growth Modal */}
      <Modal
        visible={growthModalOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setGrowthModalOpen(false)}
      >
        <KeyboardAvoidingView
          style={styles.modalBackdrop}
          behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        >
          <Card style={styles.modalCard}>
            <Text style={styles.modalTitle}>Registrar peso e altura</Text>
            <AppInput
              label="Peso"
              placeholder="16,5"
              rightSuffix="kg"
              keyboardType="decimal-pad"
              value={weightInput}
              onChangeText={setWeightInput}
            />
            <AppInput
              label="Altura"
              placeholder="104"
              rightSuffix="cm"
              keyboardType="numeric"
              value={heightInput}
              onChangeText={setHeightInput}
            />
            <View style={styles.modalActions}>
              <AppButton
                title="Cancelar"
                variant="outline"
                onPress={() => setGrowthModalOpen(false)}
                style={styles.flex}
              />
              <AppButton
                title="Salvar"
                onPress={handleSaveGrowth}
                loading={savingGrowth}
                style={styles.flex}
              />
            </View>
          </Card>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  flex: { flex: 1 },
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
  caption: {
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
  segmentedBar: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceLow,
    borderRadius: radius.md,
    padding: 4,
    gap: 4,
  },
  segmentBtn: {
    flex: 1,
    minHeight: 40,
    borderRadius: radius.sm + 2,
    alignItems: 'center',
    justifyContent: 'center',
  },
  segmentBtnActive: {
    backgroundColor: colors.surfaceLowest,
  },
  segmentText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  segmentTextActive: {
    color: colors.primary,
  },
  tabGap: {
    gap: spacing.md,
  },
  progressCard: {
    gap: spacing.md,
  },
  progressTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  progressLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  progressTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  progressCount: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 18,
    color: colors.onSurface,
  },
  nextTimeBadge: {
    backgroundColor: colors.teaBlueSoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  nextTimeText: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.teaBlue,
  },
  progressTrack: {
    height: 8,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceLow,
    overflow: 'hidden',
  },
  progressFill: {
    height: '100%',
    backgroundColor: colors.teaGreen,
    borderRadius: radius.full,
  },
  sectionTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 17,
    color: colors.onSurface,
  },
  medCard: {
    padding: spacing.md,
  },
  medRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  medToggleArea: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  medInfo: {
    flex: 1,
    gap: 4,
  },
  medBadges: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  medTime: {
    fontFamily: fonts.monoMedium,
    fontSize: 13,
    color: colors.onSurface,
  },
  statusPill: {
    paddingHorizontal: spacing.sm,
    paddingVertical: 2,
    borderRadius: radius.full,
  },
  statusPillText: {
    fontFamily: fonts.bodyBold,
    fontSize: 11,
  },
  medName: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  medDesc: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  allergiesCard: {
    gap: spacing.sm,
  },
  allergiesTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  allergiesTitleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  editLink: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.primary,
  },
  allergiesValue: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  countLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  recordCard: {
    gap: spacing.xs,
  },
  recordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  recordBadge: {
    backgroundColor: colors.teaBlueSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  recordBadgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.teaBlue,
  },
  recordTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  recordSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  fileChip: {
    marginTop: spacing.xs,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    backgroundColor: colors.surfaceLow,
    paddingHorizontal: spacing.sm,
    paddingVertical: spacing.xs,
    borderRadius: radius.sm,
    alignSelf: 'flex-start',
  },
  fileChipText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.primary,
    maxWidth: 240,
  },
  twoColGrid: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  growthCard: {
    flex: 1,
    gap: spacing.xs,
  },
  growthLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  growthValue: {
    fontFamily: fonts.headlineBold,
    fontSize: 22,
    color: colors.onSurface,
  },
  growthHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 12,
    color: colors.teaGreen,
  },
  diaryCard: {
    gap: spacing.sm,
  },
  diaryMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  diaryBadge: {
    backgroundColor: colors.teaGreenSoft,
    paddingHorizontal: spacing.sm,
    paddingVertical: 3,
    borderRadius: radius.full,
  },
  diaryBadgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.teaGreen,
  },
  diaryDate: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.onSurfaceVariant,
  },
  diaryContent: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.onSurface,
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.45)',
    justifyContent: 'center',
    padding: spacing.pageMargin,
  },
  modalCard: {
    gap: spacing.md,
  },
  modalTitle: {
    fontFamily: fonts.headlineBold,
    fontSize: 18,
    color: colors.onSurface,
  },
  modalActions: {
    flexDirection: 'row',
    gap: spacing.md,
    marginTop: spacing.xs,
  },
});
