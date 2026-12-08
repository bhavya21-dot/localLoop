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
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';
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
} from '../../../Redux/Slices/BusinessSlice';
import { DestructiveModal, MoreModal } from '../../../Components/Modals';

const BusinessDetails = ({ route }) => {
  const insets = useSafeAreaInsets();
  const dispatch = useDispatch();
  const { masterDetails } = useSelector(state => state.auth);
  const {
    getBusinessDealsRes,
    lastUpdatedBusiness,
    deleteDealRes,
    localBusinessDeals = [],
  } = useSelector(state => state.business);
  const [business, setBusiness] = useState(route?.params?.business);
  const businessId = business?.id ?? route?.params?.id;
  const masterData = masterDetails?.response;
  const deals = getBusinessDealsRes?.response?.list ?? [];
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
  const deleteDealRef = useRef(null);
  const [removedDealIds, setRemovedDealIds] = useState([]);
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

  const onCardPress = useCallback(selectedDeal => {
    if (selectedDeal?.is_pending) return;
    const dealId = selectedDeal?.id ?? selectedDeal?.business_deal_id;
    dispatch(getDealCommentsReq({ business_deal_id: dealId, page: 1 }));
    navigate(CONST.SCREENS.BUSINESS.DEAL_DETAILS, {
      dealId,
      deal: selectedDeal,
    });
  }, []);

  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" translucent />
      <ScrollView
        contentContainerStyle={styles.scrollContent}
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
          <View style={styles.header}>
            <TouchableOpacity
              onPress={goBack}
              style={styles.headerSide}
              hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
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
            visibleDeals.map(deal => (
              <PostCard
                key={String(deal?.id)}
                item={deal}
                mediaBaseUrl={masterData?.mediaBaseUrl}
                config={masterData?.config}
                onMorePress={handleMorePress}
                onPress={onCardPress}
              />
            ))
          )}
        </View>
      </ScrollView>

      <SafeAreaView edges={['bottom']} style={styles.bottomAction}>
        <Button
          title={t(i18nKeys.BUTTONS.CREATE_DEAL)}
          style={styles.createDealButton}
          onPress={() => {
            navigate(CONST.SCREENS.BUSINESS.POST_DEAL, {
              businessPageId: businessId,
            });
          }}
        />
      </SafeAreaView>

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
    paddingBottom: METRICS.s(100),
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
  header: {
    height: METRICS.s(42),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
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
    bottom: -METRICS.s(36),
    paddingTop: METRICS.ms(10),
    paddingBottom: METRICS.ms(6),
    alignItems: 'center',
    backgroundColor: COLORS.WHITE,
  },
  createDealButton: {
    width: '100%',
    minHeight: METRICS.s(56),
    borderRadius: 0,
  },
});
