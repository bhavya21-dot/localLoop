import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import {
  getNotificationReq,
  getProfileRequest,
} from '../../../Redux/Slices/ProfileSlice';
import {
  clearLikePostRes,
  clearDeletePostRes,
  clearPostsRes,
  deletePostReq,
  getPostRequest,
  likePostRequest,
  reportPostRequest,
} from '../../../Redux/Slices/HomeSlice';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { isAxiosNetworkError, navigate, ToastMessage } from '../../../Helpers';
import { PostCard } from '../../../Components/RenderItems';
import {
  DestructiveModal,
  MoreModal,
  ReportPostModal,
} from '../../../Components/Modals';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { Loader } from '../../../Components/Common';

const Dashboard = () => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;

  const { getProfileRes } = useSelector(state => state.profile);
  const { posts, likeRes, deletePostRes, reportPostRes } = useSelector(
    state => state.home,
  );
  const currentUserId = getProfileRes?.response?.id;
  //console.log('User ID: ', currentUserId);

  const [postData, setPostData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMorePost, setSelectedMorePost] = useState(null);
  //console.log('Selected Post: ', selectedMorePost);
  const [reportTargetPost, setReportTargetPost] = useState(null);
  const [isReporting, setIsReporting] = useState(false);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteTargetPost, setDeleteTargetPost] = useState(null);

  // Page Tracking
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  /* ----------------------------------------------------------------
DERIVED DATA
-------------------------------------------------------------------*/

  const reportOptions = useMemo(() => {
    const rawOptions =
      masterData?.report_options ??
      masterData?.reportOptions ??
      masterData?.data?.report_options;
    if (Array.isArray(rawOptions) && rawOptions.length > 0) {
      return rawOptions.map((opt, idx) => ({
        id: opt?.id ?? opt?.report_option_id ?? idx + 1,
        label: opt?.title ?? opt?.name ?? opt?.label ?? String(opt),
      }));
    }
  }, [masterData]);

  const feedItems = useMemo(() => {
    const pinnedList = Array.isArray(postData?.pinned_posts)
      ? postData.pinned_posts.map(item => ({ ...item, is_pinned: 1 }))
      : [];
    const regularList = Array.isArray(postData?.posts) ? postData.posts : [];
    return [...pinnedList, ...regularList];
  }, [postData]);

  const districtCode = useMemo(() => {
    const profileDistricts =
      getProfileRes?.response?.data?.districts ||
      getProfileRes?.response?.districts ||
      [];
    if (Array.isArray(profileDistricts) && profileDistricts[0]?.district_code) {
      return profileDistricts[0].district_code;
    }

    const firstPostDistrict = feedItems[0]?.districts?.[0]?.district_code;
    return firstPostDistrict;
  }, [getProfileRes, feedItems]);

  /* ----------------------------------------------------------------
REDUX RESPONSE HANDLING
-------------------------------------------------------------------*/

  useFocusEffect(
    useCallback(() => {
      setCurrentPage(1);
      dispatch(getPostRequest());
    }, [dispatch]),
  );

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getNotificationReq());
  }, [dispatch]);

  // Fetch Posts

  useEffect(() => {
    if (!posts) return;

    const { status, response } = posts;

    if (status === CONST.RESPONSES.SUCCESS) {
      const payload = response?.data ?? response;
      const resPage = Number(payload?.current_page ?? 1);
      const incomingPosts = Array.isArray(payload?.posts) ? payload.posts : [];
      const incomingPinned = Array.isArray(payload?.pinned_posts)
        ? payload.pinned_posts
        : [];
      const resTotal = Number(payload?.total_count ?? payload?.total ?? 0);

      setPostData(prev => {
        if (resPage <= 1 || !prev) {
          return {
            ...payload,
            pinned_posts: incomingPinned,
            posts: incomingPosts,
          };
        }

        const existingIds = new Set(
          (prev.posts ?? []).map(item => String(item?.id)),
        );
        const uniqueNewPosts = incomingPosts.filter(
          item => !existingIds.has(String(item?.id)),
        );

        return {
          ...prev,
          ...payload,
          pinned_posts: prev.pinned_posts ?? incomingPinned,
          posts: [...(prev.posts ?? []), ...uniqueNewPosts],
        };
      });

      setCurrentPage(resPage);
      setTotalCount(resTotal);
      setIsNetworkError(false);
      setRefreshing(false);
      setIsInitialLoading(false);
      setIsLoadingMore(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      const networkFailed = isAxiosNetworkError(posts);
      setIsNetworkError(networkFailed);
      setRefreshing(false);
      setIsInitialLoading(false);
      setIsLoadingMore(false);
      dispatch(clearPostsRes());
      if (!networkFailed) {
        ToastMessage.error(t(i18nKeys.ERROR.POST_FAILED), 3000);
      }
    }
  }, [posts, dispatch]);

  // Like Post

  useEffect(() => {
    if (!isFocused || !likeRes) return;

    const { status } = likeRes;

    if (status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      dispatch(clearLikePostRes());
    }
  }, [dispatch, isFocused, likeRes]);

  // Delete Post

  useEffect(() => {
    if (!isFocused || !deletePostRes) return;

    const { status, response } = deletePostRes;
    console.log('Response: ', response);

    if (status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(t(i18nKeys.TOAST.POST_DELETED), 3000);
      dispatch(clearDeletePostRes());
      dispatch(getPostRequest());
    } else if (status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.POST_DELETE), 3000);
      dispatch(clearDeletePostRes());
    }
  }, [deletePostRes, dispatch, isFocused]);

  // Report Post

  useEffect(() => {
    if (!reportPostRes) return;

    const { status, response } = reportPostRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      setIsReporting(false);
      setReportTargetPost(null);
      ToastMessage.success(
        response?.message || 'Post reported successfully.',
        2500,
      );
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsReporting(false);
      ToastMessage.error(
        response?.message || 'Failed to report post. Please try again.',
        2500,
      );
    }
  }, [reportPostRes]);

  /* ----------------------------------------------------------------
FEED AND POST ACTIONS (LIKE, COMMENT, MORE, DELETE)
-------------------------------------------------------------------*/

  const regularPostsCount = Array.isArray(postData?.posts)
    ? postData.posts.length
    : 0;

  const handleLoadMore = useCallback(() => {
    if (
      isInitialLoading ||
      refreshing ||
      isLoadingMore ||
      regularPostsCount === 0 ||
      (totalCount > 0 && regularPostsCount >= totalCount)
    ) {
      return;
    }

    const nextPage = currentPage + 1;
    setIsLoadingMore(true);
    dispatch(getPostRequest({ page: String(nextPage) }));
  }, [
    currentPage,
    dispatch,
    isInitialLoading,
    isLoadingMore,
    refreshing,
    regularPostsCount,
    totalCount,
  ]);

  const handleLikePress = post => {
    const wasLiked = Number(post?.is_liked) === 1;

    setPostData(current => {
      if (!current) return current;

      const updateList = list =>
        list?.map(item =>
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

      return {
        ...current,
        posts: updateList(current.posts),
        pinned_posts: updateList(current.pinned_posts),
      };
    });

    dispatch(likePostRequest({ post_id: post.id }));
  };

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setIsNetworkError(false);
    setCurrentPage(1);
    dispatch(getPostRequest({ page: '1' }));
  }, [dispatch]);

  const handleMorePress = useCallback(post => {
    setSelectedMorePost(post);
  }, []);

  const handleCloseMoreModal = useCallback(() => {
    setSelectedMorePost(null);
  }, []);

  const handleChatFromMore = useCallback(post => {
    console.log('Chat with user:', post?.user_details);
  }, []);

  const handleReportFromMore = useCallback(post => {
    setSelectedMorePost(null);
    setReportTargetPost(post);
  }, []);

  const handleDeleteFromMore = () => {
    setDeleteTargetPost(selectedMorePost);
    setDeleteModalVisible(true);
    setSelectedMorePost(null);
  };

  const handleDeletePost = id => {
    if (!id) return;
    dispatch(deletePostReq({ post_id: id }));
    setDeleteModalVisible(false);
    setDeleteTargetPost(null);
  };

  const handleCloseReportModal = useCallback(() => {
    if (!isReporting) {
      setReportTargetPost(null);
    }
  }, [isReporting]);

  const handleSubmitReport = useCallback(
    payload => {
      setIsReporting(true);
      dispatch(reportPostRequest(payload));
    },
    [dispatch],
  );

  /* ----------------------------------------------------------------
NAVIGATION HANDLING
------------------------------------------------------------------- */

  const handleCommentPress = post => {
    navigate(CONST.SCREENS.DASHBOARD.COMMENTS, {
      id: post?.id,
    });
  };

  const handleSearchPress = () => {
    navigate(CONST.SCREENS.DASHBOARD.SEARCH);
  };

  const handleNotificationPress = () => {
    navigate(CONST.SCREENS.PROFILE.NOTIFICATIONS);
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, METRICS.ms(12)) },
      ]}
    >
      <View style={styles.header}>
        <TouchableOpacity activeOpacity={1} style={styles.districtBox}>
          <Text style={styles.districtLabel}>
            {t(i18nKeys.LABELS.DISTRICT)}
          </Text>
          <Text style={styles.districtCodeText}>
            {districtCode ? districtCode : '-'}
          </Text>
        </TouchableOpacity>
        <View style={styles.brandCenter}>
          <Image
            source={ICONS.HEADER_LOGO}
            resizeMode="contain"
            style={styles.brandLogo}
          />
        </View>
        <View style={styles.headerActions}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleSearchPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.iconButton}
          >
            <Image
              source={ICONS.SEARCH_HOME}
              resizeMode="contain"
              style={styles.headerIcon}
            />
          </TouchableOpacity>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleNotificationPress}
            hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            style={styles.iconButton}
          >
            <Image
              source={ICONS.NOTIFY}
              resizeMode="contain"
              style={styles.headerIcon}
            />
          </TouchableOpacity>
        </View>
      </View>

      {isInitialLoading && feedItems.length === 0 ? (
        <View style={styles.emptyState}>
          <Loader size="large" />
        </View>
      ) : (
        <FlatList
          data={feedItems}
          keyExtractor={(item, index) => String(item?.id ?? index)}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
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
              onHelpfulPress={handleLikePress}
              onCommentPress={handleCommentPress}
              onSharePress={post => console.log('Share:', post?.id)}
              onMorePress={handleMorePress}
              config={masterData?.config}
            />
          )}
          ListEmptyComponent={
            !refreshing && !isInitialLoading ? (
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
                  <Text style={styles.emptySubtitle}>
                    {t(i18nKeys.TEXTS.ADD_POST)}
                  </Text>
                </View>
              )
            ) : null
          }
          ListFooterComponent={
            isLoadingMore ? (
              <View style={styles.footerLoader}>
                <Loader />
              </View>
            ) : null
          }
        />
      )}

      <MoreModal
        visible={Boolean(selectedMorePost)}
        post={selectedMorePost}
        isUser={
          currentUserId != null &&
          selectedMorePost?.user_id != null &&
          String(currentUserId) === String(selectedMorePost.user_id)
        }
        onClose={handleCloseMoreModal}
        onChatPress={handleChatFromMore}
        onReportPress={handleReportFromMore}
        onDeletePress={handleDeleteFromMore}
      />

      <ReportPostModal
        visible={Boolean(reportTargetPost)}
        post={reportTargetPost}
        options={reportOptions}
        isSubmitting={isReporting}
        onClose={handleCloseReportModal}
        onSubmit={handleSubmitReport}
      />

      <DestructiveModal
        visible={deleteModalVisible}
        icon={ICONS.DELETE_POST_MODAL}
        title={t(i18nKeys.TEXTS.DELETE_POST_CONFIRM)}
        onCancel={() => setDeleteModalVisible(false)}
        onAction={() => handleDeletePost(deleteTargetPost?.id)}
        actionText={t(i18nKeys.BUTTONS.DELETE)}
      />
    </View>
  );
};

