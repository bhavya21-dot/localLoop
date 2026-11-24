import { CONST } from '../../Config';

const homeReducer = {
  getPostRequest: state => {
    state.posts = { status: CONST.RESPONSES.NULL, response: null };
  },
  getPostSuccess: (state, action) => {
    state.posts = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getPostsFailed: (state, action) => {
    state.posts = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearPostsRes: state => {
    state.posts = null;
  },

  likePostRequest: state => {
    state.likeRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  likePostSuccess: (state, action) => {
    state.likeRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  likePostFailed: (state, action) => {
    state.likeRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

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
};

export const HomeReducer = { ...homeReducer };
