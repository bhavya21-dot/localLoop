import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
  useRef,
  useState,
} from 'react';
import {
  ImageBackground,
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
import { t } from 'i18next';
import { CommentsSkeleton, Loader } from '../../../Components/Common';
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

const commentsCache = new Map();

const Comments = ({ route, navigation }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();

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
  const [hasMorePages, setHasMorePages] = useState(true);
  const [isLoading, setIsLoading] = useState(true);
  const [isLoadingMore, setIsLoadingMore] = useState(false);

  const [commentText, setCommentText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [likedIds, setLikedIds] = useState({});
  const [lastLikedId, setLastLikedId] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [attachedMediaFiles, setAttachedMediaFiles] = useState([]);
  const handledAddCommentRes = useRef(addCommentRes);

  const commentResRef = useRef(commentRes);
  commentResRef.current = commentRes;
  const handledCommentRes = useRef(commentRes);
  const fetchedPostIdRef = useRef(null);
  const handledLikeRes = useRef(likeCommentRes);
  const onEndReachedCalledDuringMomentum = useRef(true);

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
    const cachedTotal = cached?.total ?? 0;
    const cachedHasMore =
      cached?.hasMore ??
      (cachedList.length > 0 &&
        (cachedTotal === 0 || cachedList.length < cachedTotal));
    const cachedLikes = {};
    cachedList.forEach(c => {
      if (c?.id != null) cachedLikes[c.id] = Boolean(c?.is_liked);
    });

    setCommentsList(cachedList);
    setCurrentPage(cached?.page ?? 1);
    setTotalCount(cachedTotal);
    setHasMorePages(cachedHasMore);
    setLikedIds(cachedLikes);
    setLastLikedId(null);
    setReplyingTo(null);
    setReplyText('');
    setIsLoading(cachedList.length === 0);
    setIsLoadingMore(false);
    onEndReachedCalledDuringMomentum.current = true;

    if (!postId) {
      fetchedPostIdRef.current = null;
      setIsLoading(false);
      return;
    }

    if (fetchedPostIdRef.current === postId) return;
    fetchedPostIdRef.current = postId;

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
      const incomingList = Array.isArray(payload?.list) ? payload.list : [];
      const resPage = Number(payload?.current_page ?? payload?.page ?? 1);
      const resTotal = Number(
        payload?.total_count ?? payload?.total ?? incomingList.length,
      );

      let nextList = incomingList;
      if (resPage > 1) {
        const existingIds = new Set(
          commentsListRef.current
            .filter(item => item?.id != null)
            .map(item => String(item.id)),
        );
        const uniqueNewComments = incomingList.filter(
          item => item?.id == null || !existingIds.has(String(item.id)),
        );
        nextList = [...commentsListRef.current, ...uniqueNewComments];
      }

      const nextHasMore =
        incomingList.length > 0 &&
        (resTotal <= 0 || nextList.length < resTotal);

      setCommentsList(nextList);
      setCurrentPage(resPage);
      setTotalCount(resTotal);
      setHasMorePages(nextHasMore);

      if (postId != null) {
        commentsCache.set(String(postId), {
          list: nextList,
          page: resPage,
          total: resTotal,
          hasMore: nextHasMore,
        });
      }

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
    if (onEndReachedCalledDuringMomentum.current) return;
    if (
      isLoading ||
      isLoadingMore ||
      !hasMorePages ||
      commentsList.length === 0 ||
      (totalCount > 0 && commentsList.length >= totalCount)
    ) {
      return;
    }

    onEndReachedCalledDuringMomentum.current = true;
    fetchCommentsPage(currentPage + 1);
  }, [
    commentsList.length,
    currentPage,
    fetchCommentsPage,
    hasMorePages,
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
    const fullName = commentItem?.user_details?.full_name?.trim() || 'User';
    const mention = fullName.split(/\s+/)[0] || 'User';

    setReplyingTo(prev => {
      if (prev && Number(prev.id) === Number(commentItem?.id)) {
        setReplyText('');
        return null;
      }
      setReplyText('');
      return {
        id: commentItem?.id,
        name: fullName,
        mention,
      };
    });
  }, []);

  const handlePickReplyMedia = useCallback(() => {
    console.log('Pick media for reply');
  }, []);

  const handleSubmitComment = useCallback(
    overrideText => {
      const sourceText =
        typeof overrideText === 'string'
          ? overrideText
          : replyingTo?.id != null
          ? replyText
          : commentText;
      const trimmed = sourceText.trim();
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
      //Keyboard.dismiss();
      dispatch(postCommentRequest(payload));
    },
    [
      attachedMediaFiles,
      commentText,
      dispatch,
      isSubmitting,
      postId,
      replyText,
      replyingTo,
    ],
  );

  const handleSubmitInlineReply = useCallback(() => {
    handleSubmitComment(replyText);
  }, [handleSubmitComment, replyText]);

  useEffect(() => {
    if (!addCommentRes || handledAddCommentRes.current === addCommentRes)
      return;
    handledAddCommentRes.current = addCommentRes;

    const { status } = addCommentRes;

    if (status === CONST.RESPONSES.SUCCESS) {
      setIsSubmitting(false);
      setCommentText('');
      setReplyText('');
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
      const isReplyingHere =
        replyingTo?.id != null && Number(replyingTo.id) === Number(item?.id);

      return (
        <CommentItem
          item={item}
          isLiked={isLiked}
          onToggleLike={handleToggleLike}
          onReplyPress={handleReplyPress}
          getAvatarSource={getAvatarSource}
          formatCommentTimestamp={formatCommentTimestamp}
          renderReplyItem={renderReplyItem}
          isReplyingHere={isReplyingHere}
          replyMention={isReplyingHere ? replyingTo?.mention : ''}
          replyText={isReplyingHere ? replyText : ''}
          onChangeReplyText={setReplyText}
          onSubmitInlineReply={handleSubmitInlineReply}
          onPickReplyMedia={handlePickReplyMedia}
          isSubmittingReply={isReplyingHere && isSubmitting}
        />
      );
    },
    [
      likedIds,
      replyingTo,
      handleToggleLike,
      handleReplyPress,
      getAvatarSource,
      renderReplyItem,
      replyText,
      handleSubmitInlineReply,
      handlePickReplyMedia,
      isSubmitting,
    ],
  );

  return (
    <KeyboardAvoidingView
      style={styles.flex}
      behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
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
            style={styles.commentsList}
            data={commentsList}
            keyExtractor={(item, index) => String(item?.id ?? index)}
            renderItem={renderCommentItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onMomentumScrollBegin={() => {
              onEndReachedCalledDuringMomentum.current = false;
            }}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            contentContainerStyle={styles.listContent}
            ItemSeparatorComponent={() => <View style={styles.rowDivider} />}
            ListFooterComponent={
              isLoadingMore ? (
                <View style={styles.footerLoader}>
                  <Loader />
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
          <View style={styles.inputPill}>
            <TextInput
              value={commentText}
              onChangeText={setCommentText}
              placeholder={t(i18nKeys.PLACEHOLDERS.WRITE_COMMENT)}
              placeholderTextColor={COLORS.TEXT_SECONDARY}
              style={styles.textInput}
              multiline={true}
              scrollEnabled
              textAlignVertical="top"
              maxLength={500}
            />
            <ImageBackground
              source={IMAGES.COMMENT_BOX}
              resizeMode="cover"
              style={[
                styles.submitButtonBg,
                !commentText.trim() && styles.submitButtonDisabled,
              ]}
            >
              <TouchableOpacity
                activeOpacity={0.85}
                onPress={() => handleSubmitComment(commentText)}
                disabled={!commentText.trim() || isSubmitting}
                style={styles.submitButton}
              >
                {isSubmitting ? (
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
  commentsList: {
    flex: 1,
  },
  rowDivider: {
    height: 1,
    backgroundColor: COLORS.BORDER,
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
    //width: '100%',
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
