import { API } from './Apis';
import { apiSlice } from './apiSlice';

const isLikedFlag = value =>
  value === true || value === 'true' || Number(value) === 1;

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

export const commentApi = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getPostComments: builder.query({
      query: ({ post_id, page = 1 }) => ({
        url: API.GET_POST_COMMENT,
        params: { post_id, page: String(page) },
      }),
      transformResponse: response => {
        const payload = response?.data ?? response;
        const list = Array.isArray(payload?.list) ? payload.list : [];
        const current_page = Number(
          payload?.current_page ?? payload?.page ?? 1,
        );
        const total_count = Number(
          payload?.total_count ?? payload?.total ?? list.length,
        );
        return {
          ...payload,
          post_id: payload?.post_id,
          list,
          current_page,
          total_count,
          hasMore:
            list.length > 0 && (total_count <= 0 || list.length < total_count),
        };
      },
      serializeQueryArgs: ({ endpoint, queryArgs }) =>
        `${endpoint}-${queryArgs?.post_id}`,
      merge: (currentCache, newPageData) => {
        if (newPageData.current_page <= 1) {
          return newPageData;
        }
        const existingIds = new Set(
          (currentCache.list ?? [])
            .filter(item => item?.id != null)
            .map(item => String(item.id)),
        );
        const uniqueNew = (newPageData.list ?? []).filter(
          item => item?.id == null || !existingIds.has(String(item.id)),
        );
        const merged = [...(currentCache.list ?? []), ...uniqueNew];
        return {
          ...currentCache,
          ...newPageData,
          list: merged,
          hasMore:
            (newPageData.list ?? []).length > 0 &&
            (newPageData.total_count <= 0 ||
              merged.length < newPageData.total_count),
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return (
          currentArg?.post_id !== previousArg?.post_id ||
          String(currentArg?.page) !== String(previousArg?.page)
        );
      },
      providesTags: (result, error, { post_id }) => [
        { type: 'Comments', id: String(post_id) },
      ],
    }),

    getCommentReplies: builder.query({
      query: ({ post_id, parent_comment_id, page = 1 }) => ({
        url: API.GET_POST_COMMENT,
        params: {
          post_id,
          parent_comment_id,
          page: String(page),
        },
      }),
      transformResponse: (response, meta, arg) => {
        const payload = response?.data ?? response;
        const list = Array.isArray(payload?.list) ? payload.list : [];
        const current_page = Number(
          payload?.current_page ?? payload?.page ?? 1,
        );
        const total_count = Number(
          payload?.total_count ?? payload?.total ?? list.length,
        );
        return {
          parent_comment_id: arg?.parent_comment_id,
          list,
          current_page,
          total_count,
          hasMore:
            list.length > 0 && (total_count <= 0 || list.length < total_count),
        };
      },
      //   serializeQueryArgs: ({ endpoint, queryArgs }) =>
      //     `${endpoint}-${queryArgs?.post_id}-${queryArgs?.parent_comment_id}`,
      //   merge: ({ currentCache, newPageData }) => {
      //     if (newPageData.current_page <= 1) {
      //       return newPageData;
      //     }
      //     const existingIds = new Set(
      //       (currentCache.list ?? []).map(r => String(r?.id)),
      //     );
      //     const uniqueNew = (newPageData.list ?? []).filter(
      //       r => !existingIds.has(String(r?.id)),
      //     );
      //     const merged = [...(currentCache.list ?? []), ...uniqueNew];
      //     return {
      //       ...currentCache,
      //       ...newPageData,
      //       list: merged,
      //       hasMore:
      //         (newPageData.list ?? []).length > 0 &&
      //         (newPageData.total_count <= 0 ||
      //           merged.length < newPageData.total_count),
      //     };
      //   },
      //   forceRefetch({ currentArg, previousArg }) {
      //     return (
      //       currentArg?.parent_comment_id !== previousArg?.parent_comment_id ||
      //       String(currentArg?.page) !== String(previousArg?.page)
      //     );
      //   },
      //   providesTags: (result, error, { parent_comment_id }) => [
      //     { type: 'CommentReplies', id: String(parent_comment_id) },
      //   ],
    }),

    addComment: builder.mutation({
      query: payload => ({
        url: API.ADD_COMMENT,
        method: 'POST',
        body: payload,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const created = data?.data ?? data;

          if (arg?.parent_comment_id != null) {
            const parentKey = String(arg.parent_comment_id);
            dispatch(
              commentApi.util.updateQueryData(
                'getPostComments',
                { post_id: arg.post_id, page: 1 },
                draft => {
                  const target = draft?.list?.find(
                    c => String(c?.id) === parentKey,
                  );
                  if (target) {
                    target.total_reply_comments =
                      Number(target.total_reply_comments || 0) + 1;
                  }
                },
              ),
            );
            dispatch(
              commentApi.util.updateQueryData(
                'getCommentReplies',
                {
                  post_id: arg.post_id,
                  parent_comment_id: arg.parent_comment_id,
                  page: 1,
                },
                draft => {
                  if (!draft || !Array.isArray(draft.list)) return;
                  const reply = {
                    ...created,
                    user_details: created?.user_details ?? created?.user,
                  };
                  if (
                    reply?.id != null &&
                    !draft.list.some(r => String(r?.id) === String(reply.id))
                  ) {
                    draft.list.unshift(reply);
                    draft.total_count = Number(draft.total_count || 0) + 1;
                  }
                },
              ),
            );
          } else {
            dispatch(
              commentApi.util.updateQueryData(
                'getPostComments',
                { post_id: arg.post_id, page: 1 },
                draft => {
                  if (
                    !draft ||
                    !Array.isArray(draft.list) ||
                    created?.id == null
                  )
                    return;
                  if (
                    draft.list.some(c => String(c?.id) === String(created.id))
                  )
                    return;
                  draft.list.unshift({
                    total_reply_comments: 0,
                    ...created,
                    user_details: created?.user_details ?? created?.user,
                  });
                  draft.total_count = Number(draft.total_count || 0) + 1;
                },
              ),
            );
          }
        } catch {}
      },
    }),

    likeComment: builder.mutation({
      query: ({ comment_id }) => ({
        url: API.LIKE_COMMENT,
        method: 'POST',
        body: { comment_id },
      }),
      async onQueryStarted(
        { post_id, comment_id, liked },
        { dispatch, queryFulfilled },
      ) {
        const patch = dispatch(
          commentApi.util.updateQueryData(
            'getPostComments',
            { post_id, page: 1 },
            draft => {
              if (!Array.isArray(draft?.list)) return;
              const idx = draft.list.findIndex(
                c => String(c?.id) === String(comment_id),
              );
              if (idx !== -1) {
                draft.list[idx] = setCommentLikedState(draft.list[idx], liked);
              }
            },
          ),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    deleteComment: builder.mutation({
      query: ({ comment_id }) => ({
        url: API.DELETE_COMMENT,
        method: 'POST',
        body: { comment_id },
      }),
      async onQueryStarted(
        { post_id, comment_id, parent_comment_id },
        { dispatch, queryFulfilled },
      ) {
        const patches = [];
        if (parent_comment_id != null) {
          patches.push(
            dispatch(
              commentApi.util.updateQueryData(
                'getCommentReplies',
                { post_id, parent_comment_id, page: 1 },
                draft => {
                  if (!Array.isArray(draft?.list)) return;
                  draft.list = draft.list.filter(
                    r => String(r?.id) !== String(comment_id),
                  );
                  draft.total_count = Math.max(
                    0,
                    Number(draft.total_count || 0) - 1,
                  );
                },
              ),
            ),
          );
          patches.push(
            dispatch(
              commentApi.util.updateQueryData(
                'getPostComments',
                { post_id, page: 1 },
                draft => {
                  const target = draft?.list?.find(
                    c => String(c?.id) === String(parent_comment_id),
                  );
                  if (target) {
                    target.total_reply_comments = Math.max(
                      0,
                      Number(target.total_reply_comments || 0) - 1,
                    );
                  }
                },
              ),
            ),
          );
        } else {
          patches.push(
            dispatch(
              commentApi.util.updateQueryData(
                'getPostComments',
                { post_id, page: 1 },
                draft => {
                  if (!Array.isArray(draft?.list)) return;
                  draft.list = draft.list.filter(
                    c => String(c?.id) !== String(comment_id),
                  );
                  draft.total_count = Math.max(
                    0,
                    Number(draft.total_count || 0) - 1,
                  );
                },
              ),
            ),
          );
        }

        try {
          await queryFulfilled;
        } catch {
          patches.forEach(p => p.undo());
        }
      },
    }),

    reportComment: builder.mutation({
      query: payload => ({
        url: API.REPORT_COMMENT,
        method: 'POST',
        body: payload,
      }),
    }),
  }),
});

export const {
  useGetPostCommentsQuery,
  useLazyGetCommentRepliesQuery,
  useAddCommentMutation,
  useLikeCommentMutation,
  useDeleteCommentMutation,
  useReportCommentMutation,
} = commentApi;
