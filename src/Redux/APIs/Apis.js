import { Platform } from 'react-native';
import { CONST, VARIABLE } from '../../Config';
import axios from 'axios';
import { GLOBAL } from '../../Helpers/Global';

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
    console.log('Request:', config.method, config.url);
    if (config.data && config.data._parts) {
      console.log(
        'Form fields:',
        config.data._parts.map(([key]) => key),
      );
    } else if (config.data && typeof config.data === 'object') {
      console.log('Body fields:', Object.keys(config.data));
    }

    return config;
  },
  error => Promise.reject(error),
);

export default apiClient;

export const API = {
  REFRESH_TOKEN: '/auth/refreshToken',
  MASTER_DETAILS: '/master/getMasterDetails',
  GET_DISTRICTS: '/master/getDistricts',
  LOGIN: '/auth/login',
  VERIFY_OTP: '/auth/verifyOTP',
  RESEND_OTP: '/auth/resendOTP?type=phone',
  GET_PROFILE: '/user/getUserProfile',
};

export const ApiService = {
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
      .get(API.MASTER_DETAILS)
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
};
