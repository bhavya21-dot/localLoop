import { CONST } from '../../Config';

const businessReducer = {
  getDealsReq: state => {
    state.getDealsRes = { status: CONST.RESPONSES.NULL, response: null };
  },
  getDealsSuccess: (state, action) => {
    state.getDealsRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  getDealsFailed: (state, action) => {
    state.getDealsRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
  },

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
    const pendingDeleteIds = new Set(
      Object.keys(state.pendingDeleteDeals ?? {}),
    );
    if (pendingDeleteIds.size > 0 && Array.isArray(action.payload?.list)) {
      const visibleDeals = action.payload.list.filter(
        deal =>
          !pendingDeleteIds.has(
            String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id),
          ),
      );
      const removedCount = action.payload.list.length - visibleDeals.length;
      state.getBusinessDealsRes.response.list = visibleDeals;
      if (removedCount && action.payload.total_count != null) {
        state.getBusinessDealsRes.response.total_count = Math.max(
          0,
          Number(action.payload.total_count) - removedCount,
        );
      }
    }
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

  deleteDealReq: (state, action) => {
    state.deleteDealRes = { status: CONST.RESPONSES.NULL, response: null };
    const dealId = action.payload?.business_deal_id;
    if (dealId == null) return;

    const id = String(dealId);
    state.pendingDeleteDeals ??= {};
    if (state.pendingDeleteDeals[id]) return;

    const serverDeals = state.getBusinessDealsRes?.response?.list;
    const localDeals = state.localBusinessDeals;
    const serverIndex = Array.isArray(serverDeals)
      ? serverDeals.findIndex(
          deal =>
            String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id) === id,
        )
      : -1;
    const localIndex = Array.isArray(localDeals)
      ? localDeals.findIndex(
          deal =>
            String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id) === id,
        )
      : -1;
    const fallbackDeal = action.payload?.deal;
    const isLocalFallback =
      fallbackDeal?.local_id != null || fallbackDeal?.is_pending;

    state.pendingDeleteDeals[id] = {
      serverDeal:
        serverIndex >= 0
          ? serverDeals[serverIndex]
          : fallbackDeal && !isLocalFallback
          ? fallbackDeal
          : null,
      serverIndex: serverIndex >= 0 ? serverIndex : 0,
      localDeal:
        localIndex >= 0
          ? localDeals[localIndex]
          : fallbackDeal && isLocalFallback
          ? fallbackDeal
          : null,
      localIndex: localIndex >= 0 ? localIndex : 0,
    };

    if (serverIndex >= 0) {
      serverDeals.splice(serverIndex, 1);
      const totalCount = state.getBusinessDealsRes?.response?.total_count;
      if (totalCount != null) {
        state.getBusinessDealsRes.response.total_count = Math.max(
          0,
          Number(totalCount) - 1,
        );
      }
    }
    if (localIndex >= 0) localDeals.splice(localIndex, 1);
  },
  deleteDealSuccess: (state, action) => {
    state.deleteDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
    const dealId = action.payload?.business_deal_id;
    if (dealId != null) {
      const matchesDeal = deal =>
        String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id) ===
        String(dealId);
      const serverDeals = state.getBusinessDealsRes?.response?.list;
      if (Array.isArray(serverDeals)) {
        const remainingDeals = serverDeals.filter(deal => !matchesDeal(deal));
        const removedCount = serverDeals.length - remainingDeals.length;
        state.getBusinessDealsRes.response.list = remainingDeals;
        const totalCount = state.getBusinessDealsRes.response.total_count;
        if (removedCount && totalCount != null) {
          state.getBusinessDealsRes.response.total_count = Math.max(
            0,
            Number(totalCount) - removedCount,
          );
        }
      }
      if (Array.isArray(state.localBusinessDeals)) {
        state.localBusinessDeals = state.localBusinessDeals.filter(
          deal => !matchesDeal(deal),
        );
      }
      if (state.pendingDeleteDeals) {
        delete state.pendingDeleteDeals[String(dealId)];
      }
    }
  },
  deleteDealFailed: (state, action) => {
    state.deleteDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
    const dealId = action.payload?.business_deal_id;
    const pending =
      dealId != null ? state.pendingDeleteDeals?.[String(dealId)] : null;

    if (pending?.serverDeal) {
      const serverDeals = state.getBusinessDealsRes?.response?.list;
      if (
        Array.isArray(serverDeals) &&
        !serverDeals.some(
          deal =>
            String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id) ===
            String(dealId),
        )
      ) {
        serverDeals.splice(
          Math.min(pending.serverIndex, serverDeals.length),
          0,
          pending.serverDeal,
        );
        const totalCount = state.getBusinessDealsRes?.response?.total_count;
        if (totalCount != null) {
          state.getBusinessDealsRes.response.total_count =
            Number(totalCount) + 1;
        }
      }
    }
    if (pending?.localDeal) {
      state.localBusinessDeals ??= [];
      const alreadyExists = state.localBusinessDeals.some(
        deal =>
          String(deal?.id ?? deal?.business_deal_id ?? deal?.local_id) ===
          String(dealId),
      );
      if (!alreadyExists) {
        state.localBusinessDeals.splice(
          Math.min(pending.localIndex, state.localBusinessDeals.length),
          0,
          pending.localDeal,
        );
      }
    }
    if (dealId != null && state.pendingDeleteDeals) {
      delete state.pendingDeleteDeals[String(dealId)];
    }
  },
  clearDeleteDealRes: state => {
    state.deleteDealRes = null;
  },

  likeBusinessDealReq: state => {
    state.likeBusinessDealRes = {
      status: CONST.RESPONSES.NULL,
      response: null,
    };
  },
  likeBusinessDealSuccess: (state, action) => {
    state.likeBusinessDealRes = {
      status: CONST.RESPONSES.SUCCESS,
      response: action.payload,
    };
  },
  likeBusinessDealFailed: (state, action) => {
    state.likeBusinessDealRes = {
      status: CONST.RESPONSES.FAILED,
      response: action.payload,
    };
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
