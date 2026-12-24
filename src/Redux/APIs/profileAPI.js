import { CONST } from '../../Config';
import { API } from './Apis';
import { apiSlice } from './apiSlice';

export const profileAPI = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getProfile: builder.query({
      query: () => ({
        url: API.GET_PROFILE,
        method: CONST.METHODS.GET,
      }),
      transformResponse: response => response?.data ?? response,
      providesTags: ['Profile'],
    }),

    updateNotificationSettings: builder.mutation({
      query: payload => ({
        url: API.UPDATE_NOTIFICATION_SETTINGS,
        method: CONST.METHODS.POST,
        body: payload,
      }),
      async onQueryStarted(
        { desired_is_notifications_on },
        { dispatch, queryFulfilled },
      ) {
        const patch = dispatch(
          profileAPI.util.updateQueryData('getProfile', undefined, draft => {
            if (draft) {
              draft.is_notifications_on = desired_is_notifications_on;
            }
          }),
        );
        try {
          await queryFulfilled;
        } catch {
          patch.undo();
        }
      },
    }),

    getUserPosts: builder.query({
      query: ({ page = '1' } = {}) => ({
        url: API.GET_MY_POSTS,
        method: CONST.METHODS.GET,
        params: { page: String(page) },
      }),
      providesTags: (result, error, args) => [
        { type: 'Posts', id: 'USER_LIST' },
        { type: 'Posts', id: args?.page ?? '1' },
      ],
    }),

    likePost: builder.mutation({
      query: body => ({
        url: API.LIKE_DISLIKE_POSTS,
        method: CONST.METHODS.POST,
        body,
      }),
    }),

    changePhoneNumber: builder.mutation({
      query: params => ({
        url: API.CHANGE_NUMBER,
        method: CONST.METHODS.GET,
        params,
      }),
    }),

    editProfile: builder.mutation({
      query: body => ({
        url: API.EDIT_PROFILE,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: ['Profile'],
    }),

    getNotifications: builder.query({
      query: () => ({
        url: API.GET_NOTIFICATIONS,
        method: CONST.METHODS.GET,
      }),
      providesTags: [{ type: 'Notifications', id: 'LIST' }],
    }),

    readNotifications: builder.mutation({
      query: ids => ({
        url: API.READ_NOTIFICATION,
        method: CONST.METHODS.POST,
        body: { notification_ids: ids },
      }),
      async onQueryStarted(ids, { dispatch, queryFulfilled }) {
        const patch = dispatch(
          profileAPI.util.updateQueryData(
            'getNotifications',
            undefined,
            draft => {
              const list =
                draft?.list ?? draft?.data?.list ?? draft?.data ?? draft;
              if (Array.isArray(list)) return;
              const targetIds = new Set(ids.map(String));
              for (const item of list) {
                if (targetIds.has(String(item?.id))) {
                  item.is_read = 1;
                }
              }
            },
          ),
        );
        try {
          await queryFulfilled;
        } catch (error) {
          patch.undo();
        }
      },
      invalidatesTags: [{ type: 'Notifications', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetProfileQuery,
  useUpdateNotificationSettingsMutation,
  useLazyGetUserPostsQuery,
  useLikePostMutation,
  useChangePhoneNumberMutation,
  useEditProfileMutation,
  useGetNotificationsQuery,
  useLazyGetNotificationsQuery,
  useReadNotificationsMutation,
} = profileAPI;
