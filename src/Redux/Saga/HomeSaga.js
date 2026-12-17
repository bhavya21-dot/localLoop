import { all, call, put, takeEvery, takeLatest } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getPostCommentSuccess,
  getPostCommentFailed,
  postCommentSuccess,
  reportPostSuccess,
  postCommentFailed,
  reportPostFailed,
  searchResultSuccess,
  searchResultFailed,
  likeCommentSuccess,
  likeCommentFailed,
  getPostCommentReq,
  postCommentRequest,
  reportPostRequest,
  likeCommentReq,
  searchResultReq,
} from '../Slices/HomeSlice';

const getSearchResSaga = function* getSearchResWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getSearchResults, payload);
    if (response && response?.data) {
      yield put(
        searchResultSuccess({
          ...response?.data,
          search_text: payload?.search_text,
        }),
      );
    } else {
      yield put(
        searchResultFailed({
          ...(response ?? {}),
          search_text: payload?.search_text,
        }),
      );
    }
  } catch (error) {
    yield put(
      searchResultFailed({
        message: error?.message,
        search_text: payload?.search_text,
      }),
    );
  }
};

const getPostCommentsSaga = function* getPostCommentsWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getPostComments, payload);
    if (response && response?.data) {
      yield put(
        getPostCommentSuccess({
          ...response.data,
          post_id: response.data?.post_id ?? payload?.post_id,
        }),
      );
    } else {
      yield put(
        getPostCommentFailed({
          ...(response ?? {}),
          post_id: payload?.post_id,
        }),
      );
    }
  } catch (error) {
    yield put(
      getPostCommentFailed({
        message: error?.message,
        post_id: payload?.post_id,
      }),
    );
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
    yield put(likeCommentFailed({ message: error?.message }));
  }
};

const reportPostSaga = function* reportPostWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.reportPost, payload);
    if (response) {
      yield put(reportPostSuccess(response));
    } else {
      yield put(reportPostFailed(response));
    }
  } catch (error) {
    yield put(reportPostFailed({ message: error?.message }));
  }
};

export function* watchHomeSaga() {
  yield all([
    takeLatest(searchResultReq.type, getSearchResSaga),
    // Switching posts cancels the older in-flight comments request
    takeLatest(getPostCommentReq.type, getPostCommentsSaga),
    takeEvery(postCommentRequest.type, addCommentSaga),
    takeEvery(likeCommentReq.type, likeCommentSaga),
    takeEvery(reportPostRequest.type, reportPostSaga),
  ]);
}
