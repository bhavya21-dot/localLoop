import { Platform } from 'react-native';
import { VARIABLE } from '../../Config';
import { API } from './Apis';
import { createApi, fetchBaseQuery } from '@reduxjs/toolkit/query/react';
import { GLOBAL } from '../../Helpers/Global';
import { userAutoLogout } from '../Slices/CommonSlice';

const DEVICE_TYPE = Platform.OS === 'ios' ? 'iOS' : 'Android';

const rawBaseQuery = fetchBaseQuery({
  baseUrl: VARIABLE.BASE_URL,
  prepareHeaders: (headers, { getState }) => {
    if (headers.has('x-skip-auth')) {
      headers.delete('x-skip-auth');
    } else if (!headers.has('Authorization')) {
      const token = getState().auth?.userToken;
      if (token) {
        headers.set('Authorization', `Bearer ${token}`);
      }
    }
    headers.set('Accept', 'application/json');
    headers.set('platform', DEVICE_TYPE);
    headers.set('istestdata', String(VARIABLE.IS_TESTDATA));
    return headers;
  },
});

const baseQueryWithReauth = async (args, api, extraOptions) => {
  const result = await rawBaseQuery(args, api, extraOptions);

  if (result?.error?.status === 401) {
    const currentToken = getStateToken(api);
    const requestUrl = typeof args === 'string' ? args : args?.url;
    if (currentToken && requestUrl !== API.LOGOUT) {
      GLOBAL.userToken = null;
      api.dispatch(userAutoLogout(true));
    }
  }
  return result;
};

const getStateToken = api => api.getState().auth?.userToken;

export const apiSlice = createApi({
  reducerPath: 'api',
  baseQuery: baseQueryWithReauth,
  tagTypes: [
    'Posts',
    'Comments',
    'CommentReplies',
    'Profile',
    'DealComments',
    'Deals',
    'Businesses',
    'Notifications',
  ],
  keepUnusedDataFor: 600,
  endpoints: () => ({}),
});
