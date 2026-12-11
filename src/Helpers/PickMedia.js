import ImagePicker from 'react-native-image-crop-picker';
import { ToastMessage } from '../Helpers';
import { t } from 'i18next';
import { i18nKeys } from '../i18n/locales/keys';

/* ----------------------------------------------------------------
CONSTANTS & ASSET HELPERS
-------------------------------------------------------------------*/

const MAX_VIDEO_DURATION_MS = 5 * 60 * 1000;
const DEFAULT_REMAINING_SLOTS = 5;

const normalizePickerAsset = asset => {
  const rawPath = asset?.path || '';
  const uri =
    rawPath.startsWith('file://') || rawPath.startsWith('content://')
      ? rawPath
      : `file://${rawPath}`;

  const mime = asset?.mime || 'image/jpeg';
  const isVideo = mime.startsWith('video/');
  const fallbackName = isVideo
    ? `video_${Date.now()}.mp4`
    : `photo_${Date.now()}.jpg`;
  const name =
    asset?.filename || rawPath.split('/').pop()?.split('?')[0] || fallbackName;

  return {
    uri,
    type: isVideo ? 'video' : 'image',
    mime,
    name,
    size: asset?.size,
    duration: asset?.duration,
  };
};

const filterValidAssets = (rawItems, remainingSlots) => {
  const validItems = [];
  for (const item of rawItems) {
    if (
      item?.mime?.startsWith('video/') &&
      typeof item?.duration === 'number' &&
      item.duration > MAX_VIDEO_DURATION_MS
    ) {
      ToastMessage.error(t(i18nKeys.ERROR.VIDEO_ERROR), 2500);
      continue;
    }
    validItems.push(normalizePickerAsset(item));
  }
  return validItems.slice(0, remainingSlots);
};

/* ----------------------------------------------------------------
CAMERA & GALLERY PICKERS
-------------------------------------------------------------------*/

export const pickFromCamera = async ({
  remainingSlots = DEFAULT_REMAINING_SLOTS,
} = {}) => {
  if (remainingSlots <= 0) return [];

  try {
    const result = await ImagePicker.openCamera({
      mediaType: 'any',
      compressImageQuality: 0.8,
      compressImageMaxWidth: 1600,
      compressImageMaxHeight: 1600,
    });

    const rawItems = Array.isArray(result) ? result : [result];
    return filterValidAssets(rawItems, remainingSlots);
  } catch (error) {
    if (error?.code === 'E_PICKER_CANCELLED') {
      return [];
    }
    console.log('Camera error:', error);
    ToastMessage.error(t(i18nKeys.ERROR.CAMERA_ERROR), 2500);
    return [];
  }
};

export const cameraVideo = async ({
  remainingSlots = DEFAULT_REMAINING_SLOTS,
} = {}) => {
  if (remainingSlots <= 0) return [];

  try {
    const result = await ImagePicker.openCamera({
      mediaType: 'video',
      compressVideoPreset: 'MediumQuality', // iOS only
    });
    return filterValidAssets([result], remainingSlots);
  } catch (error) {
    if (error?.code === 'E_PICKER_CANCELLED') return [];
    console.log('Video camera error:', error);
    ToastMessage.error(t(i18nKeys.ERROR.CAMERA_ERROR), 2500);
    return [];
  }
};

export const pickFromGallery = async ({
  remainingSlots = DEFAULT_REMAINING_SLOTS,
} = {}) => {
  if (remainingSlots <= 0) return [];

  try {
    const result = await ImagePicker.openPicker({
      multiple: true,
      maxFiles: remainingSlots,
      mediaType: 'any',
      compressImageQuality: 0.8,
      compressImageMaxHeight: 1600,
      compressImageMaxWidth: 1600,
    });

    const rawItems = Array.isArray(result) ? result : [result];
    return filterValidAssets(rawItems, remainingSlots);
  } catch (error) {
    if (error?.code === 'E_PICKER_CANCELLED') {
      return [];
    }
    console.log('Gallery error:', error);
    ToastMessage.error(t(i18nKeys.ERROR.GALLERY_ERROR), 2500);
    return [];
  }
};

/* ----------------------------------------------------------------
GENERAL MEDIA PICKER
-------------------------------------------------------------------*/

export const PickMedia = async ({
  remainingSlots = DEFAULT_REMAINING_SLOTS,
} = {}) => {
  if (remainingSlots < 0) return [];

  try {
    const result = await ImagePicker.openPicker({
      multiple: true,
      maxFiles: remainingSlots,
      mediaType: 'any',
      compressImageQuality: 0.8,
    });

    const rawItems = Array.isArray(result) ? result : [result];
    return filterValidAssets(rawItems, remainingSlots);
  } catch (error) {
    if (error?.code === 'E_PICKER_CANCELLED') {
      return [];
    }
    console.log('Media picker error:', error);
    ToastMessage.error(t(i18nKeys.ERROR.MEDIA_ERROR), 2500);
    return [];
  }
};
