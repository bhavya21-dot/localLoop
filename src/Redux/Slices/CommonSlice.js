const { createSlice } = require('@reduxjs/toolkit');
import { COMMON } from './SliceKeys';

const commonSlice = createSlice({
  name: COMMON,
  initialState: {
    isLogout: false,
  },
  reducers: {
    userAutoLogout: (state, action) => {
      state.isLogout = action.payload;
    },
  },
});

export const { userAutoLogout } = commonSlice.actions;

const commonReducer = commonSlice.reducer;
export default commonReducer;
