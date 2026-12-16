import React, { ComponentRef, useEffect, useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { colors, fonts, radius, spacing } from '@/theme/tokens';

export interface TourStep {
  id: string;
  targetRef: React.RefObject<ComponentRef<typeof View> | null>;
  title: string;
  description: string;
}

interface SpotlightRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

interface SpotlightTourProps {
  visible: boolean;
  steps: TourStep[];
  onFinish: () => void;
}

const SPOT_PADDING = 6;
const OVERLAY_COLOR = 'rgba(15, 23, 42, 0.72)';

export function SpotlightTour({ visible, steps, onFinish }: SpotlightTourProps) {
  const { width: winWidth, height: winHeight } = useWindowDimensions();
  const [stepIndex, setStepIndex] = useState(0);
  const [rect, setRect] = useState<SpotlightRect | null>(null);

  const currentStep = steps[stepIndex];

  useEffect(() => {
    if (!visible) {
      setStepIndex(0);
      setRect(null);
      return;
    }

    let cancelled = false;
    const measure = () => {
      const target = currentStep?.targetRef.current;
      if (!target || typeof target.measureInWindow !== 'function') {
        if (!cancelled) setRect(null);
        return;
      }

      target.measureInWindow((x: number, y: number, width: number, height: number) => {
        if (cancelled) return;
        if (width > 0 && height > 0) {
          setRect({
            x: Math.max(0, x - SPOT_PADDING),
            y: Math.max(0, y - SPOT_PADDING),
            width: Math.min(winWidth - Math.max(0, x - SPOT_PADDING), width + SPOT_PADDING * 2),
            height: height + SPOT_PADDING * 2,
          });
        } else {
          setRect(null);
        }
      });
    };

    const timer = setTimeout(measure, 120);
    return () => {
      cancelled = true;
      clearTimeout(timer);
    };
  }, [visible, stepIndex, currentStep, winWidth, winHeight]);

  if (!visible || !currentStep) {
    return null;
  }

  const isLast = stepIndex === steps.length - 1;
  const showBelow = rect ? rect.y + rect.height / 2 < winHeight * 0.55 : true;

  const handleNext = () => {
    if (isLast) {
      onFinish();
    } else {
      setStepIndex((prev) => prev + 1);
    }
  };

  const handlePrev = () => {
    setStepIndex((prev) => Math.max(0, prev - 1));
  };

  return (
    <Modal visible={visible} transparent animationType="fade" statusBarTranslucent onRequestClose={onFinish}>
      <View style={styles.root}>
        {rect ? (
          <>
            <View style={[styles.overlay, { top: 0, left: 0, right: 0, height: rect.y }]} />
            <View style={[styles.overlay, { top: rect.y + rect.height, left: 0, right: 0, bottom: 0 }]} />
            <View style={[styles.overlay, { top: rect.y, left: 0, width: rect.x, height: rect.height }]} />
            <View style={[styles.overlay, { top: rect.y, left: rect.x + rect.width, right: 0, height: rect.height }]} />
            <View
              pointerEvents="none"
              style={[
                styles.spotlightRing,
                { top: rect.y, left: rect.x, width: rect.width, height: rect.height },
              ]}
            />
          </>
        ) : (
          <View style={[styles.overlay, StyleSheet.absoluteFill]} />
        )}

        <View
          style={[
            styles.tooltipWrapper,
            rect
              ? showBelow
                ? { top: rect.y + rect.height + 14 }
                : { bottom: Math.max(24, winHeight - rect.y + 14) }
              : { top: winHeight * 0.35 },
          ]}
        >
          <View style={styles.tooltipCard}>
            <View style={styles.tooltipTop}>
              <Text style={styles.stepLabel}>
                Passo {stepIndex + 1} de {steps.length}
              </Text>
              <Pressable onPress={onFinish} hitSlop={8}>
                <Text style={styles.skipText}>Pular</Text>
              </Pressable>
            </View>

            <Text style={styles.title}>{currentStep.title}</Text>
            <Text style={styles.description}>{currentStep.description}</Text>

            <View style={styles.actions}>
              {stepIndex > 0 ? (
                <Pressable onPress={handlePrev} style={styles.secondaryBtn}>
                  <Text style={styles.secondaryBtnText}>Voltar</Text>
                </Pressable>
              ) : (
                <View />
              )}

              <Pressable onPress={handleNext} style={styles.primaryBtn}>
                <Text style={styles.primaryBtnText}>{isLast ? 'Entendi!' : 'Próximo'}</Text>
              </Pressable>
            </View>
          </View>
        </View>
      </View>
    </Modal>
  );
}

const styles = StyleSheet.create({
  root: {
    flex: 1,
  },
  overlay: {
    position: 'absolute',
    backgroundColor: OVERLAY_COLOR,
  },
  spotlightRing: {
    position: 'absolute',
    borderRadius: radius.lg,
    borderWidth: 2,
    borderColor: colors.onPrimary,
  },
  tooltipWrapper: {
    position: 'absolute',
    left: spacing.pageMargin,
    right: spacing.pageMargin,
  },
  tooltipCard: {
    backgroundColor: colors.surfaceLowest,
    borderRadius: radius.lg,
    padding: spacing.lg,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.2,
    shadowRadius: 16,
    elevation: 10,
  },
  tooltipTop: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: spacing.sm,
  },
  stepLabel: {
    fontFamily: fonts.monoMedium,
    fontSize: 12,
    color: colors.primary,
  },
  skipText: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  title: {
    fontFamily: fonts.headlineBold,
    fontSize: 18,
    color: colors.onSurface,
    marginBottom: spacing.xs,
  },
  description: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
  actions: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: spacing.lg,
  },
  secondaryBtn: {
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: radius.md,
  },
  secondaryBtnText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.onSurfaceVariant,
  },
  primaryBtn: {
    backgroundColor: colors.primary,
    paddingVertical: 10,
    paddingHorizontal: 18,
    borderRadius: radius.md,
  },
  primaryBtnText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.onPrimary,
  },
});
