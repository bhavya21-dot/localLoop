import { combineReducers } from '@reduxjs/toolkit';
import authReducer from './AuthSlice';
import profileReducer from './ProfileSlice';
import commonReducer from './CommonSlice';

const appReducer = combineReducers({
  auth: authReducer,
  profile: profileReducer,
  common: commonReducer,
});

export default appReducer;
