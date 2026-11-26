import { AUTH } from './SliceKeys';
import { AuthReducer } from '../Reducers';
import { createSlice } from '@reduxjs/toolkit';

export const initialState = {
  userToken: '',
  appVersion: '',
};

const AuthSlice = createSlice({
  name: AUTH,
  initialState: initialState,
  reducers: { ...AuthReducer },
});

export const {
  masterDetailsSuccess,
  refreshTokenRequest,
  refreshTokenSuccess,
  masterDetailsFailed,
  checkUpdateSuccess,
  checkUpdateRequest,
  getDistrictRequest,
  getDistrictSuccess,
  refreshTokenFailed,
  getDistrictFailed,
  checkUpdateFailed,
  resendOtpRequest,
  resendOtpSuccess,
  deleteAccRequest,
  deleteAccSuccess,
  clearDeleteAccRes,
  masterDetailsReq,
  resendOtpFailed,
  deleteAccFailed,
  logoutRequest,
  logoutSuccess,
  clearLogoutRes,
  loginRequest,
  loginSuccess,
  clearOtpState,
  logoutFailed,
  loginFailed,
  otpRequest,
  otpSuccess,
  otpFailed,
  clearResend,
  clearSession,
  setVersion,
  setToken,
} = AuthSlice.actions;

const authReducer = AuthSlice.reducer;

export default authReducer;
