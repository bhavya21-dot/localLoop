import Keys from 'react-native-keys';

let mode = 'development'; // development || production

const development = {
  BASE_URL: Keys.BASE_URL_DEV,
  IS_TESTDATA: '1',
};

const production = {
  BASE_URL: Keys.BASE_URL_PRODUCTION,
  IS_TESTDATA: '0',
};

let usedMode = mode === 'development' ? development : production;

export const VARIABLE = {
  BASE_URL: usedMode.BASE_URL,
  IS_TESTDATA: usedMode.IS_TESTDATA,
};
