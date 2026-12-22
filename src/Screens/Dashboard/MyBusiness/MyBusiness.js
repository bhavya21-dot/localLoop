import {
  StyleSheet,
  Text,
  View,
  FlatList,
  RefreshControl,
  Image,
} from 'react-native';
import React, { useEffect, useState, useCallback, useRef } from 'react';
import { useFocusEffect } from '@react-navigation/native';
import { useDispatch, useSelector } from 'react-redux';
import { METRICS, Typography, COLORS } from '../../../Config/AppStyling';
import { CONST, IMAGES, ICONS } from '../../../Config';
import { navigate, ToastMessage } from '../../../Helpers';
import {
  clearLastUpdatedBusiness,
  clearLastCreatedBusiness,
} from '../../../Redux/Slices/BusinessSlice';
import {
  useDeleteBusinessMutation,
  useLazyGetAllBusinessesQuery,
} from '../../../Redux/APIs';
import { Button, Loader, TitleHeader } from '../../../Components/Common';
import { DestructiveModal } from '../../../Components/Modals';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { BusinessItem } from '../../../Components/RenderItems';

const MyBusiness = () => {
  const dispatch = useDispatch();
  const { lastCreatedBusiness, lastUpdatedBusiness } = useSelector(
    state => state.business,
  );

  const [triggerGetAllBusinesses] = useLazyGetAllBusinessesQuery();
  const [deleteBusinessMutation] = useDeleteBusinessMutation();

  const [businessList, setBusinessList] = useState([]);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const businessListRef = useRef(businessList);
  businessListRef.current = businessList;
  const isFetchingPageRef = useRef(false);
  const deletingBusinessIdsRef = useRef(new Set());

  const fetchBusinessesPage = useCallback(
    async (page, { isRefresh = false } = {}) => {
      if (isFetchingPageRef.current) return;
      isFetchingPageRef.current = true;

      try {
        const response = await triggerGetAllBusinesses({
          page: String(page),
        }).unwrap();

        const payload = response?.data ?? response;
        const businesses =
          response?.list ?? payload?.list ?? payload?.businesses ?? [];
        const resPage =
          Number(payload?.current_page ?? payload?.page ?? page) || page;
        const resTotal = Number(
          payload?.total_count ?? payload?.total ?? response?.total_count ?? 0,
        );

        const nextList =
          resPage <= 1 || isRefresh
            ? businesses
            : (() => {
                const current = businessListRef.current ?? [];
                const existingIds = new Set(
                  current.map(item => String(item?.id)),
                );
                const uniqueNewItems = businesses.filter(
                  item => item?.id == null || !existingIds.has(String(item.id)),
                );
                return [...current, ...uniqueNewItems];
              })();

        businessListRef.current = nextList;
        setBusinessList(nextList);
        setCurrentPage(resPage);
        setTotalCount(resTotal);
      } catch {
        ToastMessage.error(t(i18nKeys.TOAST.BUSINESS_FAILED_FETCH), 2500);
      } finally {
        isFetchingPageRef.current = false;
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
      }
    },
    [triggerGetAllBusinesses],
  );

  useFocusEffect(
    useCallback(() => {
      setCurrentPage(1);
      fetchBusinessesPage(1, { isRefresh: true });
    }, [fetchBusinessesPage]),
  );

  useEffect(() => {
    if (!lastCreatedBusiness) return;

    const alreadyListed = businessListRef.current.some(
      business =>
        business?.id != null &&
        String(business.id) === String(lastCreatedBusiness.id),
    );
    const nextList = [
      lastCreatedBusiness,
      ...businessListRef.current.filter(
        business =>
          business?.id == null ||
          String(business.id) !== String(lastCreatedBusiness.id),
      ),
    ];
    businessListRef.current = nextList;
    setBusinessList(nextList);
    if (!alreadyListed) {
      setTotalCount(count => count + 1);
    }
    setIsLoading(false);
    dispatch(clearLastCreatedBusiness());
  }, [dispatch, lastCreatedBusiness]);

  useEffect(() => {
    if (!lastUpdatedBusiness) return;

    const alreadyListed = businessListRef.current.some(
      business => String(business?.id) === String(lastUpdatedBusiness.id),
    );
    const updatedList = businessListRef.current.map(business =>
      String(business?.id) === String(lastUpdatedBusiness.id)
        ? lastUpdatedBusiness
        : business,
    );
    const nextList = alreadyListed
      ? updatedList
      : [lastUpdatedBusiness, ...updatedList];
    businessListRef.current = nextList;
    setBusinessList(nextList);
    if (!alreadyListed) {
      setTotalCount(count => count + 1);
    }
    dispatch(clearLastUpdatedBusiness());
  }, [dispatch, lastUpdatedBusiness]);

  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setCurrentPage(1);
    fetchBusinessesPage(1, { isRefresh: true });
  }, [fetchBusinessesPage]);

  const handleLoadMore = useCallback(() => {
    if (
      isLoading ||
      refreshing ||
      isLoadingMore ||
      isFetchingPageRef.current ||
      businessList.length === 0 ||
      (totalCount > 0 && businessList.length >= totalCount)
    ) {
      return;
    }

    const nextPage = currentPage + 1;
    setIsLoadingMore(true);
    fetchBusinessesPage(nextPage);
  }, [
    businessList.length,
    currentPage,
    fetchBusinessesPage,
    isLoading,
    isLoadingMore,
    refreshing,
    totalCount,
  ]);

  const handleBusinessLocation = useCallback(business => {
    const rawLatitude = business?.address?.latitude;
    const rawLongitude = business?.address?.longitude;
    const latitude = Number(rawLatitude);
    const longitude = Number(rawLongitude);

    if (
      rawLatitude == null ||
      String(rawLatitude).trim() === '' ||
      rawLongitude == null ||
      String(rawLongitude).trim() === '' ||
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
  }, []);

  const handleDeleteBusiness = useCallback(business => {
    setDeleteTarget(business);
  }, []);

  const handleCancelDelete = useCallback(() => setDeleteTarget(null), []);

  const handleConfirmDelete = useCallback(async () => {
    const business = deleteTarget;
    const id = business?.id;
    if (id == null) {
      setDeleteTarget(null);
      return;
    }

    const key = String(id);
    if (deletingBusinessIdsRef.current.has(key)) return;

    const previousList = businessListRef.current;
    const index = previousList.findIndex(item => String(item?.id) === key);
    if (index < 0) {
      setDeleteTarget(null);
      return;
    }

    const previousTotal = totalCount;
    deletingBusinessIdsRef.current.add(key);

    const remaining = previousList.filter(item => String(item?.id) !== key);
    businessListRef.current = remaining;
    setBusinessList(remaining);
    if (previousTotal > 0) {
      setTotalCount(Math.max(0, previousTotal - 1));
    }
    setDeleteTarget(null);

    try {
      const response = await deleteBusinessMutation({
        business_page_id: id,
      }).unwrap();
      ToastMessage.success(response?.message || 'Business deleted', 2500);
    } catch (error) {
      const restored = [...businessListRef.current];
      if (!restored.some(item => String(item?.id) === key)) {
        restored.splice(Math.min(index, restored.length), 0, business);
        businessListRef.current = restored;
        setBusinessList(restored);
      }
      if (previousTotal > 0) {
        setTotalCount(previousTotal);
      }
      ToastMessage.error(
        error?.data?.message || 'Could not delete business. Try again.',
        2500,
      );
    } finally {
      deletingBusinessIdsRef.current.delete(key);
    }
  }, [deleteBusinessMutation, deleteTarget, totalCount]);

  const renderBusinessItem = useCallback(
    ({ item }) => (
      <BusinessItem
        item={item}
        onLocation={() => handleBusinessLocation(item)}
        onDelete={handleDeleteBusiness}
        isDetails={false}
      />
    ),
    [handleBusinessLocation, handleDeleteBusiness],
  );

  if (isLoading && businessList.length === 0) {
    return (
      <View style={styles.centerContainer}>
        <Loader size="large" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeContainer}>
      <View style={styles.container}>
        <View style={styles.titleContainer}>
          <TitleHeader
            title={t(i18nKeys.HEADERS.MY_BUSINESS)}
            disabled={isLoading}
          />
        </View>
        <FlatList
          data={businessList}
          keyExtractor={(item, index) => String(item?.id ?? index)}
          renderItem={renderBusinessItem}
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
          ListEmptyComponent={
            !refreshing ? (
              <>
                <View style={styles.illustrationContainer}>
                  <Image
                    source={IMAGES.NO_BUSINESS}
                    resizeMode="contain"
                    style={styles.illustrationImage}
                  />
                </View>
                <View style={styles.textContainer}>
                  <Text style={styles.emptyText}>
                    {t(i18nKeys.TEXTS.NO_BUSINESS)}
                  </Text>
                </View>
                <View style={styles.buttonContainer}>
                  <Button
                    title={t(i18nKeys.BUTTONS.CREATE_BUSINESS)}
                    onPress={() =>
                      navigate(CONST.SCREENS.BUSINESS.CREATE_BUSINESS)
                    }
                  />
                </View>
              </>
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
        {businessList.length > 0 && (
          <Button
            title={t(i18nKeys.BUTTONS.CREATE_BUSINESS)}
            onPress={() => navigate(CONST.SCREENS.BUSINESS.CREATE_BUSINESS)}
            style={styles.publishButton}
          />
        )}
      </View>

      <DestructiveModal
        visible={Boolean(deleteTarget)}
        icon={ICONS.DELETE_POST_MODAL}
        title={t(i18nKeys.TEXTS.DELETE_BUSINESS_CONFIRM)}
        onCancel={handleCancelDelete}
        onAction={handleConfirmDelete}
        actionText={t(i18nKeys.BUTTONS.DELETE)}
      />
    </SafeAreaView>
  );
};

export default MyBusiness;

const styles = StyleSheet.create({
  safeContainer: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  titleContainer: {
    paddingHorizontal: METRICS.ms(20),
    marginTop: METRICS.ms(10),
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(16),
    paddingTop: METRICS.ms(12),
    paddingBottom: METRICS.s(40),
  },
  illustrationContainer: {
    width: '100%',
    height: METRICS.s(190),
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: METRICS.s(150),
    marginBottom: METRICS.ms(20),
  },
  illustrationImage: {
    width: '100%',
    height: '100%',
  },
  textContainer: {
    alignItems: 'center',
    paddingHorizontal: METRICS.ms(10),
    marginBottom: METRICS.ms(20),
  },
  emptyText: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(8),
    lineHeight: METRICS.s(20),
    textAlign: 'center',
  },
  centerContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: METRICS.s(40),
  },
  buttonContainer: {
    alignItems: 'center',
  },
  footerLoader: {
    paddingVertical: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
  },
  publishButton: {
    width: '80%',
    height: METRICS.s(50),
    minHeight: METRICS.s(50),
    borderRadius: METRICS.ms(16),
    alignSelf: 'center',
  },
});
