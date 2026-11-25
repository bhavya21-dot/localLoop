import { StyleSheet, View } from 'react-native';
import { COLORS, METRICS } from '../../Config/AppStyling';

const SKELETON_ROWS = [0, 1, 2, 3, 4];

const CommentsSkeleton = () => (
  <View style={styles.skeletonWrap}>
    {SKELETON_ROWS.map(i => (
      <View key={i} style={styles.skeletonRow}>
        <View style={styles.skeletonAvatar} />
        <View style={styles.skeletonBody}>
          <View style={styles.skeletonLineShort} />
          <View style={styles.skeletonLineLong} />
          <View style={styles.skeletonLineMid} />
        </View>
      </View>
    ))}
  </View>
);
export default CommentsSkeleton;

const styles = StyleSheet.create({
  skeletonWrap: {
    flex: 1,
    paddingHorizontal: METRICS.ms(16),
  },
  skeletonRow: {
    flexDirection: 'row',
    gap: METRICS.ms(12),
    paddingVertical: METRICS.ms(14),
  },
  skeletonAvatar: {
    width: METRICS.s(42),
    height: METRICS.s(42),
    borderRadius: 999,
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  skeletonBody: {
    flex: 1,
    gap: METRICS.ms(8),
  },
  skeletonLineShort: {
    width: '35%',
    height: METRICS.ms(10),
    borderRadius: METRICS.ms(5),
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  skeletonLineLong: {
    width: '90%',
    height: METRICS.ms(10),
    borderRadius: METRICS.ms(5),
    backgroundColor: COLORS.LIGHT_BLUE,
  },
  skeletonLineMid: {
    width: '60%',
    height: METRICS.ms(10),
    borderRadius: METRICS.ms(5),
    backgroundColor: COLORS.LIGHT_BLUE,
  },
});
