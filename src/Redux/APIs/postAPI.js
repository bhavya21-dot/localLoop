import { apiSlice } from './apiSlice';
import { API } from './Apis';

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
        method: 'POST',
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
  }),
});

export const { useGetPostsQuery, useLikeDislikePostMutation } = postApi;
