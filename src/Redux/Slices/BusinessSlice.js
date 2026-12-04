import { BUSINESS } from './SliceKeys';
import { BusinessReducer } from '../Reducers/BusinessReducers';
import { createSlice } from '@reduxjs/toolkit';

export const initialState = {};

const BusinessSlice = createSlice({
  name: BUSINESS,
  initialState: initialState,
  reducers: { ...BusinessReducer },
});

export const {
  getAllBusinessFailed,
  getAllBusinessReq,
  getAllBusinessSuccess,
  getBusinessDetailsFailed,
  getBusinessDetailsReq,
  getBusinessDetailsSuccess,
  createBusinessFailed,
  createBusinessRequest,
  createBusinessSuccess,
} = BusinessSlice.actions;

const businessReducer = BusinessSlice.reducer;

export default businessReducer;
