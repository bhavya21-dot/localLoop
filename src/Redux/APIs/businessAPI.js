import { CONST } from '../../Config';
import { API } from './Apis';
import { apiSlice } from './apiSlice';

export const businessAPI = apiSlice.injectEndpoints({
  endpoints: builder => ({
    getAllBusinesses: builder.query({
      query: ({ page = '1' } = {}) => ({
        url: API.GET_ALL_BUSINESSES,
        method: CONST.METHODS.GET,
        params: { page: String(page) },
      }),
      providesTags: (result, error, arg) => [
        { type: 'Businesses', id: 'LIST' },
        { type: 'Businesses', id: arg?.page ?? '1' },
      ],
    }),

    deleteBusiness: builder.mutation({
      query: body => ({
        url: API.DELETE_BUSINESS,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: [{ type: 'Businesses', id: 'LIST' }],
    }),

    getBusinessDeals: builder.query({
      query: ({ business_page_id, page = '1' } = {}) => ({
        url: API.GET_BUSINESS_DEALS,
        method: CONST.METHODS.GET,
        params: { business_page_id, page },
      }),
      providesTags: (result, error, arg) => [
        { type: 'Deals', id: 'LIST' },
        { type: 'Deals', id: `BUSINESS_${arg?.business_page_id}` },
      ],
    }),

    getDeals: builder.query({
      query: ({ page = 1 } = {}) => ({
        url: API.GET_ALL_DEALS,
        method: CONST.METHODS.GET,
        params: { page },
      }),
      providesTags: (result, error, arg) => [
        { type: 'Deals', id: 'LIST' },
        { type: 'Deals', id: arg?.page ?? 1 },
      ],
    }),

    postDeal: builder.mutation({
      query: body => ({
        url: API.POST_BUSINESS_DEALS,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: (result, error, body) => [
        { type: 'Deals', id: 'LIST' },
        ...(body?.business_page_id != null
          ? [{ type: 'Deals', id: `BUSINESS_${body.business_page_id}` }]
          : []),
      ],
    }),

    deleteDeal: builder.mutation({
      query: body => ({
        url: API.DELETE_DEAL,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: (result, error, body) => [
        { type: 'Deals', id: 'LIST' },
        { type: 'DealComments', id: body?.business_deal_id },
      ],
    }),

    getDealComments: builder.query({
      query: dealId => ({
        url: API.GET_DEAL_COMMENTS,
        method: CONST.METHODS.GET,
        params: { business_deal_id: dealId },
      }),
      providesTags: (result, error, dealId) => [
        { type: 'DealComments', id: dealId },
      ],
    }),

    addDealComment: builder.mutation({
      query: body => ({
        url: API.ADD_DEAL_COMMENT,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: (result, error, body) => [
        { type: 'DealComments', id: body?.business_deal_id },
      ],
    }),

    likeDealComment: builder.mutation({
      query: body => ({
        url: API.LIKE_DEAL_COMMENT,
        method: CONST.METHODS.POST,
        body,
      }),
    }),

    likeBusinessDeal: builder.mutation({
      query: body => ({
        url: API.LIKE_DEAL,
        method: CONST.METHODS.POST,
        body,
      }),
    }),

    reportDeal: builder.mutation({
      query: body => ({
        url: API.REPORT_DEAL,
        method: CONST.METHODS.POST,
        body,
      }),
    }),

    createBusiness: builder.mutation({
      query: body => ({
        url: API.CREATE_BUSINESS,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: [{ type: 'Businesses', id: 'LIST' }],
    }),

    updateBusiness: builder.mutation({
      query: body => ({
        url: API.UPDATE_BUSINESS,
        method: CONST.METHODS.POST,
        body,
      }),
      invalidatesTags: [{ type: 'Businesses', id: 'LIST' }],
    }),
  }),
});

export const {
  useGetBusinessDealsQuery,
  useGetDealsQuery,
  useLazyGetDealsQuery,
  useGetDealCommentsQuery,
  useAddDealCommentMutation,
  useLikeDealCommentMutation,
  useLikeBusinessDealMutation,
  useReportDealMutation,
  useDeleteDealMutation,
  useLazyGetAllBusinessesQuery,
  useDeleteBusinessMutation,
  usePostDealMutation,
  useCreateBusinessMutation,
  useUpdateBusinessMutation,
} = businessAPI;
