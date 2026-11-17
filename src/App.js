import './i18n';
import { StatusBar, useColorScheme } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Provider } from 'react-redux';
import { store, persistor } from './Redux/store';
import { PersistGate } from 'redux-persist/integration/react';
import Routes from './Routes';
import Splash from './Screens/Splash';
import { useState } from 'react';
import { AutoLogoutProvider } from './Components/Providers';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [isSpashOver, setIsSplashOver] = useState(false);

  return (
    <Provider store={store}>
      <AutoLogoutProvider>
        <PersistGate persistor={persistor}>
          <SafeAreaProvider>
            <StatusBar
              barStyle={isDarkMode ? 'light-content' : 'dark-content'}
            />
            {!isSpashOver ? (
              <Splash onFinish={() => setIsSplashOver(true)} />
            ) : (
              <Routes />
            )}
          </SafeAreaProvider>
        </PersistGate>
      </AutoLogoutProvider>
    </Provider>
  );
}

export default App;
