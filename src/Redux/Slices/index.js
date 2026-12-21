import { combineReducers } from '@reduxjs/toolkit';
import authReducer from './AuthSlice';
import profileReducer from './ProfileSlice';
import commonReducer from './CommonSlice';
import homeReducer from './HomeSlice';
import businessReducer from './BusinessSlice';
import { apiSlice } from '../APIs/apiSlice';

const combinedReducers = combineReducers({
  auth: authReducer,
  profile: profileReducer,
  common: commonReducer,
  home: homeReducer,
  business: businessReducer,
  [apiSlice.reducerPath]: apiSlice.reducer,
});

export const RESET_APP = 'app/reset';
export const resetApp = (options = { preserveMasterDetails: true }) => ({
  type: RESET_APP,
  payload: options,
});

const appReducer = (state, action) => {
  if (action.type === RESET_APP) {
    const preserveMasterDetails = action.payload?.preserveMasterDetails ?? true;
    const masterDetails = preserveMasterDetails
      ? state?.auth?.masterDetails
      : undefined;

    const nextState = combinedReducers(undefined, action);

    if (masterDetails) {
      return {
        ...nextState,
        auth: {
          ...nextState.auth,
          masterDetails,
        },
      };
    }

    return nextState;
  }

  return combinedReducers(state, action);
};

export default appReducer;
