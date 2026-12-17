import { applyMiddleware, configureStore } from '@reduxjs/toolkit';
import createSagaMiddleware from 'redux-saga';
import { rootSaga } from './Saga';
import { persistReducer } from 'redux-persist';
import { reduxStorage } from '../Helpers/Storage';
import appReducer from './Slices';
import persistStore from 'redux-persist/es/persistStore';
import { apiSlice } from './APIs/apiSlice';

const reducers = persistReducer(
  {
    key: 'root',
    storage: reduxStorage,
    timeout: null,
    blacklist: ['common', apiSlice.reducerPath],
  },
  appReducer,
);

const sagaMiddleware = createSagaMiddleware();
const middleware = [];
const enhancers = [];

middleware.push(sagaMiddleware);
enhancers.push(applyMiddleware(...middleware));

export const store = configureStore({
  reducer: reducers,
  middleware: getDefaultMiddleware =>
    getDefaultMiddleware({
      serializableCheck: false,
      immutableCheck: false,
    }).concat(apiSlice.middleware),
  enhancers: getDefaultEnhancers => {
    return getDefaultEnhancers().concat(enhancers);
  },
});

export const persistor = persistStore(store);

sagaMiddleware.run(rootSaga);
