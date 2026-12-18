import { CONST } from '../../Config';

const homeReducer = {
  /* --------------------------------------------------
  GET SEARCH RESULTS (HOME)
----------------------------------------------------- */

  searchResultReq: state => {
    state.searchRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  searchResultSuccess: (state, action) => {
    state.searchRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  searchResultFailed: (state, action) => {
    state.searchRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearSearchRes: state => {
    state.searchRes = null;
  },

  /* --------------------------------------------------
REPORT A POST
----------------------------------------------------- */

  reportPostRequest: state => {
    state.reportPostRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  reportPostSuccess: (state, action) => {
    state.reportPostRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  reportPostFailed: (state, action) => {
    state.reportPostRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearReportRes: state => {
    state.reportPostRes = null;
  },
};

export const HomeReducer = { ...homeReducer };
