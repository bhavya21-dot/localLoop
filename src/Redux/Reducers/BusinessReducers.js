import { CONST } from '../../Config';

const businessReducer = {
  getAllBusinessReq: state => {
    state.getAllBusinessRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getAllBusinessSuccess: (state, action) => {
    state.getAllBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getAllBusinessFailed: (state, action) => {
    state.getAllBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  getBusinessDetailsReq: state => {
    state.getBusinessDetailsRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  getBusinessDetailsSuccess: (state, action) => {
    state.getBusinessDetailsRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getBusinessDetailsFailed: (state, action) => {
    state.getBusinessDetailsRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  createBusinessRequest: state => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
    state.lastCreatedBusiness = null;
  },
  createBusinessSuccess: (state, action) => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    state.lastCreatedBusiness = action.payload?.data ?? action.payload ?? null;
  },
  createBusinessFailed: (state, action) => {
    state.createBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearCreateBusinessRes: state => {
    state.createBusinessRes = null;
  },
  clearLastCreatedBusiness: state => {
    state.lastCreatedBusiness = null;
  },

  updateBusinessReq: state => {
    state.updateBusinessRes = { status: CONST.RESPONSES.NULL, response: null };
    state.lastUpdatedBusiness = null;
  },
  updateBusinessSuccess: (state, action) => {
    state.updateBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    state.lastUpdatedBusiness = action.payload?.data ?? action.payload ?? null;
  },
  updateBusinessFailed: (state, action) => {
    state.updateBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearUpdateBusinessRes: state => {
    state.updateBusinessRes = null;
  },
  clearLastUpdatedBusiness: state => {
    state.lastUpdatedBusiness = null;
  },

  postDealRequest: state => {
    state.postDealRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  postDealSuccess: (state, action) => {
    state.postDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    const { localDealId, deal } = action.payload ?? {};
    if (
      localDealId == null ||
      !deal ||
      !Array.isArray(state.localBusinessDeals)
    ) {
      return;
    }
    state.localBusinessDeals = state.localBusinessDeals.map(localDeal =>
      localDeal.local_id === localDealId
        ? { ...localDeal, ...deal, local_id: localDealId, is_pending: false }
        : localDeal,
    );
  },
  postDealFailed: (state, action) => {
    state.postDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
    const localDealId = action.payload?.localDealId;
    if (localDealId != null && Array.isArray(state.localBusinessDeals)) {
      state.localBusinessDeals = state.localBusinessDeals.filter(
        localDeal => localDeal.local_id !== localDealId,
      );
    }
  },
  addLocalBusinessDeal: (state, action) => {
    const deal = action.payload;
    if (!deal?.local_id) return;
    const localDeals = Array.isArray(state.localBusinessDeals)
      ? state.localBusinessDeals
      : [];
    state.localBusinessDeals = [
      deal,
      ...localDeals.filter(item => item.local_id !== deal.local_id),
    ];
  },
  clearPostDeal: state => {
    state.postDealRes = null;
  },

  reportDealReq: state => {
    state.reportDealRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  reportDealSuccess: (state, action) => {
    state.reportDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  reportDealFailed: (state, action) => {
    state.reportDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearReportDealRes: state => {
    state.reportDealRes = null;
  },

  deleteDealCommentReq: state => {
    state.deleteDealCommentRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  deleteDealCommentSuccess: (state, action) => {
    state.deleteDealCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  deleteDealCommentFailed: (state, action) => {
    state.deleteDealCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  deleteBusinessReq: state => {
    state.deleteBusinessRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },

  deleteBusinessSuccess: (state, action) => {
    state.deleteBusinessRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },

  deleteBusinessFailed: (state, action) => {
    state.deleteBusinessRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearDeleteBusinessRes: state => {
    state.deleteBusinessRes = null;
  },
};

export const BusinessReducer = { ...businessReducer };
