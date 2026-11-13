import { combineReducers } from '@reduxjs/toolkit';
import authReducer from './AuthSlice';
import profileReducer from './ProfileSlice';

const appReducer = combineReducers({
  auth: authReducer,
  pofile: profileReducer,
});

export default appReducer;
