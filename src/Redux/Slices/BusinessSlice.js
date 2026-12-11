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
  getDealsReq,
  getDealsSuccess,
  getDealsFailed,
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
  addLocalBusinessDeal,
  clearPostDeal,
  deleteDealFailed,
  deleteDealReq,
  deleteDealSuccess,
  clearDeleteDealRes,
  likeBusinessDealFailed,
  likeBusinessDealReq,
  likeBusinessDealSuccess,
  likeDealCommentFailed,
  likeDealCommentReq,
  likeDealCommentSuccess,
  getDealCommentsFailed,
  getDealCommentsReq,
  getDealCommentsSuccess,
  addDealCommentFailed,
  addDealCommentReq,
  addDealCommentSuccess,
  deleteDealCommentFailed,
  deleteDealCommentReq,
  deleteDealCommentSuccess,
  reportDealFailed,
  reportDealReq,
  reportDealSuccess,
  clearReportDealRes,
  deleteBusinessFailed,
  deleteBusinessReq,
  deleteBusinessSuccess,
  clearDeleteBusinessRes,
} = BusinessSlice.actions;

const businessReducer = BusinessSlice.reducer;

export default businessReducer;
