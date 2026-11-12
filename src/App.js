import './i18n';
import { StatusBar, StyleSheet, useColorScheme, View } from 'react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { SafeAreaView } from 'react-native-safe-area-context';
import Routes from './Routes';
import Splash from './Screens/Splash';
import { useState } from 'react';

function App() {
  const isDarkMode = useColorScheme() === 'dark';
  const [isSpashOver, setIsSplashOver] = useState(false);

  if (!isSpashOver) {
    return <Splash onFinish={() => setIsSplashOver(true)} />;
  }

  return (
    <SafeAreaProvider>
      <StatusBar barStyle={isDarkMode ? 'light-content' : 'dark-content'} />

      <Routes />
    </SafeAreaProvider>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default App;
