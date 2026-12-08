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

  getBusinessDealsReq: state => {
    state.getBusinessDealsRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  getBusinessDealsSuccess: (state, action) => {
    state.getBusinessDealsRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    const serverDealIds = new Set(
      (action.payload?.list ?? [])
        .map(deal => deal?.id ?? deal?.business_deal_id)
        .filter(id => id != null)
        .map(String),
    );
    if (serverDealIds.size > 0 && Array.isArray(state.localBusinessDeals)) {
      state.localBusinessDeals = state.localBusinessDeals.filter(
        deal => !serverDealIds.has(String(deal?.id ?? deal?.business_deal_id)),
      );
    }
  },
  getBusinessDealsFailed: (state, action) => {
    state.getBusinessDealsRes = {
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

  deleteDealReq: state => {
    state.deleteDealRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  deleteDealSuccess: (state, action) => {
    state.deleteDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  deleteDealFailed: (state, action) => {
    state.deleteDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },
  clearDeleteDealRes: state => {
    state.deleteDealRes = null;
  },

  likeDealCommentReq: state => {
    state.likeDealCommentRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  likeDealCommentSuccess: (state, action) => {
    state.likeDealCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  likeDealCommentFailed: (state, action) => {
    state.likeDealCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  getDealCommentsReq: state => {
    state.getDealCommentRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getDealCommentsSuccess: (state, action) => {
    state.getDealCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getDealCommentsFailed: (state, action) => {
    state.getDealCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

  addDealCommentReq: state => {
    state.addDealCommentRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  addDealCommentSuccess: (state, action) => {
    state.addDealCommentRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  addDealCommentFailed: (state, action) => {
    state.addDealCommentRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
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
};

export const BusinessReducer = { ...businessReducer };
