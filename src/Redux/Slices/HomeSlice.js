import { HOME } from './SliceKeys';
import { HomeReducer } from '../Reducers';
import { createSlice } from '@reduxjs/toolkit';

export const initialState = {};

const HomeSlice = createSlice({
  name: HOME,
  initialState: initialState,
  reducers: { ...HomeReducer },
});

export const { getPostRequest, getPostSuccess, getPostsFailed } =
  HomeSlice.actions;

const homeReducer = HomeSlice.reducer;

export default homeReducer;
