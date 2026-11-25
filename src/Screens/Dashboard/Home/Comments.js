import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  ImageBackground,
  ActivityIndicator,
  FlatList,
  Image,
  Keyboard,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useDispatch, useSelector } from 'react-redux';
import { useTranslation } from 'react-i18next';
import { CommentsSkeleton } from '../../../Components/Common';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { i18nKeys } from '../../../i18n/locales/keys';
import { resolveMediaUri, goBack, navigate } from '../../../Helpers';
import {
  getPostCommentReq,
  likeCommentReq,
  postCommentRequest,
} from '../../../Redux/Slices/HomeSlice';
import { CommentItem } from '../../../Components/RenderItems';

/* ----------------------------------------------------------------
FORMATTING & CACHE STORAGE
-------------------------------------------------------------------*/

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

// Per-post cache (module level, survives screen unmounts). Lets a post that was
// opened before show its comments instantly while page 1 refreshes silently.
// It is keyed by postId, so one post's comments can never show under another.
const commentsCache = new Map();

const Comments = ({ route, navigation }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  const { masterDetails } = useSelector(state => state.auth);
  const { commentRes, addCommentRes, likeCommentRes } = useSelector(
    state => state.home,
  );

  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;
  const config = masterData?.config;

  const postId = route?.params?.id;

  const [commentsList, setCommentsList] = useState([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [totalCount, setTotalCount] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [likedIds, setLikedIds] = useState({});
  const [lastLikedId, setLastLikedId] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachedMediaFiles, setAttachedMediaFiles] = useState([]);
  const handledAddCommentRes = useRef(addCommentRes);

  // Always holds the commentRes of the latest render
  const commentResRef = useRef(commentRes);
  commentResRef.current = commentRes;
  // The last commentRes object we have already fetched.
  const handledCommentRes = useRef(commentRes);
  // postId whose first page has already been requested.
  const fetchedPostIdRef = useRef(null);
  // Same idea for like responses.
  const handledLikeRes = useRef(likeCommentRes);

  // Latest list.
  const commentsListRef = useRef(commentsList);
  commentsListRef.current = commentsList;

  /* ----------------------------------------------------------------
FETCH COMMENTS / PAGINATION
------------------------------------------------------------------- */

  const fetchCommentsPage = useCallback(
    (pageNum = 1) => {
      if (!postId) return;
      if (pageNum === 1) {
        if (commentsListRef.current.length === 0) setIsLoading(true);
      } else {
        setIsLoadingMore(true);
      }

      dispatch(getPostCommentReq({ post_id: postId, page: String(pageNum) }));
    },
    [dispatch, postId],
  );

  useLayoutEffect(() => {
    const cached = postId != null ? commentsCache.get(String(postId)) : null;
    const cachedList = cached?.list ?? [];
    const cachedLikes = {};
    cachedList.forEach(c => {
      if (c?.id != null) cachedLikes[c.id] = Boolean(c?.is_liked);
    });

    setCommentsList(cachedList);
    setCurrentPage(cached?.page ?? 1);
    setTotalCount(cached?.total ?? 0);
    setLikedIds(cachedLikes);
    setLastLikedId(null);
    setReplyingTo(null);
    // Cached post: show it right away -- New post: loader.
    setIsLoading(cachedList.length === 0);
    setIsLoadingMore(false);

    if (!postId) {
      fetchedPostIdRef.current = null;
      setIsLoading(false);
      return;
    }

    if (fetchedPostIdRef.current === postId) return;
    fetchedPostIdRef.current = postId;

    /* Whatever commentRes is in Redux right now belongs to a previous post/screen:
    mark it as handled so the response effect never applies it to this post. */
    handledCommentRes.current = commentResRef.current;

    dispatch(getPostCommentReq({ post_id: postId, page: '1' }));
  }, [dispatch, postId]);

  /* ----------------------------------------------------------------
REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  useEffect(() => {
    if (!commentRes || commentRes === handledCommentRes.current) return;

    const { status, response } = commentRes;

    if (status === CONST.RESPONSES.NULL) {
      return;
    }
    handledCommentRes.current = commentRes;

    const payload = response?.data ?? response;

    if (
      payload?.post_id != null &&
      String(payload.post_id) !== String(postId)
    ) {
      return;
    }

    if (status === CONST.RESPONSES.SUCCESS) {
      const incomingList = payload?.list ?? [];
      const resPage = Number(payload?.current_page ?? 1);
      const resTotal = Number(payload?.total_count ?? incomingList.length);

      const nextList =
        resPage === 1
          ? incomingList
          : [...commentsListRef.current, ...incomingList];
      setCommentsList(nextList);
      if (postId != null) {
        commentsCache.set(String(postId), {
          list: nextList,
          page: resPage,
          total: resTotal,
        });
      }
      setCurrentPage(resPage);
      setTotalCount(resTotal);

      const initialLikes = {};
      incomingList.forEach(c => {
        if (c?.id != null) {
          initialLikes[c.id] = Boolean(c?.is_liked);
        }
      });
      setLikedIds(prev =>
        resPage === 1 ? initialLikes : { ...prev, ...initialLikes },
      );

      setIsLoading(false);
      setIsLoadingMore(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [commentRes, postId]);

  const handleLoadMore = useCallback(() => {
    if (
      isLoading ||
      isLoadingMore ||
      commentsList.length === 0 ||
      commentsList.length >= totalCount
    ) {
      return;
    }
    fetchCommentsPage(currentPage + 1);
  }, [
    commentsList.length,
    currentPage,
    fetchCommentsPage,
    isLoading,
    isLoadingMore,
    totalCount,
  ]);

  /* ----------------------------------------------------------------
LIKE A COMMENT
------------------------------------------------------------------- */

  const handleToggleLike = useCallback(
    commentItem => {
      const id = Number(commentItem?.id);
      if (!id) return;

      setLastLikedId(id);
      setLikedIds(prev => ({
        ...prev,
        [id]: !prev[id],
      }));

      dispatch(
        likeCommentReq({
          comment_id: id,
        }),
      );
    },
    [dispatch],
  );

  useEffect(() => {
    // Only react to a NEW like response.
    if (!likeCommentRes || likeCommentRes === handledLikeRes.current) return;
    handledLikeRes.current = likeCommentRes;

    const { status } = likeCommentRes;

    if (status === CONST.RESPONSES.FAILED && lastLikedId != null) {
      setLikedIds(prev => ({
        ...prev,
        [lastLikedId]: !prev[lastLikedId],
      }));
      setLastLikedId(null);
    }
  }, [lastLikedId, likeCommentRes]);

  /* ----------------------------------------------------------------
REPLY & ADD A COMMENT
------------------------------------------------------------------- */

  const handleReplyPress = useCallback(commentItem => {
    const name = commentItem?.user_details?.full_name || 'User';
    setReplyingTo({
      id: commentItem?.id,
      name,
    });
    setCommentText(prev => {
      const prefix = `@${name} `;
      return prev.startsWith(prefix) ? prev : `${prefix}${prev}`;
    });
  }, []);

  const handleCancelReply = useCallback(() => {
    setReplyingTo(null);
  }, []);

  const handleSubmitComment = useCallback(() => {
    const trimmed = commentText.trim();
    if (!trimmed || !postId || isSubmitting) return;

    const payload = {
      post_id: postId,
      comment: trimmed,
      media_files: attachedMediaFiles,
    };

    if (replyingTo?.id != null) {
      payload.parent_comment_id = replyingTo.id;
    }

    setIsSubmitting(true);
    Keyboard.dismiss();
    dispatch(postCommentRequest(payload));
  }, [
    attachedMediaFiles,
    commentText,
    dispatch,
    isSubmitting,
    postId,
    replyingTo,
  ]);

  useEffect(() => {
    if (!addCommentRes || handledAddCommentRes.current === addCommentRes)
      return;
    handledAddCommentRes.current = addCommentRes;

    const { status } = addCommentRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      setIsSubmitting(false);
      setCommentText('');
      setReplyingTo(null);
      setAttachedMediaFiles([]);
      fetchCommentsPage(1);
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsSubmitting(false);
    }
  }, [fetchCommentsPage, addCommentRes]);

  /* ----------------------------------------------------------------
NAVIGATION / RENDER ITEMS
------------------------------------------------------------------- */

  const handleBackPress = useCallback(() => {
    if (navigation?.canGoBack?.()) {
      goBack();
    } else {
      navigate(CONST.SCREENS.DASHBOARD.HOME);
    }
  }, [navigation]);

  const getAvatarSource = useCallback(
    profileImg => {
      const uri = resolveMediaUri(
        profileImg,
        mediaBaseUrl,
        config,
        'profile_image',
      );
      if (uri) return { uri };
      return ICONS.PROFILE_SELECTED;
    },
    [config, mediaBaseUrl],
  );

  const renderReplyItem = useCallback(
    reply => {
      const replyAuthor = reply?.user_details?.full_name || 'User';
      return (
        <View key={String(reply?.id)} style={styles.replyRow}>
          <Image
            source={getAvatarSource(reply?.user_details?.profile_image)}
            resizeMode="cover"
            style={styles.replyAvatar}
          />
          <View style={styles.replyContent}>
            <Text style={styles.replyAuthor} numberOfLines={1}>
              {replyAuthor}
            </Text>
            <Text style={styles.replyBody}>{reply?.comment || ''}</Text>
          </View>
        </View>
      );
    },
    [getAvatarSource],
  );

  const renderCommentItem = useCallback(
    ({ item }) => {
      const isLiked = Boolean(likedIds[item?.id] ?? item?.is_liked);

      return (
        <CommentItem
          item={item}
          isLiked={isLiked}
          onToggleLike={handleToggleLike}
          onReplyPress={handleReplyPress}
          getAvatarSource={getAvatarSource}
          formatCommentTimestamp={formatCommentTimestamp}
          renderReplyItem={renderReplyItem}
        />
      );
    },
    [
      likedIds,
      handleToggleLike,
      handleReplyPress,
      getAvatarSource,
      renderReplyItem,
    ],
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : undefined}
    >
      <View
        style={[
          styles.container,
          { paddingTop: Math.max(insets.top, METRICS.ms(12)) },
        ]}
      >
        <View style={styles.header}>
          <TouchableOpacity
            activeOpacity={0.75}
            onPress={handleBackPress}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
            style={styles.headerSideBtn}
          >
            <Image
              source={ICONS.BACK_BLACK}
              resizeMode="contain"
              style={styles.backIcon}
            />
          </TouchableOpacity>
          <Text style={styles.headerTitle} numberOfLines={1}>
            {t(i18nKeys.HEADERS.COMMENTS)}
          </Text>
          <View style={styles.headerSideBtn} />
        </View>
        {isLoading ? (
          <CommentsSkeleton />
        ) : (
          <FlatList
            data={commentsList}
            keyExtractor={(item, index) => String(item?.id ?? index)}
            renderItem={renderCommentItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.rowDivider} />}
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.footerLoader}>
                  <ActivityIndicator size="small" color={COLORS.PRIMARY} />
                </View>
              ) : null
            }
            ListEmptyComponent={
              <View style={styles.emptyState}>
                <Text style={styles.emptyTitle}>
                  {t(i18nKeys.TEXTS.NO_COMMENT)}
                </Text>
                <Text style={styles.emptySubtitle}>
                  {t(i18nKeys.TEXTS.ADD_COMMENT)}
                </Text>
              </View>
            }
          />
        )}
        <View
          style={[
            styles.composerContainer,
            { paddingBottom: Math.max(insets.bottom, METRICS.ms(12)) },
          ]}
        >
          {replyingTo ? (
            <View style={styles.replyBanner}>
              <Text style={styles.replyBannerText} numberOfLines={1}>
                Replying to {replyingTo.name}
              </Text>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={handleCancelReply}
                hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              >
                <Text style={styles.replyBannerCancel}>✕</Text>
              </TouchableOpacity>
            </View>
          ) : null}
          <View style={styles.inputPill}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder={t(i18nKeys.PLACEHOLDERS.WRITE_COMMENT)}
              placeholderTextColor={COLORS.TEXT_SECONDARY}
              style={styles.textInput}
              multiline
              textAlign="top"
              maxLength={500}
            />
            <ImageBackground
              source={IMAGES.COMMENT_BOX}
              resizeMode="cover"
              style={[!commentText.trim() && styles.submitButtonDisabled]}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={handleSubmitComment}
                disabled={!commentText.trim() || isSubmitting}
                style={[
                  styles.submitButton,
                  !commentText.trim() && styles.submitButtonDisabled,
                ]}
              >
                <Image
                  source={ICONS.COMMENT}
                  resizeMode="contain"
                  style={styles.submitIcon}
                />

                <Text style={styles.submitButtonText}>
                  {t(i18nKeys.LABELS.COMMENT)}
                </Text>
              </TouchableOpacity>
            </ImageBackground>
          </View>
        </View>
      </View>
    </KeyboardAvoidingView>
  );
};

