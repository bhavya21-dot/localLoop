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
  }),
});

export const { useGetProfileQuery, useUpdateNotificationSettingsMutation } =
  profileAPI;
