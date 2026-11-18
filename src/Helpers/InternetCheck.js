import NetInfo from '@react-native-community/netinfo';

const InternectCheck = async () => {
  return await (
    await NetInfo.fetch()
  ).isConnected;
};

export default InternectCheck;
