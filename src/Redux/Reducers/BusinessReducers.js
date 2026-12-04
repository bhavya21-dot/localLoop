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

  createBusinessRequest: state => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  createBusinessSuccess: (state, action) => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  createBusinessFailed: (state, action) => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
};

export const BusinessReducer = { ...businessReducer };
