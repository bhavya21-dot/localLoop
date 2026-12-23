import { StyleSheet, Text, TouchableOpacity, View, Image } from 'react-native';
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { METRICS, COLORS, Typography } from '../../Config/AppStyling';
import { CONST, ICONS } from '../../Config';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  CreatePostModal,
  CreateQuesModal,
  CommonCreatePostModal,
} from '../Modals';
import {
  PickMedia,
  POST_TYPES,
  preparePostMediaFiles,
  ToastMessage,
} from '../../Helpers';
import { useDispatch, useSelector } from 'react-redux';
import {
  clearCreatePostRes,
  createPostRequest,
} from '../../Redux/Slices/ProfileSlice';
import { i18nKeys } from '../../i18n/locales/keys';
import { t } from 'i18next';
import { Profile } from '../../Screens/Dashboard/Profile';

const TAB_ICONS = {
  Home: {
    active: ICONS.HOME_SELECTED,
    inactive: ICONS.HOME,
  },
  Deals: {
    active: ICONS.DEALS_SELECTED,
    inactive: ICONS.DEALS,
  },
  Add: {
    icon: ICONS.BOTTOM_BAR_ADD,
  },
  Chat: {
    active: ICONS.CHAT_SELECTED,
    inactive: ICONS.CHAT,
  },
  Profile: {
    active: ICONS.PROFILE_SELECTED,
    inactive: ICONS.PROFILE,
  },
};

const ICON_NUDGE = { Profile: METRICS.s(2) };

const MODAL_TRANSITION_MS = 150;
const DEFAULT_DISTRICT_ID = 9;

const TabBar = ({ state, navigation }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

  const { masterDetails } = useSelector(state => state.auth);
  const district = useSelector(
    state => state.profile?.getProfileRes?.response?.districts?.[0],
  );
  const { createPostRes } = useSelector(state => state?.profile);

  const masterData = masterDetails?.response;
  const districtId = district?.id;
  const areaLabel = district?.district_code;

  /* ----------------------------------------------------------------
SCREEN STATE & REFS
------------------------------------------------------------------- */

  const [visible, setVisible] = useState(false);
  const [quesModalVisible, setQuesModalVisible] = useState(false);
  const [postFormModalVisible, setPostFormModalVisible] = useState(false);
  const [isLoading, setIsLoading] = useState(false);
  const [postInputError, setPostInputError] = useState('');
  const [selectedPostTypeKey, setSelectedPostTypeKey] = useState('free_items');

  const transitionTimeoutRef = useRef(null);

  /* ----------------------------------------------------------------
REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  useEffect(() => {
    return () => {
      if (transitionTimeoutRef.current) {
        clearTimeout(transitionTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!createPostRes) return;

    const { status } = createPostRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      setIsLoading(false);
      setPostInputError('');
      setPostFormModalVisible(false);
      setQuesModalVisible(false);
      ToastMessage.success(t(i18nKeys.TOAST.POST_UPLOADED), 5000);
      dispatch(clearCreatePostRes());
    } else if (status === CONST.RESPONSES.FAILED) {
      const response = createPostRes.response;
      const validationMessages = Array.isArray(response?.error)
        ? response.error.map(error => error?.message).filter(Boolean)
        : [];
      const textInputError = validationMessages.find(message =>
        /post.?text|description|question/i.test(message),
      );

      if (Number(response?.status) === 422 && textInputError) {
        setPostInputError(textInputError);
      } else {
        ToastMessage.error(
          response?.message ?? t(i18nKeys.ERROR.COULD_NOT_CREATE),
          3000,
        );
      }
      setIsLoading(false);
    }
  }, [createPostRes]);

  /* ----------------------------------------------------------------
POST MODAL FLOW & SUBMISSION
------------------------------------------------------------------- */

  const openModal = useCallback(() => {
    setVisible(true);
  }, []);

  const closeModal = useCallback(() => {
    setVisible(false);
  }, []);

  const handleContinue = useCallback(option => {
    setVisible(false);

    if (!option?.id) return;

    if (transitionTimeoutRef.current) {
      clearTimeout(transitionTimeoutRef.current);
    }

    transitionTimeoutRef.current = setTimeout(() => {
      if (option.id === 'question') {
        setPostInputError('');
        setQuesModalVisible(true);
      } else {
        setPostInputError('');
        setSelectedPostTypeKey(option.id);
        setPostFormModalVisible(true);
      }
    }, MODAL_TRANSITION_MS);
  }, []);

  const handlePostFormSubmit = useCallback(
    async ({ postTypeId, descriptionText, questionText, media = [] }) => {
      try {
        const postText = (descriptionText ?? questionText ?? '').trim();

        if (!postText) {
          setPostInputError('Please enter a description.');
          return;
        }

        setPostInputError('');
        setIsLoading(true);
        const mediaFiles = await preparePostMediaFiles(media, masterData);

        const payload = {
          post_type: postTypeId ?? POST_TYPES.QUESTION,
          post_text: postText,
          media_files: mediaFiles,
          district_ids: districtId ? [districtId] : [DEFAULT_DISTRICT_ID],
        };
        dispatch(createPostRequest(payload));
      } catch (error) {
        setIsLoading(false);
        ToastMessage.error(
          error?.message ?? t(i18nKeys.ERROR.IMAGE_UPLOAD_FAIL),
          3000,
        );
      }
    },
    [dispatch, districtId, masterData],
  );

  return (
    <>
      <View
        style={[
          styles.container,
          { paddingBottom: Math.max(insets.bottom, METRICS.ms(8)) },
        ]}
      >
        <TouchableOpacity
          style={styles.centerButtonWrapper}
          activeOpacity={0.8}
          onPress={openModal}
        >
          <View style={styles.centerButtonCircle}>
            <Image
              source={TAB_ICONS.Add.icon}
              resizeMode="contain"
              style={styles.centerIcon}
            />
          </View>
        </TouchableOpacity>

        <View style={styles.tabItemsContainer}>
          {state.routes.map((route, index) => {
            const isSelected = state.index === index;
            const isCenter = route.name === CONST.SCREENS.DASHBOARD.ADD;

            if (isCenter) {
              return <View key={route.key} style={styles.emptySpace} />;
            }

            const onPress = () => {
              const event = navigation.emit({
                type: 'tabPress',
                target: route.key,
                canPreventDefault: true,
              });

              if (!isSelected && !event.defaultPrevented) {
                navigation.navigate(route.name);
              }
            };

            const iconSource = isSelected
              ? TAB_ICONS[route.name]?.active
              : TAB_ICONS[route.name]?.inactive;

            return (
              <TouchableOpacity
                key={route.key}
                onPress={onPress}
                style={styles.tabButton}
                activeOpacity={0.8}
              >
                <View style={styles.iconSlot}>
                  {iconSource && (
                    <Image
                      source={iconSource}
                      resizeMode="contain"
                      style={[
                        styles.tabIcon,
                        route.name === CONST.SCREENS.DASHBOARD.CHAT &&
                          styles.selectedChatIcon,
                        { marginTop: ICON_NUDGE[route.name] ?? 0 },
                      ]}
                    />
                  )}
                </View>
                <Text
                  style={[styles.tabLabel, isSelected && styles.selectedTab]}
                >
                  {route.name}
                </Text>
              </TouchableOpacity>
            );
          })}
        </View>
      </View>

      {visible && (
        <CreatePostModal
          visible={visible}
          onClose={closeModal}
          onContinue={handleContinue}
          initialSelected="question"
        />
      )}

      {quesModalVisible && (
        <CreateQuesModal
          visible={quesModalVisible}
          onClose={() => setQuesModalVisible(false)}
          onPickMedia={PickMedia}
          onSubmit={handlePostFormSubmit}
          areaLabel={areaLabel}
          submitError={postInputError}
          onTextChange={() => setPostInputError('')}
          loading={isLoading}
        />
      )}

      {postFormModalVisible && (
        <CommonCreatePostModal
          visible={postFormModalVisible}
          postTypeKey={selectedPostTypeKey}
          areaLabel={areaLabel}
          onClose={() => setPostFormModalVisible(false)}
          onSubmit={handlePostFormSubmit}
          loading={isLoading}
          submitError={postInputError}
          onTextChange={() => setPostInputError('')}
        />
      )}
    </>
  );
};

