import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  Image,
  ImageBackground,
  ActivityIndicator,
  ScrollView,
  StatusBar,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Button } from '../../../Components/Common';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { goBack, navigate, ToastMessage } from '../../../Helpers';
import { useDispatch, useSelector } from 'react-redux';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { BusinessItem, PostCard } from '../../../Components/RenderItems';
import {
  clearDeleteDealRes,
  deleteDealReq,
  getBusinessDealsReq,
  getDealCommentsReq,
  likeBusinessDealReq,
} from '../../../Redux/Slices/BusinessSlice';
import {
  DestructiveModal,
  MediaPreviewModal,
  MoreModal,
} from '../../../Components/Modals';

const DEAL_LIKE_SYNC_DELAY_MS = 400;
const BOTTOM_GAP = METRICS.ms(8);
const isLikedFlag = value => value === true || Number(value) === 1;
const EMPTY_DEALS = [];

const BusinessDetails = ({ route }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { masterDetails } = useSelector(state => state.auth);
  const {
    getBusinessDealsRes,
    lastUpdatedBusiness,
    deleteDealRes,
    localBusinessDeals = EMPTY_DEALS,
    likeBusinessDealRes,
  } = useSelector(state => state.business);
  const [business, setBusiness] = useState(route?.params?.business);
  const businessId = business?.id ?? route?.params?.id;
  const masterData = masterDetails?.response;
  const deals = getBusinessDealsRes?.response?.list ?? EMPTY_DEALS;
  const localDeals = localBusinessDeals.filter(
    deal => String(deal?.business_page_id) === String(businessId),
  );
  const serverDealIds = new Set(
    deals.map(deal => String(deal?.id ?? deal?.business_deal_id)),
  );
  const combinedDeals = [
    ...localDeals.filter(
      deal => !serverDealIds.has(String(deal?.id ?? deal?.business_deal_id)),
    ),
    ...deals,
  ];
  const IMAGE_URL = masterData?.mediaBaseUrl?.baseUrl;
  const imageName = String(business?.business_image ?? '').trim();
  const imageFolder =
    masterData?.mediaBaseUrl?.business_logo || 'business-logo';
  const imagePath = imageName.replace(/^\/+/, '');
  const imageKey =
    imagePath.includes('/') || imagePath.startsWith(`${imageFolder}/`)
      ? imagePath
      : `${imageFolder}/${imagePath}`;
  const imageUri =
    imageName && imageName !== 'null'
      ? /^(https?:\/\/|file:\/\/|content:\/\/)/i.test(imageName)
        ? imageName
        : IMAGE_URL
        ? `${IMAGE_URL.replace(/\/+$/, '')}/${imageKey}`
        : null
      : null;

  const [selectedMoreDeal, setSelectedMoreDeal] = useState(null);
  const [deleteDeal, setDeleteDeal] = useState(null);
  const [deleteModal, setDeleteModal] = useState(false);
  const [mediaPreview, setMediaPreview] = useState({
    visible: false,
    items: [],
    initialIndex: 0,
  });
  const deleteDealRef = useRef(null);
  const [removedDealIds, setRemovedDealIds] = useState([]);
  const [dealLikeState, setDealLikeState] = useState({});
  const handledLikeBusinessDealRes = useRef(likeBusinessDealRes);
  const dealLikeSyncRef = useRef({});
  const dealLikeQueueRef = useRef([]);
  const inflightDealLikeRef = useRef(null);
  const visibleDeals = combinedDeals.filter(
    deal =>
      !removedDealIds.includes(String(deal?.id ?? deal?.business_deal_id)),
  );

  useEffect(() => {
    if (
      lastUpdatedBusiness &&
      String(lastUpdatedBusiness.id) === String(businessId)
    ) {
      setBusiness(lastUpdatedBusiness);
    }
  }, [businessId, lastUpdatedBusiness]);

  useEffect(() => {
    if (businessId == null) return;
    dispatch(
      getBusinessDealsReq({
        business_page_id: businessId,
        page: '1',
      }),
    );
  }, [businessId, dispatch]);

  useEffect(() => {
    if (getBusinessDealsRes?.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(
        getBusinessDealsRes?.response?.message || 'Failed to fetch deals',
        2500,
      );
    }
  }, [getBusinessDealsRes]);

  useEffect(() => {
    if (!deleteDealRes || deleteDealRes.status === CONST.RESPONSES.NULL) {
      return;
    }

    const deletedDealId = deleteDealRef.current;
    if (deleteDealRes.status === CONST.RESPONSES.SUCCESS) {
      if (deletedDealId != null) {
        setRemovedDealIds(current =>
          current.includes(deletedDealId)
            ? current
            : [...current, deletedDealId],
        );
      }
      ToastMessage.success(t(i18nKeys.TOAST.DEAL_DELETED), 3000);
    } else if (deleteDealRes.status === CONST.RESPONSES.FAILED) {
      if (deletedDealId != null) {
        setRemovedDealIds(current =>
          current.filter(id => id !== deletedDealId),
        );
      }
      ToastMessage.error(t(i18nKeys.ERROR.DEAL_DELETE), 3000);
    }

    deleteDealRef.current = null;
    setDeleteDeal(null);
    dispatch(clearDeleteDealRes());
  }, [deleteDealRes, dispatch]);

  const handleBusinessMediaPress = useCallback(() => {
    if (!imageUri) return;
    setMediaPreview({
      visible: true,
      items: [{ id: 'business-image', media: imageUri, uri: imageUri }],
      initialIndex: 0,
    });
  }, [imageUri]);

  const handleDealMediaPress = useCallback((deal, mediaItem) => {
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
    setMediaPreview(previous => ({ ...previous, visible: false }));
  }, []);

  const openLocation = () => {
    const address = business?.address;
    const latitude = Number(address?.latitude);
    const longitude = Number(address?.longitude);

    if (
      address?.latitude == null ||
      address?.longitude == null ||
      !Number.isFinite(latitude) ||
      !Number.isFinite(longitude) ||
      latitude < -90 ||
      latitude > 90 ||
      longitude < -180 ||
      longitude > 180
    ) {
      ToastMessage.error('Business location is unavailable', 2500);
      return;
    }

    navigate(CONST.SCREENS.BUSINESS.MAP, {
      coords: { latitude, longitude },
    });
  };

  const handleMorePress = useCallback(deal => {
    if (deal?.is_pending) return;
    setSelectedMoreDeal(deal);
  }, []);

  const closeMoreModal = useCallback(() => {
    setSelectedMoreDeal(null);
  }, []);

  const handleDeleteFromMore = () => {
    setDeleteDeal(selectedMoreDeal);
    setDeleteModal(true);
    setSelectedMoreDeal(null);
  };

  const handleDeleteDeal = deal => {
    if (!deal) return;
    if (deleteDealRef.current != null) return;
    const dealId = deal?.id ?? deal?.business_deal_id;
    if (dealId == null) {
      ToastMessage.error(t(i18nKeys.ERROR.DEAL_DELETE), 3000);
      setDeleteModal(false);
      setDeleteDeal(null);
      return;
    }
    const deletedDealId = String(dealId);
    deleteDealRef.current = deletedDealId;
    setRemovedDealIds(current =>
      current.includes(deletedDealId) ? current : [...current, deletedDealId],
    );
    dispatch(deleteDealReq({ business_deal_id: dealId, deal }));
    setDeleteModal(false);
    setSelectedMoreDeal(null);
  };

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

  const handleToggleDealLike = useCallback(
    likeTarget => {
      //if (likeTarget?.is_pending || likeTarget?.local_id != null) return;
      const apiDealId = likeTarget?.id ?? likeTarget?.business_deal_id;
      if (apiDealId == null) return;

      if (likeTarget?.is_pending || String(apiDealId).startsWith('local-'))
        return;

      const dealId = String(apiDealId);
      let entry = dealLikeSyncRef.current[dealId];
      if (!entry) {
        const displayedState = dealLikeState[dealId];
        const serverLiked = isLikedFlag(
          displayedState?.is_liked ?? likeTarget?.is_liked,
        );
        entry = {
          apiDealId,
          serverLiked,
          desiredLiked: serverLiked,
          serverCount:
            Number(displayedState?.total_likes ?? likeTarget?.total_likes) || 0,
          timer: null,
        };
        dealLikeSyncRef.current[dealId] = entry;
      }

      entry.desiredLiked = !entry.desiredLiked;
      setDealLikeDisplay(dealId, entry);

      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = setTimeout(
        () => flushDealLike(dealId),
        DEAL_LIKE_SYNC_DELAY_MS,
      );
    },
    [dealLikeState, flushDealLike, setDealLikeDisplay],
  );

  useEffect(() => {
    if (
      !likeBusinessDealRes ||
      likeBusinessDealRes === handledLikeBusinessDealRes.current
    ) {
      return;
    }
    handledLikeBusinessDealRes.current = likeBusinessDealRes;

    if (
      likeBusinessDealRes.status !== CONST.RESPONSES.SUCCESS &&
      likeBusinessDealRes.status !== CONST.RESPONSES.FAILED
    ) {
      return;
    }

    const active = inflightDealLikeRef.current;
    const response = likeBusinessDealRes.response;
    if (
      !active ||
      String(response?.business_deal_id) !== String(active.dealId) ||
      response?.request_id !== active.requestId
    ) {
      if (
        likeBusinessDealRes.status === CONST.RESPONSES.SUCCESS &&
        response?.business_deal_id != null &&
        response?.is_liked != null
      ) {
        const responseDealId = String(response.business_deal_id);
        const responseDeal = [...deals, ...localBusinessDeals].find(
          deal =>
            String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id) ===
            responseDealId,
        );
        if (responseDeal) {
          const nextLiked = isLikedFlag(response.is_liked);
          const responseCount = Number(response.total_likes);
          setDealLikeState(current => {
            const previousState = current[responseDealId];
            const previousLiked = isLikedFlag(
              previousState?.is_liked ?? responseDeal.is_liked,
            );
            const previousCount =
              Number(previousState?.total_likes ?? responseDeal.total_likes) ||
              0;
            const totalLikes =
              response.total_likes != null && Number.isFinite(responseCount)
                ? Math.max(0, responseCount)
                : Math.max(
                    0,
                    previousCount +
                      (nextLiked === previousLiked ? 0 : nextLiked ? 1 : -1),
                  );

            return {
              ...current,
              [responseDealId]: {
                is_liked: nextLiked,
                total_likes: totalLikes,
              },
            };
          });
        }
      }
      return;
    }
    inflightDealLikeRef.current = null;

    const entry = dealLikeSyncRef.current[active.dealId];
    if (entry) {
      if (likeBusinessDealRes.status === CONST.RESPONSES.SUCCESS) {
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
      } else {
        if (entry.timer) clearTimeout(entry.timer);
        entry.timer = null;
        entry.desiredLiked = entry.serverLiked;
        setDealLikeDisplay(active.dealId, entry);
        ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      }

      if (entry.desiredLiked === entry.serverLiked && !entry.timer) {
        delete dealLikeSyncRef.current[active.dealId];
      }
    }

    pumpDealLikeQueue();
  }, [
    deals,
    likeBusinessDealRes,
    localBusinessDeals,
    pumpDealLikeQueue,
    setDealLikeDisplay,
  ]);

  useEffect(
    () => () => {
      Object.values(dealLikeSyncRef.current).forEach(entry => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
    },
    [],
  );

  const onCardPress = useCallback(
    selectedDeal => {
      if (selectedDeal?.is_pending) return;
      const dealId = selectedDeal?.id ?? selectedDeal?.business_deal_id;
      dispatch(getDealCommentsReq({ business_deal_id: dealId, page: 1 }));
      navigate(CONST.SCREENS.BUSINESS.DEAL_DETAILS, {
        dealId,
        deal: selectedDeal,
      });
    },
    [dispatch],
  );

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" translucent />
      <ScrollView
        contentContainerStyle={[
          styles.scrollContent,
          { paddingBottom: METRICS.s(100) + insets.bottom },
        ]}
        showsVerticalScrollIndicator={false}
      >
        <ImageBackground
          source={
            imageUri && /^(https?:\/\/|file:\/\/|content:\/\/)/i.test(imageUri)
              ? { uri: imageUri }
              : IMAGES.NO_BUSINESS
          }
          resizeMode="cover"
          style={[styles.cover, { paddingTop: insets.top + METRICS.ms(8) }]}
          onError={e => {
            console.log('Business image load error:', e.nativeEvent?.error);
          }}
        >
          <View style={[styles.coverOverlay, StyleSheet.absoluteFill]} />
          {imageUri ? (
            <TouchableOpacity
              activeOpacity={0.9}
              onPress={handleBusinessMediaPress}
              style={[StyleSheet.absoluteFill, styles.coverMediaPress]}
            />
          ) : null}
          <View style={styles.header}>
            <TouchableOpacity
              onPress={goBack}
              style={styles.headerSide}
              hitSlop={styles.hitSlop}
            >
              <Image
                source={ICONS.BACK_WHITE}
                style={styles.backIcon}
                resizeMode="contain"
              />
            </TouchableOpacity>
            <Text style={styles.headerTitle}>
              {t(i18nKeys.HEADERS.MY_BUSINESS)}
            </Text>
            <TouchableOpacity
              style={[styles.headerSide, styles.editButton]}
              onPress={() =>
                navigate(CONST.SCREENS.BUSINESS.CREATE_BUSINESS, { business })
              }
              activeOpacity={0.75}
            >
              <Text style={styles.editText}>{t(i18nKeys.BUTTONS.EDIT)}</Text>
            </TouchableOpacity>
          </View>
        </ImageBackground>

        <View style={styles.businessCardContainer}>
          <BusinessItem
            item={business}
            onLocation={openLocation}
            disableNavigation
            activeOpacity={1}
            isDetails={true}
          />
        </View>

        <View style={styles.dealsSection}>
          <Text style={styles.dealsTitle}>{t(i18nKeys.HEADERS.MY_DEALS)}</Text>

          {(getBusinessDealsRes?.status === CONST.RESPONSES.NULL ||
            !getBusinessDealsRes) &&
          visibleDeals.length === 0 ? (
            <ActivityIndicator
              color={COLORS.PRIMARY}
              style={styles.dealsLoader}
            />
          ) : getBusinessDealsRes?.status === CONST.RESPONSES.FAILED &&
            visibleDeals.length === 0 ? (
            <Text style={styles.dealsMessage}>
              {t(i18nKeys.TEXTS.FAILED_DEALS)}
            </Text>
          ) : visibleDeals.length === 0 ? (
            <Text style={styles.dealsMessage}>
              {t(i18nKeys.TEXTS.EMPTY_DEALS)}
            </Text>
          ) : (
            visibleDeals.map(deal => {
              const dealId =
                deal?.id ?? deal?.business_deal_id ?? deal?.local_id;
              const likeState = dealLikeState[String(dealId)];
              const dealCardItem = {
                ...deal,
                is_liked: isLikedFlag(likeState?.is_liked ?? deal?.is_liked),
                ...(likeState ? { total_likes: likeState.total_likes } : {}),
              };

              return (
                <PostCard
                  key={String(dealId)}
                  item={dealCardItem}
                  mediaBaseUrl={masterData?.mediaBaseUrl}
                  config={masterData?.config}
                  onHelpfulPress={handleToggleDealLike}
                  onMorePress={handleMorePress}
                  onPress={onCardPress}
                  onMediaPress={handleDealMediaPress}
                />
              );
            })
          )}
        </View>
      </ScrollView>

      <View
        style={[
          styles.bottomAction,
          { paddingBottom: insets.bottom + BOTTOM_GAP },
        ]}
      >
        <Button
          title={t(i18nKeys.BUTTONS.CREATE_DEAL)}
          style={styles.createDealButton}
          onPress={() => {
            navigate(CONST.SCREENS.BUSINESS.POST_DEAL, {
              businessPageId: businessId,
            });
          }}
        />
      </View>

      <MoreModal
        visible={Boolean(selectedMoreDeal)}
        post={selectedMoreDeal}
        isUser
        onClose={closeMoreModal}
        onDeletePress={handleDeleteFromMore}
      />

      <DestructiveModal
        visible={deleteModal}
        icon={ICONS.DELETE_POST_MODAL}
        title={t(i18nKeys.TEXTS.DELETE_DEAL_CONFIRM)}
        onCancel={() => {
          setDeleteModal(false);
          setDeleteDeal(null);
        }}
        onAction={() => handleDeleteDeal(deleteDeal)}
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
    </View>
  );
};

