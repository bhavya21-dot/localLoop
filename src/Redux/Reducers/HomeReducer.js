import { CONST } from '../../Config';

const homeReducer = {
  /* --------------------------------------------------
GET POSTS FOR HOME SCREEN
----------------------------------------------------- */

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

  /* --------------------------------------------------
LIKE/DISLIKE POSTS
----------------------------------------------------- */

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
  clearLikePostRes: state => {
    state.likeRes = null;
  },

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
GET REPLY OF A COMMENT
----------------------------------------------------- */

  getCommentReplyReq: state => {
    state.repliesRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getCommentReplySuccess: (state, action) => {
    state.repliesRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getCommentReplyFailed: (state, action) => {
    state.repliesRes = {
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
DELETE A POST
----------------------------------------------------- */

  deletePostReq: state => {
    state.deletePostRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  deletePostSuccess: (state, action) => {
    state.deletePostRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  deletePostFailed: (state, action) => {
    state.deletePostRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearDeletePostRes: state => {
    state.deletePostRes = null;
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

  /* --------------------------------------------------
REPORT A COMMENT
----------------------------------------------------- */

  reportCommentReq: state => {
    state.reportCommentRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  reportCommentSuccess: (state, action) => {
    state.reportCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  reportCommentFailed: (state, action) => {
    state.reportCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearReportCommentRes: state => {
    state.reportCommentRes = null;
  },

  /* --------------------------------------------------
DELETE COMMENT
----------------------------------------------------- */

  deleteCommentReq: state => {
    state.deleteCommentRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  deleteCommentSuccess: (state, action) => {
    state.deleteCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  deleteCommentFailed: (state, action) => {
    state.deleteCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearDeleteCommentRes: state => {
    state.deleteCommentRes = null;
  },
};

export const HomeReducer = { ...homeReducer };
