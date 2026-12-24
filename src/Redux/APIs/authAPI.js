import { Platform } from 'react-native';
import { CONST, VARIABLE } from '../../Config';
import { API } from './Apis';
import { apiSlice } from './apiSlice';
import { GLOBAL } from '../../Helpers/Global';
import { profileAPI } from './profileAPI';

const DEVICE_TYPE = Platform.OS === 'ios' ? 'iOS' : 'Android';

const getAuthHeader = (token = GLOBAL.refreshToken) => {
  if (typeof token !== 'string') return {};
  const trimmed = token.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return {};
  return {
    Authorization: /^Bearer\s+/i.test(trimmed) ? trimmed : `Bearer ${trimmed}`,
  };
};

export const authAPI = apiSlice.injectEndpoints({
  endpoints: builder => ({
    refreshToken: builder.query({
      query: () => ({
        url: API.REFRESH_TOKEN,
        method: CONST.METHODS.GET,
        headers: {
          'x-skip-auth': '1',
        },
      }),
      transformResponse: response => {
        const payload = response?.data ?? response ?? {};
        const token =
          payload?.refreshToken ??
          payload?.refresh_token ??
          payload?.token ??
          response?.refreshToken ??
          response?.refresh_token ??
          response?.token;

        if (typeof token === 'string' && token.trim()) {
          GLOBAL.refreshToken = token.trim();
        }
        return payload;
      },
    }),

    checkUpdate: builder.query({
      query: () => ({
        url: API.CHECK_UPDATE,
        method: CONST.METHODS.GET,
        headers: {
          'x-skip-auth': '1',
          ...getAuthHeader(GLOBAL.refreshToken),
        },
      }),
    }),

    getMasterDetails: builder.query({
      query: () => ({
        url: API.MASTER_DETAILS,
        method: CONST.METHODS.GET,
        headers: {
          'x-skip-auth': '1',
          ...getAuthHeader(GLOBAL.refreshToken),
        },
      }),
      transformResponse: response => response?.data ?? response,
    }),

    getDistricts: builder.query({
      query: () => ({
        url: API.GET_DISTRICTS,
        method: CONST.METHODS.GET,
        headers: {
          ...getAuthHeader(GLOBAL.userToken || GLOBAL.refreshToken),
        },
      }),
      transformResponse: response => {
        const payload = response?.data ?? response ?? {};
        const list = Array.isArray(payload)
          ? payload
          : Array.isArray(payload?.districts)
          ? payload.districts
          : Array.isArray(payload?.list)
          ? payload.list
          : Array.isArray(payload?.data)
          ? payload.data
          : [];

        return list
          .filter(Boolean)
          .map(item => ({
            label:
              item.district_name ||
              item.district ||
              item.name ||
              item.district_code ||
              '',
            value: item.id ?? item.district_id ?? item.value,
          }))
          .filter(item => item.label && item.value != null);
      },
    }),

    login: builder.mutation({
      query: formData => ({
        url: API.LOGIN,
        method: CONST.METHODS.POST,
        body: formData,
        headers: {
          'x-skip-auth': '1',
          ...getAuthHeader(GLOBAL.refreshToken || GLOBAL.userToken),
          istestdata: VARIABLE.IS_TESTDATA,
          devicetoken: '123456',
          devicetype: DEVICE_TYPE,
          appversion: '1.0',
          osversion: String(Platform.Version),
          ipaddress: '192.168.100.168',
          languageno: '0',
        },
      }),
    }),

    verifyOtp: builder.mutation({
      query: formData => ({
        url: API.VERIFY_OTP,
        method: CONST.METHODS.POST,
        body: formData,
      }),
    }),

    resendOtp: builder.mutation({
      query: () => ({
        url: API.RESEND_OTP,
        method: CONST.METHODS.GET,
      }),
    }),

    verifyChangeNumber: builder.mutation({
      query: formData => ({
        url: API.VERIFY_CHANGE_NUMBER,
        method: CONST.METHODS.POST,
        body: formData,
      }),
      async onQueryStarted(arg, { dispatch, queryFulfilled }) {
        const phoneNumber =
          typeof arg?.get === 'function'
            ? arg.get('phone_number')
            : arg?.phone_number;
        const countryCode =
          typeof arg?.get === 'function'
            ? arg.get('country_code')
            : arg?.country_code;

        const patch = dispatch(
          profileAPI.util.updateQueryData('getProfile', undefined, draft => {
            if (!draft) return;
            const target =
              draft?.response?.data ?? draft?.response ?? draft?.data;
            if (phoneNumber) target.phone_number = phoneNumber;
            if (countryCode) target.country_code = countryCode;
          }),
        );
        try {
          await queryFulfilled;
        } catch (error) {
          patch.undo();
        }
      },
      invalidatesTags: ['Profile'],
    }),

    logout: builder.mutation({
      query: () => ({
        url: API.LOGOUT,
        method: CONST.METHODS.GET,
      }),
    }),
    deleteAccount: builder.mutation({
      query: () => ({
        url: API.DELETE_ACCOUNT,
        method: CONST.METHODS.DELETE,
      }),
    }),
  }),
});

export const {
  useLazyCheckUpdateQuery,
  useLazyGetDistrictsQuery,
  useLazyGetMasterDetailsQuery,
  useLazyRefreshTokenQuery,
  useGetMasterDetailsQuery,
  useGetDistrictsQuery,
  useLogoutMutation,
  useDeleteAccountMutation,
  useLoginMutation,
  useResendOtpMutation,
  useVerifyChangeNumberMutation,
  useVerifyOtpMutation,
} = authAPI;
