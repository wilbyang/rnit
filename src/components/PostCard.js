import { memo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

export const PostCard = memo(function PostCard({ post, bookmarked, onToggle }) {
  return (
    <View style={styles.card}>
      <View style={styles.header}>
        <Text style={styles.title} numberOfLines={2}>{post.title}</Text>
        <Pressable onPress={() => onToggle(post)} style={styles.bookmarkBtn} hitSlop={8}>
          <Text style={styles.star}>{bookmarked ? '★' : '☆'}</Text>
        </Pressable>
      </View>
      <Text style={styles.body}>{post.body}</Text>
    </View>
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
});
