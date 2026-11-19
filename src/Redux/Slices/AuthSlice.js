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
  setVersion,
  getDistrictFailed,
  getDistrictRequest,
  getDistrictSuccess,
  refreshTokenFailed,
  refreshTokenRequest,
  refreshTokenSuccess,
  deleteAccRequest,
  deleteAccSuccess,
  deleteAccFailed,
  logoutFailed,
  logoutRequest,
  logoutSuccess,
  resendOtpFailed,
  resendOtpRequest,
  resendOtpSuccess,
  loginFailed,
  loginRequest,
  loginSuccess,
  otpFailed,
  otpRequest,
  otpSuccess,
  setToken,
  clearDeleteAccRes,
  clearLogoutRes,
  clearSession,
  clearOtpState,
  checkUpdateFailed,
  checkUpdateRequest,
  checkUpdateSuccess,
  masterDetailsFailed,
  masterDetailsReq,
  masterDetailsSuccess,
} = AuthSlice.actions;

const authReducer = AuthSlice.reducer;

export default authReducer;
