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
import { navigate, ToastMessage } from '../../../Helpers';
import { PostCard } from '../../../Components/RenderItems';
import {
  DestructiveModal,
  MediaPreviewModal,
  MoreModal,
  ReportPostModal,
} from '../../../Components/Modals';
import { t } from 'i18next';
import { useGetPostsQuery, postApi } from '../../../Redux/APIs/postAPI';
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

const keyExtractor = (item, index) => String(item?.id ?? index);

const Dashboard = () => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();
  const insets = useSafeAreaInsets();

  const userToken = useSelector(state => state.auth?.userToken);
  const [page, setPage] = useState(1);

  const {
    data: postData,
    isLoading: isInitialLoading,
    isFetching,
    isError,
    error,
    refetch,
  } = useGetPostsQuery({ page: String(page) }, { skip: !userToken });

  const isNetworkError = isError && error?.status === 'FETCH_ERROR';
  const isLoadingMore = isFetching && page > 1;
  const refreshing = isFetching && page === 1 && !isInitialLoading;

  const regularPostsCount = postData?.posts?.length ?? 0;
  const totalCount = postData?.total_count ?? 0;

  const handleLoadMore = useCallback(() => {
    if (
      isInitialLoading ||
      isFetching ||
      regularPostsCount === 0 ||
      (totalCount > 0 && regularPostsCount >= totalCount)
    ) {
      return;
    }
    setPage(prev => prev + 1);
  }, [isInitialLoading, isFetching, regularPostsCount, totalCount]);

  const masterDetails = useSelector(state => state.auth.masterDetails);
  const getProfileRes = useSelector(state => state.profile.getProfileRes);
  const createPostRes = useSelector(state => state.profile.createPostRes);
  const posts = useSelector(state => state.home.posts);
  const likeRes = useSelector(state => state.home.likeRes);
  const deletePostRes = useSelector(state => state.home.deletePostRes);
  const reportPostRes = useSelector(state => state.home.reportPostRes);

  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;

  const currentUserId = getProfileRes?.response?.id;

  //console.log('Posts Data: ', postData);
  const [selectedMorePost, setSelectedMorePost] = useState(null);
  const [reportTargetPost, setReportTargetPost] = useState(null);
  const [isReporting, setIsReporting] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [deleteTargetPost, setDeleteTargetPost] = useState(null);
  const [mediaPreview, setMediaPreview] = useState({
    visible: false,
    items: [],
    initialIndex: 0,
  });

  // Page Tracking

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

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getNotificationReq());
  }, [dispatch]);

  // Fetch Posts

  // useEffect(() => {
  //   if (!posts) return;

  //   const { status, response } = posts;

  //   if (status === CONST.RESPONSES.SUCCESS) {
  //     const payload = response?.data ?? response;
  //     const resPage = Number(payload?.current_page ?? 1);
  //     const pendingLikes = likeSyncRef.current;
  //     const incomingPosts = applyPendingLikes(
  //       normalizePosts(payload?.posts),
  //       pendingLikes,
  //     );
  //     const incomingPinned = applyPendingLikes(
  //       normalizePosts(payload?.pinned_posts, { is_pinned: 1 }),
  //       pendingLikes,
  //     );
  //     const resTotal = Number(payload?.total_count ?? payload?.total ?? 0);

  //     setCurrentPage(resPage);
  //   } else if (status === CONST.RESPONSES.FAILED) {
  //     const networkFailed = isAxiosNetworkError(posts);
  //     dispatch(clearPostsRes());
  //     if (!networkFailed) {
  //       ToastMessage.error(t(i18nKeys.ERROR.POST_FAILED), 3000);
  //     }
  //   }
  // }, [posts, dispatch]);

  useEffect(() => {
    if (isError && !isNetworkError) {
      ToastMessage.error(t(i18nKeys.ERROR.POST_FAILED), 3000);
    }
  }, [isError, isNetworkError]);

  // Like Post

  const setPostLiked = useCallback(
    (postId, liked) => {
      dispatch(
        postApi.util.updateQueryData('getPosts', { page: '1' }, draft => {
          const update = list => {
            if (!Array.isArray(list)) return;
            const idx = list.findIndex(item => item.id === postId);
            if (idx !== -1) list[idx] = setItemLiked(list[idx], liked);
          };
          update(draft?.posts);
          update(draft?.pinned_posts);
        }),
      );
    },
    [dispatch],
  );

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

  const removePostLocally = useCallback(
    postId => {
      const entry = likeSyncRef.current[postId];
      if (entry?.timer) clearTimeout(entry.timer);
      delete likeSyncRef.current[postId];
      likeQueueRef.current = likeQueueRef.current.filter(id => id !== postId);

      dispatch(
        postApi.util.updateQueryData('getPosts', { page: '1' }, draft => {
          const wasRegular = Boolean(
            draft?.posts?.some(item => item.id === postId),
          );
          if (Array.isArray(draft?.posts)) {
            draft.posts = draft.posts.filter(item => item.id !== postId);
          }
          if (Array.isArray(draft?.pinned_posts)) {
            draft.pinned_posts = draft.pinned_posts.filter(
              item => item.id !== postId,
            );
          }
          if (wasRegular && draft?.total_count > 0) {
            draft.total_count -= 1;
          }
        }),
      );
    },
    [dispatch],
  );

  useEffect(() => {
    if (!createPostRes || createPostRes === handledCreateRes.current) return;
    if (createPostRes.status !== CONST.RESPONSES.SUCCESS) return;
    handledCreateRes.current = createPostRes;

    const body = createPostRes.response;
    const created = body?.data ?? body;

    if (created?.id == null) {
      refetch();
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
    dispatch(
      postApi.util.updateQueryData('getPosts', { page: '1' }, draft => {
        if (!Array.isArray(draft?.posts)) return;
        draft.posts.unshift(newPost);
        draft.total_count = (draft.total_count ?? 0) + 1;
      }),
    );
    listRef.current?.scrollToOffset({ offset: 0, animated: true });
  }, [createPostRes, dispatch, getProfileRes]);

  // Delete Post

  useEffect(() => {
    if (!isFocused || !deletePostRes) return;

    const { status, response } = deletePostRes;
    //console.log('Response: ', response);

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
    //console.log('Report Response: ', response, status);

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
    if (page !== 1) {
      setPage(1);
    } else {
      refetch();
    }
  }, [page, refetch]);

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

  const handleChatFromMore = useCallback(post => {
    //console.log('Chat with user:', post?.user_details);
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
        //isLoading={}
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
