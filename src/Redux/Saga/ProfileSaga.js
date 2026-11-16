import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  changeNumberFailed,
  changeNumberReq,
  changeNumberSuccess,
  editProfileFailed,
  editProfileRequest,
  editProfileSuccess,
  getProfileFailed,
  getProfileRequest,
  getProfileSuccess,
  verifyChangeNumberReq,
  verifyChangeNumFailed,
  verifyChangeNumSuccess,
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

const editProfileSaga = function* editProfileWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.editProfile, payload);
    if (response && response?.data) {
      yield put(editProfileSuccess(response?.data));
    } else {
      yield put(editProfileFailed(response));
    }
  } catch (error) {
    yield put(editProfileFailed({ message: error?.message }));
  }
};

const changeNumberSaga = function* changeNumberWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.changeNumber, payload);
    if (response && response?.data) {
      yield put(changeNumberSuccess(response?.data));
    } else {
      yield put(changeNumberFailed(response));
    }
  } catch (error) {
    yield put(changeNumberFailed({ message: error?.message }));
  }
};

const verifyChangeNumberSaga = function* verifyChangeNumberWorkerSaga({
  payload,
}) {
  try {
    const response = yield call(ApiService.verifyChangeNumber, payload);
    if (response && response?.status === 200) {
      yield put(verifyChangeNumSuccess(response));
    } else {
      yield put(verifyChangeNumFailed(response));
    }
  } catch (error) {
    yield put(verifyChangeNumFailed({ message: error?.message }));
  }
};

export function* watchProfileSaga() {
  yield all([
    takeEvery(getProfileRequest.type, getProfileSaga),
    takeEvery(editProfileRequest.type, editProfileSaga),
    takeEvery(changeNumberReq.type, changeNumberSaga),
    takeEvery(verifyChangeNumberReq.type, verifyChangeNumberSaga),
  ]);
}
