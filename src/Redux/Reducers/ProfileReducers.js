import { CONST } from '../../Config';

const profileReducer = {
  /* --------------------------------------------------
GET USER PROFILE
----------------------------------------------------- */

  getProfileRequest: state => {
    state.getProfileRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  getProfileSuccess: (state, action) => {
    state.getProfileRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getProfileFailed: (state, action) => {
    state.getProfileRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearProfileState: state => {
    state.getProfileRes = null;
  },

  /* --------------------------------------------------
EDIT PROFILE
----------------------------------------------------- */

  editProfileRequest: state => {
    state.editProfileRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  editProfileSuccess: (state, action) => {
    state.editProfileRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  editProfileFailed: (state, action) => {
    state.editProfileRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  updateProfile: (state, action) => {
    const updates = action.payload || {};
    if (!state.getProfileRes?.response) return;

    if (state.getProfileRes?.response?.data) {
      state.getProfileRes.response.data = {
        ...state.getProfileRes.response.data,
        ...updates,
      };
    } else {
      state.getProfileRes.response = {
        ...state.getProfileRes.response,
        ...updates,
      };
    }
  },
  clearEditState: state => {
    state.editProfileRes = null;
  },

  /* --------------------------------------------------
CHANGE PHONE NUMBER
----------------------------------------------------- */

  changeNumberReq: state => {
    state.changeNumRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  changeNumberSuccess: (state, action) => {
    state.changeNumRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  changeNumberFailed: (state, action) => {
    state.changeNumRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearChangeNum: state => {
    state.changeNumRes = null;
  },

  /* --------------------------------------------------
VERIFY CHANGED NUMBER
----------------------------------------------------- */

  verifyChangeNumberReq: state => {
    state.verifyChangeNumRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  verifyChangeNumSuccess: (state, action) => {
    state.verifyChangeNumRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  verifyChangeNumFailed: (state, action) => {
    state.verifyChangeNumRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearVerifyState: state => {
    state.verifyChangeNumRes = null;
  },

  /* --------------------------------------------------
GET NOTIFICATIONS
----------------------------------------------------- */

  getNotificationReq: state => {
    state.notificationRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getNotificationSuccess: (state, action) => {
    state.notificationRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getNotificationFailed: (state, action) => {
    state.notificationRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  /* --------------------------------------------------
UPDATE NOTIFICATION SETTINGS
----------------------------------------------------- */

  updateNotificationReq: state => {
    state.updateNotifyRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  updateNotificationSuccess: (state, action) => {
    state.updateNotifyRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  updateNotificationFailed: (state, action) => {
    state.updateNotifyRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearUpdateNotifyRes: state => {
    state.updateNotifyRes = null;
  },

  /* --------------------------------------------------
READ NOTIFICATION
----------------------------------------------------- */

  readNotificationReq: (state, action) => {
    state.readNotificationRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
    const list = state.notificationRes?.response?.list;
    if (list) {
      const ids = (action.payload ?? []).map(String);
      list.forEach(n => {
        if (ids.includes(String(n.id))) n.is_read = 1;
      });
    }
  },
  readNotificationSuccess: (state, action) => {
    state.readNotificationRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  readNotificationFailed: (state, action) => {
    state.readNotificationRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  /* --------------------------------------------------
CREATE POST
----------------------------------------------------- */

  createPostRequest: state => {
    state.createPostRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  createPostSuccess: (state, action) => {
    state.createPostRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  createPostFailed: (state, action) => {
    state.createPostRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearCreatePostRes: state => {
    state.createPostRes = null;
  },

  /* --------------------------------------------------
FETCH USER's POSTS
----------------------------------------------------- */

  getUserPostReq: state => {
    state.userPostRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getUserPostSuccess: (state, action) => {
    state.userPostRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getUserPostFailed: (state, action) => {
    state.userPostRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearUserPostRes: state => {
    state.userPostRes = null;
  },
};

export const ProfileReducer = { ...profileReducer };
