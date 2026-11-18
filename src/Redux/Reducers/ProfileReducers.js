import { CONST } from '../../Config';

const profileReducer = {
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
  clearEditState: state => {
    state.editProfileRes = null;
  },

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
};

export const ProfileReducer = { ...profileReducer };
