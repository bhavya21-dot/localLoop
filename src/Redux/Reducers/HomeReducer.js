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
GET COMMENTS OF A POST
----------------------------------------------------- */

  getPostCommentReq: state => {
    state.commentRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getPostCommentSuccess: (state, action) => {
    state.commentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getPostCommentFailed: (state, action) => {
    state.commentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  /* --------------------------------------------------
ADD A COMMENT UNDER A POST
----------------------------------------------------- */

  postCommentRequest: state => {
    state.addCommentRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  postCommentSuccess: (state, action) => {
    state.addCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  postCommentFailed: (state, action) => {
    state.addCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  /* --------------------------------------------------
LIKE A COMMENT UNDER A POST
----------------------------------------------------- */

  likeCommentReq: state => {
    state.likeCommentRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  likeCommentSuccess: (state, action) => {
    state.likeCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  likeCommentFailed: (state, action) => {
    state.likeCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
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
