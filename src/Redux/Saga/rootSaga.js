import { all } from 'redux-saga/effects';
import { watchBusinessSaga } from './BusinessSaga';

export default function* rootSaga() {
  yield all([watchBusinessSaga()]);
}