export default Dashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: METRICS.ms(16),
    justifyContent: 'space-between',
    paddingBottom: METRICS.ms(10),
    paddingTop: METRICS.ms(5),
  },
  districtBox: {
    minWidth: METRICS.s(56),
  },
  districtLabel: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  districtCodeText: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.PRIMARY,
    marginTop: METRICS.ms(1),
  },
  brandCenter: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  brandLogo: {
    width: METRICS.s(110),
    height: METRICS.s(28),
  },
  headerActions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(12),
  },
  iconButton: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  headerIcon: {
    width: METRICS.s(26),
    height: METRICS.s(26),
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(20),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.s(150),
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(6),
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  closeCircle: {
    width: METRICS.s(26),
    height: METRICS.s(26),
    borderRadius: 999,
    backgroundColor: COLORS.BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeFallbackText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
  },
  reportSheet: {
    backgroundColor: COLORS.WHITE,
    borderTopLeftRadius: METRICS.ms(22),
    borderTopRightRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(16),
    paddingHorizontal: METRICS.ms(20),
  },
  reportHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: METRICS.ms(12),
  },
  reportTitle: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  reportOptionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: METRICS.ms(12),
    paddingHorizontal: METRICS.ms(12),
    borderRadius: METRICS.ms(10),
    marginBottom: METRICS.ms(6),
    backgroundColor: COLORS.LIGHT_BLUE_10,
  },
  reportOptionRowActive: {
    borderWidth: 1,
    borderColor: COLORS.PRIMARY,
  },
  reportOptionText: {
    flex: 1,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
  },
  reportOptionTextActive: {
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  radioIndicator: {
    fontSize: METRICS.ms(14),
    color: COLORS.PRIMARY,
    marginLeft: METRICS.ms(8),
  },
  reportInput: {
    minHeight: METRICS.s(72),
    maxHeight: METRICS.s(110),
    borderWidth: 1,
    borderColor: COLORS.BORDER,
    borderRadius: METRICS.ms(12),
    padding: METRICS.ms(12),
    marginTop: METRICS.ms(6),
    marginBottom: METRICS.ms(14),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
    textAlignVertical: 'top',
  },
  reportSubmitBtn: {
    backgroundColor: COLORS.PRIMARY,
    borderRadius: 999,
    paddingVertical: METRICS.ms(13),
    alignItems: 'center',
    justifyContent: 'center',
  },
  reportSubmitBtnDisabled: {
    opacity: 0.6,
  },
  reportSubmitText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
  networkErrorImage: {
    width: '100%',
    height: METRICS.s(200),
    marginBottom: METRICS.ms(12),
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
