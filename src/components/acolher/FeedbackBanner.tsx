import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme/tokens';

interface FeedbackBannerProps {
  message: string;
  tone?: 'success' | 'error' | 'info';
}

export function FeedbackBanner({ message, tone = 'info' }: FeedbackBannerProps) {
  const palette =
    tone === 'success'
      ? { bg: colors.teaGreenSoft, fg: colors.teaGreen, icon: 'check-circle' as const }
      : tone === 'error'
        ? { bg: colors.teaRedSoft, fg: colors.teaRed, icon: 'error-outline' as const }
        : { bg: colors.teaBlueSoft, fg: colors.teaBlue, icon: 'info-outline' as const };

  return (
    <View style={[styles.container, { backgroundColor: palette.bg }]}>
      <MaterialIcons name={palette.icon} size={20} color={palette.fg} />
      <Text style={[styles.text, { color: palette.fg }]}>{message}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    borderRadius: radius.md,
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.md,
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.sm,
  },
  text: {
    flex: 1,
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    lineHeight: 19,
  },
});
