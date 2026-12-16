import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as DocumentPicker from 'expo-document-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import {
  createDiaryEntryApi,
  createMedicalRecordApi,
  createMedicationApi,
  RNFileUpload,
} from '@/api/endpoints';
import { DiaryCategory, MedicalRecordType } from '@/api/types';
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { Card } from '@/components/acolher/Card';
import { ChipOption, ChipSelector } from '@/components/acolher/ChipSelector';
import { DateTimeField } from '@/components/acolher/DateTimeField';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing } from '@/theme/tokens';
import { toIsoDate } from '@/utils/date';

type RecordKind = 'remedio' | 'exame' | 'diario';

const RECORD_TYPES: ChipOption<RecordKind>[] = [
  { label: 'Remédio', value: 'remedio' },
  { label: 'Exame', value: 'exame' },
  { label: 'Diário', value: 'diario' },
];

const MEDICAL_DOC_TYPES: ChipOption<MedicalRecordType>[] = [
  { label: 'Exame', value: 'exam' },
  { label: 'Receita', value: 'prescription' },
];

const DIARY_CATEGORIES: ChipOption<DiaryCategory>[] = [
  { label: 'Comunicação', value: 'communication' },
  { label: 'Autonomia', value: 'autonomy' },
  { label: 'Alimentação', value: 'feeding' },
  { label: 'Sono', value: 'sleep' },
  { label: 'Comportamento', value: 'behavior' },
];

