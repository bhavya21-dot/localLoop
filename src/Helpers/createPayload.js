import { createThumbnail } from 'react-native-create-thumbnail';
import { uploadImage } from './S3Upload';

export const POST_TYPES = {
  QUESTION: 1,
};

export const MEDIA_TYPES = {
  IMAGE: 1,
  VIDEO: 2,
};

// Picker items never carry a thumbnail for videos, so make one from the file.
const makeVideoThumbnail = async videoUri => {
  try {
    const thumb = await createThumbnail({
      url: videoUri,
      timeStamp: 1000,
      format: 'jpeg',
    });
    return thumb?.path ?? null;
  } catch (error) {
    console.log('Video thumbnail error:', error);
    return null;
  }
};

export const preparePostMediaFiles = async (mediaList = [], masterData) => {
  const postFolder = masterData?.mediaBaseUrl?.post_media || 'post-media';
  const thumbFolder = masterData?.mediaBaseUrl?.thumbnail || 'thumbnail';
  const uploadedFiles = [];

  // One at a time: parallel multi-MB video uploads are what time out / run
  // out of memory on phones, and a failure then tells you which file broke.
  for (const item of mediaList) {
    const isVideo = item?.type === 'video' || item?.mime?.startsWith('video/');

    const mediaAsset = {
      ...item,
      path: item?.path || item?.uri,
    };

    const uploadedFileName = await uploadImage({
      image: mediaAsset,
      folder: postFolder,
      config: masterData?.config,
      media: masterData?.mediaBaseUrl,
    });
    if (!uploadedFileName) continue;

    let thumbPath = item?.thumbnailPath || item?.thumbnailUri || null;
    if (!thumbPath && isVideo) {
      thumbPath = await makeVideoThumbnail(mediaAsset.path);
    }

    let thumbnailName = '';
    if (thumbPath) {
      thumbnailName = await uploadImage({
        image: { path: thumbPath, mime: 'image/jpeg' },
        folder: thumbFolder,
        config: masterData?.config,
        media: masterData?.mediaBaseUrl,
      });
    } else if (!isVideo) {
      thumbnailName = uploadedFileName;
    }

    uploadedFiles.push({
      media_type: isVideo ? MEDIA_TYPES.VIDEO : MEDIA_TYPES.IMAGE,
      media_url: uploadedFileName,
      thumbnail_image: thumbnailName,
    });
  }

  return uploadedFiles;
};
