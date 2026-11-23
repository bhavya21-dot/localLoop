import { uploadImage } from './S3Upload';

export const POST_TYPES = {
  QUESTION: 1,
};

export const MEDIA_TYPES = {
  IMAGE: 1,
  VIDEO: 2,
};

export const preparePostMediaFiles = async (mediaList = [], masterData) => {
  const postFolder = masterData?.mediaBaseUrl?.post_media || 'post-media';
  const thumbFolder = masterData?.mediaBaseUrl?.thumbnail || 'thumbnail';

  const uploadedFiles = await Promise.all(
    mediaList.map(async item => {
      const isVideo =
        item?.type === 'video' || item?.mime?.startsWith('video/');

      const imageAsset = {
        ...item,
        path: item?.path || item?.uri,
      };

      const uploadedFileName = await uploadImage({
        image: imageAsset,
        folder: postFolder,
        config: masterData?.config,
        media: masterData?.mediaBaseUrl,
      });

      if (!uploadedFileName) return null;

      let thumbnailName = '';
      if (item?.thumbnailPath || item?.thumbnailUri) {
        thumbnailName = await uploadImage({
          image: {
            path: item.thumbnailPath || item.thumbnailUri,
            mime: 'image/jpeg',
          },
          folder: thumbFolder,
          config: masterData?.config,
          media: masterData?.mediaBaseUrl,
        });
      } else if (!isVideo) {
        thumbnailName = uploadedFileName;
      }

      return {
        media_type: isVideo ? MEDIA_TYPES.VIDEO : MEDIA_TYPES.IMAGE,
        media_url: uploadedFileName,
        thumbnail_image: thumbnailName,
      };
    }),
  );

  return uploadedFiles.filter(Boolean);
};
