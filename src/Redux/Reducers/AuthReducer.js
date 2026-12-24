const authReducer = {
  setVersion: (state, action) => {
    state.appVersion = action.payload;
  },

  setToken: (state, action) => {
    state.userToken = action.payload;
  },

  clearSession: state => {
    state.loginRes = null;
    state.otpRes = null;
    state.resendOtpRes = null;
    state.userToken = null;
  },
};

export const AuthReducer = { ...authReducer };
