import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  updateNotificationSuccess,
  updateNotificationFailed,
  verifyChangeNumSuccess,
  verifyChangeNumberReq,
  verifyChangeNumFailed,
  updateNotificationReq,
  getNotificationSuccess,
  getNotificationFailed,
  changeNumberSuccess,
  changeNumberFailed,
  editProfileSuccess,
  editProfileRequest,
  getNotificationReq,
  createPostSuccess,
  createPostRequest,
  editProfileFailed,
  getProfileSuccess,
  getProfileRequest,
  createPostFailed,
  getProfileFailed,
  changeNumberReq,
  getUserPostSuccess,
  getUserPostFailed,
  getUserPostReq,
  readNotificationSuccess,
  readNotificationFailed,
  readNotificationReq,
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
    const errorData = error?.response?.data;
    yield put(
      getProfileFailed({
        ...(errorData && typeof errorData === 'object' ? errorData : {}),
        status: error?.response?.status ?? errorData?.status,
        message: errorData?.message ?? error?.message,
      }),
    );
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

const getNotificationsSaga = function* getNotificationsWorkerSaga() {
  try {
    const response = yield call(ApiService.getNotifications);
    if (response && response?.data) {
      yield put(getNotificationSuccess(response?.data));
    } else {
      yield put(getNotificationFailed(response));
    }
  } catch (error) {
    yield put(getNotificationFailed({ message: error?.message }));
  }
};

const updateNotificationSaga = function* updateNotificationWorkerSaga({
  payload,
}) {
  try {
    const response = yield call(ApiService.updateNotificationStatus, payload);
    if (response?.status === 200) {
      yield put(updateNotificationSuccess(response?.message));
    } else {
      yield put(updateNotificationFailed(response));
    }
  } catch (error) {
    yield put(updateNotificationFailed({ message: error?.message }));
  }
};

const readNotificationSaga = function* readNotificationWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.readNotification, payload);
    if (response?.status === 200) {
      yield put(readNotificationSuccess(response));
    } else {
      yield put(readNotificationFailed(response));
    }
  } catch (error) {
    yield put(readNotificationFailed({ message: error?.message }));
  }
};

const createPostSaga = function* createPostWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.createPost, payload);
    if (response?.status === 200 || response?.data) {
      yield put(createPostSuccess(response?.data ?? response));
    } else {
      yield put(createPostFailed(response));
    }
  } catch (error) {
    yield put(
      createPostFailed(
        error?.response?.data ?? {
          status: error?.response?.status,
          message: error?.message,
        },
      ),
    );
  }
};

const getUserPostSaga = function* getUserPostWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getMyPosts, payload);
    if (response && response?.data) {
      yield put(getUserPostSuccess(response?.data));
    } else {
      yield put(getUserPostFailed(response));
    }
  } catch (error) {
    yield put(
      getUserPostFailed(
        error?.response?.data ?? {
          status: error?.response?.status,
          message: error?.message,
        },
      ),
    );
  }
};

export function* watchProfileSaga() {
  yield all([
    takeEvery(getProfileRequest.type, getProfileSaga),
    takeEvery(editProfileRequest.type, editProfileSaga),
    takeEvery(changeNumberReq.type, changeNumberSaga),
    takeEvery(verifyChangeNumberReq.type, verifyChangeNumberSaga),
    takeEvery(getNotificationReq.type, getNotificationsSaga),
    takeEvery(updateNotificationReq.type, updateNotificationSaga),
    takeEvery(readNotificationReq.type, readNotificationSaga),
    takeEvery(createPostRequest.type, createPostSaga),
    takeEvery(getUserPostReq.type, getUserPostSaga),
  ]);
}
