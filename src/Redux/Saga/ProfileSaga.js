import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  deleteAccFailed,
  deleteAccRequest,
  deleteAccSuccess,
  getProfileFailed,
  getProfileRequest,
  getProfileSuccess,
  logoutFailed,
  logoutRequest,
  logoutSuccess,
} from '../Slices/ProfileSlice';

const getProfileSaga = function* getProfileWorkerSaga() {
  try {
    const response = yield call(ApiService.getProfile);
    if (response && response?.data) {
      yield put(getProfileSuccess(response?.data));
    } else {
      yield put(getProfileFailed(response));
    }
  } catch (error) {
    yield put(getProfileFailed({ message: error?.message }));
  }
};

export function* watchProfileSaga() {
  yield all([takeEvery(getProfileRequest.type, getProfileSaga)]);
}
