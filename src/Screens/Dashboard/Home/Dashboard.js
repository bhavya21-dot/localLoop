import {
  FlatList,
  Image,
  Modal,
  Pressable,
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, { useCallback, useEffect, useMemo, useState } from 'react';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { getProfileRequest } from '../../../Redux/Slices/ProfileSlice';
import {
  clearPostsRes,
  getPostRequest,
  likePostRequest,
} from '../../../Redux/Slices/HomeSlice';
import { CONST, ICONS } from '../../../Config';
import { navigate, ToastMessage } from '../../../Helpers';
import { PostCard } from '../../../Components/RenderItems';
import { MoreModal } from '../../../Components/Modals';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../../i18n/locales/keys';

const Dashboard = () => {
  const { t } = useTranslation();
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;

  const { getProfileRes } = useSelector(state => state.profile);
  const { posts, likeRes } = useSelector(state => state.home);

  const [postData, setPostData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);
  const [selectedMorePost, setSelectedMorePost] = useState(null);

  useEffect(() => {
    dispatch(getProfileRequest());
    dispatch(getPostRequest());
  }, [dispatch]);

  useEffect(() => {
    if (!posts) return;

    const { status, response } = posts;

    if (status === CONST.RESPONSES.SUCCESS) {
      const payload = response?.data ?? response;
      setPostData(payload);
      setRefreshing(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      setRefreshing(false);
      dispatch(clearPostsRes());
      ToastMessage.error(t(i18nKeys.ERROR.POST_FAILED), 3000);
    }
  }, [posts, dispatch, t]);

  useEffect(() => {
    if (!likeRes) return;

    const { status } = likeRes;

    if (status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
    }
  }, [likeRes, t]);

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

  const handleCommentPress = post => {
    navigate(CONST.SCREENS.DASHBOARD.COMMENTS, {
      id: post?.id,
    });
  };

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
    //console.log('Report post:', post?.id);
  }, []);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    dispatch(getPostRequest());
  }, [dispatch]);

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
          <Text style={styles.districtCodeText}>{districtCode}</Text>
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

      <FlatList
        data={feedItems}
        keyExtractor={(item, index) => String(item?.id ?? index)}
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.listContent}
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
          !refreshing ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                {t(i18nKeys.TEXTS.NO_POSTS, { districtCode })}
              </Text>
              <Text style={styles.emptySubtitle}>
                {t(i18nKeys.TEXTS.ADD_POST)}
              </Text>
            </View>
          ) : null
        }
      />

      <MoreModal
        visible={Boolean(selectedMorePost)}
        post={selectedMorePost}
        onClose={handleCloseMoreModal}
        onChatPress={handleChatFromMore}
        onReportPress={handleReportFromMore}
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
  brandWordmark: {
    fontSize: Typography.fontSizes.fs20,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
    letterSpacing: -0.4,
  },
  brandAccent: {
    color: COLORS.PRIMARY,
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
  fallbackIconText: {
    fontSize: METRICS.ms(18),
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
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(6),
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
  },
  modalOverlay: {
    flex: 1,
    justifyContent: 'flex-end',
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  sheetContainer: {
    backgroundColor: COLORS.WHITE,
    borderTopLeftRadius: METRICS.ms(22),
    borderTopRightRadius: METRICS.ms(22),
    paddingTop: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(20),
  },
  closeRow: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    marginBottom: METRICS.ms(4),
  },
  closeCircle: {
    width: METRICS.s(26),
    height: METRICS.s(26),
    borderRadius: 999,
    backgroundColor: COLORS.BORDER,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeIcon: {
    width: METRICS.s(11),
    height: METRICS.s(11),
    tintColor: COLORS.TEXT_DARK,
  },
  closeFallbackText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Bold,
    color: COLORS.TEXT_DARK,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingVertical: METRICS.ms(15),
  },
  optionLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(14),
  },
  optionIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
    tintColor: COLORS.PRIMARY,
  },
  optionLabel: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
  },
  chevronText: {
    fontSize: METRICS.ms(20),
    color: COLORS.TEXT_SECONDARY,
    lineHeight: METRICS.ms(22),
  },
  optionDivider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
  },
});
