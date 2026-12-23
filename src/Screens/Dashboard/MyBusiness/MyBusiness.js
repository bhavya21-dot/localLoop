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
  getAllBusinessReq,
  deleteBusinessReq,
  clearDeleteBusinessRes,
} from '../../../Redux/Slices/BusinessSlice';
import { Button, Loader, TitleHeader } from '../../../Components/Common';
import { DestructiveModal } from '../../../Components/Modals';
import { SafeAreaView } from 'react-native-safe-area-context';
import { t } from 'i18next';
import { i18nKeys } from '../../../i18n/locales/keys';
import { BusinessItem } from '../../../Components/RenderItems';

const MyBusiness = () => {
  const dispatch = useDispatch();
  const {
    getAllBusinessRes,
    lastCreatedBusiness,
    lastUpdatedBusiness,
    deleteBusinessRes,
  } = useSelector(state => state.business);

  const [businessList, setBusinessList] = useState([]);
  //console.log('Business List: ', businessList);
  const [deleteTarget, setDeleteTarget] = useState(null);
  const [isLoading, setIsLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoadingMore, setIsLoadingMore] = useState(false);
  const pendingDeleteBusinessRef = useRef(null);

  useFocusEffect(
    useCallback(() => {
      dispatch(getAllBusinessReq());
    }, [dispatch]),
  );

  useEffect(() => {
    if (!lastCreatedBusiness) return;

    const alreadyListed = businessList.some(
      business =>
        business?.id != null &&
        String(business.id) === String(lastCreatedBusiness.id),
    );
    setBusinessList(previous => [
      lastCreatedBusiness,
      ...previous.filter(
        business =>
          business?.id == null ||
          String(business.id) !== String(lastCreatedBusiness.id),
      ),
    ]);
    if (!alreadyListed) {
      setTotalCount(count => count + 1);
    }
    setIsLoading(false);
    dispatch(clearLastCreatedBusiness());
  }, [businessList, dispatch, lastCreatedBusiness]);

  useEffect(() => {
    if (!lastUpdatedBusiness) return;

    const alreadyListed = businessList.some(
      business => String(business?.id) === String(lastUpdatedBusiness.id),
    );
    setBusinessList(previous => {
      const updatedList = previous.map(business =>
        String(business?.id) === String(lastUpdatedBusiness.id)
          ? lastUpdatedBusiness
          : business,
      );
      return alreadyListed
        ? updatedList
        : [lastUpdatedBusiness, ...updatedList];
    });
    if (!alreadyListed) {
      setTotalCount(count => count + 1);
    }
    dispatch(clearLastUpdatedBusiness());
  }, [businessList, dispatch, lastUpdatedBusiness]);

  useEffect(() => {
    const getAllBusinesses = () => {
      if (
        !getAllBusinessRes ||
        getAllBusinessRes?.status === CONST.RESPONSES.NULL
      )
        return;

      const { status, response } = getAllBusinessRes;
      const payload = response?.data;
      const businesses = response?.list ?? payload?.list ?? [];
      //console.log('Business Response: ', response);

      if (status === CONST.RESPONSES.SUCCESS) {
        const resPage = Number(payload?.current_page ?? payload?.page ?? 1);
        const resTotal = Number(
          payload?.total_count ?? payload?.total ?? response?.total_count ?? 0,
        );

        setBusinessList(prev => {
          if (resPage <= 1 || !Array.isArray(prev)) {
            return businesses;
          }

          const existingIds = new Set(prev.map(item => String(item?.id)));
          const uniqueNewItems = businesses.filter(
            item => item?.id == null || !existingIds.has(String(item.id)),
          );
          return [...prev, ...uniqueNewItems];
        });

        setCurrentPage(resPage);
        setTotalCount(resTotal);
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
      } else if (status === CONST.RESPONSES.FAILED) {
        setIsLoading(false);
        setRefreshing(false);
        setIsLoadingMore(false);
        ToastMessage.error(t(i18nKeys.TOAST.BUSINESS_FETCH_FAILED), 2500);
      }
    };
    getAllBusinesses();
  }, [getAllBusinessRes]);

  useEffect(() => {
    if (!deleteBusinessRes || deleteBusinessRes.status === CONST.RESPONSES.NULL)
      return;

    const { status, response } = deleteBusinessRes;

    const pending = pendingDeleteBusinessRef.current;
    if (status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(
        response?.message || t(i18nKeys.TOAST.BUSINESS_DELETED),
        2500,
      );
      pendingDeleteBusinessRef.current = null;
    } else if (status === CONST.RESPONSES.FAILED) {
      if (pending) {
        setBusinessList(previous => {
          const exists = previous.some(
            business => String(business?.id) === String(pending.business?.id),
          );
          if (exists) return previous;
          const restored = [...previous];
          restored.splice(
            Math.min(pending.index, restored.length),
            0,
            pending.business,
          );
          return restored;
        });
        setTotalCount(pending.totalCount);
      }
      ToastMessage.error(
        deleteBusinessRes.response?.message ||
          t(i18nKeys.TOAST.DELETE_BUSINESS_FAILED),
        2500,
      );
      pendingDeleteBusinessRef.current = null;
    }
    dispatch(clearDeleteBusinessRes());
  }, [deleteBusinessRes, dispatch]);
  const handleRefresh = useCallback(() => {
    setRefreshing(true);
    setCurrentPage(1);
    dispatch(getAllBusinessReq({ page: '1' }));
  }, [dispatch]);

  const handleLoadMore = useCallback(() => {
    if (
      isLoading ||
      refreshing ||
      isLoadingMore ||
      businessList.length === 0 ||
      (totalCount > 0 && businessList.length >= totalCount)
    ) {
      return;
    }

    const nextPage = currentPage + 1;
    setIsLoadingMore(true);
    dispatch(getAllBusinessReq({ page: String(nextPage) }));
  }, [
    businessList.length,
    currentPage,
    dispatch,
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
      ToastMessage.error(t(i18nKeys.TOAST.LOCATION_UNAVAILABLE), 2500);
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

  const handleConfirmDelete = useCallback(() => {
    const business = deleteTarget;
    const id = business?.id;
    if (id == null) {
      setDeleteTarget(null);
      return;
    }

    const index = businessList.findIndex(
      item => String(item?.id) === String(id),
    );
    pendingDeleteBusinessRef.current = {
      business,
      index: index >= 0 ? index : 0,
      totalCount,
    };
    setBusinessList(previous =>
      previous.filter(item => String(item?.id) !== String(id)),
    );
    if (totalCount > 0) {
      setTotalCount(count => Math.max(0, count - 1));
    }
    dispatch(
      deleteBusinessReq({
        business_page_id: id,
      }),
    );
    setDeleteTarget(null);
  }, [businessList, deleteTarget, dispatch, totalCount]);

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
  retryBtn: {
    marginTop: METRICS.ms(12),
    paddingHorizontal: METRICS.ms(18),
    paddingVertical: METRICS.ms(8),
    borderRadius: 999,
    backgroundColor: COLORS.PRIMARY,
  },
  retryText: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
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
