import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Image,
  ImageBackground,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS, IMAGES } from '../../../Config';
import {
  clearSearchRes,
  getPostRequest,
  searchResultReq,
} from '../../../Redux/Slices/HomeSlice';
import { goBack, navigate } from '../../../Helpers';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { Loader } from '../../../Components/Common';
import { SearchRow } from '../../../Components/RenderItems';

const SEARCH_DEBOUNCE_MS = 100;
const MIN_SEARCH_LENGTH = 1;

const Search = ({ navigation }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const masterData = useSelector(s => s.auth.masterDetails?.response);
  const searchRes = useSelector(s => s.home.searchRes);
  const posts = useSelector(s => s.home.posts);

  const mediaBaseUrl = masterData?.mediaBaseUrl;
  const config = masterData?.config;

  /* ----------------------------------------------------------------
  SCREEN STATE & DERIVED DATA
  -------------------------------------------------------------------*/

  const [searchQuery, setSearchQuery] = useState('');
  const [activeQuery, setActiveQuery] = useState('');
  const [hasSearched, setHasSearched] = useState(false);
  const [searchResults, setSearchResults] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isSearching, setIsSearching] = useState(false);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const debounceRef = useRef(null);
  const activeQueryRef = useRef('');

  const initialItems = useMemo(() => {
    const payload = posts?.response?.data ?? posts?.response;
    const pinned = Array.isArray(payload?.pinned_posts)
      ? payload.pinned_posts
      : [];
    const regular = Array.isArray(payload?.posts) ? payload.posts : [];
    return [...pinned, ...regular];
  }, [posts]);

  const listData = hasSearched ? searchResults : initialItems;

  /* ----------------------------------------------------------------
  INITIAL POSTS & SEARCH
  -------------------------------------------------------------------*/

  const requestedPostsRef = useRef(false);
  useEffect(() => {
    if (requestedPostsRef.current) return;

    const rawPosts = posts?.response?.data?.posts ?? posts?.response?.posts;
    if (!Array.isArray(rawPosts)) {
      requestedPostsRef.current = true;
      dispatch(getPostRequest());
    }
  }, [dispatch, posts]);

  const executeSearch = useCallback(
    (queryText, pageNum = 1) => {
      const trimmed = String(queryText ?? '').trim();

      if (!trimmed) {
        activeQueryRef.current = '';
        setActiveQuery('');
        setHasSearched(false);
        setSearchResults([]);
        setCurrentPage(1);
        setTotalCount(0);
        setIsSearching(false);
        setIsLoadingMore(false);
        return;
      }

      activeQueryRef.current = trimmed;
      setActiveQuery(trimmed);
      setHasSearched(true);

      if (pageNum === 1) {
        setIsSearching(true);
      } else {
        setIsLoadingMore(true);
      }

      dispatch(
        searchResultReq({
          page: String(pageNum),
          search_text: trimmed,
        }),
      );
    },
    [dispatch],
  );

  const handleResultPress = useCallback(item => {
    console.log('Selected search item: ', item?.id);
  }, []);

  const renderResultItem = useCallback(
    ({ item }) => (
      <SearchRow
        item={item}
        mediaBaseUrl={mediaBaseUrl}
        config={config}
        onPress={handleResultPress}
      />
    ),
    [mediaBaseUrl, config, handleResultPress],
  );

  const handleSearch = useCallback(() => {
    const trimmed = searchQuery.trim();
    if (!trimmed) return;
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    Keyboard.dismiss();
    executeSearch(trimmed, 1);
  }, [executeSearch, searchQuery]);

  const handleLoadMore = useCallback(() => {
    if (
      !hasSearched ||
      isSearching ||
      isLoadingMore ||
      searchResults.length === 0 ||
      searchResults.length >= totalCount
    ) {
      return;
    }

    executeSearch(activeQuery, currentPage + 1);
  }, [
    activeQuery,
    currentPage,
    executeSearch,
    hasSearched,
    isLoadingMore,
    isSearching,
    searchResults.length,
    totalCount,
  ]);

  const resetResults = useCallback(() => {
    if (debounceRef.current) {
      clearTimeout(debounceRef.current);
      debounceRef.current = null;
    }
    activeQueryRef.current = '';
    setActiveQuery('');
    setHasSearched(false);
    setSearchResults([]);
    setCurrentPage(1);
    setTotalCount(0);
    setIsSearching(false);
    setIsLoadingMore(false);
  }, []);

  const handleClearSearch = useCallback(() => {
    setSearchQuery('');
    resetResults();
  }, [resetResults]);

  const handleChangeText = useCallback(
    text => {
      setSearchQuery(text);

      if (debounceRef.current) {
        clearTimeout(debounceRef.current);
        debounceRef.current = null;
      }

      const trimmed = text.trim();
      if (trimmed.length < MIN_SEARCH_LENGTH) {
        resetResults();
        return;
      }

      debounceRef.current = setTimeout(() => {
        debounceRef.current = null;
        if (trimmed === activeQueryRef.current) return;
        executeSearch(trimmed, 1);
      }, SEARCH_DEBOUNCE_MS);
    },
    [executeSearch, resetResults],
  );

  useEffect(() => {
    return () => {
      if (debounceRef.current) clearTimeout(debounceRef.current);
    };
  }, []);

  /* ----------------------------------------------------------------
  REDUX RESPONSE HANDLING
  -------------------------------------------------------------------*/

  useEffect(() => {
    if (!searchRes) return;

    const { status, response } = searchRes;

    const answeredQuery = (response?.data ?? response)?.search_text;
    if (
      (status === CONST.RESPONSES.SUCCESS ||
        status === CONST.RESPONSES.FAILED) &&
      answeredQuery != null &&
      answeredQuery !== activeQueryRef.current
    ) {
      return;
    }

    if (status === CONST.RESPONSES.SUCCESS) {
      const payload = response?.data ?? response;
      const incomingList = Array.isArray(payload?.list) ? payload.list : [];
      const resPage = Number(payload?.current_page) || 1;
      const resTotal = Number(payload?.total_count) || incomingList.length;

      setSearchResults(prev =>
        resPage === 1 ? incomingList : [...prev, ...incomingList],
      );
      setCurrentPage(resPage);
      setTotalCount(resTotal);
      setIsSearching(false);
      setIsLoadingMore(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsSearching(false);
      setIsLoadingMore(false);
      dispatch(clearSearchRes());
    }
  }, [dispatch, searchRes]);

  /* ----------------------------------------------------------------
  NAVIGATION / RENDER ITEMS
  -------------------------------------------------------------------*/

  const handleBackPress = useCallback(() => {
    if (navigation?.canGoBack?.()) {
      goBack();
    } else {
      navigate(CONST.SCREENS.DASHBOARD.HOME);
    }
  }, [navigation]);

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.container,
          { paddingTop: Math.max(insets.top, METRICS.ms(12)) },
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.headerSideBtn}
          >
            <Image
              source={ICONS.BACK_BLACK}
              resizeMode="contain"
              style={styles.backIcon}
            />
          </TouchableOpacity>

          <Text style={styles.headerTitle} numberOfLines={1}>
            {t(i18nKeys.HEADERS.SEARCH)}
          </Text>

          <View style={styles.headerSideBtn} />
        </View>

        <View style={styles.searchSection}>
          <View style={styles.searchPillWrapper}>
            <ImageBackground
              source={IMAGES.SEARH_BG}
              resizeMode="cover"
              style={styles.searchPillBg}
            >
              <View style={styles.searchInnerRow}>
                <TouchableOpacity
                  activeOpacity={0.75}
                  onPress={handleSearch}
                  hitSlop={styles.hitSlop}
                >
                  <Image
                    source={ICONS.SEARCH}
                    resizeMode="contain"
                    style={styles.searchLeadingIcon}
                  />
                </TouchableOpacity>

                <TextInput
                  value={searchQuery}
                  onChangeText={handleChangeText}
                  placeholder={t(i18nKeys.PLACEHOLDERS.SEARCH_POSTS)}
                  placeholderTextColor={COLORS.TEXT_SECONDARY}
                  style={styles.searchInput}
                  returnKeyType="search"
                  autoCapitalize="none"
                  autoCorrect={false}
                  onSubmitEditing={handleSearch}
                />

                {isSearching ? (
                  <ActivityIndicator size="small" color={COLORS.PRIMARY} />
                ) : null}

                {searchQuery.length > 0 ? (
                  <TouchableOpacity
                    activeOpacity={0.75}
                    onPress={handleClearSearch}
                    hitSlop={styles.hitSlop}
                    style={styles.clearButton}
                  >
                    <Image source={ICONS.SEARCH_CLOSE} resizeMode="cover" />
                  </TouchableOpacity>
                ) : null}
              </View>
            </ImageBackground>
          </View>
        </View>

        {isSearching && searchResults.length === 0 ? (
          <View style={styles.loadingBox}>
            <Loader />
          </View>
        ) : (
          <FlatList
            data={listData}
            keyExtractor={(item, index) => String(item?.id ?? index)}
            keyboardShouldPersistTaps="handled"
            keyboardDismissMode="on-drag"
            showsVerticalScrollIndicator={false}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            contentContainerStyle={[
              styles.listContent,
              { paddingBottom: Math.max(insets.bottom, METRICS.ms(20)) },
            ]}
            renderItem={renderResultItem}
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.footerLoader}>
                  <Loader />
                </View>
              ) : null
            }
            ListEmptyComponent={
              isSearching ? (
                <View style={styles.loadingBox}>
                  <Loader />
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>
                    {t(i18nKeys.TEXTS.NO_RESULT)}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    {t(i18nKeys.TEXTS.NO_RESULT_SUB)}
                  </Text>
                </View>
              )
            }
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
};

export default Search;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(16),
    paddingBottom: METRICS.ms(10),
  },
  headerSideBtn: {
    width: METRICS.s(36),
    height: METRICS.s(36),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  backIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  searchSection: {
    paddingHorizontal: METRICS.ms(16),
    paddingTop: METRICS.ms(6),
    paddingBottom: METRICS.ms(12),
  },
  searchPillWrapper: {
    borderRadius: 999,
    overflow: 'hidden',
  },
  searchPillBg: {
    width: '100%',
    minHeight: METRICS.s(46),
    justifyContent: 'center',
  },
  searchInnerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: METRICS.ms(16),
    minHeight: METRICS.s(46),
    gap: METRICS.ms(10),
  },
  searchLeadingIcon: {
    width: METRICS.s(16),
    height: METRICS.s(16),
  },
  searchInput: {
    flex: 1,
    paddingVertical: 0,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
  },
  clearButton: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  listContent: {
    paddingHorizontal: METRICS.ms(16),
    paddingTop: METRICS.ms(4),
  },
  loadingBox: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  footerLoader: {
    paddingVertical: METRICS.ms(14),
    alignItems: 'center',
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.s(64),
    paddingHorizontal: METRICS.ms(24),
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(4),
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'center',
  },
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});
