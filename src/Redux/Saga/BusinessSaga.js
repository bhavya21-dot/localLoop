import { put, all, takeEvery, call } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getAllBusinessFailed,
  getAllBusinessReq,
  getAllBusinessSuccess,
  getBusinessDetailsFailed,
  getBusinessDetailsReq,
  getBusinessDetailsSuccess,
  getBusinessDealsFailed,
  getBusinessDealsReq,
  getBusinessDealsSuccess,
  createBusinessFailed,
  createBusinessRequest,
  createBusinessSuccess,
  updateBusinessSuccess,
  updateBusinessFailed,
  updateBusinessReq,
  postDealSuccess,
  postDealFailed,
  postDealRequest,
  deleteDealSuccess,
  deleteDealFailed,
  deleteDealReq,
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

const getBusinessDealsSaga = function* getBusinessDealsWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getBusinessDeals, payload);
    if (response?.data !== undefined && response?.data !== null) {
      yield put(getBusinessDealsSuccess(response.data));
    } else {
      yield put(
        getBusinessDealsFailed(
          response ?? {
            message: 'No business deals data returned by the API.',
          },
        ),
      );
    }
  } catch (error) {
    yield put(
      getBusinessDealsFailed(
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
    const response = yield call(ApiService.postBusinessDeal, payload);
    if (response && response?.data) {
      yield put(postDealSuccess(response?.data));
    } else {
      yield put(postDealFailed(response));
    }
  } catch (error) {
    yield put(
      postDealFailed(error?.response?.data ?? { message: error?.message }),
    );
  }
};

const deleteDealSaga = function* deleteDealWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.deleteDeal, payload);
    if (response && response?.status === 200) {
      yield put(deleteDealSuccess(response));
    } else {
      yield put(deleteDealFailed(response));
    }
  } catch (error) {
    yield put(
      deleteDealFailed(error?.response?.data ?? { message: error?.message }),
    );
  }
};

export function* watchBusinessSaga() {
  yield all([
    takeEvery(getAllBusinessReq.type, getAllBusinessesSaga),
    takeEvery(getBusinessDetailsReq.type, getBusinessDetailsSaga),
    takeEvery(getBusinessDealsReq.type, getBusinessDealsSaga),
    takeEvery(createBusinessRequest.type, createBusinessSaga),
    takeEvery(updateBusinessReq.type, updateBusinessSaga),
    takeEvery(postDealRequest.type, postDealSaga),
    takeEvery(deleteDealReq.type, deleteDealSaga),
  ]);
}
