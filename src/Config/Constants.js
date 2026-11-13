export const CONST = {
  SCREENS: {
    AUTH: {
      LOGIN: 'Login',
      VERIFY_OTP: 'verifyOTP',
      COMPLETE_PROFILE: 'completeProfile',
    },
    DASHBOARD: {
      HOME: 'Home',
      DEALS: 'Deals',
      CHAT: 'Chat',
      PROFILE: 'Profile',
      ADD: 'Add',
    },
    PROFILE: {
      EDIT_PROFILE: 'editProfile',
      CHANGE_NUMBER: 'changeNumber',
      HELP_SUPPORT: 'helpAndSupport',
    },
    MAIN: 'Main',
    AUTHENTICATION: 'Auth',
  },
  IS_DEVELOPING_MODE: true,
  IS_TESTDATA: 1,
  BASE_URL: {
    DEV: 'http://192.168.1.225:9591',
    PRODUCTION: 'https://api.localloop.co',
  },
  TIMEOUT: 15000,
};
