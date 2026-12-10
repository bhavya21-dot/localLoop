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
  RefreshControl,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
  Platform,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { useFocusEffect, useIsFocused } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { t } from 'i18next';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { TitleHeader } from '../../../Components/Common';
import { PostCard } from '../../../Components/RenderItems';
import {
  DestructiveModal,
  MediaPreviewModal,
  MoreModal,
  ReportPostModal,
} from '../../../Components/Modals';
import { i18nKeys } from '../../../i18n/locales/keys';
import { isAxiosNetworkError, navigate, ToastMessage } from '../../../Helpers';
import {
  getDealsReq,
  getDealCommentsReq,
  likeBusinessDealReq,
  deleteDealReq,
  clearDeleteDealRes,
  reportDealReq,
  clearReportDealRes,
} from '../../../Redux/Slices/BusinessSlice';

const isLikedFlag = value => value === true || Number(value) === 1;

const getDealId = deal => deal?.id ?? deal?.business_deal_id ?? deal?.local_id;
const keyExtractor = (item, index) => String(getDealId(item) ?? index);

const DealRow = React.memo(function DealRow({
  item,
  likeState,
  mediaBaseUrl,
  config,
  onLike,
  onComment,
  onShare,
  onMore,
  onOpen,
  onMedia,
}) {
  const cardItem = useMemo(
    () => ({
      ...item,
      is_liked: isLikedFlag(likeState?.is_liked ?? item?.is_liked),
      ...(likeState ? { total_likes: likeState.total_likes } : {}),
    }),
    [item, likeState],
  );
  return (
    <PostCard
      item={cardItem}
      mediaBaseUrl={mediaBaseUrl}
      config={config}
      onHelpfulPress={onLike}
      onCommentPress={onComment}
      onSharePress={onShare}
      onMorePress={onMore}
      onPress={onOpen}
      onMediaPress={onMedia}
    />
  );
});

