import {
  FlatList,
  Image,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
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
  clearReportRes,
} from '../../../Redux/Slices/HomeSlice';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { isAxiosNetworkError, navigate, ToastMessage } from '../../../Helpers';
import { PostCard } from '../../../Components/RenderItems';
import {
  DestructiveModal,
  MediaPreviewModal,
  MoreModal,
  ReportPostModal,
} from '../../../Components/Modals';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { Loader } from '../../../Components/Common';

const LIKE_SYNC_DEBOUNCE_MS = 200;

const isLikedFlag = value =>
  value === true || value === 'true' || Number(value) === 1;

const setItemLiked = (item, liked) => {
  if (isLikedFlag(item?.is_liked) === liked) return item;
  return {
    ...item,
    is_liked: liked ? 1 : 0,
    total_likes: Math.max(0, Number(item?.total_likes || 0) + (liked ? 1 : -1)),
  };
};

const applyPendingLikes = (list, entries) => {
  if (!Array.isArray(list) || Object.keys(entries).length === 0) return list;
  return list.map(item => {
    const entry = entries[item?.id];
    return entry ? setItemLiked(item, entry.desiredLiked) : item;
  });
};

const normalizePosts = (list, extra) =>
  Array.isArray(list)
    ? list.map(item => ({
        ...item,
        is_liked: isLikedFlag(item?.is_liked) ? 1 : 0,
        ...extra,
      }))
    : [];

const keyExtractor = (item, index) => String(item?.id ?? index);

