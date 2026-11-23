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
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { getProfileRequest } from '../../Redux/Slices/ProfileSlice';
import { getPostRequest } from '../../Redux/Slices/HomeSlice';
import { CONST, ICONS } from '../../Config';
import { ToastMessage } from '../../Helpers';
import { PostCard } from '../../Components/RenderItems';
import ScreenOverlay from '../../Components/Common/ScreenOverlay';

const Dashboard = ({ navigation }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;

  const { getProfileRes } = useSelector(state => state.profile);
  const { posts } = useSelector(state => state.home);

  const [postData, setPostData] = useState(null);
  const [refreshing, setRefreshing] = useState(false);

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
      ToastMessage.error('Unable to fetch posts. Please try again later.');
    }
  }, [posts]);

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

  console.log('Feed Items: ', feedItems);

  const districtCode = useMemo(() => {
    const profileDistricts =
      getProfileRes?.response?.data?.districts ||
      getProfileRes?.response?.districts ||
      [];
    if (Array.isArray(profileDistricts) && profileDistricts[0]?.district_code) {
      return profileDistricts[0].district_code;
    }

    const firstPostDistrict = feedItems[0]?.districts?.[0]?.district_code;
    return firstPostDistrict || 'M9';
  }, [getProfileRes, feedItems]);

  const handleSearchPress = () => {
    navigation?.navigate?.('Search');
  };

  const handleNotificationPress = () => {
    navigation?.navigate?.('Notifications');
  };

  const handleDistrictPress = () => {
    // Hook up district switcher modal/sheet if needed
  };

  return (
    <View
      style={[
        styles.container,
        { paddingTop: Math.max(insets.top, METRICS.ms(12)) },
      ]}
    >
      {/* Top Header */}
      <View style={styles.header}>
        <TouchableOpacity
          activeOpacity={0.75}
          onPress={handleDistrictPress}
          style={styles.districtBox}
        >
          <Text style={styles.districtLabel}>District</Text>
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
      {/* Feed List */}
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
            onHelpfulPress={post => console.log('Helpful:', post?.id)}
            onCommentPress={post => console.log('Comment:', post?.id)}
            onSharePress={post => console.log('Share:', post?.id)}
            onMorePress={post => console.log('More:', post?.id)}
          />
        )}
        ListEmptyComponent={
          !refreshing ? (
            <View style={styles.emptyState}>
              <Text style={styles.emptyTitle}>
                No posts in {districtCode} yet
              </Text>
              <Text style={styles.emptySubtitle}>
                Tap + below to share a question, tip, or item with neighbours.
              </Text>
            </View>
          ) : null
        }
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
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(16),
    paddingVertical: METRICS.ms(10),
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
    width: METRICS.s(22),
    height: METRICS.s(22),
  },
  fallbackIconText: {
    fontSize: METRICS.ms(18),
  },
  listContent: {
    paddingHorizontal: METRICS.ms(14),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.s(150),
  },
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.s(80),
    paddingHorizontal: METRICS.ms(24),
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
});
