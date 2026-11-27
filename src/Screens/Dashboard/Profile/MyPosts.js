import {
  ActivityIndicator,
  StyleSheet,
  Text,
  View,
  TouchableOpacity,
  Image,
  FlatList,
  RefreshControl,
} from 'react-native';
import React, { useCallback, useEffect, useState } from 'react';
import { SafeAreaView } from 'react-native-safe-area-context';
import { METRICS, COLORS, Typography } from '../../../Config/AppStyling';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { TitleHeader } from '../../../Components/Common';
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
  const districtCode =
    getProfileRes?.response?.data?.districts?.[0]?.district_code ??
    getProfileRes?.response?.districts?.[0]?.district_code ??
    postsData?.[0]?.districts?.[0]?.district_code ??
    '-';

  useFocusEffect(
    useCallback(() => {
      dispatch(clearDeletePostRes());
      dispatch(getUserPostReq());
    }, [dispatch]),
  );

  useEffect(() => {
    if (!userPostRes) return;

    const { status, response } = userPostRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      const list = response?.list ?? response?.data?.list;
      setPostsData(Array.isArray(list) ? list : []);
      setIsNetworkError(false);
      setIsInitialLoading(false);
      setRefreshing(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      const isUnauthorized = Number(response?.status) === 401;
      const networkFailed = isAxiosNetworkError(response);
      setIsNetworkError(networkFailed);
      setIsInitialLoading(false);
      setRefreshing(false);
      if (!isUnauthorized && !networkFailed) {
        ToastMessage.error(t(i18nKeys.ERROR.POST_FAILED), 3000);
      }
    }
  }, [userPostRes]);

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

  useEffect(() => {
    if (!isFocused || !likeRes) return;

    if (likeRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      dispatch(clearLikePostRes());
    }
  }, [dispatch, isFocused, likeRes]);

  useEffect(() => {
    if (!isFocused || !deletePostRes) return;

    if (deletePostRes.status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(t(i18nKeys.TOAST.POST_DELETED), 3000);
      dispatch(clearDeletePostRes());
      dispatch(getUserPostReq());
    } else if (deletePostRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.POST_DELETE), 3000);
      dispatch(clearDeletePostRes());
    }
  }, [deletePostRes, dispatch, isFocused]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setIsNetworkError(false);
    dispatch(getUserPostReq());
  }, [dispatch]);

  const handleCommentPress = useCallback(post => {
    navigate(CONST.SCREENS.DASHBOARD.COMMENTS, {
      id: post?.id,
    });
  }, []);

  const handleMorePress = useCallback(post => {
    setSelectedMorePost(post);
  }, []);

  const handleDeleteFromMore = useCallback(post => {
    setDeleteTargetPost(post);
    setDeleteModalVisible(true);
    setSelectedMorePost(null);
  }, []);

  const handleDeletePost = useCallback(id => {
    if (id == null) return;
    dispatch(deletePostReq({ post_id: id }));
    setDeleteModalVisible(false);
    setDeleteTargetPost(null);
  }, [dispatch]);

  const handleClose = useCallback(() => {
    setSelectedMorePost(null);
  }, []);

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.titleRow}>
        <TitleHeader title={t(i18nKeys.LABELS.MY_POSTS)} />
      </View>
      {isInitialLoading && postsData.length === 0 ? (
        <View style={styles.emptyState}>
          <ActivityIndicator size="large" color={COLORS.PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={postsData}
          style={styles.listContent}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
          keyExtractor={(item, index) => String(item.id ?? index)}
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
        onClose={handleClose}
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
  },
  listContent: {
    flex: 1,
  },
  listContainer: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(20),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.s(150),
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
