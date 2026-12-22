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
  getBusinessDetailsFailed,
  getBusinessDetailsReq,
  getBusinessDetailsSuccess,
  createBusinessFailed,
  createBusinessRequest,
  createBusinessSuccess,
  clearCreateBusinessRes,
  clearLastCreatedBusiness,
  updateBusinessFailed,
  updateBusinessReq,
  updateBusinessSuccess,
  clearUpdateBusinessRes,
  clearLastUpdatedBusiness,
  postDealFailed,
  postDealRequest,
  postDealSuccess,
  addLocalBusinessDeal,
  clearPostDeal,
  clearDeleteBusinessRes,
} = BusinessSlice.actions;

const businessReducer = BusinessSlice.reducer;

export default businessReducer;
