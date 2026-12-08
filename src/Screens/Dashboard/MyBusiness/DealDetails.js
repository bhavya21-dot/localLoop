import {
  StyleSheet,
  Text,
  View,
  Image,
  ImageBackground,
  Keyboard,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  FlatList,
  StatusBar,
  Platform,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import React, {
  useState,
  useEffect,
  useRef,
  useMemo,
  useCallback,
} from 'react';
import { useSelector, useDispatch } from 'react-redux';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { METRICS, COLORS, Typography } from '../../../Config/AppStyling';
import { CONST, IMAGES, ICONS } from '../../../Config';
import { Loader } from '../../../Components/Common';
import {
  clearDeleteDealRes,
  deleteDealReq,
  addDealCommentReq,
  likeDealCommentReq,
  likeBusinessDealReq,
} from '../../../Redux/Slices/BusinessSlice';
import { t } from 'i18next';
import { PostCard, CommentItem } from '../../../Components/RenderItems';
import { MoreModal, DestructiveModal } from '../../../Components/Modals';
import { i18nKeys } from '../../../i18n/locales/keys';
import { goBack, ToastMessage, resolveMediaUri } from '../../../Helpers';
import { useKeyboardVisible } from '../../../Components/Hooks';

const formatCommentTimestamp = isoString => {
  if (!isoString) return '';
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return '';

  const now = new Date();
  const isSameDay =
    date.getFullYear() === now.getFullYear() &&
    date.getMonth() === now.getMonth() &&
    date.getDate() === now.getDate();

  if (isSameDay) {
    let hours = date.getHours();
    const minutes = String(date.getMinutes()).padStart(2, '0');
    const ampm = hours >= 12 ? 'PM' : 'AM';
    hours = hours % 12 || 12;
    return `${String(hours).padStart(2, '0')}:${minutes} ${ampm}`;
  }

  const mm = String(date.getMonth() + 1).padStart(2, '0');
  const dd = String(date.getDate()).padStart(2, '0');
  const yyyy = date.getFullYear();
  return `${mm}/${dd}/${yyyy}`;
};

const isLikedFlag = value => value === true || Number(value) === 1;
const COMMENT_LIKE_SYNC_DELAY_MS = 400;
const DEAL_LIKE_SYNC_DELAY_MS = 400;

const DealDetails = ({ route }) => {
  const insets = useSafeAreaInsets();
  const screenWidth = METRICS.screenWidth;
  const dispatch = useDispatch();
  const keyboardVisible = useKeyboardVisible();

  const { masterDetails } = useSelector(state => state.auth);
  const {
    deleteDealRes,
    getDealCommentRes,
    addDealCommentRes,
    likeDealCommentRes,
    likeBusinessDealRes,
  } = useSelector(state => state.business);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;
  const config = masterData?.config;

  const initialDeal = route?.params?.deal;
  const [deal, setDeal] = useState(initialDeal);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHelpful, setIsHelpful] = useState(
    isLikedFlag(initialDeal?.is_liked),
  );
  const [helpfulCount, setHelpfulCount] = useState(
    Number(initialDeal?.total_likes) || 0,
  );

  const [comments, setComments] = useState(() =>
    Array.isArray(initialDeal?.comments) ? initialDeal.comments : [],
  );
  const [likedCommentIds, setLikedCommentIds] = useState({});
  const [replyingToCommentId, setReplyingToCommentId] = useState(null);
  const [replyMention, setReplyMention] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  const [commentInput, setCommentInput] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const commentInputRef = useRef(null);
  const scrollViewRef = useRef(null);
  const pendingCommentRef = useRef(null);
  const handledAddDealCommentRes = useRef(addDealCommentRes);
  const handledLikeDealCommentRes = useRef(likeDealCommentRes);
  const commentLikeSyncRef = useRef({});
  const commentLikeQueueRef = useRef([]);
  const inflightDealCommentLikeRef = useRef(null);
  const dealLikeSyncRef = useRef({});
  const dealLikeQueueRef = useRef([]);
  const inflightDealLikeRef = useRef(null);

  const [moreModalVisible, setMoreModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const isDeletingDealRef = useRef(false);

  useEffect(() => {
    if (route?.params?.deal || route?.params?.item) {
      const nextDeal = route?.params?.deal ?? route?.params?.item;
      setDeal(nextDeal);
      setIsHelpful(isLikedFlag(nextDeal?.is_liked));
      setHelpfulCount(Number(nextDeal?.total_likes) || 0);
      if (Array.isArray(nextDeal?.comments)) {
        setComments(nextDeal.comments);
      }
    }
  }, [route?.params?.deal, route?.params?.item]);

  useEffect(() => {
    if (
      !isDeletingDealRef.current ||
      !deleteDealRes ||
      deleteDealRes.status === CONST.RESPONSES.NULL
    ) {
      return;
    }

    if (deleteDealRes.status === CONST.RESPONSES.SUCCESS) {
      isDeletingDealRef.current = false;
      setDeleteModalVisible(false);
      ToastMessage.success(t(i18nKeys.TOAST.DEAL_DELETED), 3000);
      dispatch(clearDeleteDealRes());
      goBack();
    } else if (deleteDealRes.status === CONST.RESPONSES.FAILED) {
      isDeletingDealRef.current = false;
      setDeleteModalVisible(false);
      ToastMessage.error(t(i18nKeys.ERROR.DEAL_DELETE), 3000);
      dispatch(clearDeleteDealRes());
    }
  }, [deleteDealRes, dispatch]);

  useEffect(() => {
    if (!getDealCommentRes) return;

    const { status, response } = getDealCommentRes;
    console.log('Response: ', response);

    if (status === CONST.RESPONSES.SUCCESS) {
      setComments(response?.list);
    } else if (status === CONST.RESPONSES.FAILED) {
      ToastMessage.error('Failed to get comments', 25000);
      return;
    }
  }, [getDealCommentRes]);

  useEffect(() => {
    if (
      !addDealCommentRes ||
      handledAddDealCommentRes.current === addDealCommentRes
    ) {
      return;
    }
    handledAddDealCommentRes.current = addDealCommentRes;

    if (addDealCommentRes.status === CONST.RESPONSES.NULL) return;

    const pendingComment = pendingCommentRef.current;
    if (addDealCommentRes.status === CONST.RESPONSES.SUCCESS) {
      setIsSubmittingComment(false);
      setIsSubmittingReply(false);

      if (pendingComment) {
        const response = addDealCommentRes.response;
        const responseComment =
          response?.comment?.comment ??
          response?.data?.comment ??
          (typeof response?.comment === 'string' ? response.comment : null) ??
          (typeof response?.data === 'string' ? response.data : null);
        const responseDetails =
          response?.comment && typeof response.comment === 'object'
            ? response.comment
            : response?.data && typeof response.data === 'object'
            ? response.data
            : response && typeof response === 'object'
            ? response
            : {};
        const createdComment = {
          ...responseDetails,
          comment: responseComment || pendingComment.comment,
          created_at:
            response?.comment?.created_at ??
            response?.data?.created_at ??
            response?.created_at ??
            new Date().toISOString(),
          user_details: response?.comment?.user_details ??
            response?.data?.user_details ??
            response?.user_details ?? {
              full_name: 'You',
              profile_image: null,
            },
          replies: [],
        };

        if (pendingComment.parentCommentId != null) {
          setComments(prev =>
            prev.map(existingComment => {
              if (
                String(existingComment?.id) !==
                String(pendingComment.parentCommentId)
              ) {
                return existingComment;
              }
              const replies = Array.isArray(existingComment?.replies)
                ? existingComment.replies
                : Array.isArray(existingComment?.reply_comments)
                ? existingComment.reply_comments
                : [];
              return {
                ...existingComment,
                replies: [...replies, createdComment],
              };
            }),
          );
          setReplyingToCommentId(null);
          setReplyMention('');
          if (replyText.trim() === pendingComment.inputText) setReplyText('');
        } else {
          setComments(prev => [...prev, createdComment]);
          if (commentInput.trim() === pendingComment.inputText) {
            setCommentInput('');
          }
        }

        setTimeout(() => {
          scrollViewRef.current?.scrollToEnd({ animated: true });
        }, 100);
      }
      pendingCommentRef.current = null;
    } else if (addDealCommentRes.status === CONST.RESPONSES.FAILED) {
      setIsSubmittingComment(false);
      setIsSubmittingReply(false);
      pendingCommentRef.current = null;
      ToastMessage.error(
        addDealCommentRes.response?.message || 'Failed to add comment',
        3000,
      );
    }
  }, [addDealCommentRes, commentInput, replyText]);

  const mediaSlides = useMemo(() => {
    const rawList = Array.isArray(deal?.post_medias)
      ? deal.post_medias
      : Array.isArray(deal?.medias)
      ? deal.medias
      : [];

    const resolved = rawList
      .map((entry, idx) => {
        const uri = resolveMediaUri(
          entry?.media || entry?.media_url || entry?.thumbnail_image,
          mediaBaseUrl,
          config,
          'post_media',
        );
        if (!uri) return null;
        return {
          id: String(entry?.id ?? idx),
          uri,
        };
      })
      .filter(Boolean);

    if (resolved.length > 0) return resolved;

    return [{ id: 'placeholder', uri: null, isFallback: true }];
  }, [config, deal?.medias, deal?.post_medias, mediaBaseUrl]);

  const dealCardItem = useMemo(
    () => ({
      ...deal,
      is_local_deal: deal?.is_local_deal ?? 1,
      is_liked: isHelpful,
      total_likes: helpfulCount,
      post_medias: [],
      medias: [],
    }),
    [deal, helpfulCount, isHelpful],
  );

  const getAvatarSource = useCallback(
    profileImg => {
      const uri = resolveMediaUri(
        profileImg,
        mediaBaseUrl,
        config,
        'profile_image',
      );
      return uri ? { uri } : ICONS.PROFILE_PLACEHOLDER;
    },
    [config, mediaBaseUrl],
  );

  const handleCarouselScroll = useCallback(
    e => {
      const offsetX = e.nativeEvent?.contentOffset?.x ?? 0;
      const index = Math.round(offsetX / Math.max(screenWidth, 1));
      setActiveSlide(Math.max(0, Math.min(index, mediaSlides.length - 1)));
    },
    [mediaSlides.length, screenWidth],
  );

  const setDealLikeDisplay = useCallback(entry => {
    const optimisticDelta =
      entry.desiredLiked === entry.serverLiked
        ? 0
        : entry.desiredLiked
        ? 1
        : -1;
    setIsHelpful(entry.desiredLiked);
    setHelpfulCount(Math.max(0, entry.serverCount + optimisticDelta));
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

      inflightDealLikeRef.current = {
        dealId,
        sentLiked: entry.desiredLiked,
        requestId: `${Date.now()}-${Math.random().toString(36).slice(2)}`,
      };
      dispatch(
        likeBusinessDealReq({
          business_deal_id: entry.apiDealId,
          is_liked: entry.desiredLiked,
          request_id: inflightDealLikeRef.current.requestId,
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

  const handleToggleHelpful = useCallback(
    likeTarget => {
      const apiDealId =
        likeTarget?.id ??
        likeTarget?.business_deal_id ??
        deal?.id ??
        deal?.business_deal_id;
      if (apiDealId == null) return;

      const dealId = String(apiDealId);
      let entry = dealLikeSyncRef.current[dealId];
      if (!entry) {
        const serverLiked = isLikedFlag(
          likeTarget?.is_liked ?? deal?.is_liked ?? isHelpful,
        );
        entry = {
          apiDealId,
          serverLiked,
          desiredLiked: serverLiked,
          serverCount:
            Number(
              likeTarget?.total_likes ?? deal?.total_likes ?? helpfulCount,
            ) || 0,
          timer: null,
        };
        dealLikeSyncRef.current[dealId] = entry;
      }

      entry.desiredLiked = !entry.desiredLiked;
      setDealLikeDisplay(entry);

      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = setTimeout(
        () => flushDealLike(dealId),
        DEAL_LIKE_SYNC_DELAY_MS,
      );
    },
    [
      deal?.business_deal_id,
      deal?.id,
      deal?.is_liked,
      deal?.total_likes,
      flushDealLike,
      helpfulCount,
      isHelpful,
      setDealLikeDisplay,
    ],
  );

  useEffect(() => {
    if (!likeBusinessDealRes) return;

    const { status, response } = likeBusinessDealRes;

    if (
      status !== CONST.RESPONSES.SUCCESS &&
      status !== CONST.RESPONSES.FAILED
    ) {
      return;
    }

    // Ignore responses that belong to another screen's request
    const active = inflightDealLikeRef.current;
    if (
      !active ||
      String(response?.business_deal_id) !== String(active.dealId) ||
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
        setDealLikeDisplay(entry);

        if (
          entry.desiredLiked !== entry.serverLiked &&
          !entry.timer &&
          !dealLikeQueueRef.current.includes(active.dealId)
        ) {
          dealLikeQueueRef.current.push(active.dealId);
        }
      }
    } else if (status === CONST.RESPONSES.FAILED) {
      // Roll the heart and count back to the server state
      if (entry) {
        if (entry.timer) clearTimeout(entry.timer);
        entry.timer = null;
        entry.desiredLiked = entry.serverLiked;
        setDealLikeDisplay(entry);
      }
      ToastMessage.error(
        response?.message ||
          t(i18nKeys.ERROR.LIKE_FAILED) ||
          'Unable to like this deal.',
        2500,
      );
    }

    if (entry && entry.desiredLiked === entry.serverLiked && !entry.timer) {
      delete dealLikeSyncRef.current[active.dealId];
    }

    pumpDealLikeQueue();
  }, [dispatch, likeBusinessDealRes, pumpDealLikeQueue, setDealLikeDisplay]);

  useEffect(
    () => () => {
      Object.values(dealLikeSyncRef.current).forEach(entry => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
    },
    [],
  );

  const handleSharePress = useCallback(() => {
    ToastMessage.info(t(i18nKeys.LABELS.SHARE), 1500);
  }, []);

  const handleOpenMoreModal = useCallback(() => {
    setMoreModalVisible(true);
  }, []);

  const handleCloseMoreModal = useCallback(() => {
    setMoreModalVisible(false);
  }, []);

  const handleDeleteFromMore = useCallback(() => {
    setMoreModalVisible(false);
    setDeleteModalVisible(true);
  }, []);

  const handleConfirmDeleteDeal = useCallback(() => {
    const dealId = deal?.id ?? deal?.business_deal_id;
    if (dealId == null) {
      ToastMessage.error(t(i18nKeys.ERROR.DEAL_DELETE), 3000);
      setDeleteModalVisible(false);
      return;
    }
    isDeletingDealRef.current = true;
    dispatch(deleteDealReq({ business_deal_id: dealId, deal }));
  }, [deal, dispatch]);

  const setCommentLiked = useCallback((commentId, liked) => {
    setLikedCommentIds(prev => ({
      ...prev,
      [String(commentId)]: liked,
    }));
  }, []);

  const pumpDealCommentLikeQueue = useCallback(() => {
    if (inflightDealCommentLikeRef.current) return;

    while (commentLikeQueueRef.current.length > 0) {
      const commentId = commentLikeQueueRef.current.shift();
      const entry = commentLikeSyncRef.current[commentId];
      if (!entry) continue;

      if (entry.desiredLiked === entry.serverLiked) {
        if (!entry.timer) delete commentLikeSyncRef.current[commentId];
        continue;
      }

      inflightDealCommentLikeRef.current = {
        commentId,
        sentLiked: entry.desiredLiked,
      };
      dispatch(
        likeDealCommentReq({
          business_deal_comment_id: entry.apiCommentId,
        }),
      );
      return;
    }
  }, [dispatch]);

  const flushDealCommentLike = useCallback(
    commentId => {
      const entry = commentLikeSyncRef.current[commentId];
      if (!entry) return;
      entry.timer = null;

      if (inflightDealCommentLikeRef.current?.commentId === commentId) return;

      if (!commentLikeQueueRef.current.includes(commentId)) {
        commentLikeQueueRef.current.push(commentId);
      }
      pumpDealCommentLikeQueue();
    },
    [pumpDealCommentLikeQueue],
  );

  const handleToggleCommentLike = useCallback(
    commentItem => {
      const apiCommentId =
        commentItem?.id ?? commentItem?.business_deal_comment_id;
      if (apiCommentId == null) return;

      const commentId = String(apiCommentId);
      let entry = commentLikeSyncRef.current[commentId];
      if (!entry) {
        const current = isLikedFlag(commentItem?.is_liked);
        entry = {
          apiCommentId,
          serverLiked: current,
          desiredLiked: current,
          timer: null,
        };
        commentLikeSyncRef.current[commentId] = entry;
      }

      entry.desiredLiked = !entry.desiredLiked;
      setCommentLiked(commentId, entry.desiredLiked);

      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = setTimeout(
        () => flushDealCommentLike(commentId),
        COMMENT_LIKE_SYNC_DELAY_MS,
      );
    },
    [flushDealCommentLike, setCommentLiked],
  );

  useEffect(() => {
    if (
      !likeDealCommentRes ||
      likeDealCommentRes === handledLikeDealCommentRes.current
    ) {
      return;
    }
    handledLikeDealCommentRes.current = likeDealCommentRes;

    const { status } = likeDealCommentRes;
    if (
      status !== CONST.RESPONSES.SUCCESS &&
      status !== CONST.RESPONSES.FAILED
    ) {
      return;
    }

    const active = inflightDealCommentLikeRef.current;
    inflightDealCommentLikeRef.current = null;
    const entry = active ? commentLikeSyncRef.current[active.commentId] : null;

    if (active && entry) {
      if (status === CONST.RESPONSES.SUCCESS) {
        entry.serverLiked = active.sentLiked;
        if (
          entry.desiredLiked !== entry.serverLiked &&
          !entry.timer &&
          !commentLikeQueueRef.current.includes(active.commentId)
        ) {
          commentLikeQueueRef.current.push(active.commentId);
        }
      } else {
        if (entry.timer) clearTimeout(entry.timer);
        entry.timer = null;
        entry.desiredLiked = entry.serverLiked;
        setCommentLiked(active.commentId, entry.serverLiked);
        ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      }

      if (entry.desiredLiked === entry.serverLiked && !entry.timer) {
        delete commentLikeSyncRef.current[active.commentId];
      }
    }

    pumpDealCommentLikeQueue();
  }, [likeDealCommentRes, pumpDealCommentLikeQueue, setCommentLiked]);

  useEffect(
    () => () => {
      Object.values(commentLikeSyncRef.current).forEach(entry => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
    },
    [],
  );

  const handleReplyPress = useCallback(commentItem => {
    const commentId = String(commentItem?.id ?? '');
    if (!commentId) return;
    setReplyingToCommentId(prev => (prev === commentId ? null : commentId));
    setReplyMention(commentItem?.user_details?.full_name || '');
    setReplyText('');
  }, []);

  const handleSubmitInlineReply = useCallback(() => {
    const trimmed = replyText.trim();
    if (
      !trimmed ||
      !replyingToCommentId ||
      isSubmittingReply ||
      isSubmittingComment
    ) {
      return;
    }

    setIsSubmittingReply(true);
    const formattedComment = replyMention
      ? `@${replyMention} ${trimmed}`
      : trimmed;
    const businessDealId = deal?.id ?? deal?.business_deal_id;
    if (businessDealId == null) {
      setIsSubmittingReply(false);
      ToastMessage.error('Unable to identify this deal', 3000);
      return;
    }

    pendingCommentRef.current = {
      comment: formattedComment,
      inputText: trimmed,
      parentCommentId: replyingToCommentId,
    };
    Keyboard.dismiss();
    dispatch(
      addDealCommentReq({
        business_deal_id: businessDealId,
        comment: formattedComment,
        parent_comment_id: replyingToCommentId,
        media_files: [],
      }),
    );
  }, [
    deal?.business_deal_id,
    deal?.id,
    dispatch,
    isSubmittingComment,
    isSubmittingReply,
    replyMention,
    replyText,
    replyingToCommentId,
  ]);

  const renderReplyItem = useCallback(
    reply => (
      <View key={String(reply?.id)} style={styles.replyRow}>
        <Image
          source={getAvatarSource(reply?.user_details?.profile_image)}
          resizeMode="cover"
          style={styles.replyAvatar}
        />
        <View style={styles.replyBody}>
          <Text style={styles.replyAuthor} numberOfLines={1}>
            {reply?.user_details?.full_name || 'User'}
          </Text>
          {reply?.comment ? (
            <Text style={styles.replyText}>{reply.comment}</Text>
          ) : null}
        </View>
      </View>
    ),
    [getAvatarSource],
  );

  const handlePostTopComment = useCallback(() => {
    const trimmed = commentInput.trim();
    if (!trimmed || isSubmittingComment || isSubmittingReply) return;

    const businessDealId = deal?.id ?? deal?.business_deal_id;
    if (businessDealId == null) {
      ToastMessage.error('Unable to identify this deal', 3000);
      return;
    }

    setIsSubmittingComment(true);
    Keyboard.dismiss();
    pendingCommentRef.current = {
      comment: trimmed,
      inputText: trimmed,
      parentCommentId: null,
    };
    dispatch(
      addDealCommentReq({
        business_deal_id: businessDealId,
        comment: trimmed,
        media_files: [],
      }),
    );
  }, [
    commentInput,
    deal?.business_deal_id,
    deal?.id,
    dispatch,
    isSubmittingComment,
    isSubmittingReply,
  ]);

  const renderCarouselSlide = useCallback(
    ({ item }) => {
      if (item?.isFallback || !item?.uri) {
        return (
          <Image
            source={IMAGES.NO_BUSINESS}
            resizeMode="cover"
            style={{ width: screenWidth, height: METRICS.s(250) }}
          />
        );
      }
      return (
        <FastImage
          source={{ uri: item.uri, cache: 'immutable' }}
          resizeMode={FastImage.resizeMode.cover}
          style={{ width: screenWidth, height: METRICS.s(250) }}
        />
      );
    },
    [screenWidth],
  );

  const canSubmitComment =
    Boolean(commentInput.trim()) && !isSubmittingComment && !isSubmittingReply;
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" translucent />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        <ScrollView
          ref={scrollViewRef}
          style={styles.flex}
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          showsVerticalScrollIndicator={false}
        >
          {/* Top Hero Media Carousel + Floating Header */}
          <View style={styles.heroContainer}>
            <FlatList
              data={mediaSlides}
              keyExtractor={item => item.id}
              renderItem={renderCarouselSlide}
              horizontal
              pagingEnabled
              showsHorizontalScrollIndicator={false}
              onMomentumScrollEnd={handleCarouselScroll}
            />

            <View style={[styles.heroOverlay, StyleSheet.absoluteFill]} />

            <View
              style={[
                styles.heroHeader,
                { paddingTop: insets.top + METRICS.ms(6) },
              ]}
            >
              <TouchableOpacity
                onPress={goBack}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.heroIconBtn}
              >
                <Image
                  source={ICONS.BACK_WHITE}
                  resizeMode="contain"
                  style={styles.heroIcon}
                />
              </TouchableOpacity>

              <Text style={styles.heroTitle} numberOfLines={1}>
                {t(i18nKeys.HEADERS.DEAL_DETAILS || 'Deal Details')}
              </Text>

              <TouchableOpacity
                onPress={() => setDeleteModalVisible(true)}
                hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                style={styles.heroIconBtn}
              >
                <Image
                  source={ICONS.DELETE_DEAL}
                  resizeMode="contain"
                  style={styles.heroIcon}
                />
              </TouchableOpacity>
            </View>

            {mediaSlides.length > 1 ? (
              <View style={styles.paginationRow}>
                {mediaSlides.map((slide, idx) => {
                  const isActive = idx === activeSlide;
                  return (
                    <View
                      key={slide.id}
                      style={[
                        styles.paginationDot,
                        isActive && styles.paginationDotActive,
                      ]}
                    />
                  );
                })}
              </View>
            ) : null}
          </View>

          {/* Deal Summary PostCard */}
          <View style={styles.dealCardWrap}>
            <PostCard
              item={dealCardItem}
              mediaBaseUrl={mediaBaseUrl}
              config={config}
              onHelpfulPress={handleToggleHelpful}
              //onCommentPress={handleFocusCommentComposer}
              onSharePress={handleSharePress}
              onMorePress={handleOpenMoreModal}
            />
          </View>

          <View style={styles.commentsSection}>
            <Text style={styles.commentsHeading}>
              {t(i18nKeys.HEADERS.COMMENTS)}
            </Text>

            {comments.length === 0 ? (
              <Text style={styles.emptyCommentsText}>
                {t(i18nKeys.TEXTS.NO_COMMENT)}
              </Text>
            ) : (
              comments.map(comment => {
                const commentId = String(comment?.id ?? '');
                return (
                  <CommentItem
                    key={commentId}
                    item={comment}
                    isLiked={
                      likedCommentIds[commentId] ??
                      isLikedFlag(comment?.is_liked)
                    }
                    onToggleLike={handleToggleCommentLike}
                    onReplyPress={handleReplyPress}
                    getAvatarSource={getAvatarSource}
                    formatCommentTimestamp={formatCommentTimestamp}
                    renderReplyItem={renderReplyItem}
                    isReplyingHere={replyingToCommentId === commentId}
                    replyMention={replyMention}
                    replyText={replyText}
                    onChangeReplyText={setReplyText}
                    onSubmitInlineReply={handleSubmitInlineReply}
                    isSubmittingReply={isSubmittingReply}
                  />
                );
              })
            )}
          </View>
        </ScrollView>

        <View
          style={[
            styles.composerContainer,
            {
              paddingBottom: keyboardVisible
                ? METRICS.ms(8)
                : Math.max(insets.bottom, METRICS.ms(10)),
            },
          ]}
        >
          <View style={styles.inputPill}>
            <TextInput
              ref={commentInputRef}
              value={commentInput}
              onChangeText={setCommentInput}
              placeholder={t(i18nKeys.PLACEHOLDERS.WRITE_COMMENT)}
              placeholderTextColor={COLORS.TEXT_SECONDARY}
              style={styles.textInput}
              multiline
              scrollEnabled
              textAlignVertical="top"
              maxLength={500}
            />
            <ImageBackground
              source={IMAGES.COMMENT_BOX}
              resizeMode="cover"
              style={[
                styles.submitButtonBg,
                !canSubmitComment && styles.submitButtonDisabled,
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handlePostTopComment}
                disabled={!canSubmitComment}
                style={styles.submitButton}
              >
                {isSubmittingComment ? (
                  <Loader color={COLORS.WHITE} size="small" />
                ) : (
                  <>
                    <Image
                      source={ICONS.COMMENT}
                      resizeMode="contain"
                      style={styles.submitIcon}
                    />
                    <Text style={styles.submitButtonText} numberOfLines={1}>
                      {t(i18nKeys.LABELS.COMMENT)}
                    </Text>
                  </>
                )}
              </TouchableOpacity>
            </ImageBackground>
          </View>
        </View>
      </KeyboardAvoidingView>

      <MoreModal
        visible={moreModalVisible}
        post={deal}
        isUser
        onClose={handleCloseMoreModal}
        onDeletePress={handleDeleteFromMore}
      />

      <DestructiveModal
        visible={deleteModalVisible}
        icon={ICONS.DELETE_POST_MODAL}
        title={t(i18nKeys.TEXTS.DELETE_DEAL_CONFIRM)}
        onCancel={() => setDeleteModalVisible(false)}
        onAction={handleConfirmDeleteDeal}
        actionText={t(i18nKeys.BUTTONS.DELETE)}
      />
    </View>
  );
};

export default DealDetails;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  screen: {
    flex: 1,
    backgroundColor: COLORS.WHITE,
  },
  scrollContent: {
    flexGrow: 1,
    paddingBottom: METRICS.ms(20),
  },
  heroContainer: {
    position: 'relative',
    height: METRICS.s(250),
    backgroundColor: COLORS.TEXT_DARK,
  },
  heroOverlay: {
    backgroundColor: COLORS.MODAL_OVERLAY,
    pointerEvents: 'none',
  },
  heroHeader: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    paddingHorizontal: METRICS.ms(16),
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  heroIconBtn: {
    width: METRICS.s(36),
    height: METRICS.s(36),
    alignItems: 'center',
    justifyContent: 'center',
  },
  heroIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  heroTitle: {
    flex: 1,
    textAlign: 'center',
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs17,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  paginationRow: {
    position: 'absolute',
    bottom: METRICS.ms(28),
    left: 0,
    right: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: METRICS.ms(6),
  },
  paginationDot: {
    width: METRICS.s(6),
    height: METRICS.s(6),
    borderRadius: 999,
    backgroundColor: COLORS.WHITE,
    opacity: 0.75,
  },
  paginationDotActive: {
    width: METRICS.s(18),
    opacity: 1,
    backgroundColor: COLORS.PRIMARY,
  },
  dealCardWrap: {
    marginTop: -METRICS.s(20),
    paddingHorizontal: METRICS.ms(14),
    zIndex: 2,
  },
  commentsSection: {
    paddingHorizontal: METRICS.ms(16),
    paddingTop: METRICS.ms(6),
  },
  commentsHeading: {
    fontSize: Typography.fontSizes.fs15,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(4),
  },
  emptyCommentsText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    paddingVertical: METRICS.ms(16),
  },
  replyRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: METRICS.ms(10),
  },
  replyAvatar: {
    width: METRICS.s(32),
    height: METRICS.s(32),
    borderRadius: 999,
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  replyBody: {
    flex: 1,
  },
  replyAuthor: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  replyText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(17),
    marginTop: METRICS.ms(2),
  },
  composerContainer: {
    paddingHorizontal: METRICS.ms(14),
    paddingTop: METRICS.ms(8),
  },
  inputPill: {
    maxHeight: METRICS.ms(80),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.LIGHT_BLUE_10,
    borderRadius: METRICS.ms(16),
    paddingLeft: METRICS.ms(16),
    paddingRight: METRICS.ms(2),
    paddingVertical: METRICS.ms(2),
    gap: METRICS.ms(8),
  },
  textInput: {
    flex: 1,
    maxHeight: METRICS.s(84),
    paddingVertical: METRICS.ms(4),
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  submitButtonBg: {
    minWidth: METRICS.s(100),
    height: METRICS.s(45),
    borderRadius: METRICS.ms(16),
    overflow: 'hidden',
    alignItems: 'center',
    justifyContent: 'center',
  },
  submitButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(12),
    gap: METRICS.ms(6),
  },
  submitButtonDisabled: {
    opacity: 0.5,
    tintColor: COLORS.GRAY,
  },
  submitIcon: {
    width: METRICS.s(15),
    height: METRICS.s(15),
    tintColor: COLORS.WHITE,
  },
  submitButtonText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
});
