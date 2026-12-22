import { memo, useState } from 'react';
import { ActivityIndicator, Image, Pressable, StyleSheet, Text, View } from 'react-native';
import { formatPopulation } from '../lib/format';
import { radius, spacing, useAppTheme, useThemeStyles, type AppTheme } from '../theme';
import { INCOME_NAMES, type Topic } from '../types/topic';
import { FavoriteStar } from './FavoriteStar';

export type TopicCardProps = {
  topic: Topic;
  onPress: (id: Topic['id']) => void;
  onToggleFavorite?: (id: Topic['id']) => void;
  featured?: boolean;
  favorite?: boolean;
  pending?: boolean;
  errorMessage?: string;
};

function TopicCardView({
  topic,
  onPress,
  onToggleFavorite,
  featured = false,
  favorite = false,
  pending = false,
  errorMessage,
}: TopicCardProps) {
  const [flagFailed, setFlagFailed] = useState(false);
  const theme = useAppTheme();
  const styles = useThemeStyles(createStyles);
  const showFlag = topic.imageUrl !== undefined && !flagFailed;
  const toggleDisabled = onToggleFavorite === undefined || pending;

  return (
    <Pressable
      onPress={() => onPress(topic.id)}
      accessibilityRole="button"
      accessibilityState={{ selected: favorite }}
      accessibilityLabel={`${topic.title}, столица ${topic.capital || 'не указана'}`}
      style={({ pressed }) => [
        styles.card,
        featured && styles.cardFeatured,
        favorite && styles.cardFavorite,
        pressed && styles.cardPressed,
      ]}>
      <View style={styles.row}>
        {showFlag ? (
          <Image
            source={{ uri: topic.imageUrl }}
            style={[styles.flag, featured && styles.flagFeatured]}
            resizeMode="cover"
            onError={() => setFlagFailed(true)}
            accessibilityIgnoresInvertColors
          />
        ) : (
          <View style={[styles.flag, styles.placeholder, featured && styles.flagFeatured]}>
            <Text style={styles.placeholderText}>{topic.id}</Text>
          </View>
        )}

        <View style={styles.head}>
          <Text style={[styles.title, featured && styles.titleFeatured]} numberOfLines={1}>
            {topic.title}
          </Text>
          <Text style={styles.capital} numberOfLines={1}>
            {topic.capital.length > 0 ? topic.capital : 'Столица не указана'}
          </Text>
        </View>

        <Pressable
          onPress={() => {
            if (!toggleDisabled) onToggleFavorite(topic.id);
          }}
          disabled={toggleDisabled}
          hitSlop={12}
          accessibilityRole="button"
          accessibilityState={{ selected: favorite, disabled: toggleDisabled }}
          accessibilityLabel={favorite ? 'Убрать из избранного' : 'Добавить в избранное'}
          style={({ pressed }) => [
            styles.mark,
            favorite && styles.markActive,
            pending && styles.markPending,
            pressed && !toggleDisabled && styles.markPressed,
          ]}>
          {pending ? (
            <ActivityIndicator
              size="small"
              color={favorite ? theme.colors.onAccent : theme.colors.accent}
            />
          ) : (
            <FavoriteStar
              selected={favorite}
              color={theme.colors.textFaint}
              activeColor={theme.colors.onAccent}
              size={16}
            />
          )}
        </Pressable>
      </View>

      {topic.description !== undefined ? (
        <Text style={styles.description} numberOfLines={featured ? 4 : 2}>
          {topic.description}
        </Text>
      ) : null}

      <View style={styles.meta}>
        <View style={styles.tag}>
          <Text style={styles.tagText} numberOfLines={1}>
            {topic.regionName}
          </Text>
        </View>
        <Text style={styles.population} numberOfLines={1}>
          {topic.population !== undefined
            ? `${formatPopulation(topic.population)} чел. · ${topic.populationYear ?? ''}`.trim()
            : INCOME_NAMES[topic.incomeLevel]}
        </Text>
      </View>

      {errorMessage !== undefined ? (
        <Text style={styles.errorText}>{errorMessage}</Text>
      ) : null}
    </Pressable>
  );
}

export const TopicCard = memo(TopicCardView);

function createStyles(theme: AppTheme) {
  const { colors, fontFamily } = theme;

  return StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.md,
    },
    cardFeatured: {
      borderColor: colors.accent,
      borderWidth: 2,
    },
    cardFavorite: {
      borderColor: colors.accent,
      backgroundColor: colors.accentSoft,
    },
    cardPressed: {
      opacity: 0.6,
    },
    mark: {
      width: 32,
      height: 32,
      borderRadius: radius.pill,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: 'center',
      justifyContent: 'center',
    },
    markActive: {
      backgroundColor: colors.accent,
      borderColor: colors.accent,
    },
    markPending: {
      opacity: 0.7,
    },
    markPressed: {
      opacity: 0.5,
    },
    row: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.md,
    },
    flag: {
      width: 56,
      height: 38,
      borderRadius: radius.sm,
      backgroundColor: colors.placeholder,
    },
    flagFeatured: {
      width: 72,
      height: 48,
    },
    placeholder: {
      alignItems: 'center',
      justifyContent: 'center',
    },
    placeholderText: {
      fontSize: 12,
      fontWeight: '700',
      letterSpacing: 1,
      color: colors.textFaint,
      fontFamily,
    },
    head: {
      flex: 1,
      gap: 2,
    },
    title: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      fontFamily,
    },
    titleFeatured: {
      fontSize: 21,
    },
    capital: {
      fontSize: 13,
      color: colors.textMuted,
      fontFamily,
    },
    description: {
      fontSize: 14,
      lineHeight: 20,
      color: colors.textMuted,
      fontFamily,
    },
    meta: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
    },
    tag: {
      flexShrink: 1,
      backgroundColor: colors.accentSoft,
      borderRadius: radius.sm,
      paddingHorizontal: spacing.sm,
      paddingVertical: 3,
    },
    tagText: {
      fontSize: 11,
      fontWeight: '600',
      color: colors.accent,
      fontFamily,
    },
    population: {
      fontSize: 12,
      color: colors.textFaint,
      fontFamily,
    },
    errorText: {
      fontSize: 12,
      lineHeight: 16,
      color: colors.danger,
      fontFamily,
    },
  });
}
