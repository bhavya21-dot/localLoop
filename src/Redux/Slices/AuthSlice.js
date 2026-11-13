import { AUTH } from './SliceKeys';
import { AuthReducer } from '../Reducers';
import { createSlice } from '@reduxjs/toolkit';

export const initialState = {
  userToken: '',
};

const AuthSlice = createSlice({
  name: AUTH,
  initialState: initialState,
  reducers: { ...AuthReducer },
});

export const {
  getDistrictFailed,
  getDistrictRequest,
  getDistrictSuccess,
  refreshTokenFailed,
  refreshTokenRequest,
  refreshTokenSuccess,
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
} = AuthSlice.actions;

const authReducer = AuthSlice.reducer;

export default authReducer;
