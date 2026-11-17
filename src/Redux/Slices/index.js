import { combineReducers } from '@reduxjs/toolkit';
import authReducer, {
  deleteAccSuccess,
  logoutFailed,
  logoutSuccess,
} from './AuthSlice';
import profileReducer, { verifyChangeNumSuccess } from './ProfileSlice';
import commonReducer from './CommonSlice';

const combinedReducers = combineReducers({
  auth: authReducer,
  profile: profileReducer,
  common: commonReducer,
});

export const resetApp = () => ({ type: 'app/reset' });

const RESET_ACTIONS = [
  'app/reset',
  logoutSuccess.type,
  logoutFailed.type,
  deleteAccSuccess.type,
  verifyChangeNumSuccess.type,
];

const appReducer = (state, action) => {
  if (RESET_ACTIONS.includes(action.type)) {
    state = undefined;
  }
  return combinedReducers(state, action);
};

export default appReducer;
