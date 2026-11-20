import { ToastMessage } from '../Helpers';

export const handleFailResponse = ({
  response,
  fallbackMsg = 'Something went wrong. Please try again later',
  duration = 3500,
}) => {
  if (typeof response === 'object' && response?.status === 401) {
    return;
  }

  const message =
    typeof response === 'string'
      ? response
      : response?.message || response?.error || fallbackMsg;

  if (message) {
    ToastMessage.error(message, duration);
  }
};
