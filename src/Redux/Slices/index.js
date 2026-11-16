import { combineReducers } from '@reduxjs/toolkit';
import authReducer from './AuthSlice';
import profileReducer from './ProfileSlice';

const appReducer = combineReducers({
  auth: authReducer,
  profile: profileReducer,
});

export default appReducer;
