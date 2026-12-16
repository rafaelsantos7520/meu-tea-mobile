import { Image } from 'expo-image';
import React from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radius } from '@/theme/tokens';

interface AvatarCircleProps {
  name: string;
  uri?: string | null;
  size?: number;
  backgroundColor?: string;
  textColor?: string;
}

export function AvatarCircle({
  name,
  uri,
  size = 44,
  backgroundColor = colors.teaBlueSoft,
  textColor = colors.primary,
}: AvatarCircleProps) {
  const initial = (name.trim().charAt(0) || 'A').toUpperCase();

  if (uri) {
    return (
      <Image
        source={{ uri }}
        style={{ width: size, height: size, borderRadius: radius.full, backgroundColor }}
        contentFit="cover"
      />
    );
  }

  return (
    <View
      style={[
        styles.fallback,
        {
          width: size,
          height: size,
          borderRadius: radius.full,
          backgroundColor,
        },
      ]}
    >
      <Text style={[styles.initial, { fontSize: Math.round(size * 0.42), color: textColor }]}>
        {initial}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  fallback: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  initial: {
    fontFamily: fonts.headlineBold,
  },
});
