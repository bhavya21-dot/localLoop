import React, {
  useCallback,
  useEffect,
  useLayoutEffect,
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
import { useDispatch, useSelector } from 'react-redux';
import { t } from 'i18next';
import {
  CommentsSkeleton,
  HighlightBlink,
  Loader,
  CommentActionMenu,
  CommentPhotos,
  getCommentPhotos,
} from '../../../Components/Common';
import { COLORS, METRICS, Typography } from '../../../Config/AppStyling';
import { CONST, ICONS, IMAGES } from '../../../Config';
import { i18nKeys } from '../../../i18n/locales/keys';
import {
  resolveMediaUri,
  goBack,
  navigate,
  ToastMessage,
  formatCommentTimestamp,
  preparePostMediaFiles,
} from '../../../Helpers';
import {
  getPostCommentReq,
  likeCommentReq,
  postCommentRequest,
  deleteCommentReq,
  reportCommentReq,
  clearDeleteCommentRes,
  clearReportCommentRes,
  getCommentReplyReq,
} from '../../../Redux/Slices/HomeSlice';
import { CommentItem } from '../../../Components/RenderItems';
import { ReportPostModal, ImagePickerModal } from '../../../Components/Modals';
import { useKeyboardVisible } from '../../../Components/Hooks';
import ImageCropPicker from 'react-native-image-crop-picker';

/* ----------------------------------------------------------------
CACHE STORAGE
-------------------------------------------------------------------*/
const MAX_HIGHLIGHT_SEARCH_PAGES = 10;
const commentsCache = new Map();
const LIKE_SYNC_DEBOUNCE_MS = 400;

const isLikedFlag = value => value === true || Number(value) === 1;
const toSafeText = value => {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  return '';
};

const setCommentLikedState = (comment, liked) => {
  const wasLiked = isLikedFlag(comment?.is_liked);
  if (wasLiked === liked) return comment;

  const updated = { ...comment, is_liked: liked ? 1 : 0 };
  if (comment?.total_likes != null) {
    updated.total_likes = Math.max(
      0,
      Number(comment.total_likes || 0) + (liked ? 1 : -1),
    );
  }
  return updated;
};

const applyPendingCommentLikes = (comments, entries) => {
  if (!Array.isArray(comments) || Object.keys(entries).length === 0) {
    return comments;
  }
  return comments.map(comment => {
    const entry = entries[comment?.id];
    return entry ? setCommentLikedState(comment, entry.desiredLiked) : comment;
  });
};

const EMPTY_LIST = [];
const EMPTY_REPLIES = {
  list: EMPTY_LIST,
  page: 0,
  total: 0,
  hasMore: false,
  loading: false,
  expanded: false,
};
const INSERT_NEW_REPLY_AT_START = true;
const MAX_COMMENT_PHOTOS = 3;
const PHOTO_OPTIONS = {
  mediaType: 'photo',
  cropping: false,
  forceJpg: true,
  compressImageQuality: 0.8,
};
const logPickerError = e => {
  if (e?.code !== 'E_PICKER_CANCELLED') console.log('Picker error: ', e);
};

const Comments = ({ route, navigation }) => {
  const dispatch = useDispatch();
  const insets = useSafeAreaInsets();
  const keyboardVisible = useKeyboardVisible();

  const { masterDetails } = useSelector(state => state.auth);
  const {
    commentRes,
    addCommentRes,
    likeCommentRes,
    deleteCommentRes,
    reportCommentRes,
    repliesRes,
  } = useSelector(state => state.home);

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

  const [repliesMap, setRepliesMap] = useState({});
  const repliesMapRef = useRef(repliesMap);
  repliesMapRef.current = repliesMap;
  const repliesInflightRef = useRef(new Set());
  const handledRepliesRes = useRef(repliesRes);
  const pendingSubmitRef = useRef(null);

  const targetCommentId = route?.params?.comment_id;
  const [highlighted, setHighlighted] = useState(null);
  const listRef = useRef(0);
  const handledTargetRef = useRef(null);
  const searchPagesRef = useRef(0);
  const highlightedTimerRef = useRef(null);

  const [commentText, setCommentText] = useState('');
  const [replyText, setReplyText] = useState('');
  const [replyingTo, setReplyingTo] = useState(null);

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [commentMedia, setCommentMedia] = useState([]);
  const [replyMedia, setReplyMedia] = useState([]);
  const [pickerVisible, setPickerVisible] = useState(false);
  const pickerTargetRef = useRef('comment');
  const commentMediaRef = useRef(commentMedia);
  commentMediaRef.current = commentMedia;
  const replyMediaRef = useRef(replyMedia);
  replyMediaRef.current = replyMedia;
  const handledAddCommentRes = useRef(addCommentRes);
  const [reportTargetComment, setReportTargetComment] = useState(null);
  const [isReportingComment, setIsReportingComment] = useState(false);

  const reportOptions = useMemo(() => {
    const rawOptions =
      masterData?.report_options ??
      masterData?.reportOptions ??
      masterData?.data?.report_options;
    if (Array.isArray(rawOptions) && rawOptions.length > 0) {
      return rawOptions.map((option, index) => ({
        id: option?.id ?? option?.report_option_id ?? index + 1,
        label: option?.title ?? option?.name ?? option?.label ?? String(option),
      }));
    }
    return [];
  }, [masterData]);

  const commentResRef = useRef(commentRes);
  commentResRef.current = commentRes;
  const handledCommentRes = useRef(commentRes);
  const fetchedPostIdRef = useRef(null);
  const handledLikeRes = useRef(likeCommentRes);
  const onEndReachedCalledDuringMomentum = useRef(true);
  const commentLikeSyncRef = useRef({});
  const commentLikeQueueRef = useRef([]);
  const inflightCommentLikeRef = useRef(null);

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

    setCommentsList(cachedList);
    setCurrentPage(cached?.page ?? 1);
    setTotalCount(cachedTotal);
    setHasMorePages(cachedHasMore);
    setReplyingTo(null);
    setReplyText('');
    setReplyMedia([]);
    setCommentMedia([]);
    setIsLoading(cachedList.length === 0);
    setIsLoadingMore(false);
    setRepliesMap({});
    repliesInflightRef.current.clear();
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

  const updateCommentsList = useCallback(
    updater => {
      const next = updater(commentsListRef.current);
      commentsListRef.current = next;
      setCommentsList(next);
      const cached = commentsCache.get(String(postId));
      if (cached) commentsCache.set(String(postId), { ...cached, list: next });
    },
    [postId],
  );

  const fetchReplies = useCallback(
    (parentId, pageNum = 1) => {
      const key = String(parentId);
      if (repliesInflightRef.current.has(key)) return;
      repliesInflightRef.current.add(key);
      setRepliesMap(prev => ({
        ...prev,
        [key]: {
          ...(prev[key] ?? EMPTY_REPLIES),
          loading: true,
          expanded: true,
        },
      }));
      dispatch(
        getCommentReplyReq({
          post_id: postId,
          parent_comment_id: parentId,
          page: String(pageNum),
        }),
      );
    },
    [dispatch, postId],
  );

  const handleToggleReplies = useCallback(
    commentItem => {
      const key = String(commentItem?.id);
      const entry = repliesMapRef.current[key];
      if (entry?.expanded) {
        setRepliesMap(prev => ({
          ...prev,
          [key]: { ...prev[key], expanded: false },
        }));
      } else if (entry && entry.list.length > 0) {
        setRepliesMap(prev => ({
          ...prev,
          [key]: { ...prev[key], expanded: true },
        }));
      } else {
        fetchReplies(commentItem.id, 1);
      }
    },
    [fetchReplies],
  );

  const handleLoadMoreReplies = useCallback(
    commentItem => {
      const entry = repliesMapRef.current[String(commentItem?.id)];
      if (!entry || entry.loading || !entry.hasMore) return;
      fetchReplies(commentItem.id, entry.page + 1);
    },
    [fetchReplies],
  );

  useEffect(() => {
    if (!repliesRes || repliesRes === handledRepliesRes.current) return;
    const { status, response } = repliesRes;
    if (status === CONST.RESPONSES.NULL) return;
    handledRepliesRes.current = repliesRes;

    const payload = response?.data ?? response ?? {};
    const parentKey = String(
      payload?.parent_comment_id ?? response?.parent_comment_id ?? '',
    );
    if (parentKey) {
      repliesInflightRef.current.delete(parentKey);
    }

    if (status === CONST.RESPONSES.SUCCESS) {
      const incoming = Array.isArray(payload?.list)
        ? payload.list
        : Array.isArray(payload?.replies)
        ? payload.replies
        : Array.isArray(payload?.reply_comments)
        ? payload.reply_comments
        : [];
      const resPage = Number(
        payload?.current_page ?? payload?.page ?? response?.current_page ?? 1,
      );
      const total = Number(
        payload?.total_count ??
          payload?.total ??
          response?.total_count ??
          incoming.length,
      );
      setRepliesMap(prev => {
        const entry = prev[parentKey] ?? EMPTY_REPLIES;
        const existing = resPage > 1 ? entry.list : EMPTY_LIST;
        const seen = new Set(existing.map(r => String(r?.id)));
        const merged = [
          ...existing,
          ...incoming.filter(r => !seen.has(String(r?.id))),
        ];
        return {
          ...prev,
          [parentKey]: {
            list: merged,
            page: resPage,
            total,
            hasMore: incoming.length > 0 && merged.length < total,
            loading: false,
            expanded: true,
          },
        };
      });
    } else if (status === CONST.RESPONSES.FAILED) {
      setRepliesMap(prev => {
        const entry = prev[parentKey] ?? EMPTY_REPLIES;
        return {
          ...prev,
          [parentKey]: {
            ...entry,
            loading: false,
            expanded: entry.list.length > 0,
          },
        };
      });
      //console.log('Replies Error: ', response);
      ToastMessage.error(t(i18nKeys.TOAST.LOAD_REPLY_FAILED), 2500);
    }
  }, [repliesRes]);

  const addReplyLocally = useCallback(
    (parentId, created) => {
      const key = String(parentId);
      updateCommentsList(list =>
        list.map(c =>
          String(c?.id) === key
            ? {
                ...c,
                total_reply_comments: Number(c.total_reply_comments || 0) + 1,
              }
            : c,
        ),
      );

      const entry = repliesMapRef.current[key];
      if (!entry || entry.page === 0) {
        fetchReplies(parentId, 1);
        return;
      }
      const reply = {
        ...created,
        user_details: created?.user_details ?? created?.user,
      };
      setRepliesMap(prev => {
        const current = prev[key] ?? EMPTY_REPLIES;
        if (current.list.some(r => String(r?.id) === String(reply.id)))
          return prev;
        return {
          ...prev,
          [key]: {
            ...current,
            list: INSERT_NEW_REPLY_AT_START
              ? [reply, ...current.list]
              : [...current.list, reply],
            total: current.total + 1,
            expanded: true,
          },
        };
      });
    },
    [fetchReplies, updateCommentsList],
  );

  const removeCommentLocally = useCallback(
    id => {
      const key = String(id);

      const parentKey = Object.keys(repliesMapRef.current).find(k =>
        repliesMapRef.current[k].list.some(r => String(r?.id) === key),
      );
      if (parentKey != null) {
        setRepliesMap(prev => {
          const entry = prev[parentKey];
          return {
            ...prev,
            [parentKey]: {
              ...entry,
              list: entry.list.filter(r => String(r?.id) !== key),
              total: Math.max(0, entry.total - 1),
            },
          };
        });
        updateCommentsList(list =>
          list.map(c =>
            String(c?.id) === parentKey
              ? {
                  ...c,
                  total_reply_comments: Math.max(
                    0,
                    Number(c.total_reply_comments || 0) - 1,
                  ),
                }
              : c,
          ),
        );
        return;
      }
      setRepliesMap(prev => {
        if (!(key in prev)) return prev;
        const { [key]: _removed, ...rest } = prev;
        return rest;
      });
      updateCommentsList(list => list.filter(c => String(c?.id) !== key));
      setTotalCount(n => Math.max(0, n - 1));
    },
    [updateCommentsList],
  );

  const getTargetMedia = () =>
    pickerTargetRef.current === 'reply'
      ? replyMediaRef.current
      : commentMediaRef.current;

  const openMediaPicker = useCallback(target => {
    const current =
      target === 'reply' ? replyMediaRef.current : commentMediaRef.current;
    if (current.length >= MAX_COMMENT_PHOTOS) {
      ToastMessage.error(
        `You can add up to ${MAX_COMMENT_PHOTOS} photos`,
        2000,
      );
      return;
    }
    pickerTargetRef.current = target;
    setPickerVisible(true);
  }, []);

  const closeMediaPicker = useCallback(() => setPickerVisible(false), []);

  const addPickedPhotos = useCallback(result => {
    const picked = (Array.isArray(result) ? result : [result]).filter(
      p => p?.path,
    );
    const isReply = pickerTargetRef.current === 'reply';
    const current = getTargetMedia();
    const room = MAX_COMMENT_PHOTOS - current.length;
    const known = new Set(current.map(p => p.path));
    const fresh = picked.filter(p => !known.has(p.path)).slice(0, room);

    if (picked.length > room) {
      ToastMessage.error(`Only ${MAX_COMMENT_PHOTOS} photos allowed`, 2000);
    }
    if (fresh.length === 0) return;
    (isReply ? setReplyMedia : setCommentMedia)(prev =>
      [...prev, ...fresh].slice(0, MAX_COMMENT_PHOTOS),
    );
  }, []);

  const handlePickCamera = useCallback(() => {
    ImageCropPicker.openCamera(PHOTO_OPTIONS)
      .then(addPickedPhotos)
      .catch(logPickerError);
  }, [addPickedPhotos]);

  const handlePickGallery = useCallback(() => {
    const room = MAX_COMMENT_PHOTOS - getTargetMedia().length;
    ImageCropPicker.openPicker({
      ...PHOTO_OPTIONS,
      multiple: true,
      maxFiles: room, // iOS only; addPickedPhotos also enforces it for Android
    })
      .then(addPickedPhotos)
      .catch(logPickerError);
  }, [addPickedPhotos]);

  const removeCommentPhoto = useCallback(
    key => setCommentMedia(prev => prev.filter(p => p.path !== key)),
    [],
  );
  const removeReplyPhoto = useCallback(
    key => setReplyMedia(prev => prev.filter(p => p.path !== key)),
    [],
  );

  const commentPreview = useMemo(
    () => commentMedia.map(p => ({ key: p.path, uri: p.path })),
    [commentMedia],
  );
  const replyPreview = useMemo(
    () => replyMedia.map(p => ({ key: p.path, uri: p.path })),
    [replyMedia],
  );

  const photoUriCache = useMemo(() => new Map(), []);
  const getPhotoUri = useCallback(
    file => {
      if (!file) return null;
      if (!photoUriCache.has(file)) {
        photoUriCache.set(
          file,
          resolveMediaUri(file, mediaBaseUrl, config, 'post_media'),
        );
      }
      return photoUriCache.get(file);
    },
    [photoUriCache, config, mediaBaseUrl],
  );

  const submitComment = useCallback(
    async (text, parentId = null, photos = []) => {
      const trimmed = (text ?? '').trim();
      if (!trimmed || !postId || isSubmitting) return;

      setIsSubmitting(true);
      let mediaFiles = [];
      try {
        if (photos.length > 0) {
          mediaFiles = await preparePostMediaFiles(photos, masterData);
        }
      } catch (error) {
        setIsSubmitting(false);
        ToastMessage.error(
          error?.message ?? t(i18nKeys.ERROR.IMAGE_UPLOAD_FAIL),
          3000,
        );
        return;
      }

      const payload = {
        post_id: postId,
        comment: trimmed,
        media_files: mediaFiles,
      };
      if (parentId != null) payload.parent_comment_id = parentId;

      pendingSubmitRef.current = { parentId };
      dispatch(postCommentRequest(payload));
    },
    [dispatch, isSubmitting, masterData, postId],
  );

  const handleSubmitTopLevel = useCallback(
    () => submitComment(commentText, null, commentMedia),
    [commentText, commentMedia, submitComment],
  );

  const handleSubmitInlineReply = useCallback(
    () => submitComment(replyText, replyingTo?.id ?? null, replyMedia),
    [replyText, replyMedia, replyingTo, submitComment],
  );

  const myUserId = useSelector(state => {
    const res = state.profile.getProfileRes;
    const data = res?.response?.data ?? res?.response;
    return data?.id != null ? String(data.id) : null;
  });

  const [menu, setMenu] = useState({
    visible: false,
    comment: null,
    x: 0,
    y: 0,
  });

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
          onPress: () => {
            removeCommentLocally(comment.id);
            dispatch(deleteCommentReq({ comment_id: comment.id }));
          },
        },
      ]);
    }, 350);
  }, [closeCommentMenu, dispatch, menu.comment, removeCommentLocally]);

  const handleReportComment = useCallback(() => {
    const comment = menu.comment;
    closeCommentMenu();
    if (!comment) return;
    setTimeout(() => {
      setReportTargetComment(comment);
    }, 350);
  }, [closeCommentMenu, menu.comment]);

  const handleCloseReportComment = useCallback(() => {
    if (!isReportingComment) setReportTargetComment(null);
  }, [isReportingComment]);

  const handleSubmitCommentReport = useCallback(
    payload => {
      if (isReportingComment) return;
      setIsReportingComment(true);
      dispatch(reportCommentReq(payload));
    },
    [dispatch, isReportingComment],
  );

  /* ----------------------------------------------------------------
REDUX RESPONSE HANDLING
------------------------------------------------------------------- */

  const handledDeleteRes = useRef(deleteCommentRes);
  useEffect(() => {
    if (!deleteCommentRes || deleteCommentRes === handledDeleteRes.current)
      return;
    handledDeleteRes.current = deleteCommentRes;
    if (deleteCommentRes.status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(t(i18nKeys.TOAST.COMMENT_DELETED), 2500);
    } else if (deleteCommentRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.TOAST.COMMENT_DELETE_FAILED), 2500);
      fetchCommentsPage(1);
    }
    dispatch(clearDeleteCommentRes());
  }, [deleteCommentRes, dispatch, fetchCommentsPage]);

  const handledReportCommentRes = useRef(reportCommentRes);
  useEffect(() => {
    if (
      !reportCommentRes ||
      reportCommentRes === handledReportCommentRes.current
    ) {
      return;
    }
    handledReportCommentRes.current = reportCommentRes;

    if (reportCommentRes.status === CONST.RESPONSES.SUCCESS) {
      ToastMessage.success(t(i18nKeys.TOAST.COMMENT_REPORTED), 2500);
      setReportTargetComment(null);
      setIsReportingComment(false);
    } else if (reportCommentRes.status === CONST.RESPONSES.FAILED) {
      ToastMessage.error(t(i18nKeys.TOAST.COMMENT_REPORT_FAIL), 2500);
      setIsReportingComment(false);
    }
    dispatch(clearReportCommentRes());
  }, [dispatch, reportCommentRes]);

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

      const listWithPendingLikes = applyPendingCommentLikes(
        incomingList,
        commentLikeSyncRef.current,
      );
      let nextList = listWithPendingLikes;
      if (resPage > 1) {
        const existingIds = new Set(
          commentsListRef.current
            .filter(item => item?.id != null)
            .map(item => String(item.id)),
        );
        const uniqueNewComments = listWithPendingLikes.filter(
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

      setIsLoading(false);
      setIsLoadingMore(false);
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsLoading(false);
      setIsLoadingMore(false);
    }
  }, [commentRes, postId]);

  useEffect(() => {
    handledTargetRef.current = null;
    searchPagesRef.current = 0;
  }, [targetCommentId]);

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
      fetchCommentsPage(currentPage + 1);
    }
  }, [
    commentsList,
    currentPage,
    fetchCommentsPage,
    hasMorePages,
    isLoading,
    isLoadingMore,
    targetCommentId,
  ]);

  useEffect(() => () => clearTimeout(highlightedTimerRef.current), []);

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

  const setCommentLiked = useCallback(
    (commentId, liked) => {
      const nextList = commentsListRef.current.map(comment =>
        String(comment?.id) === String(commentId)
          ? setCommentLikedState(comment, liked)
          : comment,
      );
      commentsListRef.current = nextList;
      setCommentsList(nextList);

      const cached = commentsCache.get(String(postId));
      if (cached) {
        commentsCache.set(String(postId), { ...cached, list: nextList });
      }
    },
    [postId],
  );

  const pumpCommentLikeQueue = useCallback(() => {
    if (inflightCommentLikeRef.current) return;

    while (commentLikeQueueRef.current.length > 0) {
      const commentId = commentLikeQueueRef.current.shift();
      const entry = commentLikeSyncRef.current[commentId];
      if (!entry) continue;

      if (entry.desiredLiked === entry.serverLiked) {
        if (!entry.timer) delete commentLikeSyncRef.current[commentId];
        continue;
      }

      inflightCommentLikeRef.current = {
        commentId,
        sentLiked: entry.desiredLiked,
      };
      dispatch(likeCommentReq({ comment_id: commentId }));
      return;
    }
  }, [dispatch]);

  const flushCommentLike = useCallback(
    commentId => {
      const entry = commentLikeSyncRef.current[commentId];
      if (!entry) return;
      entry.timer = null;

      if (inflightCommentLikeRef.current?.commentId === commentId) return;

      if (!commentLikeQueueRef.current.includes(commentId)) {
        commentLikeQueueRef.current.push(commentId);
      }
      pumpCommentLikeQueue();
    },
    [pumpCommentLikeQueue],
  );

  const handleToggleLike = useCallback(
    commentItem => {
      const id = Number(commentItem?.id);
      if (!id) return;

      let entry = commentLikeSyncRef.current[id];
      if (!entry) {
        const current = isLikedFlag(commentItem?.is_liked);
        entry = {
          serverLiked: current,
          desiredLiked: current,
          timer: null,
        };
        commentLikeSyncRef.current[id] = entry;
      }

      entry.desiredLiked = !entry.desiredLiked;
      setCommentLiked(id, entry.desiredLiked);

      if (entry.timer) clearTimeout(entry.timer);
      entry.timer = setTimeout(
        () => flushCommentLike(id),
        LIKE_SYNC_DEBOUNCE_MS,
      );
    },
    [flushCommentLike, setCommentLiked],
  );

  useEffect(() => {
    if (!likeCommentRes || likeCommentRes === handledLikeRes.current) return;
    handledLikeRes.current = likeCommentRes;

    const { status } = likeCommentRes;
    if (
      status !== CONST.RESPONSES.SUCCESS &&
      status !== CONST.RESPONSES.FAILED
    ) {
      return;
    }

    const active = inflightCommentLikeRef.current;
    inflightCommentLikeRef.current = null;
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

    pumpCommentLikeQueue();
  }, [likeCommentRes, pumpCommentLikeQueue, setCommentLiked]);

  useEffect(
    () => () => {
      Object.values(commentLikeSyncRef.current).forEach(entry => {
        if (entry?.timer) clearTimeout(entry.timer);
      });
    },
    [],
  );

  /* ----------------------------------------------------------------
REPLY & ADD A COMMENT
------------------------------------------------------------------- */

  const handleReplyPress = useCallback(commentItem => {
    const fullName =
      toSafeText(commentItem?.user_details?.full_name).trim() || 'User';
    const mention = fullName.split(/\s+/)[0] || 'User';

    setReplyingTo(prev => {
      if (prev && Number(prev.id) === Number(commentItem?.id)) {
        setReplyText('');
        setReplyMedia([]);
        return null;
      }
      setReplyText('');
      setReplyMedia([]);
      return {
        id: commentItem?.id,
        name: fullName,
        mention,
      };
    });
  }, []);

  const handlePickReplyMedia = useCallback(() => {
    openMediaPicker('reply');
  }, [openMediaPicker]);

  useEffect(() => {
    if (!addCommentRes || handledAddCommentRes.current === addCommentRes)
      return;
    handledAddCommentRes.current = addCommentRes;

    const { status, response } = addCommentRes;
    if (status === CONST.RESPONSES.NULL) return;

    const pending = pendingSubmitRef.current;
    pendingSubmitRef.current = null;

    if (status === CONST.RESPONSES.SUCCESS) {
      setIsSubmitting(false);
      if (pending?.parentId != null) {
        setReplyText('');
        setReplyingTo(null);
        setReplyMedia([]);
        addReplyLocally(pending.parentId, response?.data ?? response);
      } else {
        setCommentText('');
        setCommentMedia([]);
        fetchCommentsPage(1);
      }
    } else if (status === CONST.RESPONSES.FAILED) {
      setIsSubmitting(false);
      ToastMessage.error(
        response?.message || t(i18nKeys.TOAST.POST_COMMENT_FAILED),
        2500,
      );
    }
  }, [addCommentRes, addReplyLocally, fetchCommentsPage]);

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

  const avatarCache = useMemo(() => new Map(), []);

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
      const replyAuthor = toSafeText(reply?.user_details?.full_name) || 'User';
      const replyBodyText = toSafeText(reply?.comment);
      return (
        <Pressable
          key={String(reply?.id)}
          style={styles.replyRow}
          delayLongPress={350}
          onLongPress={e =>
            openCommentMenu(reply, {
              x: e.nativeEvent.pageX,
              y: e.nativeEvent.pageY,
            })
          }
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
            <Text style={styles.replyBody}>{replyBodyText}</Text>
            <CommentPhotos
              photos={getCommentPhotos(reply, getPhotoUri)}
              size={METRICS.ms(56)}
              style={styles.replyPhotos}
            />
          </View>
        </Pressable>
      );
    },
    [getAvatarSource, highlighted, openCommentMenu, getPhotoUri],
  );

  const renderCommentItem = useCallback(
    ({ item }) => {
      const entry = repliesMap[String(item?.id)];
      const isLiked = isLikedFlag(item?.is_liked);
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
          replyMedia={isReplyingHere ? replyPreview : EMPTY_LIST}
          onRemoveReplyMedia={removeReplyPhoto}
          getPhotoUri={getPhotoUri}
          isSubmittingReply={isReplyingHere && isSubmitting}
          isHighlighted={String(item?.id) === highlighted}
          onLongPress={openCommentMenu}
          replies={entry?.list ?? EMPTY_LIST}
          totalReplies={Number(item?.total_reply_comments ?? 0)}
          repliesExpanded={Boolean(entry?.expanded)}
          repliesLoading={Boolean(entry?.loading)}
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
      openCommentMenu,
      repliesMap,
      handleToggleReplies,
      handleLoadMoreReplies,
      replyPreview,
      removeReplyPhoto,
      getPhotoUri,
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
            {
              paddingBottom: keyboardVisible
                ? METRICS.ms(8)
                : Math.max(insets.bottom, METRICS.ms(10)),
            },
          ]}
        >
          <CommentPhotos
            photos={commentPreview}
            onRemove={removeCommentPhoto}
            size={METRICS.s(56)}
            style={styles.composerPhotos}
            disabled={isSubmitting}
          />
          <View style={styles.inputPill}>
            <TouchableOpacity
              activeOpacity={0.75}
              onPress={() => openMediaPicker('comment')}
              disabled={isSubmitting}
              hitSlop={styles.hitSlop}
              style={styles.composerMediaBtn}
            >
              <Image
                source={ICONS.COMMENT_MEDIA}
                resizeMode="contain"
                style={styles.composerMediaIcon}
              />
            </TouchableOpacity>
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
                onPress={handleSubmitTopLevel}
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

      <ImagePickerModal
        visible={pickerVisible}
        onClose={closeMediaPicker}
        onCameraPress={handlePickCamera}
        onGalleryPress={handlePickGallery}
      />

      <ReportPostModal
        visible={Boolean(reportTargetComment)}
        comment={reportTargetComment}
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
    paddingLeft: METRICS.ms(5),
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
    width: METRICS.s(20),
    height: METRICS.s(20),
    tintColor: COLORS.WHITE,
  },
  submitButtonText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.WHITE,
  },
  composerPhotos: {
    marginBottom: METRICS.ms(8),
  },
  composerMediaBtn: {
    width: METRICS.s(35),
    height: METRICS.s(35),
    alignItems: 'center',
    justifyContent: 'center',
  },
  composerMediaIcon: {
    width: '100%',
    height: '100%',
  },
  replyPhotos: {
    marginTop: METRICS.ms(6),
  },
  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
