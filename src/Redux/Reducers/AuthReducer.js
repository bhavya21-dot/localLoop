import { CONST } from '../../Config';

const authReducer = {
  setVersion: (state, action) => {
    state.appVersion = action.payload;
  },

  refreshTokenRequest: state => {
    state.refreshRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  refreshTokenSuccess: (state, action) => {
    state.refreshRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  refreshTokenFailed: (state, action) => {
    state.refreshRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  masterDetailsReq: state => {
    state.masterDetails = { status: CONST.RESPONSES.NULL, response: null };
  },
  masterDetailsSuccess: (state, action) => {
    state.masterDetails = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  masterDetailsFailed: (state, action) => {
    state.masterDetails = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  loginRequest: state => {
    state.loginRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  loginSuccess: (state, action) => {
    state.loginRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  loginFailed: (state, action) => {
    state.loginRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  setToken: (state, action) => {
    state.userToken = action.payload;
  },

  otpRequest: state => {
    state.otpRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  otpSuccess: (state, action) => {
    state.otpRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  otpFailed: (state, action) => {
    state.otpRes = { status: CONST.RESPONSES.FAILED, response: action.payload };
  },
  clearOtpState: state => {
    state.otpRes = null;
  },

  resendOtpRequest: state => {
    state.resendOtpRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  resendOtpSuccess: (state, action) => {
    state.resendOtpRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  resendOtpFailed: (state, action) => {
    state.resendOtpRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  getDistrictRequest: state => {
    state.districtRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  getDistrictSuccess: (state, action) => {
    state.districtRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getDistrictFailed: (state, action) => {
    state.districtRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  logoutRequest: state => {
    state.logoutRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  logoutSuccess: (state, action) => {
    state.logoutRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    state.loginRes = null;
    state.userToken = null;
  },
  logoutFailed: (state, action) => {
    state.logoutRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearLogoutRes: state => {
    state.logoutRes = null;
  },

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
  clearDeleteAccRes: state => {
    state.deleteRes = null;
  },

  clearSession: state => {
    state.loginRes = null;
    state.otpRes = null;
    state.resendOtpRes = null;
    state.userToken = null;
  },

  checkUpdateRequest: state => {
    state.updateRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  checkUpdateSuccess: (state, action) => {
    state.updateRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  checkUpdateFailed: (state, action) => {
    state.updateRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
};

export const AuthReducer = { ...authReducer };
