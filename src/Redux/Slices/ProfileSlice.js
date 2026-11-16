import { createSlice } from '@reduxjs/toolkit';
import { ProfileReducer } from '../Reducers';
import { PROFILE } from './SliceKeys';

export const initialState = {
  getProfileRes: null,
  logoutRes: null,
  deleteRes: null,
};

const ProfileSlice = createSlice({
  name: PROFILE,
  initialState: initialState,
  reducers: { ...ProfileReducer },
});

export const {
  getProfileFailed,
  getProfileRequest,
  getProfileSuccess,
  deleteAccRequest,
  deleteAccSuccess,
  deleteAccFailed,
  logoutRequest,
  logoutSuccess,
  logoutFailed,
} = ProfileSlice.actions;

const profileReducer = ProfileSlice.reducer;

export default profileReducer;
