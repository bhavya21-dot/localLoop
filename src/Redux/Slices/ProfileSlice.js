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
  updateNotificationSuccess,
  updateNotificationFailed,
  verifyChangeNumSuccess,
  verifyChangeNumberReq,
  verifyChangeNumFailed,
  updateNotificationReq,
  clearUpdateNotifyRes,
  getNotificationSuccess,
  getNotificationFailed,
  changeNumberSuccess,
  changeNumberFailed,
  editProfileSuccess,
  editProfileRequest,
  clearCreatePostRes,
  clearProfileState,
  createPostSuccess,
  createPostRequest,
  getNotificationReq,
  editProfileFailed,
  getProfileSuccess,
  getProfileRequest,
  createPostFailed,
  getProfileFailed,
  clearVerifyState,
  clearChangeNum,
  clearEditState,
  changeNumberReq,
  getUserPostFailed,
  getUserPostReq,
  getUserPostSuccess,
  updateProfile,
  readNotificationFailed,
  readNotificationReq,
  readNotificationSuccess,
} = ProfileSlice.actions;

const profileReducer = ProfileSlice.reducer;

export default profileReducer;
