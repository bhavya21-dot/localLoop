import { put, takeEvery, call, all } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  deleteAccRequest,
  deleteAccSuccess,
  deleteAccFailed,
} from '../Slices/AuthSlice';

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
  yield all([takeEvery(deleteAccRequest.type, deleteAccountSaga)]);
}
