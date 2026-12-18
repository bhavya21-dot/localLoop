import { all, call, put, takeEvery, takeLatest } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getPostCommentSuccess,
  getPostCommentFailed,
  reportPostSuccess,
  reportPostFailed,
  searchResultSuccess,
  searchResultFailed,
  reportPostRequest,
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
    takeEvery(reportPostRequest.type, reportPostSaga),
  ]);
}
