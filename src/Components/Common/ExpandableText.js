import React, { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { t } from 'i18next';
import { COLORS, Typography } from '../../Config/AppStyling';
import { i18nKeys } from '../../i18n/locales/keys';

const SUFFIX_CHARS = 7;
const CACHE_MAX = 300;
// key -> collapsed string (needs "More") | null (fits)
const measureCache = new Map();

const ExpandableText = ({
  text = '',
  maxLines = 3,
  style,
  moreStyle,
  disabled = false,
  expandOnTextPress = false,
  containerStyle,
}) => {
  const flat = StyleSheet.flatten(style) || {};
  const cacheKey = `${maxLines}|${flat.fontSize}|${flat.fontFamily}|${text}`;
  const needsMeasuring =
    !disabled && (text.length > maxLines * 15 || text.includes('\n'));

  const [isExpanded, setIsExpanded] = useState(false);
  const [measured, setMeasured] = useState(() => measureCache.get(cacheKey));
  const widthRef = useRef(0);

  const collapsedText = typeof measured === 'string' ? measured : null;
  const showMore = needsMeasuring && collapsedText != null;
  const isMeasuring = needsMeasuring && measured === undefined;

  useEffect(() => {
    setIsExpanded(false);
    setMeasured(measureCache.get(cacheKey));
  }, [cacheKey]);

  const handleLayout = useCallback(e => {
    widthRef.current = e.nativeEvent.layout.width;
  }, []);

  const handleMeasureLayout = useCallback(
    e => {
      const lines = e.nativeEvent?.lines ?? [];
      let result = null;

      if (lines.length > maxLines) {
        const kept = lines.slice(0, maxLines);
        const last = kept[maxLines - 1];
        const lastText = last.text.replace(/\s+$/, '');
        const fullWidth =
          widthRef.current || Math.max(...lines.map(line => line.width));

        const avgChar = lastText.length > 0 ? last.width / lastText.length : 0;
        const room = fullWidth - last.width;
        const needed = avgChar * SUFFIX_CHARS;
        const cut =
          avgChar > 0 && room < needed
            ? Math.ceil((needed - room) / avgChar)
            : 0;

        const head = kept
          .slice(0, -1)
          .map(line => line.text)
          .join('');
        const tail = lastText
          .slice(0, Math.max(0, lastText.length - cut))
          .replace(/\s+$/, '');
        result = `${head}${tail}…`;
      }

      if (measureCache.size >= CACHE_MAX) measureCache.clear();
      measureCache.set(cacheKey, result);
      setMeasured(result);
    },
    [cacheKey, maxLines],
  );

  const handleVisibleLayout = useCallback(
    e => {
      if (isExpanded || typeof measured !== 'string') return;
      const lines = e.nativeEvent?.lines ?? [];
      if (lines.length <= maxLines) return;

      const body = measured.slice(0, -1).replace(/\s+$/, '');
      if (body.length <= 2) return;

      const next = `${body.slice(0, -2).replace(/\s+$/, '')}…`;
      measureCache.set(cacheKey, next);
      setMeasured(next);
    },
    [cacheKey, isExpanded, maxLines, measured],
  );

  const toggle = useCallback(() => setIsExpanded(prev => !prev), []);

  if (!text) return null;
  if (disabled)
    return (
      <View style={containerStyle}>
        <Text style={style} numberOfLines={1}>
          {text}
        </Text>
      </View>
    );

  return (
    <View style={containerStyle} onLayout={handleLayout}>
      {isMeasuring ? (
        <View
          pointerEvents="none"
          style={styles.measureWrap}
          accessibilityElementsHidden
          importantForAccessibility="no-hide-descendants"
        >
          <Text style={style} onTextLayout={handleMeasureLayout}>
            {text}
          </Text>
        </View>
      ) : null}

      <Text
        style={style}
        numberOfLines={
          isExpanded ? undefined : showMore ? maxLines + 1 : maxLines
        }
        onTextLayout={showMore ? handleVisibleLayout : undefined}
        onPress={
          expandOnTextPress && showMore && !isExpanded ? toggle : undefined
        }
        suppressHighlighting
      >
        {showMore && !isExpanded ? collapsedText : text}
        {showMore ? (
          <Text style={[styles.more, moreStyle]} onPress={toggle}>
            {isExpanded
              ? ` ${t(i18nKeys.LABELS.LESS)}`
              : ` ${t(i18nKeys.LABELS.MORE)}`}
          </Text>
        ) : null}
      </Text>
    </View>
  );
};

export default React.memo(ExpandableText);

const styles = StyleSheet.create({
  more: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
  },
  measureWrap: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    opacity: 0,
  },
});
