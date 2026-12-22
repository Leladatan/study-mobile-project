import { useRouter } from 'expo-router';
import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type RefObject,
} from 'react';
import {
  AccessibilityInfo,
  ActivityIndicator,
  findNodeHandle,
  Image,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
  type ListRenderItem,
} from 'react-native';
import ReanimatedSwipeable, {
  type SwipeableMethods,
} from 'react-native-gesture-handler/ReanimatedSwipeable';
import Animated, {
  FadeIn,
  FadeOut,
  LinearTransition,
  ReduceMotion,
} from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { TopicCard } from '../components/TopicCard';
import { toggleFavorite } from '../features/favorites/model/favoriteCommand';
import {
  selectFavoriteCount,
  selectFavoriteErrorEntries,
  selectFavoriteListItems,
  selectFavoritePendingEntries,
  selectIsFavorite,
  selectIsFavoritePending,
  type FavoriteListItem,
} from '../features/favorites/model/selectors';
import { useWarmCatalog } from '../hooks/useCatalog';
import { useTopic } from '../hooks/useTopic';
import { useAppDispatch, useAppSelector } from '../store/hooks';
import {
  radius,
  spacing,
  tabBarSpace,
  typography,
  useAppTheme,
  useThemeStyles,
  type AppTheme,
} from '../theme';
import type { Topic } from '../types/topic';

const EMPTY_IMAGE = require('../../assets/images/empty-favorites.png');

function MissingFavoriteRow({
  id,
  onOpen,
  onRemove,
}: {
  id: string;
  onOpen: (id: string) => void;
  onRemove: (id: string) => void;
}) {
  const theme = useAppTheme();
  const styles = useThemeStyles(createStyles);
  const { errorMessage: topicError, isFetching, retry } = useTopic(id);
  const pending = useAppSelector((state) => selectIsFavoritePending(state, id));
  const errorMessage = useAppSelector((state) => state.favorites.errors[id]);

  return (
    <View style={styles.missingCard}>
      <Text style={styles.missingTitle}>{id}</Text>
      <Text style={styles.missingText}>Данные недоступны</Text>
      {errorMessage !== undefined ? <Text style={styles.errorText}>{errorMessage}</Text> : null}
      {topicError !== null ? <Text style={styles.errorText}>{topicError}</Text> : null}
      <View style={styles.missingActions}>
        <Pressable
          onPress={retry}
          disabled={isFetching}
          accessibilityRole="button"
          style={styles.secondaryButton}>
          {isFetching ? (
            <ActivityIndicator color={theme.colors.accent} />
          ) : (
            <Text style={styles.secondaryButtonText}>Повторить</Text>
          )}
        </Pressable>
        <Pressable
          onPress={() => onOpen(id)}
          accessibilityRole="button"
          hitSlop={8}>
          <Text style={styles.action}>Открыть карточку</Text>
        </Pressable>
        <Pressable
          onPress={() => {
            if (!pending) onRemove(id);
          }}
          disabled={pending}
          accessibilityRole="button"
          accessibilityState={{ disabled: pending }}
          accessibilityLabel={`Убрать ${id} из избранного`}
          hitSlop={8}>
          <Text style={styles.action}>Убрать из избранного</Text>
        </Pressable>
      </View>
    </View>
  );
}

