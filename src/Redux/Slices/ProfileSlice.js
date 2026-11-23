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
  editProfileFailed,
  editProfileRequest,
  editProfileSuccess,
  changeNumberFailed,
  changeNumberReq,
  changeNumberSuccess,
  clearChangeNum,
  clearEditState,
  verifyChangeNumFailed,
  verifyChangeNumSuccess,
  verifyChangeNumberReq,
  clearVerifyState,
  clearProfileState,
  getNotificationFailed,
  getNotificationReq,
  getNotificationSuccess,
  updateNotificationFailed,
  updateNotificationReq,
  updateNotificationSuccess,
  clearUpdateNotifyRes,
  createPostFailed,
  createPostRequest,
  createPostSuccess,
} = ProfileSlice.actions;

const profileReducer = ProfileSlice.reducer;

export default profileReducer;
