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
  deleteAccRequest,
  deleteAccSuccess,
  deleteAccFailed,
  clearSession,
  setVersion,
  setToken,
} = AuthSlice.actions;

const authReducer = AuthSlice.reducer;

export default authReducer;
