import { CONST } from '../../Config';

const authReducer = {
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
};

export const AuthReducer = { ...authReducer };