function FavoriteRow({
  item,
  onOpen,
  onToggle,
  registerRow,
  onRowOpened,
  onRowClosed,
}: {
  item: FavoriteListItem;
  onOpen: (id: string) => void;
  onToggle: (id: string) => void;
  registerRow: (
    id: string,
    ref: RefObject<SwipeableMethods | null> | null,
  ) => void;
  onRowOpened: (id: string) => void;
  onRowClosed: (id: string) => void;
}) {
  const styles = useThemeStyles(createStyles);
  const favorite = useAppSelector((state) => selectIsFavorite(state, item.id));
  const pending = useAppSelector((state) => selectIsFavoritePending(state, item.id));
  const errorMessage = useAppSelector((state) => state.favorites.errors[item.id]);
  const swipeRef = useRef<SwipeableMethods>(null);

  useEffect(() => {
    registerRow(item.id, swipeRef);
    return () => registerRow(item.id, null);
  }, [item.id, registerRow]);

  const title = item.topic?.title ?? item.id;

  const closeAndToggle = useCallback(() => {
    swipeRef.current?.close();
    onToggle(item.id);
  }, [item.id, onToggle]);

  const closeAndOpen = useCallback(() => {
    swipeRef.current?.close();
    onOpen(item.id);
  }, [item.id, onOpen]);

  return (
    <ReanimatedSwipeable
      ref={swipeRef}
      friction={2}
      rightThreshold={40}
      overshootRight={false}
      enabled={!pending}
      onSwipeableOpen={() => onRowOpened(item.id)}
      onSwipeableClose={() => onRowClosed(item.id)}
      renderRightActions={() => (
        <View style={styles.swipeActionContainer}>
          <Pressable
            onPress={closeAndToggle}
            disabled={pending}
            accessibilityRole="button"
            accessibilityLabel={`Убрать ${title} из избранного`}
            accessibilityState={{ disabled: pending }}
            style={({ pressed }) => [
              styles.swipeAction,
              pending && styles.buttonDisabled,
              pressed && !pending && styles.pressed,
            ]}>
            <Text style={styles.swipeActionText}>Убрать из избранного</Text>
          </Pressable>
        </View>
      )}>
      <View style={styles.rowBody}>
        {item.topic === null ? (
          <MissingFavoriteRow id={item.id} onOpen={closeAndOpen} onRemove={closeAndToggle} />
        ) : (
          <>
            <TopicCard
              topic={item.topic}
              onPress={closeAndOpen}
              onToggleFavorite={closeAndToggle}
              favorite={favorite}
              pending={pending}
              errorMessage={errorMessage}
            />
            <Pressable
              onPress={closeAndToggle}
              disabled={pending}
              accessibilityRole="button"
              accessibilityLabel={`Убрать ${title} из избранного`}
              accessibilityState={{ disabled: pending }}
              style={({ pressed }) => [
                styles.removeButton,
                pending && styles.buttonDisabled,
                pressed && !pending && styles.pressed,
              ]}>
              <Text style={styles.removeButtonText}>Убрать из избранного</Text>
            </Pressable>
          </>
        )}
      </View>
    </ReanimatedSwipeable>
  );
}

