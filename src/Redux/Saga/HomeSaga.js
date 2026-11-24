import { all, call, put, takeEvery } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getPostCommentFailed,
  getPostCommentReq,
  getPostCommentSuccess,
  getPostRequest,
  getPostsFailed,
  getPostSuccess,
  likeCommentFailed,
  likeCommentReq,
  likeCommentSuccess,
  likePostFailed,
  likePostRequest,
  likePostSuccess,
  postCommentFailed,
  postCommentRequest,
  postCommentSuccess,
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

const getPostCommentsSaga = function* getPostCommentsWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getPostComments, payload);
    if (response && response?.data) {
      yield put(getPostCommentSuccess(response?.data));
    } else {
      yield put(getPostCommentFailed(response));
    }
  } catch (error) {
    yield put(getPostCommentFailed({ message: error?.message }));
  }
};

const addCommentSaga = function* addCommentWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.addComment, payload);
    if (response && response?.data) {
      yield put(postCommentSuccess(response?.data));
    } else {
      yield put(postCommentFailed(response));
    }
  } catch (error) {
    yield put(postCommentFailed({ message: error?.message }));
  }
};

const likeCommentSaga = function* likeCommentWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.likeComment, payload);
    if (response && response?.status === 200) {
      yield put(likeCommentSuccess(response));
    } else {
      yield put(likeCommentFailed(response));
    }
  } catch (error) {
    yield put(postCommentFailed({ message: error?.message }));
  }
};

export function* watchHomeSaga() {
  yield all([
    takeEvery(getPostRequest.type, getPostSaga),
    takeEvery(likePostRequest.type, likePostSaga),
    takeEvery(searchResultReq.type, getSearchResSaga),
    takeEvery(getPostCommentReq.type, getPostCommentsSaga),
    takeEvery(postCommentRequest.type, addCommentSaga),
    takeEvery(likeCommentReq.type, likeCommentSaga),
  ]);
}
