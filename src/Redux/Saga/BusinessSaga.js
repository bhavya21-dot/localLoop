import { put, all, takeEvery, call } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getBusinessDetailsFailed,
  getBusinessDetailsReq,
  getBusinessDetailsSuccess,
  createBusinessFailed,
  createBusinessRequest,
  createBusinessSuccess,
  updateBusinessSuccess,
  updateBusinessFailed,
  updateBusinessReq,
  postDealSuccess,
  postDealFailed,
  postDealRequest,
} from '../Slices/BusinessSlice';

const getBusinessDetailsSaga = function* getBusinessDetailsWorkerSaga({
  payload,
}) {
  try {
    const response = yield call(ApiService.getBusinessDetails, payload);
    if (response?.data !== undefined && response?.data !== null) {
      yield put(getBusinessDetailsSuccess(response.data));
    } else {
      yield put(
        getBusinessDetailsFailed(
          response ?? {
            message: 'No business details data returned by the API.',
          },
        ),
      );
    }
  } catch (error) {
    yield put(
      getBusinessDetailsFailed(
        error?.response?.data ?? { message: error?.message },
      ),
    );
  }
};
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

const postDealSaga = function* postDealWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.postBusinessDeal, payload?.payload);
    if (response && response?.data) {
      yield put(
        postDealSuccess({
          localDealId: payload.localDealId,
          deal: response.data,
          message: response?.message,
        }),
      );
    } else {
      yield put(
        postDealFailed({
          localDealId: payload?.localDealId,
          message: response?.message || 'Unable to create deal.',
          response,
        }),
      );
    }
  } catch (error) {
    yield put(
      postDealFailed({
        localDealId: payload?.localDealId,
        message:
          error?.response?.data?.message ||
          error?.message ||
          'Unable to create deal.',
        response: error?.response?.data,
      }),
    );
  }
};

export function* watchBusinessSaga() {
  yield all([
    takeEvery(getBusinessDetailsReq.type, getBusinessDetailsSaga),
    takeEvery(createBusinessRequest.type, createBusinessSaga),
    takeEvery(updateBusinessReq.type, updateBusinessSaga),
    takeEvery(postDealRequest.type, postDealSaga),
  ]);
}
