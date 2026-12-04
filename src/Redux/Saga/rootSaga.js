import { all } from 'redux-saga/effects';
import { watchAuthSaga } from './AuthSaga';
import { watchProfileSaga } from './ProfileSaga';
import { watchHomeSaga } from './HomeSaga';
import { watchBusinessSaga } from './BusinessSaga';

export default function* rootSaga() {
  yield all([
    watchAuthSaga(),
    watchProfileSaga(),
    watchHomeSaga(),
    watchBusinessSaga(),
  ]);
}
