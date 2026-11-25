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
  getPostRequest,
  getPostSuccess,
  getPostsFailed,
  clearPostsRes,
  likePostFailed,
  likePostRequest,
  likePostSuccess,
  searchResultFailed,
  searchResultReq,
  searchResultSuccess,
  clearSearchRes,
  getPostCommentFailed,
  getPostCommentReq,
  getPostCommentSuccess,
  postCommentFailed,
  postCommentRequest,
  postCommentSuccess,
  likeCommentFailed,
  likeCommentReq,
  likeCommentSuccess,
  reportPostFailed,
  reportPostRequest,
  reportPostSuccess,
} = HomeSlice.actions;

const homeReducer = HomeSlice.reducer;

export default homeReducer;
