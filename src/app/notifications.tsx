import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import {
  listNotificationsApi,
  markAllNotificationsReadApi,
  markNotificationReadApi,
} from '@/api/endpoints';
import { AppNotification, NotificationsResponse } from '@/api/types';
import { Card } from '@/components/acolher/Card';
import { EmptyState } from '@/components/acolher/EmptyState';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { ScreenHeader } from '@/components/acolher/ScreenHeader';
import { colors, fonts, radius, spacing } from '@/theme/tokens';

function iconForNotification(
  type: AppNotification['type']
): { name: React.ComponentProps<typeof MaterialIcons>['name']; bg: string; fg: string } {
  if (type === 'medication_reminder') {
    return { name: 'medication', bg: colors.teaGreenSoft, fg: colors.teaGreen };
  }
  if (type === 'article_published') {
    return { name: 'lightbulb', bg: colors.teaYellowSoft, fg: colors.teaYellow };
  }
  return { name: 'notifications-active', bg: colors.teaBlueSoft, fg: colors.teaBlue };
}

export default function NotificationsScreen() {
  const [data, setData] = useState<NotificationsResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadNotifications = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const res = await listNotificationsApi();
      setData(res);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useFocusEffect(
    useCallback(() => {
      loadNotifications();
    }, [loadNotifications])
  );

  const handleMarkRead = async (item: AppNotification) => {
    if (item.is_read) return;
    try {
      await markNotificationReadApi(item.id);
      await loadNotifications();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const handleMarkAllRead = async () => {
    try {
      await markAllNotificationsReadApi();
      await loadNotifications();
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  const renderGroup = (label: string, items: AppNotification[]) => {
    if (items.length === 0) return null;
    return (
      <View style={styles.group}>
        <Text style={styles.groupTitle}>{label}</Text>
        {items.map((item) => {
          const icon = iconForNotification(item.type);
          return (
            <Pressable key={item.id} onPress={() => handleMarkRead(item)}>
              <Card style={styles.itemCard}>
                <View style={[styles.iconBox, { backgroundColor: icon.bg }]}>
                  <MaterialIcons name={icon.name} size={22} color={icon.fg} />
                </View>
                <View style={styles.itemBody}>
                  <View style={styles.itemTop}>
                    <Text style={styles.itemTitle}>{item.title}</Text>
                    {!item.is_read ? <View style={styles.unreadDot} /> : null}
                  </View>
                  <Text style={styles.itemSub}>{item.body}</Text>
                </View>
              </Card>
            </Pressable>
          );
        })}
      </View>
    );
  };

  const hasAny = (data?.today.length ?? 0) + (data?.earlier.length ?? 0) > 0;

  return (
    <SafeAreaView style={styles.safe}>
      <ScrollView contentContainerStyle={styles.content}>
        <ScreenHeader
          title="Notificações"
          rightAction={
            (data?.unread_count ?? 0) > 0 ? (
              <Pressable onPress={handleMarkAllRead}>
                <Text style={styles.markAllText}>Marcar lidas</Text>
              </Pressable>
            ) : undefined
          }
        />

        {error ? <FeedbackBanner message={error} tone="error" /> : null}

        {loading && !data ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : !hasAny ? (
          <EmptyState
            icon="notifications-none"
            title="Tudo tranquilo por aqui"
            description="Quando houver lembretes de terapias, remédios ou novos guias TEA, eles aparecerão aqui."
          />
        ) : (
          <>
            {renderGroup('Hoje', data?.today ?? [])}
            {renderGroup('Anteriores', data?.earlier ?? [])}
          </>
        )}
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
  markAllText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  group: {
    gap: spacing.md,
  },
  groupTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurfaceVariant,
  },
  itemCard: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.md,
  },
  iconBox: {
    width: 42,
    height: 42,
    borderRadius: radius.md,
    alignItems: 'center',
    justifyContent: 'center',
  },
  itemBody: {
    flex: 1,
    gap: 4,
  },
  itemTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: spacing.sm,
  },
  itemTitle: {
    flex: 1,
    fontFamily: fonts.headlineSemiBold,
    fontSize: 15,
    color: colors.onSurface,
  },
  unreadDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.primary,
  },
  itemSub: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
  },
});
