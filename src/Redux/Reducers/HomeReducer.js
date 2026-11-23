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
};

export const HomeReducer = { ...homeReducer };
