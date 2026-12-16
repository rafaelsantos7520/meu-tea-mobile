import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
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
import { updatePasswordApi } from '@/api/endpoints';
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { AvatarCircle } from '@/components/acolher/AvatarCircle';
import { Card } from '@/components/acolher/Card';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function ProfileScreen() {
  const router = useRouter();
  const { user, activeChild, signOut } = useAuth();

  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [loadingPassword, setLoadingPassword] = useState(false);
  const [passwordFeedback, setPasswordFeedback] = useState<string | null>(null);
  const [passwordError, setPasswordError] = useState<string | null>(null);

  const handleUpdatePassword = async () => {
    setPasswordError(null);
    setPasswordFeedback(null);

    if (newPassword.length < 8) {
      setPasswordError('A nova senha deve ter no mínimo 8 caracteres.');
      return;
    }

    if (newPassword !== confirmPassword) {
      setPasswordError('A confirmação da nova senha não confere.');
      return;
    }

    setLoadingPassword(true);
    try {
      await updatePasswordApi({
        ...(user?.has_password ? { current_password: currentPassword } : {}),
        password: newPassword,
        password_confirmation: confirmPassword,
      });
      setPasswordFeedback('Senha atualizada com sucesso!');
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
    } catch (err) {
      setPasswordError(extractApiError(err));
    } finally {
      setLoadingPassword(false);
    }
  };

  const handleSignOut = async () => {
    await signOut();
    router.replace('/(auth)/login');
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
          <ScreenHeader title="Meu perfil" />

          <Card style={styles.profileCard}>
            <AvatarCircle
              name={user?.name ?? 'Responsável'}
              uri={user?.avatar_url}
              size={56}
            />
            <View style={styles.profileInfo}>
              <Text style={styles.profileName}>{user?.name}</Text>
              <Text style={styles.profileEmail}>{user?.email}</Text>
            </View>
          </Card>

          <View style={styles.sectionBlock}>
            <Text style={styles.sectionTitle}>Criança cadastrada</Text>
            <Pressable onPress={() => router.push('/child-profile')}>
              <Card style={styles.childCard}>
                <AvatarCircle
                  name={activeChild?.name ?? 'Criança'}
                  uri={activeChild?.photo_url}
                  size={48}
                  backgroundColor={colors.teaGreenSoft}
                  textColor={colors.teaGreen}
                />
                <View style={styles.profileInfo}>
                  <Text style={styles.childName}>
                    {activeChild?.name ?? 'Adicionar perfil da criança'}
                  </Text>
                  <Text style={styles.childSubtitle}>
                    Editar dados, peso, altura e suporte
                  </Text>
                </View>
                <MaterialIcons name="chevron-right" size={24} color={colors.onSurfaceVariant} />
              </Card>
            </Pressable>
          </View>

          <Card style={styles.passwordCard}>
            <View style={styles.passwordHeader}>
              <Text style={styles.sectionTitle}>Alterar senha</Text>
              <Pressable onPress={() => router.push('/(auth)/forgot-password')}>
                <Text style={styles.forgotLink}>Esqueci a senha</Text>
              </Pressable>
            </View>

            {passwordError ? <FeedbackBanner message={passwordError} tone="error" /> : null}
            {passwordFeedback ? <FeedbackBanner message={passwordFeedback} tone="success" /> : null}

            {user?.has_password ? (
              <AppInput
                label="Senha atual"
                placeholder="Digite sua senha atual"
                isPassword
                value={currentPassword}
                onChangeText={setCurrentPassword}
              />
            ) : null}

            <AppInput
              label="Nova senha"
              placeholder="Mínimo de 8 caracteres"
              isPassword
              value={newPassword}
              onChangeText={setNewPassword}
            />

            <AppInput
              label="Confirmar nova senha"
              placeholder="Repita a nova senha"
              isPassword
              value={confirmPassword}
              onChangeText={setConfirmPassword}
            />

            <AppButton
              title="Atualizar senha"
              onPress={handleUpdatePassword}
              loading={loadingPassword}
            />
          </Card>

          <AppButton
            title="Sair da conta"
            variant="danger"
            icon="logout"
            onPress={handleSignOut}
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
  profileCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  profileInfo: {
    flex: 1,
    gap: 2,
  },
  profileName: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 18,
    color: colors.onSurface,
  },
  profileEmail: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  sectionBlock: {
    gap: spacing.sm,
  },
  sectionTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  childCard: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  childName: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  childSubtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  passwordCard: {
    gap: spacing.md,
  },
  passwordHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  forgotLink: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.primary,
  },
});
