import { Platform } from 'react-native';
import { CONST, VARIABLE } from '../../Config';
import { API } from './Apis';
import { apiSlice } from './apiSlice';
import { GLOBAL } from '../../Helpers/Global';

const DEVICE_TYPE = Platform.OS === 'ios' ? 'iOS' : 'Android';

const getRefreshAuthHeader = () => {
  const token = GLOBAL.refreshToken;
  if (typeof token !== 'string') return {};
  const trimmed = token.trim();
  if (!trimmed || trimmed === 'undefined' || trimmed === 'null') return {};
  return {
    Authorization: /^Bearer\s+/i.test(trimmed) ? trimmed : `Bearer ${trimmed}`,
  };
};

export const authAPI = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getDistricts: builder.query({
      query: () => ({
        url: API.GET_DISTRICTS,
        method: CONST.METHODS.GET,
        headers: {
          ...getRefreshAuthHeader(),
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
          ...getRefreshAuthHeader(),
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
  useGetDistrictsQuery,
  useLogoutMutation,
  useDeleteAccountMutation,
  useLoginMutation,
  useResendOtpMutation,
  useVerifyChangeNumberMutation,
  useVerifyOtpMutation,
} = authAPI;
