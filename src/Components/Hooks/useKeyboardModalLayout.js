import { useEffect, useState } from 'react';
import {
  Keyboard,
  Platform,
  StatusBar,
  useWindowDimensions,
} from 'react-native';
import { METRICS } from '../../Config/AppStyling';

const isIOS = Platform.OS === 'ios';

export const useKeyboardModalLayout = (visible, heightRatio) => {
  const [fullHeight, setFullHeight] = useState(0);
  const [keyboardHeight, setKeyboardHeight] = useState(0);

  useEffect(() => {
    if (!visible) {
      setKeyboardHeight(0);
      return undefined;
    }

    const showSub = Keyboard.addListener(
      isIOS ? 'keyboardWillShow' : 'keyboardDidShow',
      e => {
        if (isIOS) Keyboard.scheduleLayoutAnimation(e);
        setKeyboardHeight(e?.endCoordinates?.height ?? 0);
      },
    );
    const hideSub = Keyboard.addListener(
      isIOS ? 'keyboardWillHide' : 'keyboardDidHide',
      e => {
        if (isIOS && e) Keyboard.scheduleLayoutAnimation(e);
        setKeyboardHeight(0);
      },
    );

    return () => {
      showSub.remove();
      hideSub.remove();
    };
  }, [visible]);

  const screenHeight = fullHeight || METRICS.screenHeight;
  const cardHeight = screenHeight * heightRatio;
  const centeredTop = (screenHeight - cardHeight) / 2;
  const topGap = isIOS ? METRICS.ms(54) : (StatusBar.currentHeight ?? 24) + 8;
  const cardTop =
    keyboardHeight > 0 ? Math.min(centeredTop, topGap) : centeredTop;
  const keyboardOverlap =
    keyboardHeight > 0
      ? Math.max(0, cardTop + cardHeight - (screenHeight - keyboardHeight))
      : 0;

  return {
    keyboardHeight,
    backdropStyle: { paddingTop: cardTop },
    cardStyle: [
      { height: cardHeight },
      keyboardHeight > 0 && {
        paddingBottom: keyboardOverlap + METRICS.ms(10),
      },
    ],
    onBackdropLayout: e => {
      const { height } = e.nativeEvent.layout;
      setFullHeight(prev => Math.max(prev, height));
    },
  };
};
