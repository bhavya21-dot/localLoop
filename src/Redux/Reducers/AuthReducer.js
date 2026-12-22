import { CONST } from '../../Config';

const authReducer = {
  setVersion: (state, action) => {
    state.appVersion = action.payload;
  },
  /* --------------------------------------------------
SET TOKEN
----------------------------------------------------- */
  setToken: (state, action) => {
    state.userToken = action.payload;
  },
  /* --------------------------------------------------
DELETE ACCOUNT
----------------------------------------------------- */

  deleteAccRequest: state => {
    state.deleteRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  deleteAccSuccess: (state, action) => {
    state.deleteRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    state.loginRes = null;
    state.userToken = null;
  },
  deleteAccFailed: (state, action) => {
    state.deleteRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  clearSession: state => {
    state.loginRes = null;
    state.otpRes = null;
    state.resendOtpRes = null;
    state.userToken = null;
  },
};

export const AuthReducer = { ...authReducer };
