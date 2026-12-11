import {
  View,
  Text,
  TouchableOpacity,
  Image,
  ImageBackground,
  StyleSheet,
} from 'react-native';
import React from 'react';
import { ICONS, IMAGES } from '../../Config';
import { METRICS, Typography, COLORS } from '../../Config/AppStyling';
import { i18nKeys } from '../../i18n/locales/keys';
import { t } from 'i18next';

export const MediaPicker = React.memo(function MediaPicker({
  selectedMedia,
  disabled,
  onAddPress,
  onRemove,
  isVideoMedia,
}) {
  const primaryMedia = selectedMedia[0] ?? null;
  const primaryIsVideo = primaryMedia ? isVideoMedia(primaryMedia) : false;
  const primaryPreviewUri =
    primaryMedia?.thumbnailUri ?? (primaryIsVideo ? null : primaryMedia?.uri);

  return (
    <View style={[styles.sectionBlock, styles.photoSection]}>
      <View style={styles.photoLabelRow}>
        <Text style={styles.fieldLabel}>{t(i18nKeys.TEXTS.ADD_MEDIA)}</Text>
        <Text style={styles.photoOptionalText}>
          {t(i18nKeys.TEXTS.OPTIONAL)}
        </Text>
      </View>

      <View style={styles.photoDropzone}>
        <TouchableOpacity
          activeOpacity={0.85}
          onPress={onAddPress}
          style={styles.photoPickerTouch}
          disabled={disabled}
        >
          {primaryMedia ? (
            primaryPreviewUri ? (
              <Image
                source={{ uri: primaryPreviewUri }}
                resizeMode="cover"
                resizeMethod="resize"
                style={styles.photoPreviewImage}
              />
            ) : (
              <View
                style={[styles.photoPreviewImage, styles.videoPreviewFallback]}
              >
                <Text style={styles.videoPreviewText}>
                  {t(i18nKeys.LABELS.VIDEO)}
                </Text>
              </View>
            )
          ) : (
            <ImageBackground
              source={IMAGES.ADD_PHOTO_BG}
              resizeMode="cover"
              style={styles.addPhotoBg}
            >
              <Image
                source={ICONS.ADD_PHOTO}
                resizeMode="contain"
                style={styles.addPhotoIcon}
              />
              <Text style={styles.addPhotoText}>
                {t(i18nKeys.PLACEHOLDERS.ADD_PHOTO)}
              </Text>
              <Text style={styles.photoHintText}>
                {t(i18nKeys.TEXTS.OPTIONAL_PHOTOS)}
              </Text>
            </ImageBackground>
          )}
        </TouchableOpacity>

        {primaryMedia ? (
          <>
            {primaryIsVideo ? (
              <View style={styles.videoBadge}>
                <Text style={styles.videoBadgeText}>
                  {t(i18nKeys.LABELS.VIDEO)}
                </Text>
              </View>
            ) : null}
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={() => onRemove(0)}
              style={styles.photoRemoveButton}
              disabled={disabled}
              hitSlop={styles.hitSlop}
            >
              <Image
                source={ICONS.REMOVE_MODAL}
                resizeMode="contain"
                style={styles.photoRemoveIcon}
              />
            </TouchableOpacity>
          </>
        ) : null}
      </View>

      {selectedMedia.length > 0 ? (
        <View style={styles.mediaGrid}>
          {selectedMedia.slice(1).map((item, index) => {
            const i = index + 1;
            const isVideo = isVideoMedia(item);
            const previewUri = item?.thumbnailUri ?? item?.uri;
            return (
              <View
                key={`${item?.uri ?? 'media'}-${i}`}
                style={styles.mediaThumbWrapper}
              >
                {previewUri && (!isVideo || item?.thumbnailUri) ? (
                  <Image
                    source={{ uri: previewUri }}
                    resizeMode="cover"
                    resizeMethod="resize"
                    style={styles.mediaThumb}
                  />
                ) : (
                  <View style={styles.videoPreviewFallback}>
                    <Text style={styles.videoPreviewText}>
                      {t(i18nKeys.LABELS.VIDEO)}
                    </Text>
                  </View>
                )}
                {isVideo ? (
                  <View style={styles.videoBadge}>
                    <Text style={styles.videoBadgeText}>
                      {t(i18nKeys.LABELS.VIDEO)}
                    </Text>
                  </View>
                ) : null}
                <TouchableOpacity
                  activeOpacity={0.85}
                  onPress={() => onRemove(i)}
                  style={styles.mediaRemoveButton}
                  disabled={disabled}
                  hitSlop={styles.hitSlop}
                >
                  <Image
                    source={ICONS.REMOVE_MODAL}
                    resizeMode="contain"
                    style={styles.mediaRemoveIcon}
                  />
                </TouchableOpacity>
              </View>
            );
          })}

          {selectedMedia.length < 5 ? (
            <TouchableOpacity
              activeOpacity={0.8}
              onPress={onAddPress}
              style={styles.addMediaBox}
              disabled={disabled}
            >
              <Image
                source={ICONS.IMAGE_SELECTION_MODAL}
                resizeMode="contain"
                style={styles.addMediaIcon}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      ) : null}
      <Text style={styles.mediaHint}>{t(i18nKeys.TEXTS.MEDIA_HINT)}</Text>
    </View>
  );
});

const styles = StyleSheet.create({
  sectionBlock: {
    marginBottom: METRICS.ms(36),
  },
  photoSection: {
    marginBottom: METRICS.ms(24),
  },
  photoLabelRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    marginBottom: METRICS.ms(9),
  },
  fieldLabel: {
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_MUTED_LIGHT,
  },
  photoOptionalText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
    marginLeft: METRICS.ms(2),
  },
  photoHintText: {
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Regular,
    color: COLORS.TEXT_MUTED,
    textAlign: 'center',
    lineHeight: METRICS.ms(18),
  },
  photoDropzone: {
    height: METRICS.s(168),
    borderRadius: METRICS.ms(16),
    //overflow: 'hidden',
    marginBottom: METRICS.ms(8),
  },
  photoPreviewImage: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(16),
  },
  photoPickerTouch: {
    flex: 1,
  },
  addPhotoBg: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(16),
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  addPhotoIcon: {
    width: METRICS.s(32),
    height: METRICS.s(32),
    marginBottom: METRICS.ms(2),
  },
  addPhotoText: {
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
    color: COLORS.PRIMARY,
    lineHeight: METRICS.ms(18),
  },
  mediaGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    alignItems: 'center',
    gap: METRICS.ms(8),
  },
  mediaThumbWrapper: {
    position: 'relative',
    width: METRICS.s(50),
    height: METRICS.s(50),
  },
  mediaThumb: {
    width: '100%',
    height: '100%',
    borderRadius: METRICS.ms(10),
  },
  videoPreviewFallback: {
    flex: 1,
    borderRadius: METRICS.ms(10),
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.TEXT_DARK,
  },
  videoPreviewText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  videoBadge: {
    position: 'absolute',
    bottom: METRICS.ms(4),
    left: METRICS.ms(4),
    borderRadius: METRICS.ms(4),
    paddingHorizontal: METRICS.ms(4),
    paddingVertical: METRICS.ms(2),
    backgroundColor: 'rgba(0, 0, 0, 0.65)',
  },
  videoBadgeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs8,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  mediaRemoveButton: {
    position: 'absolute',
    top: METRICS.ms(-5),
    right: METRICS.ms(-6),
    zIndex: 1,
    width: METRICS.s(15),
    height: METRICS.s(15),
  },
  mediaRemoveIcon: {
    width: '100%',
    height: '100%',
  },
  addMediaBox: {
    width: METRICS.s(50),
    height: METRICS.s(50),
    borderRadius: METRICS.ms(10),
    alignItems: 'center',
    justifyContent: 'center',
  },
  addMediaIcon: {
    width: '100%',
    height: '100%',
  },
  mediaHint: {
    fontSize: Typography.fontSizes.fs10,
    fontFamily: Typography.fontFamily.Primary.Medium,
    color: COLORS.TEXT_SECONDARY,
    marginTop: METRICS.s(4),
  },
  photoRemoveButton: {
    position: 'absolute',
    top: METRICS.ms(-5),
    right: METRICS.ms(-6),
    zIndex: 1,
    width: METRICS.s(20),
    height: METRICS.s(20),
  },
  photoRemoveIcon: {
    width: '100%',
    height: '100%',
  },
});
