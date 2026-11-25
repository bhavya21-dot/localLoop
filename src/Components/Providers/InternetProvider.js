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
  useRef,
  useState,
} from 'react';
import NetInfo from '@react-native-community/netinfo';
import { COLORS, METRICS } from '../../Config/AppStyling';
import { useTranslation } from 'react-i18next';
import { i18nKeys } from '../../i18n/locales/keys';

/* ----------------------------------------------------------------
CONTEXT & CONSTANTS
------------------------------------------------------------------- */

const MIN_RETRY_LOADER_MS = 500;

const NetworkContext = createContext({
  isConnected: true,
  isInternetReachable: true,
  isChecking: false,
  statusMessage: '',
  retry: async () => {},
  showOfflineScreen: false,
});

export const NetworkProvider = ({ children }) => {
  /* ----------------------------------------------------------------
NETWORK STATE & REFS
------------------------------------------------------------------- */

  const [isConnected, setIsConnected] = useState(true);
  const [isInternetReachable, setIsInternetReachable] = useState(true);
  const [isInitializing, setIsInitializing] = useState(true);
  const [isChecking, setIsChecking] = useState(false);
  const [showOfflineScreen, setShowOfflineScreen] = useState(false);
  const [statusMessage, setStatusMessage] = useState('');

  const mountedRef = useRef(true);
  const retryTimeoutRef = useRef(null);
  const checkingRef = useRef(false);

  /* ----------------------------------------------------------------
NETWORK LISTENERS
------------------------------------------------------------------- */

  useEffect(() => {
    mountedRef.current = true;
    return () => {
      mountedRef.current = false;
      if (retryTimeoutRef.current) {
        clearTimeout(retryTimeoutRef.current);
      }
    };
  }, []);

  const updateNetworkState = useCallback(state => {
    if (!mountedRef.current) return;

    const connected = state?.isConnected === true;
    const reachable =
      state?.isInternetReachable === null
        ? connected
        : state?.isInternetReachable === true;

    setIsConnected(connected);
    setIsInternetReachable(reachable);

    if (!connected || !reachable) {
      setShowOfflineScreen(true);
    } else {
      setStatusMessage('');
      setShowOfflineScreen(false);
    }
  }, []);

  useEffect(() => {
    const initializeNetwork = async () => {
      try {
        const state = await NetInfo.fetch();

        if (!mountedRef.current) return;

        const connected = state?.isConnected === true;
        const reachable =
          state?.isInternetReachable === null
            ? connected
            : state?.isInternetReachable === true;

        setIsConnected(connected);
        setIsInternetReachable(reachable);

        if (!connected || !reachable) {
          setShowOfflineScreen(true);
        } else {
          setShowOfflineScreen(false);
        }
        setIsInitializing(false);
      } catch (error) {
        console.log('Network error', error);

        if (mountedRef.current) {
          setIsConnected(false);
          setIsInternetReachable(false);
          setShowOfflineScreen(true);
          setIsInitializing(false);
        }
      }
    };

    initializeNetwork();

    const unsubscribe = NetInfo.addEventListener(state => {
      if (mountedRef.current) {
        updateNetworkState(state);
      }
    });

    return () => {
      unsubscribe();
    };
  }, [updateNetworkState]);

  /* ----------------------------------------------------------------
RETRY CONNECTION
------------------------------------------------------------------- */

  const retry = useCallback(async () => {
    if (checkingRef.current || !mountedRef.current) return null;

    checkingRef.current = true;
    setIsChecking(true);
    setStatusMessage(t(i18nKeys.TEXTS.CHECKING_CONNECTION));

    const startTime = Date.now();

    const finishWithDelay = async () => {
      const elapsed = Date.now() - startTime;
      if (elapsed < MIN_RETRY_LOADER_MS) {
        await new Promise(resolve => {
          retryTimeoutRef.current = setTimeout(
            resolve,
            MIN_RETRY_LOADER_MS - elapsed,
          );
        });
      }
    };

    try {
      const state = await NetInfo.refresh();
      const connected = state?.isConnected === true;
      const reachable =
        state?.isInternetReachable === null
          ? connected
          : state?.isInternetReachable === true;
      const isInternetAvailable = connected && reachable;

      await finishWithDelay();

      if (!mountedRef.current) return state;

      setIsConnected(connected);
      setIsInternetReachable(reachable);

      if (isInternetAvailable) {
        setStatusMessage('');
        setShowOfflineScreen(false);
      } else {
        setShowOfflineScreen(true);
        setStatusMessage(t(i18nKeys.TEXTS.NO_INTERNET));
      }

      return state;
    } catch (error) {
      console.log('Retry error:', error);
      await finishWithDelay();

      if (!mountedRef.current) return null;

      setIsConnected(false);
      setIsInternetReachable(false);
      setShowOfflineScreen(true);
      setStatusMessage(t(i18nKeys.TEXTS.NO_VERIFIED_CONNECTION));
      return null;
    } finally {
      checkingRef.current = false;
      if (mountedRef.current) {
        setIsChecking(false);
      }
    }
  }, []);

  /* ----------------------------------------------------------------
CONTEXT VALUE
------------------------------------------------------------------- */

  const value = useMemo(
    () => ({
      isConnected,
      isInternetReachable,
      isChecking,
      statusMessage,
      retry,
      showOfflineScreen,
    }),
    [
      isConnected,
      isInternetReachable,
      isChecking,
      statusMessage,
      retry,
      showOfflineScreen,
    ],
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

/* ----------------------------------------------------------------
OFFLINE SCREEN & HOOK
------------------------------------------------------------------- */

const InternetScreen = ({ onRetry }) => {
  const { t } = useTranslation();
  const { isChecking, statusMessage } = useNetwork();

  return (
    <View style={styles.overlay}>
      <View style={styles.container}>
        <View style={styles.iconContainer}>
          <Text style={styles.icon}>⌁</Text>
        </View>
        <Text style={styles.title}>{t(i18nKeys.TEXTS.NO_NETWORK)}</Text>
        <Text style={styles.description}>{t(i18nKeys.TEXTS.NO_NET)}</Text>

        {statusMessage ? (
          <Text style={styles.statusText}>{statusMessage}</Text>
        ) : null}

        <TouchableOpacity
          style={[styles.retryButton, isChecking && styles.retryButtonDisabled]}
          activeOpacity={0.8}
          onPress={onRetry}
          disabled={isChecking}
        >
          {isChecking ? (
            <ActivityIndicator color={COLORS.WHITE} size="small" />
          ) : (
            <Text style={styles.retryText}>{t(i18nKeys.BUTTONS.RETRY)}</Text>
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
    backgroundColor: COLORS.WHITE,
    marginBottom: METRICS.ms(24),
  },
  icon: {
    fontSize: METRICS.ms(42),
    color: COLORS.TEXT_MUTED,
  },
  title: {
    fontSize: METRICS.ms(22),
    fontWeight: '700',
    color: COLORS.TEXT_PRIMARY,
    textAlign: 'center',
    marginBottom: METRICS.ms(12),
  },
  description: {
    fontSize: METRICS.ms(14),
    lineHeight: METRICS.ms(20),
    color: COLORS.GRAY,
    textAlign: 'center',
    marginBottom: METRICS.ms(28),
  },
  statusText: {
    fontSize: METRICS.ms(13),
    color: COLORS.GRAY,
    textAlign: 'center',
    marginBottom: METRICS.ms(16),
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
    textTransform: 'uppercase',
  },
});
