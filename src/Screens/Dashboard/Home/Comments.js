import React, {
  useCallback,
  useEffect,
  useRef,
  useState,
  useMemo,
} from 'react';
import {
  ImageBackground,
  FlatList,
  Image,
  KeyboardAvoidingView,
  Platform,
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
  Alert,
  Pressable,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useSelector } from 'react-redux';
import { t } from 'i18next';
import {
  CommentActionMenu,
  CommentsSkeleton,
  HighlightBlink,
  Loader,
} from '../../../Components/Common';
import { ReportPostModal } from '../../../Components/Modals';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { i18nKeys } from '../../../i18n/locales/keys';
import {
  resolveMediaUri,
  goBack,
  navigate,
  ToastMessage,
  formatCommentTimestamp,
} from '../../../Helpers';
import { CommentItem } from '../../../Components/RenderItems';
import { useKeyboardVisible } from '../../../Components/Hooks';
import {
  useAddCommentMutation,
  useGetPostCommentsQuery,
  useLazyGetCommentRepliesQuery,
  useLikeCommentMutation,
  useDeleteCommentMutation,
  useReportCommentMutation,
} from '../../../Redux/APIs';

const MAX_HIGHLIGHT_SEARCH_PAGES = 10;
const INSERT_NEW_REPLY_AT_START = true;

const EMPTY_LIST = [];
const EMPTY_REPLY_ENTRY = {
  expanded: false,
  list: EMPTY_LIST,
  page: 0,
  total: 0,
  hasMore: false,
};

const isLikedFlag = value =>
  value === true || value === 'true' || Number(value) === 1;

