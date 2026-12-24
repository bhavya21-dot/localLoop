import React from 'react';
import { Image, StyleSheet, TouchableOpacity, View } from 'react-native';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { ICONS } from '../../Config';

const EMPTY = [];

export const getCommentPhotos = (source, resolveUri) => {
  const list = Array.isArray(source)
    ? source
    : source?.medias ?? source?.post_comment_medias;
  if (!Array.isArray(list) || list.length === 0) return EMPTY;
  const out = [];
  list.forEach((m, i) => {
    const uri = resolveUri?.(m?.media ?? m?.media_url);
    if (uri) out.push({ key: String(m?.id ?? i), uri });
  });
  return out.length ? out : EMPTY;
};

const CommentPhotos = ({
  photos,
  onRemove,
  size = METRICS.s(72),
  style,
  disabled = false,
}) => {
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
              disabled={disabled}
            >
              <Image source={ICONS.REMOVE_MODAL} resizeMode="cover" />
            </TouchableOpacity>
          ) : null}
        </View>
      ))}
    </View>
  );
};

const areEqual = (a, b) =>
  a.size === b.size &&
  a.onRemove === b.onRemove &&
  a.style === b.style &&
  a.disabled === b.disabled &&
  (a.photos?.length ?? 0) === (b.photos?.length ?? 0) &&
  (a.photos ?? []).every(
    (p, i) => p.key === b.photos[i].key && p.uri === b.photos[i].uri,
  );

export default React.memo(CommentPhotos, areEqual);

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
    top: METRICS.ms(-8),
    right: METRICS.ms(-5),
    width: METRICS.s(18),
    height: METRICS.s(18),
    borderRadius: 999,
    alignItems: 'center',
    justifyContent: 'center',
  },
  removeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs10,
    lineHeight: METRICS.ms(12),
  },
});
