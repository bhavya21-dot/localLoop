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
  reportPostSuccess,
  reportPostFailed,
  clearReportRes,
  searchResultSuccess,
  searchResultFailed,
  reportPostRequest,
  clearSearchRes,
  searchResultReq,
} = HomeSlice.actions;

const homeReducer = HomeSlice.reducer;

export default homeReducer;