const Comments = ({ route, navigation }) => {
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  const { masterDetails } = useSelector(state => state.auth);
  const masterData = masterDetails?.response;
  const mediaBaseUrl = masterData?.mediaBaseUrl;
  const config = masterData?.config;

  const postId = route?.params?.id;
  const targetCommentId = route?.params?.comment_id;

  const [page, setPage] = useState(1);
  const {
    data: commentsData,
    isFetching,
    isLoading,
    refetch: refetchComments,
  } = useGetPostCommentsQuery(
    { post_id: postId, page },
    { skip: !postId, refetchOnMountOrArgChange: true },
  );

  const [deleteComment] = useDeleteCommentMutation();
  const [reportComment, { isLoading: isReportingComment }] =
    useReportCommentMutation();

  const commentsList = commentsData?.list ?? EMPTY_LIST;
  const totalCount = commentsData?.total_count ?? 0;
  const hasMorePages = Boolean(
    commentsData?.hasMore ?? commentsData?.hasMorePages,
  );
  const isLoadingMore = isFetching && page > 1;

  const [repliesState, setRepliesState] = useState({});
  const repliesMapRef = useRef(repliesState);
  repliesMapRef.current = repliesState;

  const [loadingParents, setloadingParents] = useState({});

  const [triggerGetReplies] = useLazyGetCommentRepliesQuery();
  const [addComment, { isLoading: isSubmitting }] = useAddCommentMutation();
  const [likeComment] = useLikeCommentMutation();

  const [highlighted, setHighlighted] = useState(null);
  const listRef = useRef(null);
  const handledTargetRef = useRef(null);
  const searchPagesRef = useRef(0);
  const highlightedTimerRef = useRef(null);
  const onEndReachedCalledDuringMomentum = useRef(true);

  const [commentText, setCommentText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);
  const [attachedMediaFiles, setAttachedMediaFiles] = useState([]);

  /* ----------------------------------------------------------------
RESET ON POST / TARGET CHANGE
------------------------------------------------------------------- */

  useEffect(() => {
    setPage(1);
    setRepliesState({});
    setReplyingTo(null);
    setReplyText('');
    handledTargetRef.current = null;
    searchPagesRef.current = 0;
    onEndReachedCalledDuringMomentum.current = true;
  }, [postId]);

  useEffect(() => {
    handledTargetRef.current = null;
    searchPagesRef.current = 0;
  }, [targetCommentId]);

  useEffect(() => () => clearTimeout(highlightedTimerRef.current), []);

  /* ----------------------------------------------------------------
REPLIES (LAZY PAGINATION + TOGGLE)
------------------------------------------------------------------- */

  const fetchRepliesPage = useCallback(
    async (parentId, pageNum = 1) => {
      if (!postId || parentId == null) return;
      const key = String(parentId);

      setRepliesState(prev => ({
        ...prev,
        [key]: {
          ...(prev[key] ?? EMPTY_REPLY_ENTRY),
          expanded: true,
        },
      }));

      setloadingParents(prev => ({ ...prev, [key]: true }));
      try {
        const data = await triggerGetReplies({
          post_id: postId,
          parent_comment_id: parentId,
          page: pageNum,
        }).unwrap();

        const incoming = Array.isArray(data?.list) ? data.list : [];
        const resPage = Number(data?.current_page ?? pageNum);
        const total = Number(data?.total_count ?? incoming.length);

        setRepliesState(prev => {
          const current = prev[key] ?? EMPTY_REPLY_ENTRY;
          const baseList = resPage > 1 ? current.list : EMPTY_LIST;
          const seen = new Set(baseList.map(r => String(r?.id)));
          const merged = [
            ...baseList,
            ...incoming.filter(r => !seen.has(String(r?.id))),
          ];

          return {
            ...prev,
            [key]: {
              expanded: true,
              list: merged,
              page: resPage,
              total,
              hasMore: incoming.length > 0 && merged.length < total,
            },
          };
        });
      } catch (error) {
        setRepliesState(prev => {
          const current = prev[key] ?? EMPTY_REPLY_ENTRY;
          return {
            ...prev,
            [key]: {
              ...current,
              expanded: current.list.length > 0,
            },
          };
        });
        console.log('Error while loading repplies: ', error);
        ToastMessage.error('Unable to load replies', 2500);
      } finally {
        setloadingParents(prev => ({ ...prev, [key]: false }));
      }
    },
    [postId, triggerGetReplies],
  );

  const handleToggleReplies = useCallback(
    commentItem => {
      const key = String(commentItem?.id);
      const entry = repliesMapRef.current[key];

      if (entry?.expanded) {
        setRepliesState(prev => ({
          ...prev,
          [key]: { ...prev[key], expanded: false },
        }));
      } else if (entry && entry.list.length > 0) {
        setRepliesState(prev => ({
          ...prev,
          [key]: { ...prev[key], expanded: true },
        }));
      } else {
        fetchRepliesPage(commentItem.id, 1);
      }
    },
    [fetchRepliesPage],
  );

  const handleLoadMoreReplies = useCallback(
    commentItem => {
      const entry = repliesMapRef.current[String(commentItem?.id)];
      if (!entry || !entry.hasMore) return;
      fetchRepliesPage(commentItem.id, (entry.page || 1) + 1);
    },
    [fetchRepliesPage],
  );

  /* ----------------------------------------------------------------
PAGINATION & HIGHLIGHT SCROLL
------------------------------------------------------------------- */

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
    setPage(prev => prev + 1);
  }, [commentsList.length, hasMorePages, isLoading, isLoadingMore, totalCount]);

  useEffect(() => {
    if (targetCommentId == null || isLoading) return;
    const targetKey = String(targetCommentId);
    if (handledTargetRef.current === targetKey) return;

    const index = commentsList.findIndex(c => String(c?.id) === targetKey);

    if (index >= 0) {
      handledTargetRef.current = targetKey;
      requestAnimationFrame(() => {
        listRef.current?.scrollToIndex({
          index,
          animated: true,
          viewPosition: 0.3,
        });
      });
      setHighlighted(targetKey);
      clearTimeout(highlightedTimerRef.current);
      highlightedTimerRef.current = setTimeout(
        () => setHighlighted(null),
        3000,
      );
      return;
    }

    if (
      hasMorePages &&
      !isLoadingMore &&
      commentsList.length > 0 &&
      searchPagesRef.current < MAX_HIGHLIGHT_SEARCH_PAGES
    ) {
      searchPagesRef.current += 1;
      setPage(prev => prev + 1);
    }
  }, [commentsList, hasMorePages, isLoading, isLoadingMore, targetCommentId]);

  /* ----------------------------------------------------------------
LIKE, REPLY & ADD COMMENT
------------------------------------------------------------------- */

  const handleToggleLike = useCallback(
    async commentItem => {
      const commentId = commentItem?.id;
      if (!commentId || !postId) return;

      const nextLiked = !isLikedFlag(commentItem?.is_liked);
      try {
        await likeComment({
          post_id: postId,
          comment_id: commentId,
          liked: nextLiked,
        }).unwrap();
      } catch {
        ToastMessage.error(t(i18nKeys.ERROR.LIKE_FAILED), 2000);
      }
    },
    [likeComment, postId],
  );

  const handleReplyPress = useCallback(commentItem => {
    const fullName = commentItem?.user_details?.full_name?.trim() || 'User';
    const mention = fullName.split(/\s+/)[0] || 'User';

    setReplyText('');
    setReplyingTo(prev =>
      prev && Number(prev.id) === Number(commentItem?.id)
        ? null
        : { id: commentItem?.id, name: fullName, mention },
    );
  }, []);

  const handlePickReplyMedia = useCallback(() => {
    console.log('Pick media for reply');
  }, []);

  const submitComment = useCallback(
    async (text, parentId = null) => {
      const trimmed = (text ?? '').trim();
      if (!trimmed || !postId || isSubmitting) return;

      const payload = {
        post_id: postId,
        comment: trimmed,
        media_files: attachedMediaFiles,
      };
      if (parentId != null) payload.parent_comment_id = parentId;

      try {
        const response = await addComment(payload).unwrap();
        const created = response?.data ?? response;

        setAttachedMediaFiles([]);

        if (parentId != null) {
          const key = String(parentId);
          const entry = repliesMapRef.current[key];

          setReplyText('');
          setReplyingTo(null);

          if (!entry || entry.page === 0) {
            fetchRepliesPage(parentId, 1);
          } else if (created) {
            const reply = {
              ...created,
              user_details: created?.user_details ?? created?.user,
            };
            setRepliesState(prev => {
              const current = prev[key] ?? EMPTY_REPLY_ENTRY;
              if (
                reply?.id != null &&
                current.list.some(r => String(r?.id) === String(reply.id))
              ) {
                return { ...prev, [key]: { ...current, expanded: true } };
              }
              return {
                ...prev,
                [key]: {
                  ...current,
                  expanded: true,
                  list: INSERT_NEW_REPLY_AT_START
                    ? [reply, ...current.list]
                    : [...current.list, reply],
                  total: Number(current.total || 0) + 1,
                },
              };
            });
          }
        } else {
          setCommentText('');
          listRef.current?.scrollToOffset({ offset: 0, animated: true });
        }
      } catch (err) {
        const message =
          err?.data?.message ?? err?.message ?? 'Unable to post comment';
        ToastMessage.error(message, 2500);
      }
    },
    [
      addComment,
      attachedMediaFiles,
      fetchRepliesPage,
      isSubmitting,
      page,
      postId,
      refetchComments,
    ],
  );

  const handleSubmitInlineReply = useCallback(() => {
    submitComment(replyText, replyingTo?.id ?? null);
  }, [replyText, replyingTo?.id, submitComment]);

  const myUserId = useSelector(state => {
    const res = state.profile.getProfileRes;
    const data = res?.response?.data ?? res?.response;
    return data?.id != null ? String(data.id) : null;
  });

  const reportOptions = useMemo(() => {
    const raw =
      masterData?.report_options ??
      masterData?.reportOptions ??
      masterData?.data?.report_options;
    if (!Array.isArray(raw)) return [];
    return raw.map((o, i) => ({
      id: o?.id ?? o?.report_option_id ?? i + 1,
      label: o?.title ?? o?.name ?? o?.label ?? String(o),
    }));
  }, [masterData]);

  const [menu, setMenu] = useState({
    visible: false,
    comment: null,
    x: 0,
    y: 0,
  });
  const [reportTargetComment, setReportTargetComment] = useState(null);

  const isMine = useCallback(
    comment => {
      const authorId = comment?.user_id ?? comment?.user_details?.id;
      return (
        myUserId != null && authorId != null && String(authorId) === myUserId
      );
    },
    [myUserId],
  );

  const openCommentMenu = useCallback((comment, point) => {
    setMenu({ visible: true, comment, x: point.x, y: point.y });
  }, []);

  const closeCommentMenu = useCallback(() => {
    setMenu(prev => ({ ...prev, visible: false }));
  }, []);

  /* ---------- delete ---------- */
  const confirmDelete = useCallback(
    async comment => {
      const parentId = comment?.parent_comment_id ?? null;
      const key = String(parentId ?? comment.id);
      const snapshot = repliesMapRef.current[key]; // to restore on failure

      if (parentId != null) {
        setRepliesState(prev => {
          const entry = prev[key];
          if (!entry) return prev;
          return {
            ...prev,
            [key]: {
              ...entry,
              list: entry.list.filter(
                r => String(r?.id) !== String(comment.id),
              ),
              total: Math.max(0, Number(entry.total || 0) - 1),
            },
          };
        });
      } else {
        setRepliesState(prev => {
          const { [key]: _removed, ...rest } = prev;
          return rest;
        });
      }

      try {
        await deleteComment({
          post_id: postId,
          comment_id: comment.id,
          parent_comment_id: parentId,
        }).unwrap();
        ToastMessage.success('Comment deleted', 2500);
      } catch (error) {
        // the cache patch is undone by the mutation; restore local replies too
        if (snapshot) setRepliesState(prev => ({ ...prev, [key]: snapshot }));
        ToastMessage.error('Unable to delete comment', 2500);
        console.log('Error when deleting comment: ', error);
      }
    },
    [deleteComment, postId],
  );

  const handleDeleteComment = useCallback(() => {
    const comment = menu.comment;
    closeCommentMenu();
    if (!comment) return;
    setTimeout(() => {
      Alert.alert('Delete comment?', "This can't be undone.", [
        { text: 'Cancel', style: 'cancel' },
        {
          text: 'Delete',
          style: 'destructive',
          onPress: () => confirmDelete(comment),
        },
      ]);
    }, 350);
  }, [closeCommentMenu, confirmDelete, menu.comment]);

  /* ---------- report ---------- */
  const handleReportComment = useCallback(() => {
    const comment = menu.comment;
    closeCommentMenu();
    if (!comment) return;
    setTimeout(() => setReportTargetComment(comment), 350);
  }, [closeCommentMenu, menu.comment]);

  const handleCloseReportComment = useCallback(() => {
    if (!isReportingComment) setReportTargetComment(null);
  }, [isReportingComment]);

  const handleSubmitCommentReport = useCallback(
    async payload => {
      if (!reportTargetComment || isReportingComment) return;
      let ok = true;
      try {
        await reportComment({
          comment_id: reportTargetComment.id,
          report_option_id: payload?.report_option_id,
          other_report: payload?.other_report ?? '',
          comment_type: 1,
        }).unwrap();
      } catch {
        ok = false;
      }
      setReportTargetComment(null);
      setTimeout(() => {
        if (ok) ToastMessage.success('Comment reported', 2500);
        else ToastMessage.error('Unable to report comment', 2500);
      }, 400);
    },
    [isReportingComment, reportComment, reportTargetComment],
  );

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

  const avatarCache = useMemo(() => new Map(), [mediaBaseUrl, config]);

  const getAvatarSource = useCallback(
    profileImg => {
      if (!profileImg) return ICONS.PROFILE_SELECTED;

      const key =
        typeof profileImg === 'string'
          ? profileImg
          : JSON.stringify(profileImg);

      if (!avatarCache.has(key)) {
        const uri = resolveMediaUri(
          profileImg,
          mediaBaseUrl,
          config,
          'profile_image',
        );
        avatarCache.set(key, uri ? { uri } : ICONS.PROFILE_SELECTED);
      }
      return avatarCache.get(key);
    },
    [avatarCache, config, mediaBaseUrl],
  );

  const renderReplyItem = useCallback(
    reply => {
      const replyAuthor = reply?.user_details?.full_name || 'User';
      return (
        <Pressable
          key={String(reply?.id)}
          style={styles.replyRow}
          delayLongPress={350}
          onLongPress={e => {
            openCommentMenu(reply, {
              x: e.nativeEvent.pageX,
              y: e.nativeEvent.pageY,
            });
          }}
        >
          <HighlightBlink active={String(reply?.id) === highlighted} />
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
        </Pressable>
      );
    },
    [getAvatarSource, highlighted, openCommentMenu],
  );

  const renderCommentItem = useCallback(
    ({ item }) => {
      const isLiked = isLikedFlag(item?.is_liked);
      const isReplyingHere =
        replyingTo?.id != null && Number(replyingTo.id) === Number(item?.id);
      const entry = repliesState[String(item?.id)];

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
          isHighlighted={String(item?.id) === highlighted}
          replies={entry?.list ?? EMPTY_LIST}
          totalReplies={Math.max(
            Number(item?.total_reply_comments ?? 0),
            entry?.total ?? 0,
          )}
          onLongPress={openCommentMenu}
          repliesExpanded={Boolean(entry?.expanded)}
          repliesLoading={Boolean(loadingParents[String(item?.id)])}
          repliesHasMore={Boolean(entry?.hasMore)}
          onToggleReplies={handleToggleReplies}
          onLoadMoreReplies={handleLoadMoreReplies}
        />
      );
    },
    [
      replyingTo,
      handleToggleLike,
      handleReplyPress,
      getAvatarSource,
      renderReplyItem,
      replyText,
      handleSubmitInlineReply,
      handlePickReplyMedia,
      isSubmitting,
      highlighted,
      repliesState,
      loadingParents,
      handleToggleReplies,
      handleLoadMoreReplies,
      openCommentMenu,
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
            hitSlop={styles.hitSlop}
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
            ref={listRef}
            style={styles.commentsList}
            data={commentsList}
            keyExtractor={(item, index) => String(item?.id ?? index)}
            renderItem={renderCommentItem}
            showsVerticalScrollIndicator={false}
            keyboardShouldPersistTaps="handled"
            onScrollToIndexFailed={info => {
              listRef.current?.scrollToOffset({
                offset: info.averageItemLength * info.index,
                animated: true,
              });
              setTimeout(() => {
                listRef.current?.scrollToIndex({
                  index: info.index,
                  animated: true,
                  viewPosition: 0.3,
                });
              }, 300);
            }}
            onMomentumScrollBegin={() => {
              onEndReachedCalledDuringMomentum.current = false;
            }}
            onEndReached={handleLoadMore}
            onEndReachedThreshold={0.3}
            contentContainerStyle={styles.listContent}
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
            {
              paddingBottom: keyboardVisible
                ? METRICS.ms(8)
                : Math.max(insets.bottom, METRICS.ms(10)),
            },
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
                onPress={() => submitComment(commentText)}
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
      <CommentActionMenu
        visible={menu.visible}
        x={menu.x}
        y={menu.y}
        isOwner={isMine(menu.comment)}
        onClose={closeCommentMenu}
        onReport={handleReportComment}
        onDelete={handleDeleteComment}
      />
      <ReportPostModal
        visible={Boolean(reportTargetComment)}
        post={reportTargetComment}
        options={reportOptions}
        isSubmitting={isReportingComment}
        onClose={handleCloseReportComment}
        onSubmit={handleSubmitCommentReport}
      />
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
    width: METRICS.s(20),
    height: METRICS.s(20),
    tintColor: COLORS.WHITE,
  },
  submitButtonText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
