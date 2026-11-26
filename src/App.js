import './i18n';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { store, persistor } from './Redux/store';
import { PersistGate } from 'redux-persist/integration/react';
import Routes from './Routes';
import Splash from './Screens/Splash';
import Toast from 'react-native-toast-message';
import { toastConfig } from './Helpers';
import { useCallback, useState } from 'react';
import { AutoLogoutProvider, NetworkProvider } from './Components/Providers';
import { useEffect } from 'react';
import RNBootSplash from 'react-native-bootsplash';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [isSpashOver, setIsSplashOver] = useState(false);
  const [isNavigationReady, setIsNavigationReady] = useState(false);
  const handleSplashFinish = useCallback(() => setIsSplashOver(true), []);

  useEffect(() => {
    if (isSpashOver && isNavigationReady) {
      RNBootSplash.hide({ fade: true });
    }
  }, [isSpashOver, isNavigationReady]);

  return (
    <Provider store={store}>
      <NetworkProvider>
        <AutoLogoutProvider>
          <PersistGate persistor={persistor}>
            <SafeAreaProvider>
              <StatusBar
                barStyle={isDarkMode ? 'light-content' : 'dark-content'}
              />
              {!isSpashOver ? (
                <Splash onFinish={handleSplashFinish} />
              ) : (
                <Routes onReady={() => setIsNavigationReady(true)} />
              )}
              <Toast config={toastConfig} />
            </SafeAreaProvider>
          </PersistGate>
        </AutoLogoutProvider>
      </NetworkProvider>
    </Provider>
  );
}

export default App;