export default BusinessDetails;

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  scrollContent: {
    flexGrow: 1,
  },
  cover: {
    height: METRICS.s(310),
    paddingHorizontal: METRICS.ms(16),
    justifyContent: 'flex-start',
    backgroundColor: COLORS.TEXT_DARK,
  },
  coverOverlay: {
    backgroundColor: COLORS.MODAL_OVERLAY,
  },
  coverMediaPress: {
    zIndex: 1,
  },
  header: {
    height: METRICS.s(42),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 2,
  },
  headerSide: {
    width: METRICS.s(54),
    height: '100%',
    justifyContent: 'center',
  },
  backIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  headerTitle: {
    flex: 1,
    color: COLORS.WHITE,
    textAlign: 'center',
    fontSize: Typography.fontSizes.fs17,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  editButton: {
    alignItems: 'flex-end',
  },
  editText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  businessCardContainer: {
    zIndex: 1,
    marginTop: -METRICS.s(70),
    marginHorizontal: METRICS.ms(14),
  },
  dealsSection: {
    paddingHorizontal: METRICS.ms(14),
    paddingTop: METRICS.ms(8),
  },
  dealsTitle: {
    color: COLORS.TEXT_DARK,
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    marginBottom: METRICS.ms(10),
  },
  dealsLoader: {
    paddingVertical: METRICS.ms(24),
  },
  dealsMessage: {
    color: COLORS.TEXT_MUTED,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    textAlign: 'center',
    paddingVertical: METRICS.ms(24),
  },
  bottomAction: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingTop: METRICS.ms(10),
    //paddingBottom: METRICS.ms(8),
    alignItems: 'center',
    backgroundColor: COLORS.WHITE,
  },
  createDealButton: {
    width: '100%',
    minHeight: METRICS.s(56),
    borderRadius: 0,
  },
  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
