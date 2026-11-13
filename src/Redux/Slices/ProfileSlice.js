import { createSlice } from '@reduxjs/toolkit';
import { ProfileReducer } from '../Reducers';
import { PROFILE } from './SliceKeys';

export const initialState = {};

const ProfileSlice = createSlice({
  name: PROFILE,
  initialState: initialState,
  reducers: { ...ProfileReducer },
});

export const { getProfileFailed, getProfileRequest, getProfileSuccess } =
  ProfileSlice.actions;

const profileReducer = ProfileSlice.reducer;

export default profileReducer;
