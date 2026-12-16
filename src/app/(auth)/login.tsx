import Ionicons from '@expo/vector-icons/Ionicons';
import { Image } from 'expo-image';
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
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function LoginScreen() {
  const router = useRouter();
  const { signIn } = useAuth();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [infoMessage, setInfoMessage] = useState<string | null>(null);

  const handleLogin = async () => {
    setError(null);
    setInfoMessage(null);

    if (!email.trim() || !password) {
      setError('Preencha seu e-mail e senha.');
      return;
    }

    setLoading(true);
    try {
      const user = await signIn(email.trim(), password);
      if (!user.children || user.children.length === 0) {
        router.replace('/child-profile?initial=1');
      } else {
        router.replace('/(tabs)');
      }
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  const handleSocialHint = (provider: 'Google' | 'Apple') => {
    setInfoMessage(
      `O endpoint /api/v1/auth/oauth/${provider.toLowerCase()} já está pronto no backend. Configure o Client ID nativo no build Expo para ativar o login com ${provider}.`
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
          <View style={styles.headerBlock}>
            <View style={styles.brandRow}>
              <Image
                source={require('../../../assets/images/icon.png')}
                style={styles.brandIcon}
                contentFit="cover"
              />
              <Text style={styles.brand}>Meu Mundo TEA</Text>
            </View>
            <Text style={styles.title}>Entrar na sua conta</Text>
            <Text style={styles.subtitle}>
              Acompanhe a rotina, terapias e cuidados do seu filho em um só lugar.
            </Text>
          </View>

          {error ? <FeedbackBanner message={error} tone="error" /> : null}
          {infoMessage ? <FeedbackBanner message={infoMessage} tone="info" /> : null}

          <View style={styles.form}>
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
              placeholder="Sua senha"
              isPassword
              value={password}
              onChangeText={setPassword}
            />

            <Pressable
              onPress={() => router.push('/(auth)/forgot-password')}
              style={styles.forgotLink}
            >
              <Text style={styles.forgotText}>Esqueci minha senha</Text>
            </Pressable>

            <AppButton title="Entrar" onPress={handleLogin} loading={loading} />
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

          <Pressable onPress={() => router.replace('/(auth)/register')} style={styles.bottomLink}>
            <Text style={styles.bottomText}>
              Ainda não tem conta? <Text style={styles.bottomStrong}>Criar conta</Text>
            </Text>
          </Pressable>

          <Pressable onPress={() => router.push('/onboarding')} style={styles.onboardingLink}>
            <Text style={styles.onboardingLinkText}>Ver boas-vindas novamente</Text>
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
    paddingVertical: spacing.xl,
    justifyContent: 'center',
    gap: spacing.lg,
  },
  headerBlock: {
    gap: spacing.xs,
  },
  brandRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  brandIcon: {
    width: 34,
    height: 34,
    borderRadius: 9,
  },
  brand: {
    fontFamily: fonts.headlineBold,
    fontSize: 18,
    color: colors.primary,
  },
  title: {
    fontFamily: fonts.headlineBold,
    fontSize: 28,
    color: colors.onSurface,
  },
  subtitle: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 22,
    color: colors.onSurfaceVariant,
  },
  form: {
    gap: spacing.md,
  },
  forgotLink: {
    alignSelf: 'flex-end',
    paddingVertical: spacing.xs,
  },
  forgotText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.primary,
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
  onboardingLink: {
    minHeight: 36,
    alignItems: 'center',
    justifyContent: 'center',
  },
  onboardingLinkText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 13,
    color: colors.onSurfaceVariant,
    textDecorationLine: 'underline',
  },
});
