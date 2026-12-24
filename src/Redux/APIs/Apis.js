import { Platform } from 'react-native';
import { CONST, VARIABLE } from '../../Config';
import axios from 'axios';
import { GLOBAL } from '../../Helpers/Global';
import { store } from '../store';
import { userAutoLogout } from '../Slices/CommonSlice';

const BASE_URL = VARIABLE.BASE_URL;
const IS_TESTDATA = VARIABLE.IS_TESTDATA;
const DEVICE_TYPE = Platform.OS === 'ios' ? 'iOS' : 'Android';

const apiClient = axios.create({
  baseURL: BASE_URL,
  timeout: CONST.TIMEOUT,
  headers: {
    'Content-Type': 'application/json',
    Accept: 'application/json',
    platform: DEVICE_TYPE,
  },
});

apiClient.interceptors.request.use(
  config => {
    console.log('Request:', config.method?.toUpperCase(), config.url);

    if (config.data instanceof FormData) {
      delete config.headers['Content-Type'];
    }

    if (config.data && config.data._parts) {
      const formDataObject = Object.fromEntries(config.data._parts);
      console.log('FormData payload:', formDataObject);
    }
    // else if (config.data && typeof config.data === 'object') {
    //   console.log('Body fields:', config.data);
    // }

    return config;
  },
  error => Promise.reject(error),
);

// Auto-Logout

apiClient.interceptors.response.use(
  response => response,
  error => {
    if (error?.response?.status === 401) {
      const sentAuth = error?.config?.headers?.Authorization;
      const currentToken = GLOBAL.userToken;
      // the request must have been sent with the token that is still active
      const isCurrentSession =
        Boolean(currentToken) && sentAuth === `Bearer ${currentToken}`;
      if (isCurrentSession && error?.config?.url !== API.LOGOUT) {
        store.dispatch(userAutoLogout(true));
      }
    }
    return Promise.reject(error);
  },
);

export default apiClient;

/* ----------------------------------------------------------------
API ENDPOINTS
-------------------------------------------------------------------*/

export const API = {
  // Auth & Master
  REFRESH_TOKEN: '/auth/refreshToken',
  MASTER_DETAILS: '/master/getMasterDetails',
  GET_DISTRICTS: '/master/getDistricts',
  LOGIN: '/auth/login',
  VERIFY_OTP: '/auth/verifyOTP',
  RESEND_OTP: '/auth/resendOTP?type=phone',
  CHECK_UPDATE: '/master/checkForceUpdate',

  // User
  GET_PROFILE: '/user/getUserProfile',
  DELETE_ACCOUNT: '/user/deleteAccount',
  LOGOUT: '/user/logout',
  EDIT_PROFILE: '/user/updateUserProfile',
  CHANGE_NUMBER: '/user/changePhoneNumber',
  VERIFY_CHANGE_NUMBER: '/user/verifyChangePhoneNumber',
  GET_NOTIFICATIONS: '/user/getAllNotifications',
  UPDATE_NOTIFICATION_SETTINGS: '/user/updateNotificationSettings',
  GET_MY_POSTS: '/post/getMyPosts',
  READ_NOTIFICATION: '/user/readNotification',

  // Post
  CREATE_POST: '/post/createPost',
  GET_POSTS: '/post/getAllPosts',
  LIKE_DISLIKE_POSTS: '/post/likeDislikePost',
  GET_SEARCH_RESULTS: '/post/searchPost',
  GET_POST_COMMENT: '/post/getAllPostComments',
  ADD_COMMENT: '/post/addPostComment',
  LIKE_COMMENT: '/post/likeDislikePostComment',
  REPORT_POST: '/post/reportPost',
  DELTE_POST: '/post/deletePost',
  REPORT_COMMENT: '/post/reportComment',
  DELETE_COMMENT: '/post/deletePostComment',

  // Business
  GET_ALL_BUSINESSES: '/business/getAllBusinessPages',
  GET_BUSINESS_DETAILS: '/business/getBusinessPageDetails',
  CREATE_BUSINESS: '/business/createBusinessPage',
  UPDATE_BUSINESS: '/business/editBusinessPageDetails',
  GET_BUSINESS_DEALS: '/business/getAllBusinessPageDeals',
  POST_BUSINESS_DEALS: '/business/postBusinessDeal',
  DELETE_DEAL: '/business/deleteBusinessDeal',
  LIKE_DEAL: '/business/likeDislikeBusinessDeal',
  LIKE_DEAL_COMMENT: '/business/likeDisLikeBusinessDealComment',
  GET_DEAL_COMMENTS: '/business/getAllBusinessDealComments',
  ADD_DEAL_COMMENT: '/business/addBusinessDealComment',
  DELETE_DEAL_COMMENT: '/business/deleteBusinessDealComment',
  DELETE_BUSINESS: '/business/deleteBusinessPage',

  // Deals
  GET_ALL_DEALS: '/business/getAllDeals',
  REPORT_DEAL: '/business/reportBusinessDeal',
};

export const ApiService = {
  /* ======================================================
  MY BUSINESS
  ========================================================= */
  createBusiness(params) {
    return apiClient
      .post(API.CREATE_BUSINESS, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while creating business: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  updateBusiness(params) {
    return apiClient
      .post(API.UPDATE_BUSINESS, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while editing business: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
};
