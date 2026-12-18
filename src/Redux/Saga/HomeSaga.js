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
  likePostSuccess,
  likePostFailed,
  getPostRequest,
  getPostsFailed,
  getPostSuccess,
  postCommentRequest,
  reportPostRequest,
  likeCommentReq,
  likePostRequest,
  searchResultReq,
  deletePostSuccess,
  deletePostFailed,
  deletePostReq,
  reportCommentSuccess,
  reportCommentFailed,
  reportCommentReq,
  deleteCommentSuccess,
  deleteCommentFailed,
  deleteCommentReq,
  getCommentReplySuccess,
  getCommentReplyFailed,
  getCommentReplyReq,
} from '../Slices/HomeSlice';

const getPostSaga = function* getPostsWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getPosts, payload);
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
    const response = yield call(ApiService.likeDislikePosts, {
      post_id: payload?.post_id,
    });
    if (response && response?.status === 200) {
      yield put(
        likePostSuccess({
          ...response,
          post_id: payload?.post_id,
          request_id: payload?.request_id,
        }),
      );
    } else {
      yield put(
        likePostFailed({
          ...(response ?? {}),
          post_id: payload?.post_id,
          request_id: payload?.request_id,
        }),
      );
    }
  } catch (error) {
    yield put(
      likePostFailed({
        post_id: payload?.post_id,
        request_id: payload?.request_id,
        message: error?.response?.data?.message ?? error?.message,
        response: error?.response?.data,
      }),
    );
  }
};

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

const getCommentReplySaga = function* getCommentReplyWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getPostComments, payload);
    if (response && response.data) {
      yield put(
        getCommentReplySuccess({
          ...response.data,
          parent_comment_id: payload?.parent_comment_id,
        }),
      );
    } else {
      yield put(
        getCommentReplyFailed({
          ...(response ?? {}),
          parent_comment_id: payload?.parent_comment_id,
        }),
      );
    }
  } catch (error) {
    yield put(
      getCommentReplyFailed({
        message: error?.message,
        parent_comment_id: payload?.parent_comment_id,
      }),
    );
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

const deletePostSaga = function* deletePostWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.deletePost, payload);
    if (response && response?.status === 200) {
      yield put(deletePostSuccess(response));
    } else {
      yield put(deletePostFailed(response));
    }
  } catch (error) {
    yield put(deletePostFailed({ message: error?.message }));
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

const reportCommentSaga = function* reportCommentWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.reportComment, payload);
    if (response && response?.status === 200) {
      yield put(reportCommentSuccess(response));
    } else {
      yield put(reportCommentFailed(response));
    }
  } catch (error) {
    yield put(reportCommentFailed({ message: error?.message }));
  }
};

const deleteCommentSaga = function* deleteCommentWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.deleteComment, payload);
    if (response && response?.status === 200) {
      yield put(deleteCommentSuccess(response));
    } else {
      yield put(deleteCommentFailed(response));
    }
  } catch (error) {
    yield put(deleteCommentFailed({ message: error?.message }));
  }
};
export function* watchHomeSaga() {
  yield all([
    takeEvery(getPostRequest.type, getPostSaga),
    takeEvery(likePostRequest.type, likePostSaga),
    takeLatest(searchResultReq.type, getSearchResSaga),
    takeLatest(getPostCommentReq.type, getPostCommentsSaga),
    takeEvery(postCommentRequest.type, addCommentSaga),
    takeEvery(getCommentReplyReq.type, getCommentReplySaga),
    takeEvery(likeCommentReq.type, likeCommentSaga),
    takeEvery(deletePostReq.type, deletePostSaga),
    takeEvery(reportPostRequest.type, reportPostSaga),
    takeEvery(reportCommentReq.type, reportCommentSaga),
    takeEvery(deleteCommentReq.type, deleteCommentSaga),
  ]);
}
