import NetInfo from '@react-native-community/netinfo';

const InternectCheck = async () => {
  return await (
    await NetInfo.fetch()
  ).isConnected;
};

export default InternectCheck;

export const isAxiosNetworkError = errOrState => {
  if (!errOrState) return false;

  const code =
    errOrState?.code ??
    errOrState?.errorCode ??
    errOrState?.response?.code ??
    '';
  const message = String(
    errOrState?.message ??
      errOrState?.errorMessage ??
      errOrState?.response?.message ??
      '',
  );
  const hasHttpResponse = Boolean(errOrState?.response?.status);

  return (
    Boolean(errOrState?.isNetworkError) ||
    code === 'ERR_NETWORK' ||
    code === 'ECONNABORTED' ||
    /network error/i.test(message) ||
    (!hasHttpResponse && /network/i.test(message))
  );
};
