import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useState } from 'react';
import { ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import { forgotPasswordApi } from '@/api/endpoints';
import { AppButton } from '@/components/acolher/AppButton';
import { AppInput } from '@/components/acolher/AppInput';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async () => {
    setError(null);
    if (!email.trim()) {
      setError('Informe seu e-mail cadastrado.');
      return;
    }

    setLoading(true);
    try {
      await forgotPasswordApi(email.trim());
      setSent(true);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView
        contentContainerStyle={styles.content}
        keyboardShouldPersistTaps="handled"
        keyboardDismissMode="interactive"
        automaticallyAdjustKeyboardInsets
      >
        <ScreenHeader title="Recuperar senha" />

        <View style={styles.illustrationWrap}>
          <Image
            source={require('../../../assets/images/stitch/recuperar_senha_1.jpg')}
            style={styles.illustration}
            contentFit="cover"
          />
        </View>

        <Text style={styles.subtitle}>
          Digite o e-mail cadastrado para receber um link seguro de redefinição.
        </Text>

        {error ? <FeedbackBanner message={error} tone="error" /> : null}
        {sent ? (
          <FeedbackBanner
            message="Link enviado! Confira sua caixa de entrada e a pasta de spam para criar uma nova senha."
            tone="success"
          />
        ) : null}

        <View style={styles.form}>
          <AppInput
            label="E-mail"
            leftIcon="mail"
            placeholder="mariana.oliveira@email.com"
            keyboardType="email-address"
            autoCapitalize="none"
            autoCorrect={false}
            value={email}
            onChangeText={setEmail}
          />

          <AppButton
            title="Enviar link de recuperação"
            onPress={handleSubmit}
            loading={loading}
          />

          <AppButton
            title="Voltar para o login"
            variant="ghost"
            onPress={() => router.back()}
          />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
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
  illustrationWrap: {
    width: '100%',
    height: 180,
    borderRadius: 20,
    overflow: 'hidden',
    backgroundColor: colors.teaBlueSoft,
  },
  illustration: {
    width: '100%',
    height: '100%',
  },
  form: {
    gap: spacing.md,
  },
});
