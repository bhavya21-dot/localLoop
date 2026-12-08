import {
  StyleSheet,
  Text,
  View,
  Image,
  Keyboard,
  TouchableOpacity,
  ScrollView,
  TextInput,
  KeyboardAvoidingView,
  FlatList,
  StatusBar,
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
import {
  clearDeleteDealRes,
  deleteDealReq,
} from '../../../Redux/Slices/BusinessSlice';
import { t } from 'i18next';
import { PostCard, CommentItem } from '../../../Components/RenderItems';
import { MoreModal, DestructiveModal } from '../../../Components/Modals';
import { i18nKeys } from '../../../i18n/locales/keys';
import { goBack, ToastMessage, resolveMediaUri } from '../../../Helpers';

const DealDetails = ({ route }) => {
  const insets = useSafeAreaInsets();
  const screenWidth = METRICS.screenWidth;
  const dispatch = useDispatch();

  const { masterDetails } = useSelector(state => state.auth);
  const { deleteDealRes } = useSelector(state => state.business);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;
  const config = masterData?.config;

  const initialDeal = route?.params?.deal;
  const [deal, setDeal] = useState(initialDeal);
  const [activeSlide, setActiveSlide] = useState(0);
  const [isHelpful, setIsHelpful] = useState(Boolean(initialDeal?.is_liked));
  const [helpfulCount, setHelpfulCount] = useState(
    Number(initialDeal?.total_likes) || 0,
  );

  // Comments state (seed from deal if present)
  const [comments, setComments] = useState(() =>
    Array.isArray(initialDeal?.comments) ? initialDeal.comments : [],
  );
  const [likedCommentIds, setLikedCommentIds] = useState({});
  const [replyingToCommentId, setReplyingToCommentId] = useState(null);
  const [replyMention, setReplyMention] = useState('');
  const [replyText, setReplyText] = useState('');
  const [isSubmittingReply, setIsSubmittingReply] = useState(false);

  // Bottom composer state
  const [commentInput, setCommentInput] = useState('');
  const [isSubmittingComment, setIsSubmittingComment] = useState(false);
  const commentInputRef = useRef(null);
  const scrollViewRef = useRef(null);

  // More & Delete modal state
  const [moreModalVisible, setMoreModalVisible] = useState(false);
  const [deleteModalVisible, setDeleteModalVisible] = useState(false);
  const isDeletingDealRef = useRef(false);

  useEffect(() => {
    if (route?.params?.deal || route?.params?.item) {
      const nextDeal = route?.params?.deal ?? route?.params?.item;
      setDeal(nextDeal);
      setIsHelpful(Boolean(nextDeal?.is_liked));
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

  const handleToggleHelpful = useCallback(() => {
    setIsHelpful(prev => {
      const next = !prev;
      setHelpfulCount(c => Math.max(0, c + (next ? 1 : -1)));
      return next;
    });
  }, []);

  const handleFocusCommentComposer = useCallback(() => {
    setReplyingToCommentId(null);
    setTimeout(() => {
      commentInputRef.current?.focus();
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, []);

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
    dispatch(deleteDealReq({ business_deal_id: dealId }));
  }, [deal?.business_deal_id, deal?.id, dispatch]);

  const handleToggleCommentLike = useCallback(commentItem => {
    const commentId = String(commentItem?.id ?? '');
    if (!commentId) return;
    setLikedCommentIds(prev => ({
      ...prev,
      [commentId]: !prev[commentId],
    }));
  }, []);

  const handleReplyPress = useCallback(commentItem => {
    const commentId = String(commentItem?.id ?? '');
    if (!commentId) return;
    setReplyingToCommentId(prev => (prev === commentId ? null : commentId));
    setReplyMention(commentItem?.user_details?.full_name || '');
    setReplyText('');
  }, []);

  const handleSubmitInlineReply = useCallback(() => {
    const trimmed = replyText.trim();
    if (!trimmed || !replyingToCommentId || isSubmittingReply) return;

    setIsSubmittingReply(true);
    const formattedComment = replyMention
      ? `@${replyMention} ${trimmed}`
      : trimmed;

    const newReply = {
      id: `reply-${Date.now()}`,
      comment: formattedComment,
      created_at: new Date().toISOString(),
      user_details: {
        full_name: 'You',
        profile_image: null,
      },
    };

    setComments(prev =>
      prev.map(c => {
        if (String(c?.id) !== String(replyingToCommentId)) return c;
        const existingReplies = Array.isArray(c?.replies)
          ? c.replies
          : Array.isArray(c?.reply_comments)
          ? c.reply_comments
          : [];
        return {
          ...c,
          replies: [...existingReplies, newReply],
        };
      }),
    );

    setReplyText('');
    setReplyMention('');
    setReplyingToCommentId(null);
    setIsSubmittingReply(false);
  }, [isSubmittingReply, replyMention, replyText, replyingToCommentId]);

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
    if (!trimmed || isSubmittingComment) return;

    setIsSubmittingComment(true);
    Keyboard.dismiss();

    const createdComment = {
      id: `comment-${Date.now()}`,
      comment: trimmed,
      created_at: new Date().toISOString(),
      user_details: {
        full_name: 'You',
        profile_image: null,
      },
      replies: [],
    };

    setComments(prev => [...prev, createdComment]);
    setCommentInput('');
    setIsSubmittingComment(false);

    setTimeout(() => {
      scrollViewRef.current?.scrollToEnd({ animated: true });
    }, 100);
  }, [commentInput, isSubmittingComment]);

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

  const canSubmitComment = Boolean(commentInput.trim()) && !isSubmittingComment;
  return (
    <View style={styles.screen}>
      <StatusBar barStyle="light-content" translucent />

      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}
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
              onCommentPress={handleFocusCommentComposer}
              onSharePress={handleSharePress}
              onMorePress={handleOpenMoreModal}
            />
          </View>

          <View style={styles.commentsSection}>
            <Text style={styles.commentsHeading}>
              {t(i18nKeys.LABELS.COMMENTS || 'Comments')}
            </Text>

            {comments.length === 0 ? (
              <Text style={styles.emptyCommentsText}>
                {t(i18nKeys.TEXTS.NO_COMMENTS || 'No comments yet.')}
              </Text>
            ) : (
              comments.map(comment => {
                const commentId = String(comment?.id ?? '');
                return (
                  <CommentItem
                    key={commentId}
                    item={comment}
                    isLiked={Boolean(likedCommentIds[commentId])}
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
            styles.composerBar,
            { paddingBottom: Math.max(insets.bottom, METRICS.ms(10)) },
          ]}
        >
          <View style={styles.composerPill}>
            <TextInput
              ref={commentInputRef}
              value={commentInput}
              onChangeText={setCommentInput}
              placeholder="Write comment here..."
              placeholderTextColor={COLORS.TEXT_SECONDARY}
              style={styles.composerInput}
              multiline
              maxLength={500}
              returnKeyType="send"
              onSubmitEditing={handlePostTopComment}
            />

            <TouchableOpacity
              activeOpacity={0.85}
              onPress={handlePostTopComment}
              disabled={!canSubmitComment}
              style={[
                styles.composerSubmitBtn,
                !canSubmitComment && styles.composerSubmitBtnDisabled,
              ]}
            >
              <Image
                source={ICONS.COMMENT_POST}
                resizeMode="contain"
                style={styles.composerBtnIcon}
              />
              <Text style={styles.composerSubmitText}>
                {t(i18nKeys.LABELS.COMMENT || 'Comment')}
              </Text>
            </TouchableOpacity>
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
    fontFamily: Typography.fontFamily.Primary.SemiBold,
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
  composerBar: {
    paddingHorizontal: METRICS.ms(14),
    paddingTop: METRICS.ms(6),
    backgroundColor: COLORS.WHITE,
    borderTopWidth: StyleSheet.hairlineWidth,
    borderTopColor: COLORS.BORDER,
  },
  composerPill: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.LIGHT_BLUE_10,
    borderRadius: METRICS.ms(18),
    paddingLeft: METRICS.ms(16),
    paddingRight: METRICS.ms(6),
    paddingVertical: METRICS.ms(6),
    minHeight: METRICS.s(54),
    gap: METRICS.ms(10),
  },
  composerInput: {
    flex: 1,
    maxHeight: METRICS.s(84),
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    paddingVertical: METRICS.ms(4),
  },
  composerSubmitBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.PRIMARY,
    borderRadius: METRICS.ms(14),
    paddingHorizontal: METRICS.ms(16),
    height: METRICS.s(42),
    gap: METRICS.ms(6),
  },
  composerSubmitBtnDisabled: {
    opacity: 0.45,
  },
  composerBtnIcon: {
    width: METRICS.s(15),
    height: METRICS.s(15),
    tintColor: COLORS.WHITE,
  },
  composerSubmitText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
