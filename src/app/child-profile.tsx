import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import * as ImagePicker from 'expo-image-picker';
import { useLocalSearchParams, useRouter } from 'expo-router';
import React, { useEffect, useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import { createChildApi, updateChildApi, uploadChildPhotoApi } from '@/api/endpoints';
import { SupportLevel } from '@/api/types';
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { AvatarCircle } from '@/components/acolher/AvatarCircle';
import { ChipOption, ChipSelector } from '@/components/acolher/ChipSelector';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing } from '@/theme/tokens';

type SupportSelection = SupportLevel | 'none';

const SUPPORT_OPTIONS: ChipOption<SupportSelection>[] = [
  { label: 'Nível 1 · Leve', value: 'level_1' },
  { label: 'Nível 2 · Moderado', value: 'level_2' },
  { label: 'Nível 3 · Substancial', value: 'level_3' },
  { label: 'Não informar', value: 'none' },
];

export default function ChildProfileScreen() {
  const router = useRouter();
  const { initial } = useLocalSearchParams<{ initial?: string }>();
  const { activeChild, refreshMe } = useAuth();

  const isInitialSetup = initial === '1' || !activeChild;

  const [name, setName] = useState(activeChild?.name ?? '');
  const [ageYears, setAgeYears] = useState(
    activeChild?.age_years !== null && activeChild?.age_years !== undefined
      ? String(activeChild.age_years)
      : ''
  );
  const [weightKg, setWeightKg] = useState(
    activeChild?.weight_kg !== null && activeChild?.weight_kg !== undefined
      ? String(activeChild.weight_kg).replace('.', ',')
      : ''
  );
  const [heightCm, setHeightCm] = useState(
    activeChild?.height_cm !== null && activeChild?.height_cm !== undefined
      ? String(activeChild.height_cm)
      : ''
  );
  const [supportLevel, setSupportLevel] = useState<SupportSelection>(
    activeChild?.support_level ?? 'none'
  );
  const [localPhotoUri, setLocalPhotoUri] = useState<string | null>(activeChild?.photo_url ?? null);
  const [pickedPhoto, setPickedPhoto] = useState<{
    uri: string;
    name: string;
    type: string;
  } | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [savedBanner, setSavedBanner] = useState(false);

  useEffect(() => {
    if (activeChild && !isInitialSetup) {
      setName(activeChild.name);
      setAgeYears(activeChild.age_years !== null ? String(activeChild.age_years) : '');
      setWeightKg(
        activeChild.weight_kg !== null ? String(activeChild.weight_kg).replace('.', ',') : ''
      );
      setHeightCm(activeChild.height_cm !== null ? String(activeChild.height_cm) : '');
      setSupportLevel(activeChild.support_level ?? 'none');
      setLocalPhotoUri(activeChild.photo_url);
    }
  }, [activeChild, isInitialSetup]);

  const handlePickPhoto = async () => {
    const permission = await ImagePicker.requestMediaLibraryPermissionsAsync();
    if (!permission.granted) {
      setError('Permita o acesso à galeria para escolher uma foto.');
      return;
    }

    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ['images'],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.85,
    });

    if (!result.canceled && result.assets[0]) {
      const asset = result.assets[0];
      setLocalPhotoUri(asset.uri);
      setPickedPhoto({
        uri: asset.uri,
        name: asset.fileName ?? 'child-photo.jpg',
        type: asset.mimeType ?? 'image/jpeg',
      });
    }
  };

  const handleSave = async () => {
    setError(null);
    setSavedBanner(false);

    if (!name.trim()) {
      setError('Informe o nome da criança.');
      return;
    }

    const parsedAge = ageYears.trim() ? Number.parseInt(ageYears.trim(), 10) : null;
    const parsedWeight = weightKg.trim()
      ? Number.parseFloat(weightKg.trim().replace(',', '.'))
      : null;
    const parsedHeight = heightCm.trim()
      ? Number.parseFloat(heightCm.trim().replace(',', '.'))
      : null;

    setLoading(true);
    try {
      const payload = {
        name: name.trim(),
        age_years: Number.isNaN(parsedAge) ? null : parsedAge,
        weight_kg: Number.isNaN(parsedWeight) ? null : parsedWeight,
        height_cm: Number.isNaN(parsedHeight) ? null : parsedHeight,
        support_level: supportLevel === 'none' ? null : supportLevel,
      };

      const savedChild =
        activeChild && !isInitialSetup
          ? await updateChildApi(activeChild.id, payload)
          : await createChildApi(payload);

      if (pickedPhoto) {
        await uploadChildPhotoApi(savedChild.id, pickedPhoto);
      }

      await refreshMe();
      setSavedBanner(true);

      if (isInitialSetup) {
        router.replace('/(tabs)');
      } else {
        router.back();
      }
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
          <ScreenHeader
            title="Perfil do seu filho"
            showBack={!isInitialSetup && router.canGoBack()}
          />

          <Text style={styles.subtitle}>
            Essas informações ajudam a personalizar lembretes e acompanhar a evolução dele.
          </Text>

          <View style={styles.avatarSection}>
            <Pressable onPress={handlePickPhoto} style={styles.avatarTouchable}>
              <AvatarCircle name={name || 'C'} uri={localPhotoUri} size={96} />
              <View style={styles.cameraBadge}>
                <MaterialIcons name="photo-camera" size={18} color={colors.onPrimary} />
              </View>
            </Pressable>
            <Pressable onPress={handlePickPhoto}>
              <Text style={styles.photoHint}>
                {localPhotoUri ? 'Alterar foto' : 'Adicionar foto (opcional)'}
              </Text>
            </Pressable>
          </View>

          {error ? <FeedbackBanner message={error} tone="error" /> : null}
          {savedBanner ? (
            <FeedbackBanner
              message="Perfil salvo! Tudo pronto para começar a rotina no app."
              tone="success"
            />
          ) : null}

          <View style={styles.form}>
            <AppInput
              label="Nome da criança"
              leftIcon="badge"
              placeholder="Ex.: Lucas"
              value={name}
              onChangeText={setName}
            />

            <AppInput
              label="Idade (anos)"
              leftIcon="cake"
              placeholder="Ex.: 4"
              keyboardType="numeric"
              value={ageYears}
              onChangeText={setAgeYears}
            />

            <View style={styles.rowTwoCols}>
              <AppInput
                label="Peso"
                placeholder="16,5"
                rightSuffix="kg"
                keyboardType="decimal-pad"
                value={weightKg}
                onChangeText={setWeightKg}
                containerStyle={styles.flex}
              />
              <AppInput
                label="Altura"
                placeholder="104"
                rightSuffix="cm"
                keyboardType="numeric"
                value={heightCm}
                onChangeText={setHeightCm}
                containerStyle={styles.flex}
              />
            </View>

            <View style={styles.supportBlock}>
              <Text style={styles.supportLabel}>Nível de suporte (opcional)</Text>
              <ChipSelector
                options={SUPPORT_OPTIONS}
                selected={supportLevel}
                onSelect={setSupportLevel}
              />
            </View>

            <AppButton
              title={isInitialSetup ? 'Salvar perfil e continuar' : 'Salvar alterações'}
              onPress={handleSave}
              loading={loading}
              style={styles.submitBtn}
            />
          </View>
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
  subtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.onSurfaceVariant,
    marginTop: -spacing.sm,
  },
  avatarSection: {
    alignItems: 'center',
    gap: spacing.sm,
  },
  avatarTouchable: {
    position: 'relative',
  },
  cameraBadge: {
    position: 'absolute',
    right: 0,
    bottom: 0,
    width: 32,
    height: 32,
    borderRadius: radius.full,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2,
    borderColor: colors.surfaceLowest,
  },
  photoHint: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  form: {
    gap: spacing.md,
  },
  rowTwoCols: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  supportBlock: {
    gap: spacing.sm,
  },
  supportLabel: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  submitBtn: {
    marginTop: spacing.sm,
  },
});
