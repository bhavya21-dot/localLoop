import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getPostRequest,
  getPostsFailed,
  getPostSuccess,
  likePostFailed,
  likePostRequest,
  likePostSuccess,
  searchResultFailed,
  searchResultReq,
  searchResultSuccess,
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

const getSearchResSaga = function* getSearchResWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getSearchResults, payload);
    if (response && response?.data) {
      yield put(searchResultSuccess(response?.data));
    } else {
      yield put(searchResultFailed(response));
    }
  } catch (error) {
    yield put(searchResultFailed({ message: error?.message }));
  }
};

export function* watchHomeSaga() {
  yield all([
    takeEvery(getPostRequest.type, getPostSaga),
    takeEvery(likePostRequest.type, likePostSaga),
    takeEvery(searchResultReq.type, getSearchResSaga),
  ]);
}
