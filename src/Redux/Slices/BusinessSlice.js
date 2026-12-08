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
  getBusinessDealsFailed,
  getBusinessDealsReq,
  getBusinessDealsSuccess,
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
  clearPostDeal,
  deleteDealFailed,
  deleteDealReq,
  deleteDealSuccess,
  clearDeleteDealRes,
} = BusinessSlice.actions;

const businessReducer = BusinessSlice.reducer;

export default businessReducer;
