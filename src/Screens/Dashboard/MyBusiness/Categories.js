import {
  StyleSheet,
  Text,
  View,
  FlatList,
  TouchableOpacity,
} from 'react-native';
import React, { useCallback, useMemo } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { TitleHeader } from '../../../Components/Common';
import { COLORS, Typography, METRICS } from '../../../Config/AppStyling';
import { CONST } from '../../../Config';
import { navigate } from '../../../Helpers';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { CommonActions } from '@react-navigation/native';

const COLUMN_NUM = 3;
const FALLBACK = '🏷️';

const splitTitle = raw => {
  const title = String(raw).trim();
  const firstSpace = title.indexOf(' ');
  if (firstSpace > 0) {
    const head = title.slice(0, firstSpace);
    if (/[^\u000-\u00FF]/.test(head)) {
      return { emoji: head, label: title.slice(firstSpace + 1).trim() };
    }
  }
  return { emoji: null, label: title };
};

const CategoryBlock = React.memo(function CategoryBlock({
  item,
  selected,
  onPress,
}) {
  if (item.empty) return <View style={styles.tilePlaceholder} />;

  return (
    <TouchableOpacity
      style={[styles.tile, selected && styles.tileSelected]}
      activeOpacity={0.8}
      onPress={() => onPress(item)}
    >
      <View style={styles.emojiCircle}>
        <Text style={styles.emoji}>{item.emoji ?? FALLBACK}</Text>
      </View>
      <Text style={styles.tileLabel} numberOfLines={2}>
        {item.label}
      </Text>
    </TouchableOpacity>
  );
});

const Categories = ({ navigation, route }) => {
  const insets = useSafeAreaInsets();
  const masterData = useSelector(state => state.auth?.masterDetails?.response);

  const returnKey = route?.params?.returnKey;
  const selectedId = route?.params?.selectedId;

  const categories = useMemo(() => {
    const raw = masterData?.categories;
    const list = (Array.isArray(raw) ? raw : [])
      .filter(category => category?.category_type === 'business')
      .map(cat => ({ ...cat, ...splitTitle(cat.category_title) }));

    const remainder = list.length % COLUMN_NUM;
    if (remainder !== 0) {
      for (let i = 0; i < COLUMN_NUM; i += 1) {
        list.push({ id: `empty-${i}`, empty: true });
      }
    }
    return list;
  }, [masterData]);

  const handleSelect = useCallback(
    item => {
      if (returnKey) {
        navigation.dispatch({
          ...CommonActions.setParams({
            selectedCategory: {
              id: Number(item.id),
              label: item.category_title,
            },
          }),
          source: returnKey,
        });
        navigation.goBack();
        return;
      }
      navigate(CONST.SCREENS.DASHBOARD.DEALS, {
        category_id: item.id,
        category_value: item.category_value,
      });
    },
    [navigation, returnKey],
  );

  const renderItem = useCallback(
    ({ item }) => (
      <CategoryBlock
        item={item}
        selected={selectedId != null && Number(item.id) === Number(selectedId)}
        onPress={handleSelect}
      />
    ),
    [handleSelect, selectedId],
  );
  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, METRICS.ms(2)) },
      ]}
    >
      <TitleHeader
        title={t(i18nKeys.HEADERS.CATEGORIES)}
        containerStyles={styles.header}
      />
      <FlatList
        data={categories}
        keyExtractor={item => String(item.id)}
        numColumns={COLUMN_NUM}
        renderItem={renderItem}
        columnWrapperStyle={styles.row}
        contentContainerStyle={[
          styles.listContent,
          { paddingTop: insets.bottom + METRICS.ms(24) },
        ]}
        ListEmptyComponent={
          <View style={styles.emptyState}>
            <Text style={styles.emptyText}>
              {t(i18nKeys.TEXTS.NO_CATEGORIES)}
            </Text>
          </View>
        }
      />
    </View>
  );
};

export default Categories;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    paddingHorizontal: METRICS.ms(16),
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(16),
    paddingTop: METRICS.ms(8),
  },
  row: {
    gap: METRICS.ms(10),
    marginBottom: METRICS.ms(10),
  },
  tile: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'flex-start',
    minHeight: METRICS.s(108),
    paddingVertical: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(6),
    backgroundColor: COLORS.WHITE,
    borderRadius: METRICS.ms(16),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderBottomWidth: 2.5,
    borderBottomColor: COLORS.BOTTOM_BORDER,
    shadowColor: COLORS.PRIMARY,
    shadowOffset: { width: 0, height: 6 },
    shadowOpacity: 0.05,
    shadowRadius: 10,
    elevation: 4,
  },
  tileSelected: {
    borderColor: COLORS.PRIMARY,
    borderWidth: 1.5,
    borderBottomWidth: 0,
    borderBottomColor: 'transparent',
  },
  tilePlaceholder: {
    flex: 1,
  },
  emojiCircle: {
    width: METRICS.s(48),
    height: METRICS.s(48),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.LIGHT_BLUE_10,
    marginBottom: METRICS.ms(8),
  },
  emoji: {
    fontSize: Typography.fontSizes.fs24 ?? METRICS.s(24),
    lineHeight: METRICS.s(30),
  },
  tileLabel: {
    textAlign: 'center',
    fontSize: Typography.fontSizes.fs12,
    lineHeight: METRICS.ms(16),
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
});
