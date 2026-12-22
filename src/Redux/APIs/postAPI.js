import { apiSlice } from './apiSlice';
import { API } from './Apis';
import { CONST } from '../../Config';

const isLikedFlag = value =>
  value === true || value === 'true' || Number(value) === 1;

const normalizePosts = (list, extra) =>
  Array.isArray(list)
    ? list.map(item => ({
        ...item,
        is_liked: isLikedFlag(item?.is_liked) ? 1 : 0,
        ...extra,
      }))
    : [];

const setItemLiked = (item, liked) => {
  if (isLikedFlag(item?.is_liked) === liked) return item;
  return {
    ...item,
    is_liked: liked ? 1 : 0,
    total_likes: Math.max(0, Number(item?.total_likes || 0) + (liked ? 1 : -1)),
  };
};

export const postApi = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getPosts: builder.query({
      query: (params = { page: 1 }) => ({
        url: API.GET_POSTS,
        params,
      }),
      transformResponse: response => {
        const payload = response?.data ?? response;
        return {
          ...payload,
          pinned_posts: normalizePosts(payload?.pinned_posts, { is_pinned: 1 }),
          posts: normalizePosts(payload?.posts),
          current_page: Number(payload?.current_page ?? 1),
          total_count: Number(payload?.total_count ?? payload?.total ?? 0),
        };
      },
      serializeQueryArgs: ({ endpointName }) => endpointName,
      merge: (currentCache, newPageData) => {
        if (newPageData.current_page <= 1) {
          return newPageData;
        }
        const existingIds = new Set(
          (currentCache.posts ?? []).map(item => String(item?.id)),
        );
        const uniqueNewPosts = (newPageData.posts ?? []).filter(
          item => !existingIds.has(String(item?.id)),
        );
        return {
          ...currentCache,
          ...newPageData,
          pinned_posts: currentCache.pinned_posts ?? newPageData.pinned_posts,
          posts: [...(currentCache.posts ?? []), ...uniqueNewPosts],
        };
      },
      forceRefetch({ currentArg, previousArg }) {
        return currentArg?.page !== previousArg?.page;
      },
      providesTags: ['Posts'],
    }),

    likeDislikePost: builder.mutation({
      query: ({ post_id }) => ({
        url: API.LIKE_DISLIKE_POSTS,
        method: CONST.METHODS.POST,
        body: { post_id },
      }),
      async onQueryStarted({ post_id, liked }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          postApi.util.updateQueryData('getPosts', { page: '1' }, draft => {
            const update = list => {
              if (!Array.isArray(list)) return;
              const idx = list.findIndex(item => item.id === post_id);
              if (idx !== -1) list[idx] = setItemLiked(list[idx], liked);
            };
            update(draft?.posts);
            update(draft?.pinned_posts);
          }),
        );
        try {
          await queryFulfilled;
        } catch (error) {
          patchResult.undo();
        }
      },
    }),

    reportPost: builder.mutation({
      query: payload => ({
        url: API.REPORT_POST,
        method: CONST.METHODS.POST,
        body: payload,
      }),
    }),

    createPost: builder.mutation({
      query: payload => ({
        url: API.CREATE_POST,
        method: CONST.METHODS.POST,
        body: payload,
      }),
      async onQueryStarted(arg, { dispatch, getState, queryFulfilled }) {
        try {
          const { data } = await queryFulfilled;
          const created = data?.data ?? data;
          if (created?.id === null) return;

          const state = getState();
          const profile = state?.profile?.getProfileRes?.response;
          const newPost = {
            is_liked: 0,
            total_likes: 0,
            total_comments: 0,
            is_pinned: 0,
            is_active: 1,
            ...created,
            created_at: created.created_at ?? new Date().toISOString(),
            user_details: created.user_details ?? {
              id: profile?.id,
              full_name: profile?.full_name,
              profile_image: profile?.profile_image,
            },
          };
          dispatch(
            postApi.util.updateQueryData('getPosts', { page: 1 }, draft => {
              if (!Array.isArray(draft?.posts)) return;
              const alreadyThere = draft.posts.some(
                item => String(item?.id) === String(created.id),
              );
              if (alreadyThere) return;
              draft.posts.unshift(newPost);
              draft.total_count = (draft.total_count ?? 0) + 1;
            }),
          );
        } catch (error) {}
      },
    }),

    deletePost: builder.mutation({
      query: ({ post_id }) => ({
        url: API.DELTE_POST,
        method: CONST.METHODS.POST,
        body: { post_id },
      }),
      async onQueryStarted({ post_id }, { dispatch, queryFulfilled }) {
        const patchResult = dispatch(
          postApi.util.updateQueryData('getPosts', { page: 1 }, draft => {
            const wasRegular = Boolean(
              draft?.posts?.some(item => item.id === post_id),
            );
            if (Array.isArray(draft?.posts)) {
              draft.posts = draft.posts.filter(item => item.id !== post_id);
            }
            if (Array.isArray(draft?.pinned_posts)) {
              draft.pinned_posts = draft.pinned_posts.filter(
                item => item.id !== post_id,
              );
            }
            if (wasRegular && draft?.total_count > 0) {
              draft.total_count -= 1;
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch (error) {
          patchResult.undo();
        }
      },
    }),

    searchResults: builder.query({
      query: ({ page = '1', search_text } = {}) => ({
        url: API.GET_SEARCH_RESULTS,
        method: CONST.METHODS.GET,
        params: { page: String(page), search_text },
      }),
    }),
  }),
});

export const {
  useGetPostsQuery,
  useLikeDislikePostMutation,
  useReportPostMutation,
  useDeletePostMutation,
  useCreatePostMutation,
  useSearchResultsQuery,
  useLazySearchResultsQuery,
  useLazyGetPostsQuery,
} = postApi;
