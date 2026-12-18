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
  likePostSuccess,
  likePostFailed,
  clearLikePostRes,
  getPostRequest,
  getPostsFailed,
  getPostSuccess,
  postCommentRequest,
  reportPostRequest,
  likeCommentReq,
  likePostRequest,
  clearSearchRes,
  clearPostsRes,
  searchResultReq,
  deletePostFailed,
  deletePostReq,
  deletePostSuccess,
  clearDeletePostRes,
  reportCommentFailed,
  reportCommentReq,
  reportCommentSuccess,
  clearReportCommentRes,
  deleteCommentFailed,
  deleteCommentReq,
  deleteCommentSuccess,
  clearDeleteCommentRes,
  getCommentReplyFailed,
  getCommentReplyReq,
  getCommentReplySuccess,
} = HomeSlice.actions;

const homeReducer = HomeSlice.reducer;

export default homeReducer;
