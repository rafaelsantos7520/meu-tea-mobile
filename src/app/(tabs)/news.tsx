import MaterialIcons from '@expo/vector-icons/MaterialIcons';
import { useFocusEffect } from 'expo-router';
import React, { useCallback, useState } from 'react';
import {
  ActivityIndicator,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { extractApiError } from '@/api/client';
import {
  bookmarkArticleApi,
  listArticlesApi,
  unbookmarkArticleApi,
} from '@/api/endpoints';
import { Article, ArticleTopic } from '@/api/types';
import { AppButton } from '@/components/acolher/AppButton';
import { Card } from '@/components/acolher/Card';
import { ChipOption, ChipSelector } from '@/components/acolher/ChipSelector';
import { EmptyState } from '@/components/acolher/EmptyState';
import { FeedbackBanner } from '@/components/acolher/FeedbackBanner';
import { colors, fonts, radius, spacing } from '@/theme/tokens';

type TopicFilter = ArticleTopic | 'tudo';

const TOPIC_OPTIONS: ChipOption<TopicFilter>[] = [
  { label: 'Tudo', value: 'tudo' },
  { label: 'Você sabia?', value: 'voce-sabia' },
  { label: 'Direitos e Leis', value: 'direitos' },
  { label: 'Tratamentos', value: 'tratamentos' },
];

const TOPIC_LABEL_MAP: Record<ArticleTopic, string> = {
  'voce-sabia': 'Você sabia?',
  direitos: 'Direitos e Leis',
  tratamentos: 'Tratamentos',
};

export default function NewsScreen() {
  const [topic, setTopic] = useState<TopicFilter>('tudo');
  const [onlyBookmarked, setOnlyBookmarked] = useState(false);
  const [articles, setArticles] = useState<Article[]>([]);
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const loadArticles = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const data = await listArticlesApi({
        topic: topic === 'tudo' ? undefined : topic,
        bookmarked: onlyBookmarked || undefined,
      });
      setArticles(data);
    } catch (err) {
      setError(extractApiError(err));
    } finally {
      setLoading(false);
    }
  }, [topic, onlyBookmarked]);

  useFocusEffect(
    useCallback(() => {
      loadArticles();
    }, [loadArticles])
  );

  const handleToggleBookmark = async (article: Article) => {
    try {
      if (article.is_bookmarked) {
        await unbookmarkArticleApi(article.id);
      } else {
        await bookmarkArticleApi(article.id);
      }
      const nextBookmarked = !article.is_bookmarked;
      setArticles((prev) =>
        prev.map((a) => (a.id === article.id ? { ...a, is_bookmarked: nextBookmarked } : a))
      );
      if (selectedArticle?.id === article.id) {
        setSelectedArticle({ ...selectedArticle, is_bookmarked: nextBookmarked });
      }
    } catch (err) {
      setError(extractApiError(err));
    }
  };

  return (
    <SafeAreaView style={styles.safe} edges={['top']}>
      <ScrollView contentContainerStyle={styles.content}>
        <View style={styles.header}>
          <View>
            <Text style={styles.caption}>Blog e direitos TEA</Text>
            <Text style={styles.title}>Notícias</Text>
          </View>
          <Pressable
            onPress={() => setOnlyBookmarked((prev) => !prev)}
            style={[styles.bookmarkBtn, onlyBookmarked ? styles.bookmarkBtnActive : null]}
          >
            <MaterialIcons
              name={onlyBookmarked ? 'bookmark' : 'bookmark-border'}
              size={22}
              color={onlyBookmarked ? colors.onPrimary : colors.primary}
            />
          </Pressable>
        </View>

        <ChipSelector
          options={TOPIC_OPTIONS}
          selected={topic}
          onSelect={setTopic}
          pill
        />

        {error ? <FeedbackBanner message={error} tone="error" /> : null}

        {loading && articles.length === 0 ? (
          <ActivityIndicator size="large" color={colors.primary} />
        ) : articles.length === 0 ? (
          <EmptyState
            icon="article"
            title="Nenhum artigo encontrado"
            description={
              onlyBookmarked
                ? 'Você ainda não salvou artigos nos favoritos.'
                : 'Não há artigos publicados para este tema.'
            }
          />
        ) : (
          <View style={styles.listGap}>
            {articles.map((article) => (
              <Pressable key={article.id} onPress={() => setSelectedArticle(article)}>
                <Card style={styles.articleCard}>
                  <View style={styles.cardTopRow}>
                    <View style={styles.tagPill}>
                      <Text style={styles.tagText}>
                        {TOPIC_LABEL_MAP[article.topic]} · {article.read_time_minutes} min
                      </Text>
                    </View>
                    {article.is_bookmarked ? (
                      <MaterialIcons name="bookmark" size={20} color={colors.primary} />
                    ) : null}
                  </View>

                  <Text style={styles.articleTitle}>{article.title}</Text>
                  <Text style={styles.articleSummary}>{article.summary}</Text>

                  <View style={styles.readMoreRow}>
                    <Text style={styles.readMoreText}>Ler resumo completo</Text>
                    <MaterialIcons name="arrow-forward" size={16} color={colors.primary} />
                  </View>
                </Card>
              </Pressable>
            ))}
          </View>
        )}
      </ScrollView>

      <Modal
        visible={selectedArticle !== null}
        animationType="slide"
        presentationStyle="pageSheet"
        onRequestClose={() => setSelectedArticle(null)}
      >
        <SafeAreaView style={styles.modalSafe}>
          <View style={styles.modalTopBar}>
            <Text style={styles.modalTag}>
              {selectedArticle
                ? `${TOPIC_LABEL_MAP[selectedArticle.topic]} · ${selectedArticle.read_time_minutes} min`
                : ''}
            </Text>
            <Pressable onPress={() => setSelectedArticle(null)} hitSlop={8}>
              <MaterialIcons name="close" size={24} color={colors.onSurface} />
            </Pressable>
          </View>

          {selectedArticle ? (
            <ScrollView contentContainerStyle={styles.modalContent}>
              <Text style={styles.modalTitle}>{selectedArticle.title}</Text>
              <Text style={styles.modalSummary}>{selectedArticle.summary}</Text>
              {selectedArticle.body ? (
                <Text style={styles.modalBody}>{selectedArticle.body}</Text>
              ) : null}

              {selectedArticle.key_points.length > 0 ? (
                <Card style={styles.pointsCard}>
                  <Text style={styles.pointsTitle}>Pontos principais</Text>
                  {selectedArticle.key_points.map((point, index) => (
                    <View key={index} style={styles.pointRow}>
                      <MaterialIcons name="check-circle" size={18} color={colors.teaGreen} />
                      <Text style={styles.pointText}>{point}</Text>
                    </View>
                  ))}
                </Card>
              ) : null}

              <AppButton
                title={
                  selectedArticle.is_bookmarked
                    ? 'Remover dos favoritos'
                    : 'Salvar nos favoritos'
                }
                variant={selectedArticle.is_bookmarked ? 'outline' : 'primary'}
                icon={selectedArticle.is_bookmarked ? 'bookmark' : 'bookmark-add'}
                onPress={() => handleToggleBookmark(selectedArticle)}
              />
            </ScrollView>
          ) : null}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: colors.background },
  content: {
    paddingHorizontal: spacing.pageMargin,
    paddingTop: spacing.lg,
    paddingBottom: spacing.section,
    gap: spacing.lg,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  caption: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.onSurfaceVariant,
  },
  title: {
    fontFamily: fonts.headlineBold,
    fontSize: 28,
    color: colors.onSurface,
  },
  bookmarkBtn: {
    width: 44,
    height: 44,
    borderRadius: radius.full,
    backgroundColor: colors.surfaceLowest,
    borderWidth: 1,
    borderColor: `${colors.outlineVariant}66`,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bookmarkBtnActive: {
    backgroundColor: colors.primary,
    borderColor: colors.primary,
  },
  listGap: {
    gap: spacing.md,
  },
  articleCard: {
    gap: spacing.sm,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tagPill: {
    backgroundColor: colors.teaBlueSoft,
    paddingHorizontal: spacing.sm + 2,
    paddingVertical: spacing.xs,
    borderRadius: radius.full,
  },
  tagText: {
    fontFamily: fonts.bodyBold,
    fontSize: 12,
    color: colors.teaBlue,
  },
  articleTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 18,
    lineHeight: 24,
    color: colors.onSurface,
  },
  articleSummary: {
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    lineHeight: 21,
    color: colors.onSurfaceVariant,
  },
  readMoreRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: spacing.xs,
    marginTop: spacing.xs,
  },
  readMoreText: {
    fontFamily: fonts.bodyBold,
    fontSize: 14,
    color: colors.primary,
  },
  modalSafe: {
    flex: 1,
    backgroundColor: colors.background,
  },
  modalTopBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: spacing.pageMargin,
    paddingVertical: spacing.md,
    borderBottomWidth: 1,
    borderBottomColor: `${colors.outlineVariant}66`,
  },
  modalTag: {
    fontFamily: fonts.bodyBold,
    fontSize: 13,
    color: colors.primary,
  },
  modalContent: {
    padding: spacing.pageMargin,
    gap: spacing.lg,
  },
  modalTitle: {
    fontFamily: fonts.headlineBold,
    fontSize: 24,
    lineHeight: 30,
    color: colors.onSurface,
  },
  modalSummary: {
    fontFamily: fonts.bodyBold,
    fontSize: 16,
    lineHeight: 24,
    color: colors.onSurface,
  },
  modalBody: {
    fontFamily: fonts.bodyRegular,
    fontSize: 15,
    lineHeight: 23,
    color: colors.onSurfaceVariant,
  },
  pointsCard: {
    gap: spacing.md,
    backgroundColor: colors.surfaceLow,
  },
  pointsTitle: {
    fontFamily: fonts.headlineSemiBold,
    fontSize: 16,
    color: colors.onSurface,
  },
  pointRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: spacing.sm,
  },
  pointText: {
    flex: 1,
    fontFamily: fonts.bodyRegular,
    fontSize: 14,
    lineHeight: 20,
    color: colors.onSurface,
  },
});