const Deals = () => {
  const dispatch = useDispatch();
  const isFocused = useIsFocused();

  const masterData = useSelector(s => s.auth.masterDetails?.response);
  const currentUserId = useSelector(s => {
    const p = s.profile.getProfileRes;
    return (p?.response?.data ?? p?.response)?.id;
  });
  const getDealsRes = useSelector(s => s.business.getDealsRes);
  const likeBusinessDealRes = useSelector(s => s.business.likeBusinessDealRes);
  const deleteDealRes = useSelector(s => s.business.deleteDealRes);
  const reportDealRes = useSelector(s => s.business.reportDealRes);

  const reportOptions = useMemo(() => {
    const rawOptions =
      masterData?.report_options ??
      masterData?.reportOptions ??
      masterData?.data?.report_options;
    if (Array.isArray(rawOptions) && rawOptions.length > 0) {
      return rawOptions.map((option, index) => ({
        id: option?.id ?? option?.report_option_id ?? index + 1,
        label: option?.title ?? option?.name ?? option?.label ?? String(option),
      }));
    }
    return [];
  }, [masterData]);

  const [deals, setDeals] = useState([]);
  const [dealLikeState, setDealLikeState] = useState({});
  const dealLikeStateRef = useRef({});
  dealLikeStateRef.current = dealLikeState;
  const [refreshing, setRefreshing] = useState(false);
  const [isInitialLoading, setIsInitialLoading] = useState(true);
  const [isNetworkError, setIsNetworkError] = useState(false);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [hasMorePages, setHasMorePages] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const [selectedMoreDeal, setSelectedMoreDeal] = useState(null);
  const [deleteTargetDeal, setDeleteTargetDeal] = useState(null);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const [mediaPreview, setMediaPreview] = useState({
    visible: false,
    items: [],
    initialIndex: 0,
  });
  const [reportTargetDeal, setReportTargetDeal] = useState(null);
  const [isReporting, setIsReporting] = useState(false);
  const dealsRef = useRef(deals);
  const activeDealsRequestRef = useRef(null);
  const dealsRequestCounterRef = useRef(0);
  const pendingDeleteDealRef = useRef(null);
  const dealLikeSyncRef = useRef({});
  const dealLikeQueueRef = useRef([]);
  const inflightDealLikeRef = useRef(null);
  const handledLikeDealResRef = useRef(likeBusinessDealRes);

  const requestDeals = useCallback(
    page => {
      const requestId = `${Date.now()}-${++dealsRequestCounterRef.current}`;
      activeDealsRequestRef.current = { page, requestId };
      dispatch(getDealsReq({ page, requestId }));
    },
    [dispatch],
  );

  const lastFetchedAtRef = useRef(0);
  const DEALS_STALE_MS = 60 * 1000;

  useFocusEffect(
    useCallback(() => {
      const hasData = dealsRef.current.length > 0;
      setRefreshing(false);
      setIsLoadingMore(false);
      if (hasData && Date.now() - lastFetchedAtRef.current < DEALS_STALE_MS)
        return;
      setIsInitialLoading(!hasData);
      requestDeals(1);
    }, [requestDeals]),
  );

  useEffect(() => {
    if (!getDealsRes || getDealsRes.status === CONST.RESPONSES.NULL) return;

    const { status, response: result } = getDealsRes;
    const activeRequest = activeDealsRequestRef.current;
    if (!activeRequest || result?.requestId !== activeRequest.requestId) {
      return;
    }
    activeDealsRequestRef.current = null;

    if (status === CONST.RESPONSES.SUCCESS) {
      lastFetchedAtRef.current = Date.now();
      const payload = result?.data?.data ?? result?.data;
      const list = Array.isArray(payload)
        ? payload
        : payload?.list ??
          payload?.deals ??
          result?.data?.list ??
          result?.data?.deals;
      const incomingDeals = Array.isArray(list)
        ? list.map(deal => ({
            ...deal,
            is_local_deal: deal?.is_local_deal ?? 1,
          }))
        : [];
      const responsePage =
        Number(payload?.current_page ?? payload?.page ?? result?.page) ||
        activeRequest.page;
      let nextDeals = incomingDeals;
      if (responsePage > 1) {
        const existingIds = new Set(
          dealsRef.current
            .map(deal => deal?.id ?? deal?.business_deal_id ?? deal?.local_id)
            .filter(id => id != null)
            .map(String),
        );
        const uniqueIncomingDeals = incomingDeals.filter(deal => {
          const dealId = deal?.id ?? deal?.business_deal_id ?? deal?.local_id;
          if (dealId == null) return true;
          const id = String(dealId);
          if (existingIds.has(id)) return false;
          existingIds.add(id);
          return true;
        });
        nextDeals = [...dealsRef.current, ...uniqueIncomingDeals];
      }
      const responseTotal = Number(
        payload?.total_count ??
          payload?.total ??
          payload?.total_deals ??
          result?.data?.total_count ??
          result?.data?.total ??
          result?.data?.total_posts ??
          0,
      );
      dealsRef.current = nextDeals;
      setDeals(nextDeals);
      setCurrentPage(responsePage);
      setTotalCount(responseTotal);
      setHasMorePages(
        incomingDeals.length > 0 &&
          (responseTotal <= 0 || nextDeals.length < responseTotal),
      );
      setIsNetworkError(false);
      setIsInitialLoading(false);
      setRefreshing(false);
      setIsLoadingMore(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      const response = result?.data;
      const networkError = isAxiosNetworkError(response);
      setIsNetworkError(networkError);
      setIsInitialLoading(false);
      setRefreshing(false);
      setIsLoadingMore(false);
      if (Number(response?.status) !== 401 && !networkError) {
        ToastMessage.error(
          response?.message || t(i18nKeys.TEXTS.FAILED_DEALS),
          3000,
        );
      }
    }
  }, [getDealsRes]);

  useEffect(() => {
    if (
      !isFocused ||
      !deleteDealRes ||
      deleteDealRes.status === CONST.RESPONSES.NULL
    ) {
      return;
    }

    const pendingDelete = pendingDeleteDealRef.current;
    if (
      !pendingDelete ||
      String(deleteDealRes.response?.business_deal_id) !== pendingDelete.id
    ) {
      return;
    }

    if (deleteDealRes.status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(t(i18nKeys.TOAST.DEAL_DELETED), 3000);
    } else if (deleteDealRes.status === CONST.RESPONSES.FAILED) {
      const restoredDeals = [...dealsRef.current];
      if (
        !restoredDeals.some(deal => {
          const id = deal?.id ?? deal?.business_deal_id ?? deal?.local_id;
          return String(id) === pendingDelete.id;
        })
      ) {
        restoredDeals.splice(
          Math.min(pendingDelete.index, restoredDeals.length),
          0,
          pendingDelete.deal,
        );
        dealsRef.current = restoredDeals;
        setDeals(restoredDeals);
      }
      if (pendingDelete.totalCount > 0) {
        setTotalCount(pendingDelete.totalCount);
      }
      ToastMessage.error(
        deleteDealRes.response?.message || t(i18nKeys.ERROR.DEAL_DELETE),
        3000,
      );
    }

    pendingDeleteDealRef.current = null;
    dispatch(clearDeleteDealRes());
  }, [deleteDealRes, dispatch, isFocused]);

  const setDealLikeDisplay = useCallback((dealId, entry) => {
    const optimisticDelta =
      entry.desiredLiked === entry.serverLiked
        ? 0
        : entry.desiredLiked
        ? 1
        : -1;
    setDealLikeState(current => ({
      ...current,
      [dealId]: {
        is_liked: entry.desiredLiked,
        total_likes: Math.max(0, entry.serverCount + optimisticDelta),
      },
    }));
  }, []);

  const pumpDealLikeQueue = useCallback(() => {
    if (inflightDealLikeRef.current) return;

    while (dealLikeQueueRef.current.length > 0) {
      const dealId = dealLikeQueueRef.current.shift();
      const entry = dealLikeSyncRef.current[dealId];
      if (!entry) continue;

      if (entry.desiredLiked === entry.serverLiked) {
        if (!entry.timer) delete dealLikeSyncRef.current[dealId];
        continue;
      }

      const requestId = `${Date.now()}-${Math.random().toString(36).slice(2)}`;
      inflightDealLikeRef.current = {
        dealId,
        sentLiked: entry.desiredLiked,
        requestId,
      };
      dispatch(
        likeBusinessDealReq({
          business_deal_id: entry.apiDealId,
          is_liked: entry.desiredLiked,
          request_id: requestId,
        }),
      );
      return;
    }
  }, [dispatch]);

  const flushDealLike = useCallback(
    dealId => {
      const entry = dealLikeSyncRef.current[dealId];
      if (!entry) return;
      entry.timer = null;

      if (inflightDealLikeRef.current?.dealId === dealId) return;
      if (!dealLikeQueueRef.current.includes(dealId)) {
        dealLikeQueueRef.current.push(dealId);
      }
      pumpDealLikeQueue();
    },
    [pumpDealLikeQueue],
  );

  const handleLikePress = useCallback(
    deal => {
      const apiDealId = deal?.id ?? deal?.business_deal_id;
      if (apiDealId == null || deal?.is_pending) return;

      const dealId = String(apiDealId);
      let entry = dealLikeSyncRef.current[dealId];
      if (!entry) {
        const displayedState = dealLikeStateRef.current[dealId];
        const serverLiked = isLikedFlag(
          displayedState?.is_liked ?? deal?.is_liked,
        );
        entry = {
          apiDealId,
          serverLiked,
          desiredLiked: serverLiked,
          serverCount:
            Number(displayedState?.total_likes ?? deal?.total_likes) || 0,
          timer: null,
        };
        dealLikeSyncRef.current[dealId] = entry;
      }

      entry.desiredLiked = !entry.desiredLiked;
      setDealLikeDisplay(dealId, entry);
      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = setTimeout(() => flushDealLike(dealId), 100);
    },
    [flushDealLike, setDealLikeDisplay],
  );

  useEffect(() => {
    if (
      !isFocused ||
      !likeBusinessDealRes ||
      likeBusinessDealRes === handledLikeDealResRef.current
    ) {
      return;
    }
    handledLikeDealResRef.current = likeBusinessDealRes;

    const { status, response } = likeBusinessDealRes;
    if (
      status !== CONST.RESPONSES.SUCCESS &&
      status !== CONST.RESPONSES.FAILED
    ) {
      return;
    }

    const active = inflightDealLikeRef.current;
    if (
      !active ||
      String(response?.business_deal_id) !== active.dealId ||
      response?.request_id !== active.requestId
    ) {
      return;
    }
    inflightDealLikeRef.current = null;

    const entry = dealLikeSyncRef.current[active.dealId];
    if (status === CONST.RESPONSES.SUCCESS) {
      if (entry) {
        if (active.sentLiked !== entry.serverLiked) {
          entry.serverCount = Math.max(
            0,
            entry.serverCount + (active.sentLiked ? 1 : -1),
          );
        }
        entry.serverLiked = active.sentLiked;
        setDealLikeDisplay(active.dealId, entry);
        if (
          entry.desiredLiked !== entry.serverLiked &&
          !entry.timer &&
          !dealLikeQueueRef.current.includes(active.dealId)
        ) {
          dealLikeQueueRef.current.push(active.dealId);
        }
      }
    } else if (entry) {
      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = null;
      entry.desiredLiked = entry.serverLiked;
      setDealLikeDisplay(active.dealId, entry);
      ToastMessage.error(
        response?.message || t(i18nKeys.ERROR.LIKE_FAILED),
        2500,
      );
    }

    if (entry && entry.desiredLiked === entry.serverLiked && !entry.timer) {
      delete dealLikeSyncRef.current[active.dealId];
    }
    pumpDealLikeQueue();
  }, [isFocused, likeBusinessDealRes, pumpDealLikeQueue, setDealLikeDisplay]);

  useEffect(
    () => () => {
      Object.values(dealLikeSyncRef.current).forEach(entry => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
    },
    [],
  );

  useEffect(() => {
    if (!reportDealRes || reportDealRes.status === CONST.RESPONSES.NULL) return;

    setIsReporting(false);
    if (reportDealRes.status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(
        reportDealRes.response?.message || t(i18nKeys.TOAST.POST_REPORTED),
        2500,
      );
      setReportTargetDeal(null);
    } else {
      ToastMessage.error(
        reportDealRes.response?.message || t(i18nKeys.TOAST.POST_REPORT_FAILED),
        2500,
      );
    }
    dispatch(clearReportDealRes());
  }, [dispatch, reportDealRes]);

  const handleOpenDeal = useCallback(
    deal => {
      const dealId = deal?.id ?? deal?.business_deal_id;
      if (dealId == null) return;

      dispatch(getDealCommentsReq({ business_deal_id: dealId, page: 1 }));
      navigate(CONST.SCREENS.BUSINESS.DEAL_DETAILS, {
        dealId,
        deal,
      });
    },
    [dispatch],
  );

  const isDealOwner = useCallback(
    deal => {
      const dealOwnerId =
        deal?.user_id ?? deal?.user_details?.id ?? deal?.user_details?.user_id;
      return (
        currentUserId != null &&
        dealOwnerId != null &&
        String(currentUserId) === String(dealOwnerId)
      );
    },
    [currentUserId],
  );

  const handleMorePress = useCallback(deal => {
    setSelectedMoreDeal(deal);
  }, []);

  const handleReportFromMore = useCallback(deal => {
    setSelectedMoreDeal(null);
    setReportTargetDeal(deal);
  }, []);

  const handleCloseReportModal = useCallback(() => {
    if (!isReporting) setReportTargetDeal(null);
  }, [isReporting]);

  const handleSubmitReport = useCallback(
    payload => {
      setIsReporting(true);
      dispatch(reportDealReq(payload));
    },
    [dispatch],
  );

  const handleDeleteFromMore = useCallback(deal => {
    setDeleteTargetDeal(deal);
    setDeleteModalVisible(true);
    setSelectedMoreDeal(null);
  }, []);

  const handleDeleteDeal = useCallback(() => {
    const deal = deleteTargetDeal;
    const dealId = deal?.id ?? deal?.business_deal_id;
    if (dealId == null) {
      ToastMessage.error(t(i18nKeys.ERROR.DEAL_DELETE), 3000);
      setDeleteModalVisible(false);
      setDeleteTargetDeal(null);
      return;
    }

    const id = String(dealId);
    const dealIndex = dealsRef.current.findIndex(
      item =>
        String(item?.id ?? item?.business_deal_id ?? item?.local_id) === id,
    );
    if (dealIndex < 0 || pendingDeleteDealRef.current) return;

    pendingDeleteDealRef.current = {
      id,
      deal: dealsRef.current[dealIndex],
      index: dealIndex,
      totalCount,
    };
    const remainingDeals = dealsRef.current.filter(
      item =>
        String(item?.id ?? item?.business_deal_id ?? item?.local_id) !== id,
    );
    dealsRef.current = remainingDeals;
    setDeals(remainingDeals);
    if (totalCount > 0) setTotalCount(count => Math.max(0, count - 1));
    setDeleteModalVisible(false);
    setDeleteTargetDeal(null);
    dispatch(deleteDealReq({ business_deal_id: dealId, deal }));
  }, [deleteTargetDeal, dispatch, totalCount]);

  const handleSharePress = useCallback(() => {
    ToastMessage.info(t(i18nKeys.LABELS.SHARE), 1500);
  }, []);

  const handleMediaPress = useCallback((deal, mediaItem) => {
    const medias = Array.isArray(deal?.post_medias)
      ? deal.post_medias
      : Array.isArray(deal?.medias)
      ? deal.medias
      : [];
    if (medias.length === 0) return;

    const foundIndex = mediaItem
      ? medias.findIndex(
          media =>
            (media?.id != null && media.id === mediaItem.id) ||
            (media?.media != null && media.media === mediaItem.media),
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
    setIsLoadingMore(false);
    requestDeals(1);
  }, [requestDeals]);

  const handleLoadMore = useCallback(() => {
    if (
      isInitialLoading ||
      refreshing ||
      isLoadingMore ||
      activeDealsRequestRef.current ||
      !hasMorePages ||
      deals.length === 0 ||
      (totalCount > 0 && deals.length >= totalCount)
    ) {
      return;
    }

    setIsLoadingMore(true);
    requestDeals(currentPage + 1);
  }, [
    currentPage,
    deals.length,
    hasMorePages,
    isInitialLoading,
    isLoadingMore,
    refreshing,
    requestDeals,
    totalCount,
  ]);

  const renderDeal = useCallback(
    ({ item }) => (
      <DealRow
        item={item}
        likeState={dealLikeState[String(getDealId(item))]}
        mediaBaseUrl={masterData?.mediaBaseUrl}
        config={masterData?.config}
        onLike={handleLikePress}
        onComment={handleOpenDeal}
        onShare={handleSharePress}
        onMore={handleMorePress}
        onOpen={handleOpenDeal}
        onMedia={handleMediaPress}
      />
    ),
    [
      dealLikeState,
      handleLikePress,
      handleOpenDeal,
      handleMorePress,
      handleSharePress,
      handleMediaPress,
      masterData?.config,
      masterData?.mediaBaseUrl,
    ],
  );

  return (
    <SafeAreaView style={styles.safeArea}>
      <View style={styles.titleRow}>
        <TitleHeader title={t(i18nKeys.TABS.DEALS)} />
      </View>
      {isInitialLoading && deals.length === 0 ? (
        <View style={styles.centeredState}>
          <ActivityIndicator size="large" color={COLORS.PRIMARY} />
        </View>
      ) : (
        <FlatList
          data={deals}
          renderItem={renderDeal}
          keyExtractor={keyExtractor}
          initialNumToRender={4}
          maxToRenderPerBatch={4}
          updateCellsBatchingPeriod={50}
          windowSize={7}
          removeClippedSubviews={Platform.OS === 'android'}
          contentContainerStyle={styles.listContent}
          showsVerticalScrollIndicator={false}
          onEndReached={handleLoadMore}
          onEndReachedThreshold={0.4}
          ListFooterComponent={
            isLoadingMore ? (
              <ActivityIndicator
                color={COLORS.PRIMARY}
                style={styles.listFooter}
              />
            ) : null
          }
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={handleRefresh}
              tintColor={COLORS.PRIMARY}
              colors={[COLORS.PRIMARY]}
            />
          }
          ListEmptyComponent={
            !refreshing ? (
              isNetworkError ? (
                <View style={styles.centeredState}>
                  <Image
                    source={IMAGES.NETWORK_ERROR}
                    resizeMode="contain"
                    style={styles.networkErrorImage}
                  />
                  <Text style={styles.emptyTitle}>
                    {t(i18nKeys.TEXTS.NO_CONNECTION)}
                  </Text>
                  <Text style={styles.emptyDescription}>
                    {t(i18nKeys.TEXTS.SERVER_UNREACH)}
                  </Text>
                  <TouchableOpacity
                    style={styles.retryButton}
                    activeOpacity={0.8}
                    onPress={handleRefresh}
                  >
                    <Text style={styles.retryButtonText}>
                      {t(i18nKeys.BUTTONS.TRY_AGAIN)}
                    </Text>
                  </TouchableOpacity>
                </View>
              ) : (
                <View style={styles.centeredState}>
                  <Text style={styles.emptyTitle}>
                    {t(i18nKeys.TEXTS.EMPTY_DEALS)}
                  </Text>
                </View>
              )
            ) : null
          }
        />
      )}
      <MoreModal
        visible={Boolean(selectedMoreDeal)}
        post={selectedMoreDeal}
        isUser={isDealOwner(selectedMoreDeal)}
        onClose={() => setSelectedMoreDeal(null)}
        onReportPress={handleReportFromMore}
        onDeletePress={handleDeleteFromMore}
      />
      <ReportPostModal
        visible={Boolean(reportTargetDeal)}
        deal={reportTargetDeal}
        options={reportOptions}
        isSubmitting={isReporting}
        onClose={handleCloseReportModal}
        onSubmit={handleSubmitReport}
      />
      <DestructiveModal
        visible={deleteModalVisible}
        icon={ICONS.DELETE_POST_MODAL}
        title={t(i18nKeys.TEXTS.DELETE_DEAL_CONFIRM)}
        onCancel={() => {
          setDeleteModalVisible(false);
          setDeleteTargetDeal(null);
        }}
        onAction={handleDeleteDeal}
        actionText={t(i18nKeys.BUTTONS.DELETE)}
      />
      <MediaPreviewModal
        visible={mediaPreview.visible}
        items={mediaPreview.items}
        initialIndex={mediaPreview.initialIndex}
        mediaBaseUrl={masterData?.mediaBaseUrl}
        config={masterData?.config}
        onClose={handleCloseMediaPreview}
      />
    </SafeAreaView>
  );
};

export default Deals;

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  titleRow: {
    paddingHorizontal: METRICS.ms(24),
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(20),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.s(120),
  },
  listFooter: {
    paddingVertical: METRICS.ms(16),
  },
  centeredState: {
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
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    textAlign: 'center',
  },
  emptyDescription: {
    color: COLORS.TEXT_SECONDARY,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    textAlign: 'center',
    marginTop: METRICS.ms(6),
  },
  retryButton: {
    marginTop: METRICS.ms(14),
    backgroundColor: COLORS.PRIMARY,
    paddingHorizontal: METRICS.ms(20),
    paddingVertical: METRICS.ms(10),
    borderRadius: 999,
  },
  retryButtonText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
