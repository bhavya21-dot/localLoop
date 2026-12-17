import { ImageBackground, Platform, StyleSheet } from 'react-native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { NavigationContainer, DefaultTheme } from '@react-navigation/native';
import { Login, VerifyOTP, CompleteProfile } from './Screens/Auth';
import {
  Comments,
  Dashboard,
  Placeholder,
  Search,
} from './Screens/Dashboard/Home';
import Splash from './Screens/Splash';
import {
  Profile,
  EditProfile,
  ChangePhone,
  HelpAndSupport,
  Terms,
  PrivacyPolicy,
  Notifications,
  MyPosts,
} from './Screens/Dashboard/Profile';
import {
  MyBusiness,
  CreateBusiness,
  DealDetails,
  Map,
  BusinessDetails,
  Postdeal,
} from './Screens/Dashboard/MyBusiness';
import { Deals } from './Screens/Dashboard/Deals';
import { CONST, IMAGES } from './Config';
import { GLOBAL, navigationRef, reduxStorage } from './Helpers';
import { TabBar } from './Components/Common';
import { useEffect, useState } from 'react';
import { useDispatch } from 'react-redux';
import { setToken } from './Redux/Slices/AuthSlice';
import { enableFreeze } from 'react-native-screens';

//enableFreeze(true);

const Stack = createNativeStackNavigator();
const Tab = createBottomTabNavigator();
const Root = createNativeStackNavigator();

const AuthStack = ({ startAt, profileParams }) => (
  <Stack.Navigator
    screenOptions={{
      headerShown: false,
      animation: Platform.OS === 'android' ? 'slide_from_right' : 'default',
      contentStyle: { backgroundColor: 'transparent' },
    }}
    initialRouteName={startAt}
  >
    <Stack.Screen name={CONST.SCREENS.AUTH.LOGIN} component={Login} />
    <Stack.Screen name={CONST.SCREENS.AUTH.VERIFY_OTP} component={VerifyOTP} />
    <Stack.Screen
      name={CONST.SCREENS.AUTH.COMPLETE_PROFILE}
      component={CompleteProfile}
      initialParams={profileParams}
    />

    <Stack.Screen name="Splash" component={Splash} />
  </Stack.Navigator>
);

const BottomTabs = () => (
  <Tab.Navigator
    screenOptions={{ headerShown: false }}
    tabBar={props => <TabBar {...props} />}
  >
    <Tab.Screen name={CONST.SCREENS.DASHBOARD.HOME} component={Dashboard} />
    <Tab.Screen name={CONST.SCREENS.DASHBOARD.DEALS} component={Deals} />
    <Tab.Screen name={CONST.SCREENS.DASHBOARD.ADD} component={Placeholder} />
    <Tab.Screen name={CONST.SCREENS.DASHBOARD.CHAT} component={Placeholder} />
    <Tab.Screen name={CONST.SCREENS.DASHBOARD.PROFILE} component={Profile} />
  </Tab.Navigator>
);

const NavigationTheme = {
  ...DefaultTheme,
  colors: { ...DefaultTheme.colors, background: 'transparent' },
};

const Routes = ({ onReady }) => {
  const [authToken, setAuthToken] = useState(null);
  const [initialRoute, setInitialRoute] = useState(null);
  const dispatch = useDispatch();
  useEffect(() => {
    const checkToken = async () => {
      try {
        const savedToken = await reduxStorage.getItem('user-token');
        if (savedToken) {
          dispatch(setToken(savedToken));
          setAuthToken(savedToken);
          GLOBAL.userToken = savedToken;
          setInitialRoute(CONST.SCREENS.MAIN);
        } else {
          setInitialRoute(CONST.SCREENS.AUTHENTICATION);
        }
      } catch (error) {
        console.log('Error verifying token: ', error);
        setInitialRoute(CONST.SCREENS.AUTHENTICATION);
      }
    };
    checkToken();
  }, [dispatch]);

  if (!initialRoute) return;
  return (
    <ImageBackground
      source={IMAGES.MAIN_BG}
      style={styles.container}
      resizeMode="cover"
    >
      <NavigationContainer
        ref={navigationRef}
        theme={NavigationTheme}
        onReady={onReady}
      >
        <Root.Navigator
          initialRouteName={initialRoute}
          screenOptions={{
            headerShown: false,
            animation:
              Platform.OS === 'android' ? 'slide_from_right' : 'default',
            contentStyle: { backgroundColor: 'transparent' },
          }}
        >
          <Root.Screen
            name={CONST.SCREENS.AUTHENTICATION}
            component={AuthStack}
          />
          <Root.Screen name={CONST.SCREENS.MAIN} component={BottomTabs} />

          {/* Other Screens */}

          <Root.Screen
            name={CONST.SCREENS.PROFILE.EDIT_PROFILE}
            component={EditProfile}
          />
          <Root.Screen
            name={CONST.SCREENS.PROFILE.CHANGE_NUMBER}
            component={ChangePhone}
          />
          <Root.Screen
            name={CONST.SCREENS.PROFILE.HELP_SUPPORT}
            component={HelpAndSupport}
          />
          <Root.Screen name={CONST.SCREENS.PROFILE.TERMS} component={Terms} />
          <Root.Screen
            name={CONST.SCREENS.PROFILE.PRIVACY_POLICY}
            component={PrivacyPolicy}
          />
          <Root.Screen
            name={CONST.SCREENS.AUTH.VERIFY_OTP}
            component={VerifyOTP}
          />
          <Root.Screen
            name={CONST.SCREENS.DASHBOARD.PROFILE}
            component={Profile}
          />
          <Root.Screen
            name={CONST.SCREENS.PROFILE.NOTIFICATIONS}
            component={Notifications}
          />
          <Root.Screen
            name={CONST.SCREENS.DASHBOARD.SEARCH}
            component={Search}
          />
          <Root.Screen
            name={CONST.SCREENS.DASHBOARD.COMMENTS}
            component={Comments}
          />
          <Root.Screen
            name={CONST.SCREENS.PROFILE.MY_POSTS}
            component={MyPosts}
          />
          <Root.Screen
            name={CONST.SCREENS.PROFILE.MY_BUSINESS}
            component={MyBusiness}
          />
          <Root.Screen
            name={CONST.SCREENS.BUSINESS.CREATE_BUSINESS}
            component={CreateBusiness}
          />
          <Root.Screen
            name={CONST.SCREENS.BUSINESS.DEAL_DETAILS}
            component={DealDetails}
          />
          <Root.Screen
            name={CONST.SCREENS.BUSINESS.BUSINESS_DETAILS}
            component={BusinessDetails}
          />
          <Root.Screen name={CONST.SCREENS.BUSINESS.MAP} component={Map} />
          <Root.Screen
            name={CONST.SCREENS.BUSINESS.POST_DEAL}
            component={Postdeal}
          />
          <Root.Screen name="Placeholder" component={Placeholder} />
        </Root.Navigator>
      </NavigationContainer>
    </ImageBackground>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
  },
});

export default Routes;
