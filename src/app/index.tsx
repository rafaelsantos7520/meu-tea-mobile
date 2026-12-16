import { Redirect } from 'expo-router';
import React from 'react';
import { ActivityIndicator, StyleSheet, Text, View } from 'react-native';

import { useAuth } from '@/context/AuthContext';
import { colors, fonts, spacing } from '@/theme/tokens';

export default function EntryGate() {
  const { isReady, hasSeenOnboarding, user, activeChild } = useAuth();

  if (!isReady) {
    return (
      <View style={styles.container}>
        <Text style={styles.brand}>Meu Mundo TEA</Text>
        <ActivityIndicator size="large" color={colors.primary} />
      </View>
    );
  }

  if (!hasSeenOnboarding) {
    return <Redirect href="/onboarding" />;
  }

  if (!user) {
    return <Redirect href="/(auth)/login" />;
  }

  if (!activeChild) {
    return <Redirect href="/child-profile?initial=1" />;
  }

  return <Redirect href="/(tabs)" />;
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.background,
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.lg,
  },
  brand: {
    fontFamily: fonts.headlineBold,
    fontSize: 32,
    color: colors.primary,
  },
});
