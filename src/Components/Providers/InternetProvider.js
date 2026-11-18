import {
  ActivityIndicator,
  StyleSheet,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import { reset } from '../../Helpers';
import { COLORS, Typography, METRICS } from '../../Config/AppStyling';

const NetworkContext = createContext({
  isConnected: true,
  isInternetReachable: true,
  isChecking: false,
  retry: async () => {},
  showOfflineScreen: false,
});

export const NetworkProvider = ({ children }) => {
  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [showOfflineScreen, setShowOfflineScreen] = useState(false);

  const updateNetworkState = useCallback(state => {
    const connected = state?.isConnected === true;

    const isInternetReachable =
      state?.isInternetReachable === null
        ? connected
        : state?.isInternetReachable === true;

    setIsConnected(connected);
    setIsInternetReachable(isInternetReachable);

    console.log('Network State: ', {
      isConnected: connected,
      isInternetReach: isInternetReachable,
      type: state?.type,
    });

    if (!connected || !isInternetReachable) {
      setShowOfflineScreen(true);
    }
  }, []);

  useEffect(() => {
    let mounted = true;

    const initializeNetwork = async () => {
      try {
        const state = await NetInfo.fetch();

        if (!mounted) return;

        const connected = state?.isConnected === true;

        const isInternetReachable =
          state?.isInternetReachable === null
            ? connected
            : state?.isInternetReachable === true;

        setIsConnected(connected);
        setIsInternetReachable(isInternetReachable);

        if (!connected || !isInternetReachable) {
          setShowOfflineScreen(true);
        } else {
          setShowOfflineScreen(false);
        }
        setIsInitializing(false);
      } catch (error) {
        console.log('Network error', error);

        if (mounted) {
          setIsConnected(false);
          setIsInternetReachable(false);
          setShowOfflineScreen(true);
          setIsInitializing(false);
        }
      }
    };
    initializeNetwork();

    const unsubscribe = NetInfo.addEventListener(state => {
      if (mounted) {
        updateNetworkState(state);
      }
    });
    return () => {
      mounted = false;
      unsubscribe();
    };
  }, [updateNetworkState]);

  const retry = useCallback(async () => {
    if (isChecking) return null;

    try {
      console.log('User pressed try again');
      setIsChecking(true);

      const state = await NetInfo.refresh();

      const connected = state?.isConnected === true;

      const isInternetReachable =
        state?.isInternetReachable === null
          ? connected
          : state?.isInternetReachable === true;

      const isIntenetAvailable = connected && isInternetReachable;

      console.log('Retry result:', {
        connected,
        isInternetReachable,
        isIntenetAvailable,
      });

      setIsConnected(connected);
      setIsInternetReachable(isInternetReachable);

      if (isIntenetAvailable) {
        setShowOfflineScreen(false);
        setIsChecking(false);
        setTimeout(() => {
          reset(0, [
            {
              name: 'Splash',
            },
          ]);
        }, 100);
      } else {
        setShowOfflineScreen(true);
        setIsChecking(false);
        console.log('No internet connection yet');
      }
      return state;
    } catch (error) {
      setIsConnected(false);
      setIsInternetReachable(false);

      setShowOfflineScreen(true);

      setIsChecking(false);

      return null;
    }
  }, [isChecking]);

  const value = useMemo(
    () => ({
      isConnected,
      isInternetReachable,
      isChecking,
      retry,
      showOfflineScreen,
    }),
    [isConnected, isInternetReachable, isChecking, retry, showOfflineScreen],
  );

  if (isInitializing) {
    return (
      <NetworkContext.Provider value={value}>
        {children}
      </NetworkContext.Provider>
    );
  }

  return (
    <NetworkContext.Provider value={value}>
      {children}
      {showOfflineScreen && <InternetScreen onRetry={retry} />}
    </NetworkContext.Provider>
  );
};

const InternetScreen = ({ onRetry }) => {
  const { isChecking } = useNetwork();

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⌁</Text>
        </View>
        <Text style={styles.title}>No Internet Connection</Text>
        <Text style={styles.description}>
          Please check your internet connection and try again
        </Text>

        <TouchableOpacity
          style={[styles.retryButton, isChecking && styles.retryButtonDisabled]}
          activeOpacity={0.8}
          onPress={onRetry}
          disabled={isChecking}
        >
          {isChecking ? (
            <ActivityIndicator color={COLORS.WHITE} size="small" />
          ) : (
            <Text style={styles.retryText}>Retry</Text>
          )}
        </TouchableOpacity>
      </View>
    </View>
  );
};

export const useNetwork = () => {
  const context = useContext(NetworkContext);

  if (!context) {
    throw new Error('useNetwork must be used inside NetworkProvider');
  }

  return context;
};

export default NetworkProvider;

const styles = StyleSheet.create({
  overlay: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 999999,
    elevation: 999999,
    backgroundColor: COLORS.WHITE,
  },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: METRICS.ms(32),
  },
  iconContainer: {
    width: METRICS.ms(90),
    height: METRICS.ms(90),
    borderRadius: METRICS.ms(45),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: '#F2F2F2',
    marginBottom: METRICS.ms(24),
  },
  icon: {
    fontSize: METRICS.ms(42),
    color: '#777777',
  },
  title: {
    fontSize: METRICS.ms(22),
    fontWeight: '700',
    color: '#222222',
    textAlign: 'center',
    marginBottom: METRICS.ms(12),
  },
  description: {
    fontSize: METRICS.ms(14),
    lineHeight: METRICS.ms(20),
    color: '#666666',
    textAlign: 'center',
    marginBottom: METRICS.ms(28),
  },
  retryButton: {
    minWidth: METRICS.ms(140),
    height: METRICS.ms(48),
    paddingHorizontal: METRICS.ms(24),
    borderRadius: METRICS.ms(8),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.PRIMARY,
  },
  retryButtonDisabled: {
    opacity: 0.7,
  },
  retryText: {
    fontSize: METRICS.ms(14),
    fontWeight: '600',
    color: COLORS.WHITE,
  },
});
