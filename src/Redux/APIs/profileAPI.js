import { UpdateBucketMetadataJournalTableConfigurationRequest$ } from '@aws-sdk/client-s3';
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
          profileAPI.util.updateQueryData(
            'getProfile',
            UpdateBucketMetadataJournalTableConfigurationRequest$,
            draft => {
              if (draft) {
                draft.is_notifications_on = desired_is_notifications_on;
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
      query: body => ({
        url: API.CHANGE_NUMBER,
        method: CONST.METHODS.POST,
        body,
      }),
    }),

    editProfile: builder.mutation({
      query: body => ({
        url: API.EDIT_PROFILE,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: [{ type: 'Profile', id: 'ME' }],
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
} = profileAPI;
