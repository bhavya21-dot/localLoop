import { ToastMessage } from '../Helpers';

export const handleFailResponse = (args, fallbackOrDuration, maybeDuration) => {
  let response;
  let fallbackMsg = 'Something went wrong. Please try again later';
  let duration = 3500;

  if (
    args &&
    typeof args === 'object' &&
    ('response' in args || 'fallbackMsg' in args || 'duration' in args)
  ) {
    response = args.response;
    fallbackMsg = args.fallbackMsg ?? fallbackMsg;
    duration = args.duration ?? duration;
  } else {
    response = args;
  }

  if (typeof fallbackOrDuration === 'string') {
    fallbackMsg = fallbackOrDuration;
  } else if (typeof fallbackOrDuration === 'number') {
    duration = fallbackOrDuration;
  }
  if (typeof maybeDuration === 'number') {
    duration = maybeDuration;
  }

  const rtKStatus = response?.status;
  const body =
    response?.data && typeof response.data === 'object'
      ? response.data
      : response;
  if (
    (typeof rtKStatus === 'number' && rtKStatus === 401) ||
    Number(body?.status) === 401
  ) {
    return;
  }

  const message =
    typeof response === 'string'
      ? response
      : body?.message ||
        body?.error ||
        response?.message ||
        response?.error ||
        fallbackMsg;

  if (message) {
    ToastMessage.error(message, duration);
    console.log('Error: ', message);
  }
};