export default TabBar;

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    bottom: 0,
    left: 0,
    right: 0,
    backgroundColor: COLORS.WHITE,
    borderTopLeftRadius: METRICS.ms(20),
    borderTopRightRadius: METRICS.ms(20),
    shadowColor: COLORS.BLACK,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.08,
    shadowRadius: 8,
    elevation: 10,
  },
  tabItemsContainer: {
    flexDirection: 'row',
    height: METRICS.s(60),
    alignItems: 'center',
    justifyContent: 'space-around',
    paddingHorizontal: METRICS.ms(10),
  },
  tabButton: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  tabIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  selectedChatIcon: {
    width: METRICS.s(24),
    height: METRICS.s(24),
  },
  tabLabel: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_MUTED,
    lineHeight: METRICS.ms(15),
  },
  selectedTab: {
    color: COLORS.TAB_TEXT,
    fontFamily: Typography.fontFamily.Primary.Bold,
    fontSize: Typography.fontSizes.fs11,
    lineHeight: METRICS.ms(15),
  },
  emptySpace: {
    flex: 1,
  },
  centerButtonWrapper: {
    position: 'absolute',
    top: METRICS.s(-28),
    left: '50%',
    transform: [{ translateX: METRICS.s(-28) }],
    zIndex: 10,
  },
  centerButtonCircle: {
    width: METRICS.s(60),
    height: METRICS.s(60),
    alignItems: 'center',
    //borderWidth: METRICS.ms(2),
    //borderColor: COLORS.WHITE,
    borderRadius: 999,
    justifyContent: 'center',
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
    elevation: 8,
  },
  centerIcon: {
    width: '100%',
    height: '100%',
  },
  iconSlot: {
    width: METRICS.s(24),
    height: METRICS.s(24),
    alignItems: 'center',
    justifyContent: 'center',
    marginBottom: METRICS.ms(2),
  },
});
