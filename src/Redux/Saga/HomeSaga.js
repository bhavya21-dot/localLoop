import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {} from '../Slices/ProfileSlice';
import {
  getPostRequest,
  getPostsFailed,
  getPostSuccess,
  likePostFailed,
  likePostRequest,
  likePostSuccess,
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

const likePostSaga = function* likePostWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.likeDislikePosts, payload);
    if (response && response?.status === 200) {
      yield put(likePostSuccess(response));
    } else {
      yield put(likePostFailed(response));
    }
  } catch (error) {
    yield put(likePostFailed({ message: error?.message }));
  }
};

export function* watchHomeSaga() {
  yield all([
    takeEvery(getPostRequest.type, getPostSaga),
    takeEvery(likePostRequest.type, likePostSaga),
  ]);
}
