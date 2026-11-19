import { put, takeEvery, call, all } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import { GLOBAL } from '../../Helpers/Global';
import {
  refreshTokenRequest,
  refreshTokenSuccess,
  refreshTokenFailed,
  getDistrictFailed,
  getDistrictRequest,
  getDistrictSuccess,
  resendOtpRequest,
  resendOtpSuccess,
  resendOtpFailed,
  deleteAccRequest,
  deleteAccSuccess,
  deleteAccFailed,
  logoutFailed,
  logoutRequest,
  logoutSuccess,
  loginRequest,
  loginSuccess,
  loginFailed,
  otpRequest,
  otpSuccess,
  otpFailed,
  setToken,
  checkUpdateSuccess,
  checkUpdateFailed,
  checkUpdateRequest,
  masterDetailsSuccess,
  masterDetailsFailed,
  masterDetailsReq,
} from '../Slices/AuthSlice';

const checkUpdateSaga = function* checkUpdateWorkerSaga() {
  try {
    const response = yield call(ApiService.checkUpdate);
    if (response && response?.data) {
      yield put(checkUpdateSuccess(response?.data));
    } else {
      yield put(checkUpdateFailed(response));
    }
  } catch (error) {
    yield put(checkUpdateFailed({ message: error?.message }));
  }
};

const masterDetailSaga = function* masterDetailWorkerSaga() {
  try {
    const response = yield call(ApiService.getMasterDetails);
    if (response && response?.data) {
      yield put(masterDetailsSuccess(response?.data));
    } else {
      yield put(masterDetailsFailed(response));
    }
  } catch (error) {
    yield put(checkUpdateFailed({ message: error?.message }));
  }
};

const refreshTokenSaga = function* refreshTokenWorkerSaga() {
  try {
    const response = yield call(ApiService.refreshToken);
    if (response && response?.data) {
      GLOBAL.refreshToken = response?.data?.refreshToken;
      yield put(refreshTokenSuccess(response?.data));
    } else {
      yield put(refreshTokenFailed(response));
    }
  } catch (error) {
    yield put(refreshTokenFailed({ message: error?.message }));
  }
};

const loginSaga = function* loginWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.login, payload);
    if (response && response?.token) {
      //yield put(setToken(response?.token));
      GLOBAL.userToken = response?.token;
      yield put(loginSuccess(response));
    } else {
      yield put(loginFailed(response));
    }
  } catch (error) {
    yield put(
      loginFailed(error?.response?.data ?? { message: error?.message }),
    );
  }
};

const verifyOtpSaga = function* verifyOtpWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.verifyOTP, payload);
    if (response && response?.data) {
      yield put(otpSuccess(response));
    } else {
      yield put(otpFailed(response));
    }
  } catch (error) {
    yield put(otpFailed(error?.response?.data ?? { message: error?.message }));
  }
};

const resendOtpSaga = function* resendOtpWorkerSaga() {
  try {
    const response = yield call(ApiService.resendOtp);
    if (response) {
      yield put(resendOtpSuccess(response));
    } else {
      yield put(resendOtpFailed(response));
    }
  } catch (error) {
    yield put(resendOtpFailed({ message: error?.message }));
  }
};

const getDistrictSaga = function* getDistrictWorkerSaga() {
  try {
    const response = yield call(ApiService.getDistricts);
    if (response && response?.data) {
      yield put(getDistrictSuccess(response));
    } else {
      yield put(getDistrictFailed(response));
    }
  } catch (error) {
    yield put(getDistrictFailed({ message: error?.message }));
  }
};
const logoutSaga = function* logoutWorkerSaga() {
  try {
    const response = yield call(ApiService.logout);
    if (response && response?.status === 200) {
      yield put(logoutSuccess(response));
    } else {
      yield put(logoutFailed(response));
    }
  } catch (error) {
    yield put(logoutFailed({ message: error?.message }));
  }
};

const deleteAccountSaga = function* deleteAccountWorkerSaga() {
  try {
    const response = yield call(ApiService.deleteAccount);
    if (response && response?.status === 200) {
      yield put(deleteAccSuccess(response));
    } else {
      yield put(deleteAccFailed(response));
    }
  } catch (error) {
    yield put(deleteAccFailed({ message: error?.message }));
  }
};

export function* watchAuthSaga() {
  yield all([
    takeEvery(masterDetailsReq.type, masterDetailSaga),
    takeEvery(checkUpdateRequest.type, checkUpdateSaga),
    takeEvery(refreshTokenRequest.type, refreshTokenSaga),
    takeEvery(loginRequest.type, loginSaga),
    takeEvery(otpRequest.type, verifyOtpSaga),
    takeEvery(getDistrictRequest.type, getDistrictSaga),
    takeEvery(resendOtpRequest.type, resendOtpSaga),
    takeEvery(logoutRequest.type, logoutSaga),
    takeEvery(deleteAccRequest.type, deleteAccountSaga),
  ]);
}