export default function NewHealthRecordScreen() {
  const router = useRouter();
  const { type } = useLocalSearchParams<{ type?: string }>();
  const { activeChild } = useAuth();

  const initialKind: RecordKind =
    type === 'exame' || type === 'diario' || type === 'remedio' ? type : 'remedio';

  const [kind, setKind] = useState<RecordKind>(initialKind);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Medication fields
  const [medName, setMedName] = useState('');
  const [medDosage, setMedDosage] = useState('');
  const [medTime, setMedTime] = useState('20:00');
  const [medContinuous, setMedContinuous] = useState(true);
  const [medInstructions, setMedInstructions] = useState('');

  // Exam / Prescription fields
  const [docType, setDocType] = useState<MedicalRecordType>('exam');
  const [docTitle, setDocTitle] = useState('');
  const [docDate, setDocDate] = useState(toIsoDate(new Date()));
  const [docLocation, setDocLocation] = useState('');
  const [docNotes, setDocNotes] = useState('');
  const [pickedFile, setPickedFile] = useState<RNFileUpload | null>(null);

  // Diary fields
  const [diaryDate, setDiaryDate] = useState(toIsoDate(new Date()));
  const [diaryCategory, setDiaryCategory] = useState<DiaryCategory>('communication');
  const [diaryContent, setDiaryContent] = useState('');

  const handlePickDocument = async () => {
    const res = await DocumentPicker.getDocumentAsync({
      type: ['application/pdf', 'image/*'],
      copyToCacheDirectory: true,
    });

    if (!res.canceled && res.assets[0]) {
      const asset = res.assets[0];
      setPickedFile({
        uri: asset.uri,
        name: asset.name,
        type: asset.mimeType ?? 'application/octet-stream',
      });
    }
  };

  const handleSubmit = async () => {
    if (!activeChild) return;
    setError(null);
    setLoading(true);

    try {
      if (kind === 'remedio') {
        if (!medName.trim()) {
          setError('Informe o nome do remédio ou suplemento.');
          setLoading(false);
          return;
        }
        await createMedicationApi(activeChild.id, {
          name: medName.trim(),
          dosage: medDosage.trim() || null,
          scheduled_time: medTime.trim() || '08:00',
          is_continuous: medContinuous,
          instructions: medInstructions.trim() || null,
        });
      } else if (kind === 'exame') {
        if (!docTitle.trim()) {
          setError('Informe o nome do exame ou receita.');
          setLoading(false);
          return;
        }
        await createMedicalRecordApi(activeChild.id, {
          type: docType,
          title: docTitle.trim(),
          record_date: docDate.trim() || toIsoDate(new Date()),
          location: docLocation.trim() || null,
          notes: docNotes.trim() || null,
          file: pickedFile,
        });
      } else {
        if (!diaryContent.trim()) {
          setError('Escreva como foi o registro de hoje.');
          setLoading(false);
          return;
        }
        await createDiaryEntryApi(activeChild.id, {
          entry_date: diaryDate.trim() || toIsoDate(new Date()),
          category: diaryCategory,
          content: diaryContent.trim(),
        });
      }

      router.back();
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const submitLabel =
    kind === 'remedio'
      ? 'Salvar medicação'
      : kind === 'exame'
        ? 'Salvar exame'
        : 'Salvar no diário';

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
          <ScreenHeader title="Novo registro" />

          {error ? <FeedbackBanner message={error} tone="error" /> : null}

          <View style={styles.section}>
            <Text style={styles.label}>O que deseja registrar?</Text>
            <ChipSelector options={RECORD_TYPES} selected={kind} onSelect={setKind} />
          </View>

          {kind === 'remedio' ? (
            <View style={styles.formGap}>
              <AppInput
                label="Nome do remédio ou suplemento"
                leftIcon="medication"
                placeholder="Ex.: Risperidona 1 mg/ml ou Melatonina"
                value={medName}
                onChangeText={setMedName}
              />

              <View style={styles.rowTwo}>
                <AppInput
                  label="Dosagem"
                  placeholder="Ex.: 0,5 ml"
                  value={medDosage}
                  onChangeText={setMedDosage}
                  containerStyle={styles.flex}
                />
                <View style={styles.flex}>
                  <DateTimeField
                    label="Horário"
                    mode="time"
                    value={medTime}
                    onChange={setMedTime}
                  />
                </View>
              </View>

              <Card style={styles.switchCard}>
                <View style={styles.switchRow}>
                  <View style={styles.flex}>
                    <Text style={styles.switchTitle}>Uso contínuo</Text>
                    <Text style={styles.switchSub}>
                      Lembrar todos os dias nesse horário
                    </Text>
                  </View>
                  <Switch
                    value={medContinuous}
                    onValueChange={setMedContinuous}
                    trackColor={{ true: colors.primary, false: colors.outlineVariant }}
                  />
                </View>
              </Card>

              <AppInput
                label="Instruções de uso (opcional)"
                placeholder="Ex.: Após o café da manhã ou antes de dormir"
                value={medInstructions}
                onChangeText={setMedInstructions}
              />
            </View>
          ) : kind === 'exame' ? (
            <View style={styles.formGap}>
              <View style={styles.section}>
                <Text style={styles.label}>Tipo de documento</Text>
                <ChipSelector
                  options={MEDICAL_DOC_TYPES}
                  selected={docType}
                  onSelect={setDocType}
                />
              </View>

              <AppInput
                label="Nome do exame ou receita"
                leftIcon="biotech"
                placeholder="Ex.: Audiometria, BERA, Hemograma..."
                value={docTitle}
                onChangeText={setDocTitle}
              />

              <View style={styles.rowTwo}>
                <View style={styles.flex}>
                  <DateTimeField
                    label="Data"
                    mode="date"
                    value={docDate}
                    onChange={setDocDate}
                  />
                </View>
                <AppInput
                  label="Local (opcional)"
                  placeholder="Ex.: Lab. Sabin"
                  value={docLocation}
                  onChangeText={setDocLocation}
                  containerStyle={styles.flex}
                />
              </View>

              <AppInput
                label="Resultado ou laudo (opcional)"
                placeholder="Resumo do resultado ou observações"
                value={docNotes}
                onChangeText={setDocNotes}
              />

              <Pressable onPress={handlePickDocument} style={styles.uploadBox}>
                <MaterialIcons name="cloud-upload" size={28} color={colors.primary} />
                <Text style={styles.uploadTitle}>
                  {pickedFile ? pickedFile.name : 'Anexar PDF ou foto do exame'}
                </Text>
                <Text style={styles.uploadHint}>
                  Toque para escolher arquivo do celular
                </Text>
              </Pressable>
            </View>
          ) : (
            <View style={styles.formGap}>
              <DateTimeField
                label="Data do registro"
                mode="date"
                value={diaryDate}
                onChange={setDiaryDate}
              />

              <View style={styles.section}>
                <Text style={styles.label}>Área do momento</Text>
                <ChipSelector
                  options={DIARY_CATEGORIES}
                  selected={diaryCategory}
                  onSelect={setDiaryCategory}
                />
              </View>

              <AppInput
                label="Como foi hoje?"
                placeholder="Ex.: Hoje pediu água sem apontar pela primeira vez..."
                value={diaryContent}
                onChangeText={setDiaryContent}
                multiline
              />
            </View>
          )}

          <AppButton title={submitLabel} onPress={handleSubmit} loading={loading} />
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
  formGap: {
    gap: spacing.md,
  },
  rowTwo: {
    flexDirection: 'row',
    gap: spacing.md,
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
  uploadBox: {
    borderRadius: radius.lg,
    borderWidth: 1.5,
    borderStyle: 'dashed',
    borderColor: colors.primary,
    backgroundColor: colors.teaBlueSoft,
    paddingVertical: spacing.xl,
    paddingHorizontal: spacing.lg,
    alignItems: 'center',
    gap: spacing.xs,
  },
  uploadTitle: {
    fontFamily: fonts.bodyBold,
    fontSize: 15,
    color: colors.primary,
    textAlign: 'center',
  },
  uploadHint: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
});
