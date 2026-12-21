import { CONST } from '../../Config';
import { API } from './Apis';
import { apiSlice } from './apiSlice';

export const authAPI = apiSlice.injectEndpoints({
  endpoints: builder => ({
    logout: builder.mutation({
      query: () => ({
        url: API.LOGOUT,
        method: CONST.METHODS.GET,
      }),
    }),
    deleteAccount: builder.mutation({
      query: () => ({
        url: API.DELETE_ACCOUNT,
        method: CONST.METHODS.DELETE,
      }),
    }),
  }),
});

export const { useLogoutMutation, useDeleteAccountMutation } = authAPI;
