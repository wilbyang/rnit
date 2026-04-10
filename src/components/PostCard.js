import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import { memo, useCallback } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const PostCard = memo(function PostCard({ post, bookmarked, onToggle }) {
  const handleLongPress = useCallback(async () => {
    await Clipboard.setStringAsync(`${post.title}\n\n${post.body}`);
    await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
  }, [post.title, post.body]);

  return (
    <Pressable onLongPress={handleLongPress} delayLongPress={400}>
      <View style={styles.card}>
        <View style={styles.header}>
          <Text style={styles.title} numberOfLines={2}>{post.title}</Text>
          <Pressable onPress={() => onToggle(post)} style={styles.bookmarkBtn} hitSlop={8}>
            <Text style={styles.star}>{bookmarked ? '★' : '☆'}</Text>
          </Pressable>
        </View>
        <Text style={styles.body}>{post.body}</Text>
        <Text style={styles.hint}>Hold to copy</Text>
      </View>
    </Pressable>
  );
});

const styles = StyleSheet.create({
  card: {
    backgroundColor: '#fff',
    borderRadius: 10,
    padding: 14,
    shadowColor: '#000',
    shadowOpacity: 0.06,
    shadowRadius: 4,
    shadowOffset: { width: 0, height: 2 },
    elevation: 2,
  },
  header: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start', marginBottom: 6 },
  title: { flex: 1, fontWeight: '600', textTransform: 'capitalize', marginRight: 8 },
  bookmarkBtn: { padding: 2 },
  star: { fontSize: 22, color: '#FFB800' },
  body: { color: '#555', fontSize: 13, lineHeight: 18 },
  hint: { marginTop: 8, fontSize: 11, color: '#bbb' },
});