export function FavoritesScreen() {
  const router = useRouter();
  const dispatch = useAppDispatch();
  const insets = useSafeAreaInsets();
  const styles = useThemeStyles(createStyles);

  const items = useAppSelector(selectFavoriteListItems);
  const count = useAppSelector(selectFavoriteCount);
  const pendingEntries = useAppSelector(selectFavoritePendingEntries);
  const errorEntries = useAppSelector(selectFavoriteErrorEntries);
  const [animateRows, setAnimateRows] = useState(false);
  const [emptyImageFailed, setEmptyImageFailed] = useState(false);
  const rowRefs = useRef(new Map<string, RefObject<SwipeableMethods | null>>());
  const openRowIdRef = useRef<string | null>(null);
  const emptyTitleRef = useRef<View>(null);

  useWarmCatalog(count > 0);

  const visibleItems = items.filter((item) => {
    const pendingRemove = pendingEntries.some(
      (entry) => entry.id === item.id && entry.previous === true,
    );
    return !pendingRemove;
  });

  const bannerErrors = errorEntries.filter(
    (entry) => !visibleItems.some((item) => item.id === entry.id),
  );

  const bannerPending = pendingEntries.filter(
    (entry) => entry.previous === true && !visibleItems.some((item) => item.id === entry.id),
  );

  const open = useCallback(
    (id: Topic['id']) => router.push({ pathname: '/topic/[id]', params: { id } }),
    [router],
  );

  const toggle = useCallback(
    (id: string) => {
      void dispatch(toggleFavorite(id));
    },
    [dispatch],
  );

  const registerRow = useCallback(
    (id: string, ref: RefObject<SwipeableMethods | null> | null) => {
      if (ref !== null) {
        rowRefs.current.set(id, ref);
        return;
      }

      rowRefs.current.delete(id);
      if (openRowIdRef.current === id) openRowIdRef.current = null;
    },
    [],
  );

  const handleRowOpened = useCallback((id: string) => {
    const previous = openRowIdRef.current;
    if (previous !== null && previous !== id) {
      rowRefs.current.get(previous)?.current?.close();
    }
    openRowIdRef.current = id;
  }, []);

  const handleRowClosed = useCallback((id: string) => {
    if (openRowIdRef.current === id) openRowIdRef.current = null;
  }, []);

  const goCatalog = useCallback(() => {
    router.push('/');
  }, [router]);

  const handleListLayout = useCallback(() => {
    setAnimateRows(true);
  }, []);

  const renderSeparator = useCallback(
    () => <View style={styles.separator} />,
    [styles],
  );

  const renderItem = useCallback<ListRenderItem<FavoriteListItem>>(
    ({ item }) => (
      <Animated.View
        entering={
          animateRows
            ? FadeIn.duration(160).reduceMotion(ReduceMotion.System)
            : undefined
        }
        exiting={FadeOut.duration(140).reduceMotion(ReduceMotion.System)}>
        <FavoriteRow
          item={item}
          onOpen={open}
          onToggle={toggle}
          registerRow={registerRow}
          onRowOpened={handleRowOpened}
          onRowClosed={handleRowClosed}
        />
      </Animated.View>
    ),
    [animateRows, handleRowClosed, handleRowOpened, open, registerRow, toggle],
  );

  const isTrulyEmpty = count === 0 && pendingEntries.length === 0;

  useEffect(() => {
    if (!isTrulyEmpty || Platform.OS === 'web') return;
    const node = findNodeHandle(emptyTitleRef.current);
    if (node !== null) AccessibilityInfo.setAccessibilityFocus(node);
  }, [isTrulyEmpty]);

  const header = (
    <View style={styles.header}>
      <Text style={styles.title} accessibilityRole="header">
        Избранное
      </Text>
      <Text style={styles.subtitle} accessibilityLiveRegion="polite">
        {count} стран
      </Text>

      {bannerPending.length > 0 ? (
        <View style={styles.banner}>
          <ActivityIndicator />
          <Text style={styles.bannerText}>
            Удаляем {bannerPending.map((entry) => entry.id).join(', ')}…
          </Text>
        </View>
      ) : null}

      {bannerErrors.map((entry) => (
        <View key={entry.id} style={styles.errorBanner}>
          <Text style={styles.errorText}>
            {entry.id}: {entry.message}
          </Text>
          <Pressable
            onPress={() => toggle(entry.id)}
            accessibilityRole="button"
            accessibilityLabel={`Повторить удаление ${entry.id}`}
            hitSlop={8}>
            <Text style={styles.action}>Повторить</Text>
          </Pressable>
        </View>
      ))}
    </View>
  );

  if (isTrulyEmpty) {
    return (
      <View style={[styles.empty, { paddingTop: insets.top + spacing.lg }]}>
        {header}
        {!emptyImageFailed ? (
          <Image
            source={EMPTY_IMAGE}
            style={styles.emptyImage}
            resizeMode="contain"
            onError={() => setEmptyImageFailed(true)}
            accessibilityIgnoresInvertColors
            accessibilityLabel="Пустое избранное"
          />
        ) : (
          <Text style={styles.emptyIcon}>★</Text>
        )}
        <View ref={emptyTitleRef} accessible accessibilityLabel="Избранное пусто">
          <Text style={styles.emptyTitle}>Избранное пусто</Text>
        </View>
        <Text style={styles.emptyText} accessibilityLiveRegion="polite">
          Отметьте страны звёздочкой в каталоге — они появятся здесь до перезапуска приложения.
          Удалить страну можно свайпом или обычной кнопкой под строкой.
        </Text>
        <Pressable onPress={goCatalog} accessibilityRole="button" style={styles.primaryButton}>
          <Text style={styles.primaryButtonText}>В каталог</Text>
        </Pressable>
      </View>
    );
  }

  return (
    <Animated.FlatList
      data={visibleItems}
      keyExtractor={(item) => item.id}
      renderItem={renderItem}
      itemLayoutAnimation={LinearTransition.duration(180).reduceMotion(ReduceMotion.System)}
      ListHeaderComponent={header ?? undefined}
      ItemSeparatorComponent={renderSeparator}
      contentContainerStyle={[styles.content, { paddingTop: insets.top + spacing.lg }]}
      onLayout={handleListLayout}
    />
  );
}