export default Comments;

const styles = StyleSheet.create({
  flex: {
    flex: 1,
  },
  container: {
    flex: 1,
  },
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(16),
    marginTop: METRICS.ms(-5),
  },
  headerSideBtn: {
    width: METRICS.s(36),
    height: METRICS.s(36),
    alignItems: 'flex-start',
    justifyContent: 'center',
  },
  backIcon: {
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  headerTitle: {
    flex: 1,
    textAlign: 'center',
    fontSize: Typography.fontSizes.fs18,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  listContent: {
    flexGrow: 1,
    paddingHorizontal: METRICS.ms(16),
    paddingTop: METRICS.ms(6),
    paddingBottom: METRICS.ms(16),
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
  },
  commentCard: {
    paddingVertical: METRICS.ms(14),
  },
  commentMainRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: METRICS.ms(12),
  },
  commentAvatar: {
    width: METRICS.s(42),
    height: METRICS.s(42),
    borderRadius: 999,
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  commentBodyCol: {
    flex: 1,
  },
  commentHeaderLine: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: METRICS.ms(8),
  },
  commentAuthor: {
    flex: 1,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  commentTime: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  commentText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(18),
    marginTop: METRICS.ms(4),
  },
  commentActionsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(16),
    marginTop: METRICS.ms(8),
  },
  commentActionBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(4),
  },
  replyGlyph: {
    fontSize: METRICS.ms(15),
    color: COLORS.TEXT_DARK,
  },
  repliesContainer: {
    marginTop: METRICS.ms(12),
    gap: METRICS.ms(10),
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
  replyContent: {
    flex: 1,
  },
  replyAuthor: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
  },
  replyBody: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_DARK,
    lineHeight: METRICS.ms(17),
    marginTop: METRICS.ms(2),
  },
  footerLoader: {
    paddingVertical: METRICS.ms(14),
    alignItems: 'center',
  },
  emptyState: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyTitle: {
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.TEXT_DARK,
    marginBottom: METRICS.ms(4),
  },
  emptySubtitle: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_SECONDARY,
    textAlign: 'center',
  },
  composerContainer: {
    paddingHorizontal: METRICS.ms(14),
    paddingTop: METRICS.ms(8),
  },
  replyBanner: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(14),
    paddingVertical: METRICS.ms(6),
    marginBottom: METRICS.ms(6),
    borderRadius: METRICS.ms(10),
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  replyBannerText: {
    flex: 1,
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
  },
  replyBannerCancel: {
    fontSize: METRICS.ms(12),
    color: COLORS.TEXT_DARK,
    paddingLeft: METRICS.ms(8),
  },
  inputPill: {
    maxHeight: METRICS.ms(80),
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.LIGHT_BLUE_10,
    borderRadius: METRICS.ms(16),
    paddingLeft: METRICS.ms(16),
    paddingRight: METRICS.ms(4),
    paddingVertical: METRICS.ms(4),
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
  submitButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(10),
    paddingVertical: METRICS.ms(14),
    borderRadius: 999,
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
