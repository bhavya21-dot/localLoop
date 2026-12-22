import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  updateNotificationSuccess,
  updateNotificationFailed,
  updateNotificationReq,
  getNotificationSuccess,
  getNotificationFailed,
  changeNumberSuccess,
  changeNumberFailed,
  editProfileSuccess,
  editProfileRequest,
  getNotificationReq,
  editProfileFailed,
  changeNumberReq,
  readNotificationSuccess,
  readNotificationFailed,
  readNotificationReq,
} from '../Slices/ProfileSlice';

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
    const response = yield call(ApiService.updateNotificationStatus);
    if (response?.status === 200) {
      yield put(
        updateNotificationSuccess({
          ...response,
          desired_is_notifications_on: payload?.desired_is_notifications_on,
        }),
      );
    } else {
      yield put(
        updateNotificationFailed({
          ...(response ?? {}),
          desired_is_notifications_on: payload?.desired_is_notifications_on,
        }),
      );
    }
  } catch (error) {
    yield put(
      updateNotificationFailed({
        desired_is_notifications_on: payload?.desired_is_notifications_on,
        message:
          error?.response?.data?.message ??
          error?.response?.message ??
          error?.message,
      }),
    );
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

export function* watchProfileSaga() {
  yield all([
    takeEvery(editProfileRequest.type, editProfileSaga),
    takeEvery(changeNumberReq.type, changeNumberSaga),
    takeEvery(getNotificationReq.type, getNotificationsSaga),
    takeEvery(updateNotificationReq.type, updateNotificationSaga),
    takeEvery(readNotificationReq.type, readNotificationSaga),
  ]);
}
