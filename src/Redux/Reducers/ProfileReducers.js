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
};

export const ProfileReducer = { ...profileReducer };
