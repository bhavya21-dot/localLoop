import {
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  FlatList,
  RefreshControl,
} from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS, COLORS, Typography } from '../../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { Loader, TitleHeader } from '../../../Components/Common';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearLikePostRes,
  clearDeletePostRes,
  likePostRequest,
  deletePostReq,
} from '../../../Redux/Slices/HomeSlice';
import { getUserPostReq } from '../../../Redux/Slices/ProfileSlice';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { PostCard } from '../../../Components/RenderItems';
import { isAxiosNetworkError, navigate, ToastMessage } from '../../../Helpers';
import { DestructiveModal, MoreModal } from '../../../Components/Modals';

const MyPosts = () => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();

  const { userPostRes, getProfileRes } = useSelector(state => state.profile);
  const { likeRes, deletePostRes } = useSelector(state => state.home);
  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;

  const [postsData, setPostsData] = useState([]);
  const [refreshing, setRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [selectedMorePost, setSelectedMorePost] = useState(null);
  const [deleteTargetPost, setDeleteTargetPost] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);

  // Page Tracking
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMorePages, setHasMorePages] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const onEndReachedCalledDuringMomentum = useRef(true);
  const postsDataRef = useRef(postsData);
  postsDataRef.current = postsData;

  /* ----------------------------------------------------------------
DERIVED DATA
-------------------------------------------------------------------*/

  const districtCode =
    getProfileRes?.response?.data?.districts?.[0]?.district_code ??
    getProfileRes?.response?.districts?.[0]?.district_code ??
    postsData?.[0]?.districts?.[0]?.district_code ??
    '-';

  /* ----------------------------------------------------------------
REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  useFocusEffect(
    useCallback(() => {
      onEndReachedCalledDuringMomentum.current = true;
      setCurrentPage(1);
      dispatch(clearDeletePostRes());
      dispatch(getUserPostReq({ page: '1' }));
    }, [dispatch]),
  );

  // Fetch User Posts

  useEffect(() => {
    if (!userPostRes) return;

    const { status, response } = userPostRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      const payload = response?.data ?? response;
      const incomingList = Array.isArray(payload?.list)
        ? payload.list
        : Array.isArray(payload?.posts)
        ? payload.posts
        : [];
      const resPage = Number(payload?.current_page ?? payload?.page ?? 1);
      const resTotal = Number(
        payload?.total_count ?? payload?.total ?? payload?.total_posts ?? 0,
      );

      let nextList = incomingList;
      if (resPage > 1) {
        const existingIds = new Set(
          (postsDataRef.current ?? [])
            .filter(item => item?.id != null)
            .map(item => String(item.id)),
        );
        const uniqueNewPosts = incomingList.filter(
          item => item?.id == null || !existingIds.has(String(item.id)),
        );
        nextList = [...(postsDataRef.current ?? []), ...uniqueNewPosts];
      }

      const nextHasMore =
        incomingList.length > 0 &&
        (resTotal <= 0 || nextList.length < resTotal);

      setPostsData(nextList);
      setCurrentPage(resPage);
      setTotalCount(resTotal);
      setHasMorePages(nextHasMore);
      setIsNetworkError(false);
      setIsInitialLoading(false);
      setRefreshing(false);
      setIsLoadingMore(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      const isUnauthorized = Number(response?.status) === 401;
      const networkFailed = isAxiosNetworkError(response);
      setIsNetworkError(networkFailed);
      setIsInitialLoading(false);
      setRefreshing(false);
      setIsLoadingMore(false);
      if (!isUnauthorized && !networkFailed) {
        ToastMessage.error(t(i18nKeys.ERROR.POST_FAILED), 3000);
      }
    }
  }, [userPostRes]);

  // Like Post

  useEffect(() => {
    if (!isFocused || !likeRes) return;

    if (likeRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      dispatch(clearLikePostRes());
    }
  }, [dispatch, isFocused, likeRes]);

  // Delete Post

  useEffect(() => {
    if (!isFocused || !deletePostRes) return;

    if (deletePostRes.status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(t(i18nKeys.TOAST.POST_DELETED), 3000);
      dispatch(clearDeletePostRes());
      setCurrentPage(1);
      dispatch(getUserPostReq({ page: '1' }));
    } else if (deletePostRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.POST_DELETE), 3000);
      dispatch(clearDeletePostRes());
    }
  }, [deletePostRes, dispatch, isFocused]);

  /* ----------------------------------------------------------------
FEED AND POST ACTIONS (LIKE, LOAD MORE, MORE, DELETE)
------------------------------------------------------------------- */

  const handleLoadMore = useCallback(() => {
    if (onEndReachedCalledDuringMomentum.current) return;
    if (
      isInitialLoading ||
      refreshing ||
      isLoadingMore ||
      !hasMorePages ||
      postsData.length === 0 ||
      (totalCount > 0 && postsData.length >= totalCount)
    ) {
      return;
    }

    const nextPage = currentPage + 1;
    onEndReachedCalledDuringMomentum.current = true;
    setIsLoadingMore(true);
    dispatch(getUserPostReq({ page: String(nextPage) }));
  }, [
    currentPage,
    dispatch,
    hasMorePages,
    isInitialLoading,
    isLoadingMore,
    postsData.length,
    refreshing,
    totalCount,
  ]);

  const handleLikePress = useCallback(
    post => {
      const wasLiked = Number(post?.is_liked) === 1;

      setPostsData(current => {
        if (!Array.isArray(current)) return current;

        return current.map(item =>
          item.id === post.id
            ? {
                ...item,
                is_liked: wasLiked ? 0 : 1,
                total_likes: Math.max(
                  0,
                  Number(item.total_likes || 0) + (wasLiked ? -1 : 1),
                ),
              }
            : item,
        );
      });

      dispatch(likePostRequest({ post_id: post.id }));
    },
    [dispatch],
  );

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setIsNetworkError(false);
    setCurrentPage(1);
    onEndReachedCalledDuringMomentum.current = true;
    dispatch(getUserPostReq({ page: '1' }));
  }, [dispatch]);

  const handleMorePress = useCallback(post => {
    setSelectedMorePost(post);
  }, []);

  const handleCloseMoreModal = useCallback(() => {
    setSelectedMorePost(null);
  }, []);

  const handleDeleteFromMore = useCallback(post => {
    setDeleteTargetPost(post);
    setDeleteModalVisible(true);
    setSelectedMorePost(null);
  }, []);

  const handleDeletePost = useCallback(
    id => {
      if (id == null) return;
      dispatch(deletePostReq({ post_id: id }));
      setDeleteModalVisible(false);
      setDeleteTargetPost(null);
    },
    [dispatch],
  );

  /* ----------------------------------------------------------------
NAVIGATION HANDLING
------------------------------------------------------------------- */

  const handleCommentPress = useCallback(post => {
    navigate(CONST.SCREENS.DASHBOARD.COMMENTS, {
      id: post?.id,
    });
  }, []);

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.titleRow}>
        <TitleHeader title={t(i18nKeys.LABELS.MY_POSTS)} />
      </View>
      {isInitialLoading && postsData.length === 0 ? (
        <View style={styles.emptyState}>
          <Loader size="large" />
        </View>
      ) : (
        <FlatList
          data={postsData}
          style={styles.listContent}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          keyExtractor={(item, index) => String(item.id ?? index)}
          onMomentumScrollBegin={() => {
            onEndReachedCalledDuringMomentum.current = false;
          }}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.PRIMARY}
              colors={[COLORS.PRIMARY]}
            />
          }
          renderItem={({ item }) => (
            <PostCard
              item={item}
              mediaBaseUrl={mediaBaseUrl}
              config={masterData?.config}
              onHelpfulPress={handleLikePress}
              onCommentPress={handleCommentPress}
              onSharePress={post => console.log('Share:', post?.id)}
              onMorePress={handleMorePress}
            />
          )}
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <Loader />
              </View>
            ) : null
          }
          ListEmptyComponent={
            !refreshing ? (
              isNetworkError ? (
                <View style={styles.emptyState}>
                  <Image
                    source={IMAGES.NETWORK_ERROR}
                    resizeMode="contain"
                    style={styles.networkErrorImage}
                  />
                  <Text style={styles.emptyTitle}>
                    {t(i18nKeys.TEXTS.NO_CONNECTION)}
                  </Text>
                  <Text style={styles.emptySubtitle}>
                    {t(i18nKeys.TEXTS.SERVER_UNREACH)}
                  </Text>
                  <TouchableOpacity
                    activeOpacity={0.8}
                    onPress={handleRefresh}
                    style={styles.retryButton}
                  >
                    <Text style={styles.retryButtonText}>
                      {t(i18nKeys.BUTTONS.TRY_AGAIN)}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.emptyState}>
                  <Text style={styles.emptyTitle}>
                    {t(i18nKeys.TEXTS.NO_POSTS, { districtCode })}
                  </Text>
                </View>
              )
            ) : null
          }
        />
      )}
      <MoreModal
        visible={Boolean(selectedMorePost)}
        onClose={handleCloseMoreModal}
        isUser
        post={selectedMorePost}
        onDeletePress={handleDeleteFromMore}
      />
      <DestructiveModal
        visible={deleteModalVisible}
        icon={ICONS.DELETE_POST_MODAL}
        title={t(i18nKeys.TEXTS.DELETE_POST_CONFIRM)}
        onCancel={() => setDeleteModalVisible(false)}
        onAction={() => handleDeletePost(deleteTargetPost?.id)}
        actionText={t(i18nKeys.BUTTONS.DELETE)}
      />
    </SafeAreaView>
  );
};

export default MyPosts;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
  },
  titleRow: {
    paddingHorizontal: METRICS.ms(24),
    marginTop: METRICS.ms(10),
  },
  listContent: {
    flex: 1,
  },
  listContainer: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(20),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.s(80),
  },
  footerLoader: {
    paddingVertical: METRICS.ms(14),
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(24),
  },
  networkErrorImage: {
    width: '100%',
    height: METRICS.s(200),
    marginBottom: METRICS.ms(12),
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    textAlign: 'center',
    marginBottom: METRICS.ms(6),
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'center',
  },
  retryButton: {
    marginTop: METRICS.ms(14),
    backgroundColor: COLORS.PRIMARY,
    paddingHorizontal: METRICS.ms(20),
    paddingVertical: METRICS.ms(10),
    borderRadius: 999,
  },
  retryButtonText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
});
