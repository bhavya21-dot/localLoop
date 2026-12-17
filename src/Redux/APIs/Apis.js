import { Platform } from 'react-native';
import { CONST, VARIABLE } from '../../Config';
import axios from 'axios';
import { GLOBAL } from '../../Helpers/Global';
import { store } from '../store';
import { userAutoLogout } from '../Slices/CommonSlice';

const BASE_URL = VARIABLE.BASE_URL;
const IS_TESTDATA = VARIABLE.IS_TESTDATA;
const DEVICE_TOKEN = '123456';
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
  /* =============================================================
  Auth & Master 
  ================================================================ */
  refreshToken() {
    return apiClient
      .get(API.REFRESH_TOKEN)
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while fetching refresh token: ', error);
        throw error;
      });
  },
  getMasterDetails() {
    return apiClient
      .get(API.MASTER_DETAILS, {
        headers: {
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error when fetching master details: ', error);
        throw error;
      });
  },
  login(params) {
    return apiClient
      .post(API.LOGIN, params, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${GLOBAL.refreshToken}`,
          istestdata: IS_TESTDATA,
          devicetoken: DEVICE_TOKEN,
          devicetype: DEVICE_TYPE,
          appversion: '1.0',
          osversion: '26.0',
          ipaddress: '192.168.100.168',
          languageno: '0',
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while logging in: ', error);
        throw error;
      });
  },
  verifyOTP(params) {
    return apiClient
      .post(API.VERIFY_OTP, params, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while verifying OTP: ', error);
        throw error;
      });
  },
  resendOtp() {
    return apiClient
      .get(API.RESEND_OTP, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while resending OTP: ', error);
        throw error;
      });
  },
  getDistricts() {
    return apiClient
      .get(API.GET_DISTRICTS, {
        headers: {
          Authorization: `Bearer ${GLOBAL.refreshToken}`,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while fetching districts: ', error);
        throw error;
      });
  },
  checkUpdate() {
    return apiClient
      .get(API.CHECK_UPDATE, {
        headers: {
          istestdata: IS_TESTDATA,
          Authorization: `Bearer ${GLOBAL.refreshToken}`,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error when checking for update: ', error);
        throw error;
      });
  },

  /* =================================================== 
  Profile 
  ====================================================== */
  getProfile() {
    return apiClient
      .get(API.GET_PROFILE, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while fetching user profile: ', error);
        throw error;
      });
  },
  deleteAccount() {
    return apiClient
      .delete(API.DELETE_ACCOUNT, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while deleting account: ', error);
        throw error;
      });
  },
  logout() {
    return apiClient
      .get(API.LOGOUT, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while logging out: ', error);
        throw error;
      });
  },
  editProfile(params) {
    return apiClient
      .post(API.EDIT_PROFILE, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          'Content-Type': 'multipart/form-data',
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while updating user infor: ', error);
        throw error;
      });
  },
  changeNumber(data) {
    return apiClient
      .get(API.CHANGE_NUMBER, {
        params: data,
        headers: {
          istestdata: IS_TESTDATA,
          Authorization: `Bearer ${GLOBAL.userToken}`,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error when changing phone number: ', error);
        throw error;
      });
  },
  verifyChangeNumber(params) {
    return apiClient
      .post(API.VERIFY_CHANGE_NUMBER, params, {
        headers: {
          'Content-Type': 'multipart/form-data',
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while verifying changed number: ', error);
        throw error;
      });
  },
  getNotifications() {
    return apiClient
      .get(API.GET_NOTIFICATIONS, {
        params: {
          page: '1',
        },
        headers: {
          istestdata: IS_TESTDATA,
          Authorization: `Bearer ${GLOBAL.userToken}`,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error when fetching notifications: ', error);
        throw error;
      });
  },
  updateNotificationStatus(params) {
    return apiClient
      .post(API.UPDATE_NOTIFICATION_SETTINGS, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error when updating notification settings: ', error);
        throw error;
      });
  },
  getMyPosts(data) {
    return apiClient
      .get(API.GET_MY_POSTS, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error when fetching user posts: ',
          error,
          error?.response,
          error?.message,
        );
        throw error;
      });
  },
  readNotification(params) {
    const body = new FormData();
    body.append('notification_ids', params.join(','));
    return apiClient
      .post(API.READ_NOTIFICATION, body, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while marking the notification  as read: ', error);
        throw error;
      });
  },

  /* ======================================================
  DASHBOARD  
  ========================================================= */
  createPost(params) {
    return apiClient
      .post(API.CREATE_POST, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while creating post: ', error);
        throw error;
      });
  },
  getPosts(data) {
    return apiClient
      .get(API.GET_POSTS, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error while fetching posts: ', error);
        throw error;
      });
  },
  likeDislikePosts(params) {
    return apiClient
      .post(API.LIKE_DISLIKE_POSTS, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log('Error when liking/disliking the post: ', error);
        throw error;
      });
  },
  getSearchResults(data) {
    return apiClient
      .get(API.GET_SEARCH_RESULTS, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error when getting search results: ',
          error,
          error?.response?.data,
        );
        throw error;
      });
  },
  getPostComments(data) {
    return apiClient
      .get(API.GET_POST_COMMENT, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error when getting comments: ',
          error,
          error?.response?.data,
        );
        throw error;
      });
  },
  addComment(params) {
    return apiClient
      .post(API.ADD_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while commenting on a post: ',
          error,
          error?.response?.data,
        );
        throw error;
      });
  },
  likeComment(params) {
    return apiClient
      .post(API.LIKE_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while commenting on a post: ',
          error,
          error?.response?.data,
        );
        throw error;
      });
  },
  deletePost(params) {
    return apiClient
      .post(API.DELTE_POST, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while deleting post: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  reportPost(params) {
    return apiClient
      .post(API.REPORT_POST, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while commenting on a post: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },

  reportComment(params) {
    return apiClient
      .post(API.REPORT_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while reporting a comment: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },

  deleteComment(params) {
    return apiClient
      .post(API.DELETE_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while deleting comment: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },

  /* ======================================================
  MY BUSINESS
  ========================================================= */

  getAllBusinesses(data) {
    return apiClient
      .get(API.GET_ALL_BUSINESSES, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while fetching all businesses: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  getBusinessDetails(data) {
    return apiClient
      .get(API.GET_BUSINESS_DETAILS, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error when getting business details: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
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
  getBusinessDeals(data) {
    return apiClient
      .get(API.GET_BUSINESS_DEALS, {
        params: data,
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while getting business deals: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  postBusinessDeal(params) {
    return apiClient
      .post(API.POST_BUSINESS_DEALS, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while posting deal: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  deleteDeal(params) {
    return apiClient
      .post(API.DELETE_DEAL, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while deleting deal: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  reportDeal(params) {
    return apiClient
      .post(API.REPORT_DEAL, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while reporting deal: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  likeDeal(params) {
    return apiClient
      .post(API.LIKE_DEAL, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while liking deal: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  likeDealComment(params) {
    return apiClient
      .post(API.LIKE_DEAL_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while liking deal comment: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  getDealComments(params) {
    const { business_deal_id, page = 1, parent_comment_id } = params ?? {};
    return apiClient
      .get(API.GET_DEAL_COMMENTS, {
        params: {
          business_deal_id,
          page,
          ...(parent_comment_id != null ? { parent_comment_id } : {}),
        },
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while fetching deal comments: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  addDealComment(params) {
    return apiClient
      .post(API.ADD_DEAL_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while commenting on the deal: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  deleteDealComment(params) {
    return apiClient
      .post(API.DELETE_DEAL_COMMENT, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while deleting comment of the deal: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  getDeals(data = {}) {
    return apiClient
      .get(API.GET_ALL_DEALS, {
        params: { ...data, page: data.page ?? 1 },
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while fetching deals: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
  deleteBusiness(params) {
    return apiClient
      .post(API.DELETE_BUSINESS, params, {
        headers: {
          Authorization: `Bearer ${GLOBAL.userToken}`,
          istestdata: IS_TESTDATA,
        },
      })
      .then(response => response?.data)
      .catch(error => {
        console.log(
          'Error while deleting business: ',
          error,
          error?.response?.data,
          error?.code,
        );
        throw error;
      });
  },
};
