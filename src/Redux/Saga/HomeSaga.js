import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {} from '../Slices/ProfileSlice';
import {
  getPostRequest,
  getPostsFailed,
  getPostSuccess,
} from '../Slices/HomeSlice';

const getPostSaga = function* getPostsWorkerSaga() {
  try {
    const response = yield call(ApiService.getPosts);
    if (response && response?.data) {
      yield put(getPostSuccess(response?.data));
    } else {
      yield put(getPostsFailed(response));
    }
  } catch (error) {
    yield put(getPostsFailed({ message: error?.message }));
  }
};

export function* watchHomeSaga() {
  yield all([takeEvery(getPostRequest.type, getPostSaga)]);
}
