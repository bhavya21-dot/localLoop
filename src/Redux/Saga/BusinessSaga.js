import { put, all, takeEvery, call } from 'redux-saga/effects';
import { ApiService } from '../APIs/Apis';
import {
  getDealsReq,
  getDealsSuccess,
  getDealsFailed,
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
  getDealCommentsReq,
  getDealCommentsSuccess,
  getDealCommentsFailed,
  reportDealReq,
  reportDealSuccess,
  reportDealFailed,
  deleteBusinessSuccess,
  deleteBusinessFailed,
  deleteBusinessReq,
} from '../Slices/BusinessSlice';

const getDealsSaga = function* getDealsWorkerSaga({ payload = {} }) {
  const { page = 1, requestId } = payload;
  try {
    const response = yield call(ApiService.getDeals, { page });
    if ((response && response?.data) || Array.isArray(response?.list)) {
      yield put(
        getDealsSuccess({
          data: response?.data,
          page,
          requestId,
        }),
      );
    } else {
      yield put(
        getDealsFailed({
          data: response ?? { message: 'No deals data returned by the API.' },
          page,
          requestId,
        }),
      );
    }
  } catch (error) {
    const errorData = error?.response?.data;
    yield put(
      getDealsFailed({
        data: {
          ...(errorData && typeof errorData === 'object' ? errorData : {}),
          status: error?.response?.status ?? errorData?.status,
          message: errorData?.message ?? error?.message,
        },
        page,
        requestId,
      }),
    );
  }
};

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

const deleteDealSaga = function* deleteDealWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.deleteDeal, {
      business_deal_id: payload?.business_deal_id,
    });
    if (response && response?.status === 200) {
      yield put(
        deleteDealSuccess({
          ...response,
          business_deal_id: payload?.business_deal_id,
        }),
      );
    } else {
      yield put(
        deleteDealFailed({
          ...(response ?? {}),
          business_deal_id: payload?.business_deal_id,
          response,
        }),
      );
    }
  } catch (error) {
    yield put(
      deleteDealFailed({
        business_deal_id: payload?.business_deal_id,
        message: error?.response?.data?.message ?? error?.message,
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

const getDealCommentsSaga = function* getDealCommentsWorkerSaga({ payload }) {
  try {
    const response = yield call(ApiService.getDealComments, payload);
    if (response?.data !== undefined && response?.data !== null) {
      yield put(
        getDealCommentsSuccess({
          ...response.data,
          deal_id: response.data?.deal_id ?? payload?.deal_id,
        }),
      );
    } else {
      yield put(getDealCommentsFailed(response));
    }
  } catch (error) {
    yield put(
      getDealCommentsFailed(
        error?.response?.data ?? {
          message: error?.message,
          deal_id: payload?.deal_id,
        },
      ),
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
    takeEvery(getDealsReq.type, getDealsSaga),
    takeEvery(getAllBusinessReq.type, getAllBusinessesSaga),
    takeEvery(getBusinessDetailsReq.type, getBusinessDetailsSaga),
    takeEvery(getBusinessDealsReq.type, getBusinessDealsSaga),
    takeEvery(createBusinessRequest.type, createBusinessSaga),
    takeEvery(updateBusinessReq.type, updateBusinessSaga),
    takeEvery(postDealRequest.type, postDealSaga),
    takeEvery(reportDealReq.type, reportDealSaga),
    takeEvery(getDealCommentsReq.type, getDealCommentsSaga),
    takeEvery(deleteBusinessReq.type, deleteBusinessSaga),
  ]);
}
