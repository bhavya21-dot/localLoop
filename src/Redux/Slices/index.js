import { combineReducers } from '@reduxjs/toolkit';
import authReducer, {
  deleteAccSuccess,
  logoutFailed,
  logoutSuccess,
} from './AuthSlice';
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

export const resetApp = () => ({ type: 'app/reset' });

const RESET_ACTIONS = [
  'app/reset',
  logoutSuccess.type,
  logoutFailed.type,
  deleteAccSuccess.type,
];

const appReducer = (state, action) => {
  if (RESET_ACTIONS.includes(action.type)) {
    const masterDetails = state?.auth?.masterDetails;
    const nextState = combinedReducers(undefined, action);

    if (
      [logoutSuccess.type, logoutFailed.type, deleteAccSuccess.type].includes(
        action.type,
      ) &&
      masterDetails
    ) {
      return {
        ...nextState,
        auth: { ...nextState.auth, masterDetails },
      };
    }

    return nextState;
  }
  return combinedReducers(state, action);
};

export default appReducer;
