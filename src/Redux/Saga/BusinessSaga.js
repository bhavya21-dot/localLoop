import { put, all, takeEvery, call } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  createBusinessFailed,
  createBusinessRequest,
  createBusinessSuccess,
  updateBusinessSuccess,
  updateBusinessFailed,
  updateBusinessReq,
} from '../Slices/BusinessSlice';

const createBusinessSaga = function* createBusinessWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.createBusiness, payload);
    if (response?.data !== undefined && response?.data !== null) {
      yield put(createBusinessSuccess(response.data));
    } else {
      yield put(
        createBusinessFailed(
          response ?? {
            message: 'No business creation data returned by the API.',
          },
        ),
      );
    }
  } catch (error) {
    yield put(
      createBusinessFailed(
        error?.response?.data ?? { message: error?.message },
      ),
    );
  }
};

const updateBusinessSaga = function* updateBusinessWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.updateBusiness, payload);
    if (response && response?.data) {
      yield put(updateBusinessSuccess(response.data));
    } else {
      yield put(updateBusinessFailed(response));
    }
  } catch (error) {
    yield put(
      updateBusinessFailed(
        error?.response?.data ?? { message: error?.message },
      ),
    );
  }
};

export function* watchBusinessSaga() {
  yield all([
    takeEvery(createBusinessRequest.type, createBusinessSaga),
    takeEvery(updateBusinessReq.type, updateBusinessSaga),
  ]);
}
