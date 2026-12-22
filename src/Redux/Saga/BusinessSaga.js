import { put, all, takeEvery, call } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getAllBusinessFailed,
  getAllBusinessReq,
  getAllBusinessSuccess,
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
  reportDealReq,
  reportDealSuccess,
  reportDealFailed,
  deleteBusinessSuccess,
  deleteBusinessFailed,
  deleteBusinessReq,
} from '../Slices/BusinessSlice';

const getAllBusinessesSaga = function* getAllBusinessesWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getAllBusinesses, payload);
    if (response?.data !== undefined && response?.data !== null) {
      yield put(getAllBusinessSuccess(response.data));
    } else {
      yield put(
        getAllBusinessFailed(
          response ?? { message: 'No business list data returned by the API.' },
        ),
      );
    }
  } catch (error) {
    yield put(
      getAllBusinessFailed(
        error?.response?.data ?? { message: error?.message },
      ),
    );
  }
};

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

const reportDealSaga = function* reportDealWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.reportDeal, payload);
    if (
      response?.status === 200 ||
      response?.data !== undefined ||
      response?.success === true
    ) {
      yield put(reportDealSuccess(response));
    } else {
      yield put(reportDealFailed(response));
    }
  } catch (error) {
    yield put(
      reportDealFailed(error?.response?.data ?? { message: error?.message }),
    );
  }
};

const deleteBusinessSaga = function* deleteBusinessWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.deleteBusiness, payload);
    if (response?.status === 200) {
      yield put(deleteBusinessSuccess(response));
    } else {
      yield put(deleteBusinessFailed(response));
    }
  } catch (error) {
    yield put(
      deleteBusinessFailed(
        error?.response?.data ?? { message: error?.message },
      ),
    );
  }
};

export function* watchBusinessSaga() {
  yield all([
    takeEvery(getAllBusinessReq.type, getAllBusinessesSaga),
    takeEvery(getBusinessDetailsReq.type, getBusinessDetailsSaga),
    takeEvery(createBusinessRequest.type, createBusinessSaga),
    takeEvery(updateBusinessReq.type, updateBusinessSaga),
    takeEvery(postDealRequest.type, postDealSaga),
    takeEvery(reportDealReq.type, reportDealSaga),
    takeEvery(deleteBusinessReq.type, deleteBusinessSaga),
  ]);
}