function createStyles(theme: AppTheme) {
  const { colors, fontFamily } = theme;

  return StyleSheet.create({
    content: {
      padding: spacing.lg,
      paddingBottom: tabBarSpace,
    },
    header: {
      gap: spacing.sm,
      marginBottom: spacing.lg,
    },
    title: {
      fontSize: typography.sizes.xxl,
      fontWeight: typography.weights.bold,
      color: colors.text,
      fontFamily,
    },
    subtitle: {
      fontSize: typography.sizes.md,
      color: colors.textMuted,
      fontFamily,
    },
    banner: {
      flexDirection: 'row',
      alignItems: 'center',
      gap: spacing.sm,
      backgroundColor: colors.surface,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.md,
    },
    bannerText: {
      flex: 1,
      fontSize: typography.sizes.md,
      color: colors.textMuted,
      fontFamily,
    },
    errorBanner: {
      gap: spacing.xs,
      backgroundColor: colors.dangerSoft,
      borderRadius: radius.md,
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      padding: spacing.md,
    },
    errorText: {
      fontSize: typography.sizes.md,
      color: colors.danger,
      fontFamily,
    },
    separator: {
      height: spacing.md,
    },
    empty: {
      flex: 1,
      padding: spacing.lg,
      alignItems: 'center',
      gap: spacing.sm,
    },
    emptyImage: {
      width: 180,
      height: 180,
      marginTop: spacing.lg,
      marginBottom: spacing.sm,
    },
    emptyIcon: {
      marginTop: spacing.xxl,
      fontSize: 40,
      color: colors.textFaint,
    },
    emptyTitle: {
      fontSize: typography.sizes.lg,
      fontWeight: typography.weights.medium,
      color: colors.text,
      fontFamily,
    },
    emptyText: {
      fontSize: typography.sizes.base,
      lineHeight: 20,
      color: colors.textMuted,
      textAlign: 'center',
      fontFamily,
    },
    primaryButton: {
      marginTop: spacing.md,
      backgroundColor: colors.accent,
      borderRadius: radius.md,
      paddingHorizontal: spacing.xl,
      paddingVertical: spacing.md,
    },
    primaryButtonText: {
      color: colors.onAccent,
      fontWeight: typography.weights.medium,
      fontSize: 15,
      fontFamily,
    },
    missingCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.lg,
      borderWidth: 1,
      borderColor: colors.border,
      padding: spacing.lg,
      gap: spacing.sm,
    },
    missingTitle: {
      fontSize: 17,
      fontWeight: '700',
      color: colors.text,
      fontFamily,
    },
    missingText: {
      fontSize: 14,
      color: colors.textMuted,
      fontFamily,
    },
    missingActions: {
      flexDirection: 'row',
      flexWrap: 'wrap',
      alignItems: 'center',
      gap: spacing.md,
    },
    secondaryButton: {
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      minWidth: 96,
      alignItems: 'center',
    },
    secondaryButtonText: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.accent,
      fontFamily,
    },
    action: {
      fontSize: 13,
      fontWeight: '600',
      color: colors.accent,
      fontFamily,
    },
    rowBody: {
      backgroundColor: colors.bg,
      gap: spacing.sm,
    },
    removeButton: {
      alignSelf: 'flex-start',
      borderWidth: 1,
      borderColor: colors.dangerBorder,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
      backgroundColor: colors.surface,
    },
    removeButtonText: {
      fontSize: typography.sizes.md,
      fontWeight: typography.weights.medium,
      color: colors.danger,
      fontFamily,
    },
    swipeActionContainer: {
      flexDirection: 'row',
      alignItems: 'stretch',
      paddingLeft: spacing.sm,
    },
    swipeAction: {
      minWidth: 136,
      justifyContent: 'center',
      alignItems: 'center',
      backgroundColor: colors.danger,
      borderRadius: radius.md,
      paddingHorizontal: spacing.md,
      paddingVertical: spacing.sm,
    },
    swipeActionText: {
      color: colors.onAccent,
      fontSize: typography.sizes.md,
      fontWeight: typography.weights.medium,
      textAlign: 'center',
      fontFamily,
    },
    buttonDisabled: {
      opacity: 0.55,
    },
    pressed: {
      opacity: 0.7,
    },
  });
}