const Dashboard = () => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  const masterDetails = useSelector(state => state.auth.masterDetails);
  const getProfileRes = useSelector(state => state.profile.getProfileRes);
  const createPostRes = useSelector(state => state.profile.createPostRes);
  const posts = useSelector(state => state.home.posts);
  const likeRes = useSelector(state => state.home.likeRes);
  const deletePostRes = useSelector(state => state.home.deletePostRes);
  const reportPostRes = useSelector(state => state.home.reportPostRes);

  const hasUnreadNotifications = useSelector(state => {
    const res = state.profile.notificationRes;
    if (res?.status !== CONST.RESPONSES.SUCCESS) return false;
    const list = res?.response?.list;
    return Array.isArray(list) && list.some(n => Number(n?.is_read) === 0);
  });

  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;

  const currentUserId = getProfileRes?.response?.id;

  const [postData, setPostData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMorePost, setSelectedMorePost] = useState(null);
  const [reportTargetPost, setReportTargetPost] = useState(null);
  const [isReporting, setIsReporting] = useState(false);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteTargetPost, setDeleteTargetPost] = useState(null);
  const [mediaPreview, setMediaPreview] = useState({
    visible: false,
    items: [],
    initialIndex: 0,
  });

  // Page Tracking
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const listRef = useRef(null);
  const deletingPostIdRef = useRef(null);
  const handledCreateRes = useRef(createPostRes);
  const postDataRef = useRef(null);
  postDataRef.current = postData;

  const likeSyncRef = useRef({});
  const likeQueueRef = useRef([]);
  const inflightLikeRef = useRef(null);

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
    return [];
  }, [masterData]);

  const feedItems = useMemo(
    () => [
      ...(Array.isArray(postData?.pinned_posts) ? postData.pinned_posts : []),
      ...(Array.isArray(postData?.posts) ? postData.posts : []),
    ],
    [postData],
  );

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
CLEANUP
-------------------------------------------------------------------*/

  useEffect(() => {
    const likeSync = likeSyncRef.current;
    return () => {
      Object.values(likeSync).forEach(entry => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
    };
  }, []);

  /* ----------------------------------------------------------------
REDUX RESPONSE HANDLING
-------------------------------------------------------------------*/

  const lastFetchRef = useRef(0);
  useFocusEffect(
    useCallback(() => {
      if (Date.now() - lastFetchRef.current < 600000) return;
      lastFetchRef.current = Date.now();
      dispatch(getPostRequest());
      dispatch(getNotificationReq());
    }, [dispatch]),
  );

  useEffect(() => {
    dispatch(getProfileRequest());
  }, [dispatch]);

  // Fetch Posts

  useEffect(() => {
    if (!posts) return;

    const { status, response } = posts;

    if (status === CONST.RESPONSES.SUCCESS) {
      const payload = response?.data ?? response;
      const resPage = Number(payload?.current_page ?? 1);
      const pendingLikes = likeSyncRef.current;
      const incomingPosts = applyPendingLikes(
        normalizePosts(payload?.posts),
        pendingLikes,
      );
      const incomingPinned = applyPendingLikes(
        normalizePosts(payload?.pinned_posts, { is_pinned: 1 }),
        pendingLikes,
      );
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
      lastFetchRef.current = 0;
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

  const setPostLiked = useCallback((postId, liked) => {
    setPostData(current => {
      if (!current) return current;
      const update = list =>
        Array.isArray(list)
          ? list.map(item =>
              item.id === postId ? setItemLiked(item, liked) : item,
            )
          : list;
      return {
        ...current,
        posts: update(current.posts),
        pinned_posts: update(current.pinned_posts),
      };
    });
  }, []);

  const pumpLikeQueue = useCallback(() => {
    if (inflightLikeRef.current) return;

    while (likeQueueRef.current.length > 0) {
      const postId = likeQueueRef.current.shift();
      const entry = likeSyncRef.current[postId];
      if (!entry) continue;

      if (entry.desiredLiked === entry.serverLiked) {
        if (!entry.timer) delete likeSyncRef.current[postId];
        continue;
      }

      const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      inflightLikeRef.current = {
        postId,
        sentLiked: entry.desiredLiked,
        requestId,
      };
      dispatch(likePostRequest({ post_id: postId, request_id: requestId }));
      return;
    }
  }, [dispatch]);

  const flushLike = useCallback(
    postId => {
      const entry = likeSyncRef.current[postId];
      if (!entry) return;
      entry.timer = null;

      if (inflightLikeRef.current?.postId === postId) return;

      if (!likeQueueRef.current.includes(postId)) {
        likeQueueRef.current.push(postId);
      }
      pumpLikeQueue();
    },
    [pumpLikeQueue],
  );

  useEffect(() => {
    if (!likeRes) return;

    const { status } = likeRes;
    if (
      status !== CONST.RESPONSES.SUCCESS &&
      status !== CONST.RESPONSES.FAILED
    ) {
      return;
    }

    const active = inflightLikeRef.current;
    if (
      !active ||
      String(likeRes.response?.post_id) !== String(active.postId) ||
      likeRes.response?.request_id !== active.requestId
    ) {
      return;
    }

    inflightLikeRef.current = null;
    dispatch(clearLikePostRes());

    const entry = likeSyncRef.current[active.postId];
    if (entry) {
      if (status === CONST.RESPONSES.SUCCESS) {
        entry.serverLiked = active.sentLiked;
        if (
          entry.desiredLiked !== entry.serverLiked &&
          !entry.timer &&
          !likeQueueRef.current.includes(active.postId)
        ) {
          likeQueueRef.current.push(active.postId);
        }
      } else {
        if (entry.timer) clearTimeout(entry.timer);
        entry.timer = null;
        entry.desiredLiked = entry.serverLiked;
        setPostLiked(active.postId, entry.serverLiked);
        ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      }

      if (entry.desiredLiked === entry.serverLiked && !entry.timer) {
        delete likeSyncRef.current[active.postId];
      }
    }

    pumpLikeQueue();
  }, [dispatch, likeRes, pumpLikeQueue, setPostLiked]);

  const removePostLocally = useCallback(postId => {
    const entry = likeSyncRef.current[postId];
    if (entry?.timer) clearTimeout(entry.timer);
    delete likeSyncRef.current[postId];
    likeQueueRef.current = likeQueueRef.current.filter(id => id !== postId);

    const wasRegular = Boolean(
      postDataRef.current?.posts?.some(item => item.id === postId),
    );

    setPostData(current => {
      if (!current) return current;
      const without = list =>
        Array.isArray(list) ? list.filter(item => item.id !== postId) : list;
      return {
        ...current,
        posts: without(current.posts),
        pinned_posts: without(current.pinned_posts),
      };
    });
    if (wasRegular) setTotalCount(count => Math.max(0, count - 1));
  }, []);

  useEffect(() => {
    if (!createPostRes || createPostRes === handledCreateRes.current) return;
    if (createPostRes.status !== CONST.RESPONSES.SUCCESS) return;
    handledCreateRes.current = createPostRes;

    const body = createPostRes.response;
    const created = body?.data ?? body;

    if (created?.id == null) {
      dispatch(getPostRequest());
      return;
    }

    const alreadyThere = postDataRef.current?.posts?.some(
      item => String(item?.id) === String(created.id),
    );
    if (alreadyThere) return;

    const profile = getProfileRes?.response?.data ?? getProfileRes?.response;
    const newPost = {
      is_liked: 0,
      total_likes: 0,
      total_comments: 0,
      is_pinned: 0,
      is_active: 1,
      ...created,
      created_at: created.created_at ?? new Date().toISOString(),
      user_details: created.user_details ?? {
        id: profile?.id,
        full_name: profile?.full_name,
        profile_image: profile?.profile_image,
      },
    };

    setPostData(prev => {
      const base = prev ?? { pinned_posts: [], posts: [] };
      return {
        ...base,
        posts: [newPost, ...(Array.isArray(base.posts) ? base.posts : [])],
      };
    });
    setTotalCount(count => count + 1);
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [createPostRes, dispatch, getProfileRes]);

  // Delete Post

  useEffect(() => {
    if (!isFocused || !deletePostRes) return;

    const { status } = deletePostRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      const deletedId = deletingPostIdRef.current;
      deletingPostIdRef.current = null;
      if (deletedId != null) removePostLocally(deletedId);
      ToastMessage.success(t(i18nKeys.TOAST.POST_DELETED), 3000);
      dispatch(clearDeletePostRes());
    } else if (status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.POST_DELETE), 3000);
      dispatch(clearDeletePostRes());
    }
  }, [deletePostRes, dispatch, isFocused, removePostLocally]);

  // Report Post

  useEffect(() => {
    if (!reportPostRes || reportPostRes?.status === CONST.RESPONSES.NULL)
      return;

    const { status, response } = reportPostRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      setIsReporting(false);
      setReportTargetPost(null);
      dispatch(clearReportRes());
      setTimeout(
        () => ToastMessage.success(t(i18nKeys.TOAST.POST_REPORTED), 3000),
        400,
      );
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsReporting(false);
      dispatch(clearReportRes());
      setTimeout(
        () => ToastMessage.error(t(i18nKeys.TOAST.POST_REPORT_FAILED), 3000),
        400,
      );
    }
  }, [dispatch, reportPostRes]);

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

  const handleLikePress = useCallback(
    post => {
      if (!post?.id) return;
      const postId = post.id;

      let entry = likeSyncRef.current[postId];
      if (!entry) {
        const current = isLikedFlag(post.is_liked);
        entry = { serverLiked: current, desiredLiked: current, timer: null };
        likeSyncRef.current[postId] = entry;
      }

      entry.desiredLiked = !entry.desiredLiked;
      setPostLiked(postId, entry.desiredLiked);

      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = setTimeout(() => flushLike(postId), LIKE_SYNC_DEBOUNCE_MS);
    },
    [flushLike, setPostLiked],
  );

  const handleMediaPress = useCallback((post, mediaItem) => {
    const medias = Array.isArray(post?.post_medias)
      ? post.post_medias
      : Array.isArray(post?.medias)
      ? post.medias
      : [];
    if (medias.length === 0) return;

    const foundIndex = mediaItem
      ? medias.findIndex(
          m =>
            (m?.id != null && m.id === mediaItem.id) ||
            (m?.media != null && m.media === mediaItem.media),
        )
      : 0;

    setMediaPreview({
      visible: true,
      items: medias,
      initialIndex: foundIndex >= 0 ? foundIndex : 0,
    });
  }, []);

  const handleCloseMediaPreview = useCallback(() => {
    setMediaPreview(prev => ({ ...prev, visible: false }));
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setIsNetworkError(false);
    setCurrentPage(1);
    dispatch(getPostRequest({ page: '1' }));
  }, [dispatch]);

  const refreshControl = useMemo(
    () => (
      <RefreshControl
        refreshing={refreshing}
        onRefresh={handleRefresh}
        tintColor={COLORS.PRIMARY}
        colors={[COLORS.PRIMARY]}
      />
    ),
    [refreshing, handleRefresh],
  );

  const handleMorePress = useCallback(post => {
    setSelectedMorePost(post);
  }, []);

  const handleCloseMoreModal = useCallback(() => {
    setSelectedMorePost(null);
  }, []);

  const handleChatFromMore = useCallback(post => {}, []);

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
    deletingPostIdRef.current = id;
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

  const handleCommentPress = useCallback(post => {
    navigate(CONST.SCREENS.DASHBOARD.COMMENTS, {
      id: post?.id,
    });
  }, []);

  const handleSearchPress = useCallback(() => {
    navigate(CONST.SCREENS.DASHBOARD.SEARCH);
  }, []);

  const handleNotificationPress = useCallback(() => {
    navigate(CONST.SCREENS.PROFILE.NOTIFICATIONS);
  }, []);

  const handleSharePress = useCallback(post => {
    // TODO: share
  }, []);

  /* ----------------------------------------------------------------
RENDER ITEMS
------------------------------------------------------------------- */

  const renderPost = useCallback(
    ({ item }) => (
      <PostCard
        item={item}
        mediaBaseUrl={mediaBaseUrl}
        config={masterData?.config}
        onHelpfulPress={handleLikePress}
        onCommentPress={handleCommentPress}
        onSharePress={handleSharePress}
        onMorePress={handleMorePress}
        onMediaPress={handleMediaPress}
      />
    ),
    [
      mediaBaseUrl,
      masterData?.config,
      handleLikePress,
      handleCommentPress,
      handleSharePress,
      handleMorePress,
      handleMediaPress,
    ],
  );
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
            hitSlop={styles.hitSlop}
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
            hitSlop={styles.hitSlop}
            style={styles.iconButton}
          >
            <Image
              source={
                hasUnreadNotifications
                  ? ICONS.NOTIFY
                  : ICONS.NOTIFICATION_WO_DOT
              }
              resizeMode="contain"
              style={
                hasUnreadNotifications
                  ? styles.headerIcon
                  : styles.notificationIcon
              }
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
          ref={listRef}
          data={feedItems}
          keyExtractor={keyExtractor}
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          updateCellsBatchingPeriod={50}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          showsVerticalScrollIndicator={false}
          contentContainerStyle={styles.listContent}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          refreshControl={refreshControl}
          renderItem={renderPost}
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

      <MediaPreviewModal
        visible={mediaPreview.visible}
        items={mediaPreview.items}
        initialIndex={mediaPreview.initialIndex}
        mediaBaseUrl={mediaBaseUrl}
        config={masterData?.config}
        onClose={handleCloseMediaPreview}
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
  notificationIcon: {
    width: METRICS.s(21),
    height: METRICS.s(21),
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
  footerLoader: {
    paddingVertical: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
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
  hitSlop: {
    top: 8,
    bottom: 8,
    left: 8,
    right: 8,
  },
});
