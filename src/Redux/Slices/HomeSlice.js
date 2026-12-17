import { HOME } from './SliceKeys';
import { HomeReducer } from '../Reducers';
import { createSlice } from '@reduxjs/toolkit';

export const initialState = {};

const HomeSlice = createSlice({
  name: HOME,
  initialState: initialState,
  reducers: { ...HomeReducer },
});

export const {
  getPostCommentSuccess,
  getPostCommentFailed,
  postCommentSuccess,
  reportPostSuccess,
  postCommentFailed,
  reportPostFailed,
  clearReportRes,
  searchResultSuccess,
  searchResultFailed,
  likeCommentSuccess,
  likeCommentFailed,
  getPostCommentReq,
  clearLikePostRes,
  postCommentRequest,
  reportPostRequest,
  likeCommentReq,
  clearSearchRes,
  clearPostsRes,
  searchResultReq,
} = HomeSlice.actions;

const homeReducer = HomeSlice.reducer;

export default homeReducer;
