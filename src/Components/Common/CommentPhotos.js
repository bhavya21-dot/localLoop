import React from 'react';
import { Image, StyleSheet, Text, TouchableOpacity, View } from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';

const EMPTY = [];

export const getCommentPhotos = (comment, resolveUri) => {
  const list = comment?.medias ?? comment?.post_comment_medias;
  if (!Array.isArray(list) || list.length === 0) return EMPTY;
  const out = [];
  list.forEach((m, i) => {
    const uri = resolveUri?.(m?.media ?? m?.media_url);
    if (uri) out.push({ key: String(m?.id ?? i), uri });
  });
  return out.length ? out : EMPTY;
};

const CommentPhotos = ({ photos, onRemove, size = METRICS.s(72), style }) => {
  if (!photos || photos.length === 0) return null;
  return (
    <View style={[styles.row, style]}>
      {photos.map(p => (
        <View key={p.key} style={{ width: size, height: size }}>
          <Image
            source={{ uri: p.uri }}
            resizeMode="cover"
            style={styles.image}
          />
          {onRemove ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onRemove(p.key)}
              hitSlop={{ top: 6, bottom: 6, left: 6, right: 6 }}
              style={styles.removeBtn}
            >
              <Text style={styles.removeText}>✕</Text>
            </TouchableOpacity>
          ) : null}
        </View>
      ))}
    </View>
  );
};

export default React.memo(CommentPhotos);

const styles = StyleSheet.create({
  row: { flexDirection: 'row', gap: METRICS.ms(8) },
  image: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(10),
    backgroundColor: COLORS.LIGHT_BLUE_10,
  },
  removeBtn: {
    position: 'absolute',
    top: METRICS.ms(4),
    right: METRICS.ms(4),
    width: METRICS.s(18),
    height: METRICS.s(18),
    borderRadius: 999,
    backgroundColor: COLORS.BLACK_10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs10,
    lineHeight: METRICS.ms(12),
  },
});
