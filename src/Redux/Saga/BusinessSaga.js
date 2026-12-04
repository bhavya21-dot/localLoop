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

export function* watchBusinessSaga() {
  yield all([
    takeEvery(getAllBusinessReq.type, getAllBusinessesSaga),
    takeEvery(getBusinessDetailsReq.type, getBusinessDetailsSaga),
    takeEvery(createBusinessRequest.type, createBusinessSaga),
  ]);
}
