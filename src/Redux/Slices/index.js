import { combineReducers } from '@reduxjs/toolkit';
import authReducer from './AuthSlice';

const appReducer = combineReducers({
  auth: authReducer,
});

export default appReducer;
