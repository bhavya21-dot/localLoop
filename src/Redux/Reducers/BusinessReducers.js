import { CONST } from '../../Config';

const businessReducer = {
  getAllBusinessReq: state => {
    state.getAllBusinessRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getAllBusinessSuccess: (state, action) => {
    state.getAllBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getAllBusinessFailed: (state, action) => {
    state.getAllBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  getBusinessDetailsReq: state => {
    state.getBusinessDetailsRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  getBusinessDetailsSuccess: (state, action) => {
    state.getBusinessDetailsRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getBusinessDetailsFailed: (state, action) => {
    state.getBusinessDetailsRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  getBusinessDealsReq: state => {
    state.getBusinessDealsRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  getBusinessDealsSuccess: (state, action) => {
    state.getBusinessDealsRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getBusinessDealsFailed: (state, action) => {
    state.getBusinessDealsRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  createBusinessRequest: state => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
    state.lastCreatedBusiness = null;
  },
  createBusinessSuccess: (state, action) => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    state.lastCreatedBusiness = action.payload?.data ?? action.payload ?? null;
  },
  createBusinessFailed: (state, action) => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearCreateBusinessRes: state => {
    state.createBusinessRes = null;
  },
  clearLastCreatedBusiness: state => {
    state.lastCreatedBusiness = null;
  },

  updateBusinessReq: state => {
    state.updateBusinessRes = { status: CONST.RESPONSES.NULL, response: null };
    state.lastUpdatedBusiness = null;
  },
  updateBusinessSuccess: (state, action) => {
    state.updateBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    state.lastUpdatedBusiness = action.payload?.data ?? action.payload ?? null;
  },
  updateBusinessFailed: (state, action) => {
    state.updateBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearUpdateBusinessRes: state => {
    state.updateBusinessRes = null;
  },
  clearLastUpdatedBusiness: state => {
    state.lastUpdatedBusiness = null;
  },

  postDealRequest: state => {
    state.postDealRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  postDealSuccess: (state, action) => {
    state.postDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  postDealFailed: (state, action) => {
    state.postDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearPostDeal: state => {
    state.postDealRes = null;
  },

  deleteDealReq: state => {
    state.deleteDealRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  deleteDealSuccess: (state, action) => {
    state.deleteDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  deleteDealFailed: (state, action) => {
    state.deleteDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearDeleteDealRes: state => {
    state.deleteDealRes = null;
  },
};

export const BusinessReducer = { ...businessReducer };
