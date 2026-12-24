import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  ActivityIndicator,
  FlatList,
  Modal,
  Platform,
  StyleSheet,
  Text,
  TouchableOpacity,
  useWindowDimensions,
  View,
} from 'react-native';
import FastImage from 'react-native-fast-image';
import Video, { ViewType } from 'react-native-video';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { COLORS, METRICS, Typography } from '../../Config/AppStyling';
import { resolveMediaUri } from '../../Helpers';
import { t } from 'i18next';
import { i18nKeys } from '../../i18n/locales/keys';
import { Loader } from '../Common';

const isVideoMedia = mediaItem => {
  const rawType = mediaItem?.media_type ?? mediaItem?.type ?? '';
  const type = String(rawType).toLowerCase();
  const mime = String(
    mediaItem?.mime ?? mediaItem?.mime_type ?? '',
  ).toLowerCase();
  const uri = String(
    mediaItem?.media ??
      mediaItem?.media_url ??
      mediaItem?.url ??
      mediaItem?.uri ??
      '',
  )
    .toLowerCase()
    .split(/[?#]/, 1)[0];
  return (
    Number(rawType) === 2 ||
    type === 'video' ||
    type.includes('video') ||
    mime.startsWith('video/') ||
    /\.(mp4|mov|m4v|m3u8|webm)$/.test(uri)
  );
};

const formatDuration = seconds => {
  const safe = Math.max(0, Math.floor(Number(seconds) || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${mins}:${secs < 10 ? '0' : ''}${secs}`;
};

const URI_TTL_MS = 50 * 60 * 1000;
const uriCache = new Map();

const getCachedMediaUri = (file, mediaBaseUrl, config, folder) => {
  if (!file) return null;
  const key = `${folder}|${file}`;
  const hit = uriCache.get(key);
  if (hit && Date.now() - hit.at < URI_TTL_MS) return hit.uri;
  const uri = resolveMediaUri(file, mediaBaseUrl, config, folder);
  uriCache.set(key, { uri, at: Date.now() });
  return uri;
};

const ImageSlide = React.memo(({ uri, slideStyle, mediaStyle, onError }) => {
  const [isLoading, setIsLoading] = useState(true);

  useEffect(() => {
    setIsLoading(true);
  }, [uri]);

  const handleError = useCallback(() => {
    setIsLoading(false);
    onError?.();
  }, [onError]);

  return (
    <View style={[styles.slide, slideStyle]}>
      <FastImage
        source={{
          uri,
          cache: 'immutable',
        }}
        objectFit="contain"
        style={mediaStyle}
        onLoadStart={() => setIsLoading(true)}
        onLoadEnd={() => setIsLoading(false)}
        onError={handleError}
      />
      {isLoading ? (
        <View
          style={[styles.imageLoadingOverlay, StyleSheet.absoluteFill]}
          pointerEvents="none"
        >
          <Loader size="large" color={COLORS.WHITE} />
        </View>
      ) : null}
    </View>
  );
});

const VideoSlide = React.memo(
  ({
    uri,
    posterUri,
    isCurrentSlide,
    isPaused,
    slideStyle,
    mediaStyle,
    onTogglePlayPause,
    onVideoEnd,
    onError,
  }) => {
    const [isBuffering, setIsBuffering] = useState(true);
    const [duration, setDuration] = useState(0);
    const [currentTime, setCurrentTime] = useState(0);
    const [isSeeking, setIsSeeking] = useState(false);
    const [trackWidth, setTrackWidth] = useState(0);
    const videoRef = useRef(null);

    const videoSource = useMemo(() => (uri ? { uri } : undefined), [uri]);

    useEffect(() => {
      if (isCurrentSlide) {
        setIsBuffering(true);
      } else {
        setIsBuffering(false);
        setCurrentTime(0);
        setDuration(0);
        setIsSeeking(false);
      }
    }, [isCurrentSlide, uri]);

    const handleVideoLoad = useCallback(meta => {
      setIsBuffering(false);
      if (typeof meta?.duration === 'number' && !Number.isNaN(meta.duration)) {
        setDuration(meta.duration);
      }
    }, []);

    const handleProgress = useCallback(
      progress => {
        if (!isSeeking && typeof progress?.currentTime === 'number') {
          setCurrentTime(progress.currentTime);
        }
      },
      [isSeeking],
    );

    const handleSeek = useCallback(
      seconds => {
        if (!videoRef.current) return;
        const next = Math.min(
          Math.max(0, currentTime + seconds),
          duration > 0 ? duration : currentTime + seconds,
        );
        setCurrentTime(next);
        videoRef.current.seek(next);
      },
      [currentTime, duration],
    );

    const seekToPosition = useCallback(
      locationX => {
        if (!videoRef.current || duration <= 0 || trackWidth <= 0) return;
        const ratio = Math.min(Math.max(0, locationX / trackWidth), 1);
        const targetTime = ratio * duration;
        setCurrentTime(targetTime);
        videoRef.current.seek(targetTime);
      },
      [duration, trackWidth],
    );

    const handleScrubStart = useCallback(
      e => {
        setIsSeeking(true);
        seekToPosition(e.nativeEvent?.locationX ?? 0);
      },
      [seekToPosition],
    );

    const handleScrubMove = useCallback(
      e => {
        if (!isSeeking) return;
        seekToPosition(e.nativeEvent?.locationX ?? 0);
      },
      [isSeeking, seekToPosition],
    );

    const handleScrubEnd = useCallback(
      e => {
        seekToPosition(e.nativeEvent?.locationX ?? 0);
        setIsSeeking(false);
      },
      [seekToPosition],
    );

    const handleBuffer = useCallback(({ isBuffering: buffering }) => {
      setIsBuffering(Boolean(buffering));
    }, []);

    const handleLoadStart = useCallback(() => {
      setIsBuffering(true);
    }, []);

    const handleReady = useCallback(() => {
      setIsBuffering(false);
    }, []);

    const handleError = useCallback(
      error => {
        setIsBuffering(false);
        console.error('Media preview video playback failed:', error);
        onError?.();
      },
      [onError],
    );

    const handleEnd = useCallback(() => {
      setIsBuffering(false);
      setCurrentTime(duration);
      onVideoEnd?.();
    }, [duration, onVideoEnd]);

    if (!videoSource) {
      return (
        <View style={[styles.slide, slideStyle]}>
          <View style={styles.fallbackBox}>
            <Text style={styles.fallbackTitle}>Video not available</Text>
          </View>
        </View>
      );
    }

    const progressPercent =
      duration > 0
        ? Math.min(100, Math.max(0, (currentTime / duration) * 100))
        : 0;

    return (
      <View style={[styles.slide, slideStyle]}>
        <TouchableOpacity
          activeOpacity={1}
          onPress={onTogglePlayPause}
          style={[styles.mediaTouchArea, slideStyle]}
        >
          <Video
            ref={videoRef}
            source={videoSource}
            viewType={Platform.OS === 'android' ? ViewType.TEXTURE : undefined}
            poster={posterUri}
            posterResizeMode="contain"
            style={mediaStyle}
            resizeMode="contain"
            paused={!isCurrentSlide || isPaused}
            repeat={false}
            controls={false}
            progressUpdateInterval={250}
            onLoadStart={handleLoadStart}
            onBuffer={handleBuffer}
            onReadyForDisplay={handleReady}
            onLoad={handleVideoLoad}
            onProgress={handleProgress}
            onEnd={handleEnd}
            onError={handleError}
          />

          {isCurrentSlide && isBuffering && !isPaused ? (
            <View
              style={[styles.centerOverlay, StyleSheet.absoluteFill]}
              pointerEvents="none"
            >
              <ActivityIndicator size="large" color={COLORS.WHITE} />
            </View>
          ) : isCurrentSlide && isPaused ? (
            <View style={styles.playBadge} pointerEvents="none">
              <Text style={styles.playBadgeText}>▶</Text>
            </View>
          ) : null}
        </TouchableOpacity>

        {isCurrentSlide ? (
          <View style={styles.controlsBar}>
            <View style={styles.scrubberRow}>
              <Text style={styles.timeText}>{formatDuration(currentTime)}</Text>

              <View
                style={styles.scrubberTrack}
                onLayout={e => setTrackWidth(e.nativeEvent.layout.width)}
                onStartShouldSetResponder={() => true}
                onMoveShouldSetResponder={() => true}
                onResponderGrant={handleScrubStart}
                onResponderMove={handleScrubMove}
                onResponderRelease={handleScrubEnd}
                onResponderTerminate={() => setIsSeeking(false)}
              >
                <View style={styles.scrubberRail}>
                  <View
                    style={[
                      styles.scrubberFill,
                      { width: `${progressPercent}%` },
                    ]}
                  />
                </View>
              </View>

              <Text style={styles.timeText}>{formatDuration(duration)}</Text>
            </View>

            <View style={styles.transportRow}>
              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleSeek(-10)}
                style={styles.controlBtn}
              >
                <Text style={styles.controlText}>-10s</Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={onTogglePlayPause}
                style={styles.playPauseBtn}
              >
                <Text style={styles.playPauseText}>
                  {isPaused ? '▶' : '❚❚'}
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                activeOpacity={0.75}
                onPress={() => handleSeek(10)}
                style={styles.controlBtn}
              >
                <Text style={styles.controlText}>+10s</Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}
      </View>
    );
  },
);

const MediaPreviewModal = ({
  visible,
  items = [],
  initialIndex = 0,
  mediaBaseUrl,
  config,
  onClose,
}) => {
  const insets = useSafeAreaInsets();
  const { width: screenWidth, height: screenHeight } = useWindowDimensions();
  const listRef = useRef(null);

  const validItems = useMemo(
    () => (Array.isArray(items) ? items.filter(Boolean) : []),
    [items],
  );

  const safeInitialIndex = useMemo(() => {
    if (validItems.length === 0) return 0;
    return Math.min(
      Math.max(0, Number(initialIndex) || 0),
      validItems.length - 1,
    );
  }, [validItems.length, initialIndex]);

  const [activeIndex, setActiveIndex] = useState(safeInitialIndex);
  const [isPaused, setIsPaused] = useState(false);
  const [failedIndices, setFailedIndices] = useState({});

  const activeIndexRef = useRef(activeIndex);
  activeIndexRef.current = activeIndex;

  useEffect(() => {
    if (visible) {
      setActiveIndex(safeInitialIndex);
      setIsPaused(false);
      setFailedIndices({});
      if (validItems.length > 0) {
        requestAnimationFrame(() => {
          listRef.current?.scrollToIndex({
            index: safeInitialIndex,
            animated: false,
          });
        });
      }
    } else {
      setIsPaused(true);
    }
  }, [visible, safeInitialIndex, validItems.length]);

  const handleClose = useCallback(() => {
    setIsPaused(true);
    onClose?.();
  }, [onClose]);

  const handleTogglePlayPause = useCallback(() => {
    setIsPaused(prev => !prev);
  }, []);

  const handleVideoEnd = useCallback(() => {
    setIsPaused(true);
  }, []);

  const markFailed = useCallback(index => {
    setFailedIndices(prev => (prev[index] ? prev : { ...prev, [index]: true }));
  }, []);

  const viewabilityConfig = useRef({
    itemVisiblePercentThreshold: 60,
  }).current;

  const onViewableItemsChanged = useRef(({ viewableItems }) => {
    if (viewableItems && viewableItems.length > 0) {
      const nextIdx = viewableItems[0].index;
      if (typeof nextIdx === 'number' && nextIdx !== activeIndexRef.current) {
        setActiveIndex(nextIdx);
        setIsPaused(false);
      }
    }
  }).current;

  const getItemLayout = useCallback(
    (_, index) => ({
      length: screenWidth,
      offset: screenWidth * index,
      index,
    }),
    [screenWidth],
  );

  const slideSizeStyle = useMemo(
    () => ({ width: screenWidth, height: screenHeight }),
    [screenHeight, screenWidth],
  );

  const mediaSizeStyle = useMemo(
    () => ({ width: screenWidth, height: screenHeight * 0.8 }),
    [screenHeight, screenWidth],
  );

  const renderFallback = useCallback(
    message => (
      <View style={styles.fallbackBox}>
        <Text style={styles.fallbackTitle}>{message}</Text>
      </View>
    ),
    [],
  );

  const renderSlide = useCallback(
    ({ item: mediaItem, index }) => {
      const rawUri =
        mediaItem?.media ??
        mediaItem?.media_url ??
        mediaItem?.url ??
        mediaItem?.uri;

      const resolvedUri = getCachedMediaUri(
        rawUri,
        mediaBaseUrl,
        config,
        'post_media',
      );
      const posterUri =
        getCachedMediaUri(
          mediaItem?.thumbnail_image,
          mediaBaseUrl,
          config,
          'thumbnail',
        ) ?? undefined;

      const isVideo = isVideoMedia(mediaItem);
      const isCurrentSlide = visible && index === activeIndex;
      const hasFailed = Boolean(failedIndices[index]);

      if (!resolvedUri) {
        return (
          <View style={[styles.slide, slideSizeStyle]}>
            {renderFallback(
              isVideo
                ? t(i18nKeys.ERROR.LOAD_VIDEO)
                : t(i18nKeys.ERROR.LOAD_IMAGE),
            )}
          </View>
        );
      }

      if (hasFailed) {
        return (
          <View style={[styles.slide, slideSizeStyle]}>
            {renderFallback(
              isVideo
                ? t(i18nKeys.ERROR.LOAD_VIDEO)
                : t(i18nKeys.ERROR.LOAD_IMAGE),
            )}
          </View>
        );
      }

      if (isVideo) {
        return (
          <VideoSlide
            uri={resolvedUri}
            posterUri={posterUri}
            isCurrentSlide={isCurrentSlide}
            isPaused={isPaused}
            slideStyle={slideSizeStyle}
            mediaStyle={mediaSizeStyle}
            onTogglePlayPause={handleTogglePlayPause}
            onVideoEnd={handleVideoEnd}
            onError={() => markFailed(index)}
          />
        );
      }

      return (
        <ImageSlide
          uri={resolvedUri}
          slideStyle={slideSizeStyle}
          mediaStyle={mediaSizeStyle}
          onError={() => markFailed(index)}
        />
      );
    },
    [
      activeIndex,
      config,
      failedIndices,
      handleTogglePlayPause,
      handleVideoEnd,
      isPaused,
      markFailed,
      mediaBaseUrl,
      mediaSizeStyle,
      renderFallback,
      slideSizeStyle,
      visible,
    ],
  );

  if (!visible) return null;

  return (
    <Modal
      visible={visible}
      transparent={false}
      animationType="fade"
      onRequestClose={handleClose}
    >
      <View style={styles.container}>
        <View
          style={[
            styles.topBar,
            { paddingTop: Math.max(insets.top, METRICS.ms(12)) },
          ]}
        >
          {validItems.length > 1 ? (
            <Text style={styles.counterText}>
              {activeIndex + 1} / {validItems.length}
            </Text>
          ) : (
            <View />
          )}

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleClose}
            hitSlop={styles.hitSlop}
            style={styles.closeBtn}
          >
            <Text style={styles.closeText}>✕</Text>
          </TouchableOpacity>
        </View>

        {validItems.length === 0 ? (
          <View style={styles.emptyContainer}>
            {renderFallback('No media available')}
          </View>
        ) : (
          <FlatList
            ref={listRef}
            data={validItems}
            horizontal
            pagingEnabled
            showsHorizontalScrollIndicator={false}
            keyExtractor={(mediaItem, idx) =>
              String(mediaItem?.id ?? mediaItem?.media ?? idx)
            }
            renderItem={renderSlide}
            getItemLayout={getItemLayout}
            onViewableItemsChanged={onViewableItemsChanged}
            viewabilityConfig={viewabilityConfig}
            initialScrollIndex={safeInitialIndex}
            onScrollToIndexFailed={({ index }) => {
              setTimeout(() => {
                listRef.current?.scrollToIndex({ index, animated: false });
              }, 50);
            }}
            windowSize={3}
            maxToRenderPerBatch={2}
            removeClippedSubviews={false}
          />
        )}
      </View>
    </Modal>
  );
};

export default MediaPreviewModal;

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.BLACK,
  },
  topBar: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    zIndex: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: METRICS.ms(16),
    paddingBottom: METRICS.ms(10),
  },
  counterText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs13,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  closeBtn: {
    width: METRICS.s(36),
    height: METRICS.s(36),
    borderRadius: 999,
    backgroundColor: COLORS.WHITE_33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  closeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs16,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  emptyContainer: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  slide: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  mediaTouchArea: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  imageLoadingOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  centerOverlay: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackBox: {
    paddingHorizontal: METRICS.ms(24),
    paddingVertical: METRICS.ms(14),
    borderRadius: METRICS.ms(12),
    alignItems: 'center',
    justifyContent: 'center',
  },
  fallbackTitle: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs14,
    fontFamily: Typography.fontFamily.Primary.Medium,
    textAlign: 'center',
  },
  playBadge: {
    position: 'absolute',
    width: METRICS.s(56),
    height: METRICS.s(56),
    borderRadius: 999,
    backgroundColor: COLORS.MODAL_OVERLAY,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playBadgeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs20,
    marginLeft: METRICS.s(3),
  },
  controlsBar: {
    position: 'absolute',
    left: METRICS.ms(16),
    right: METRICS.ms(16),
    bottom: METRICS.ms(32),
    padding: METRICS.ms(12),
    borderRadius: METRICS.ms(14),
    backgroundColor: COLORS.BLACK_10,
    gap: METRICS.ms(10),
  },
  scrubberRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: METRICS.ms(8),
  },
  timeText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs11,
    fontFamily: Typography.fontFamily.Primary.Medium,
    minWidth: METRICS.s(36),
    textAlign: 'center',
  },
  scrubberTrack: {
    flex: 1,
    height: METRICS.s(22),
    justifyContent: 'center',
  },
  scrubberRail: {
    width: '100%',
    height: METRICS.s(4),
    borderRadius: 999,
    backgroundColor: COLORS.WHITE_40,
    overflow: 'hidden',
  },
  scrubberFill: {
    height: '100%',
    borderRadius: 999,
    backgroundColor: COLORS.PRIMARY,
  },
  transportRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: METRICS.ms(24),
  },
  controlBtn: {
    paddingHorizontal: METRICS.ms(10),
    paddingVertical: METRICS.ms(4),
  },
  controlText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs12,
    fontFamily: Typography.fontFamily.Primary.SemiBold,
  },
  playPauseBtn: {
    width: METRICS.s(38),
    height: METRICS.s(38),
    borderRadius: 999,
    backgroundColor: COLORS.WHITE_33,
    alignItems: 'center',
    justifyContent: 'center',
  },
  playPauseText: {
    color: COLORS.WHITE,
    fontSize: Typography.fontSizes.fs14,
  },
  hitSlop: {
    top: 10,
    bottom: 10,
    left: 10,
    right: 10,
  },
});
