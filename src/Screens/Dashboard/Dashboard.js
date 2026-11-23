import { StyleSheet, Text, View } from 'react-native';
import React, { useEffect } from 'react';
import { Typography } from '../../Config/AppStyling';
import { useDispatch, useSelector } from 'react-redux';
import { getProfileRequest } from '../../Redux/Slices/ProfileSlice';

const Dashboard = () => {
  const dispatch = useDispatch();
  const { getProfileRes } = useSelector(state => state.profile);

  useEffect(() => {
    dispatch(getProfileRequest());
  }, [dispatch]);

  console.log('Dahboard Profile: ', getProfileRes);
  return (
    <View style={styles.container}>
      <Text style={styles.text}>Coming Soon</Text>
    </View>
  );
};

export default Dashboard;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
  },
  text: {
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
});
