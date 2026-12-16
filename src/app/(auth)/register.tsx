import Ionicons from '@expo/vector-icons/Ionicons';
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
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function RegisterScreen() {
  const router = useRouter();
  const { signUp } = useAuth();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleRegister = async () => {
    setError(null);
    setInfoMessage(null);

    if (!name.trim() || !email.trim() || password.length < 8) {
      setError('Preencha nome, e-mail válido e senha com no mínimo 8 caracteres.');
      return;
    }

    setLoading(true);
    try {
      await signUp(name.trim(), email.trim(), password);
      router.replace('/child-profile?initial=1');
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSocialHint = (provider: 'Google' | 'Apple') => {
    setInfoMessage(
      `O endpoint /api/v1/auth/oauth/${provider.toLowerCase()} já está pronto no backend. Configure o Client ID nativo no build Expo para ativar o cadastro com ${provider}.`
    );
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
            title="Criar conta"
            showBack={router.canGoBack()}
          />

          <Text style={styles.subtitle}>
            Seus dados de responsável. Você adicionará o perfil do seu filho em seguida.
          </Text>

          {error ? <FeedbackBanner message={error} tone="error" /> : null}
          {infoMessage ? <FeedbackBanner message={infoMessage} tone="info" /> : null}

          <View style={styles.form}>
            <AppInput
              label="Nome completo"
              leftIcon="person"
              placeholder="Mariana Silva"
              value={name}
              onChangeText={setName}
            />

            <AppInput
              label="E-mail"
              leftIcon="mail"
              placeholder="voce@email.com"
              keyboardType="email-address"
              autoCapitalize="none"
              autoCorrect={false}
              value={email}
              onChangeText={setEmail}
            />

            <AppInput
              label="Senha"
              leftIcon="lock"
              placeholder="Mínimo 8 caracteres"
              isPassword
              value={password}
              onChangeText={setPassword}
            />

            <AppButton title="Criar minha conta" onPress={handleRegister} loading={loading} />
          </View>

          <View style={styles.dividerRow}>
            <View style={styles.dividerLine} />
            <Text style={styles.dividerText}>ou continue com</Text>
            <View style={styles.dividerLine} />
          </View>

          <View style={styles.socialRow}>
            <AppButton
              title="Google"
              variant="outline"
              iconNode={<Ionicons name="logo-google" size={18} color="#DB4437" />}
              onPress={() => handleSocialHint('Google')}
              style={styles.socialBtn}
            />
            <AppButton
              title="Apple"
              variant="outline"
              iconNode={<Ionicons name="logo-apple" size={20} color={colors.onSurface} />}
              onPress={() => handleSocialHint('Apple')}
              style={styles.socialBtn}
            />
          </View>

          <Pressable onPress={() => router.replace('/(auth)/login')} style={styles.bottomLink}>
            <Text style={styles.bottomText}>
              Já tenho uma conta · <Text style={styles.bottomStrong}>Entrar</Text>
            </Text>
          </Pressable>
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
  form: {
    gap: spacing.md,
  },
  dividerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.md,
  },
  dividerLine: {
    flex: 1,
    height: 1,
    backgroundColor: colors.outlineVariant,
  },
  dividerText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  socialRow: {
    flexDirection: 'row',
    gap: spacing.md,
  },
  socialBtn: {
    flex: 1,
  },
  bottomLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottomText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  bottomStrong: {
    fontFamily: fonts.bodyBold,
    color: colors.primary,
  },
});
