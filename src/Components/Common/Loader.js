import { StyleSheet, Text, View, ActivityIndicator } from 'react-native';
import React from 'react';
import { COLORS } from '../../Config/AppStyling';

const Loader = ({ size = 'small', color }) => {
  return (
    <ActivityIndicator size={size} color={color ? color : COLORS.PRIMARY} />
  );
};

export default Loader;

const styles = StyleSheet.create({});
