import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import React, { useRef, useState } from 'react';
import {
  Dimensions,
  FlatList,
  NativeScrollEvent,
  NativeSyntheticEvent,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { AppButton } from '@/components/acolher/AppButton';
import { useAuth } from '@/context/AuthContext';
import { colors, fonts, radius, spacing } from '@/theme/tokens';

const { width: SCREEN_WIDTH } = Dimensions.get('window');

interface Slide {
  id: string;
  badge: string;
  title: string;
  description: string;
  image: number;
  accentBg: string;
  accentFg: string;
}

const SLIDES: Slide[] = [
  {
    id: 'agenda',
    badge: 'Agenda e lembretes',
    title: 'Organize sua rotina',
    description:
      'Cadastre os dias e horários das terapias do seu filho e receba lembretes tranquilos antes de cada compromisso.',
    image: require('../../assets/images/stitch/onboarding_1.jpg'),
    accentBg: colors.teaBlueSoft,
    accentFg: colors.teaBlue,
  },
  {
    id: 'health',
    badge: 'Saúde e evolução',
    title: 'Acompanhe a evolução do seu filho',
    description:
      'Guarde resultados de exames, remédios e informações importantes sempre à mão.',
    image: require('../../assets/images/stitch/onboarding_2.jpg'),
    accentBg: colors.teaGreenSoft,
    accentFg: colors.teaGreen,
  },
  {
    id: 'news',
    badge: 'Notícias sobre TEA',
    title: 'Saiba dicas sobre tratamentos e avanços nas terapias',
    description:
      'Leia conteúdos confiáveis sobre autismo e descubra orientações práticas para o dia a dia.',
    image: require('../../assets/images/stitch/onboarding_3.jpg'),
    accentBg: colors.teaYellowSoft,
    accentFg: colors.teaYellow,
  },
];

export default function OnboardingScreen() {
  const router = useRouter();
  const { completeOnboarding } = useAuth();
  const listRef = useRef<FlatList<Slide>>(null);
  const [currentIndex, setCurrentIndex] = useState(0);

  const handleScrollEnd = (e: NativeSyntheticEvent<NativeScrollEvent>) => {
    const idx = Math.round(e.nativeEvent.contentOffset.x / SCREEN_WIDTH);
    if (idx >= 0 && idx < SLIDES.length) {
      setCurrentIndex(idx);
    }
  };

  const handleNext = async () => {
    if (currentIndex < SLIDES.length - 1) {
      const next = currentIndex + 1;
      listRef.current?.scrollToIndex({ index: next, animated: true });
      setCurrentIndex(next);
      return;
    }

    await completeOnboarding();
    router.replace('/(auth)/register');
  };

  const handleGoToLogin = async () => {
    await completeOnboarding();
    router.replace('/(auth)/login');
  };

  return (
    <SafeAreaView style={styles.safe}>
      <View style={styles.brandRow}>
        <Image
          source={require('../../assets/images/icon.png')}
          style={styles.brandIcon}
          contentFit="cover"
        />
        <Text style={styles.brand}>Meu Mundo TEA</Text>
      </View>

      <FlatList
        ref={listRef}
        data={SLIDES}
        keyExtractor={(item) => item.id}
        horizontal
        pagingEnabled
        showsHorizontalScrollIndicator={false}
        onMomentumScrollEnd={handleScrollEnd}
        renderItem={({ item }) => (
          <View style={[styles.slide, { width: SCREEN_WIDTH }]}>
            <View style={[styles.illustrationBox, { backgroundColor: item.accentBg }]}>
              <Image
                source={item.image}
                style={styles.illustrationImage}
                contentFit="cover"
              />
            </View>

            <View style={[styles.badgePill, { backgroundColor: item.accentBg }]}>
              <Text style={[styles.badgeText, { color: item.accentFg }]}>{item.badge}</Text>
            </View>

            <Text style={styles.title}>{item.title}</Text>
            <Text style={styles.description}>{item.description}</Text>
          </View>
        )}
      />

      <View style={styles.footer}>
        <View style={styles.dotsRow}>
          {SLIDES.map((slide, idx) => {
            const active = idx === currentIndex;
            return (
              <Pressable
                key={slide.id}
                onPress={() => {
                  listRef.current?.scrollToIndex({ index: idx, animated: true });
                  setCurrentIndex(idx);
                }}
                style={[styles.dot, active ? styles.dotActive : styles.dotIdle]}
              />
            );
          })}
        </View>

        <AppButton
          title={currentIndex === SLIDES.length - 1 ? 'Criar minha conta' : 'Continuar'}
          icon="arrow-forward"
          onPress={handleNext}
        />

        <Pressable onPress={handleGoToLogin} style={styles.loginLink}>
          <Text style={styles.loginLinkText}>
            Já tenho uma conta · <Text style={styles.loginLinkStrong}>Entrar</Text>
          </Text>
        </Pressable>
      </View>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: {
    flex: 1,
    backgroundColor: colors.background,
    justifyContent: 'space-between',
  },
  brandRow: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.lg,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: spacing.sm,
  },
  brandIcon: {
    width: 32,
    height: 32,
    borderRadius: 8,
  },
  brand: {
    fontFamily: fonts.headlineBold,
    fontSize: 22,
    color: colors.primary,
  },
  slide: {
    paddingHorizontal: spacing.pageMargin,
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.md,
  },
  illustrationBox: {
    width: '100%',
    maxWidth: 340,
    height: 320,
    borderRadius: radius.xl,
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: spacing.md,
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  badgePill: {
    paddingHorizontal: spacing.md,
    paddingVertical: spacing.xs + 2,
    borderRadius: radius.full,
  },
  badgeText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
  },
  title: {
    fontFamily: fonts.headlineBold,
    fontSize: 26,
    lineHeight: 32,
    color: colors.onSurface,
    textAlign: 'center',
  },
  description: {
    fontFamily: fonts.bodyRegular,
    fontSize: 16,
    lineHeight: 24,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    maxWidth: 340,
  },
  footer: {
    paddingHorizontal: spacing.pageMargin,
    paddingBottom: spacing.xl,
    gap: spacing.md,
  },
  dotsRow: {
    flexDirection: 'row',
    justifyContent: 'center',
    alignItems: 'center',
    gap: spacing.sm,
    marginBottom: spacing.xs,
  },
  dot: {
    height: 8,
    borderRadius: radius.full,
  },
  dotActive: {
    width: 28,
    backgroundColor: colors.primary,
  },
  dotIdle: {
    width: 8,
    backgroundColor: colors.outlineVariant,
  },
  loginLink: {
    minHeight: 44,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loginLinkText: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  loginLinkStrong: {
    fontFamily: fonts.bodyBold,
    color: colors.primary,
  },
});
