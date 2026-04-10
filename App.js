import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, StyleSheet, Text, Pressable, View } from 'react-native';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { PostCard } from './src/components/PostCard';
import { SearchBar } from './src/components/SearchBar';
import { useBookmarks } from './src/hooks/useBookmarks';
import { useNetworkStatus } from './src/hooks/useNetworkStatus';
import { usePosts } from './src/hooks/usePosts';

const TABS = ['Feed', 'Saved'];

function Feed({ bookmarkedIds, onToggle }) {
  const [query, setQuery] = useState('');
  const { posts, loading, refreshing, error, hasMore, loadMore, refresh } = usePosts(query);

  const renderItem = useCallback(
    ({ item }) => (
      <PostCard
        post={item}
        bookmarked={bookmarkedIds.has(item.id)}
        onToggle={onToggle}
      />
    ),
    [bookmarkedIds, onToggle]
  );

  return (
    <>
      <SearchBar value={query} onChange={setQuery} />
      {error && <Text style={styles.error}>{error}</Text>}
      <FlatList
        data={posts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        onEndReached={loadMore}
        onEndReachedThreshold={0.3}
        onRefresh={refresh}
        refreshing={refreshing}
        ListFooterComponent={
          loading && !refreshing ? <ActivityIndicator style={styles.footer} /> : null
        }
        ListEmptyComponent={
          !loading ? <Text style={styles.empty}>No posts found.</Text> : null
        }
      />
    </>
  );
}

function Saved({ savedPosts, bookmarkedIds, onToggle, onFocus }) {
  useEffect(() => { onFocus(); }, []);

  const renderItem = useCallback(
    ({ item }) => (
      <PostCard
        post={item}
        bookmarked={bookmarkedIds.has(item.id)}
        onToggle={onToggle}
      />
    ),
    [bookmarkedIds, onToggle]
  );

  return (
    <FlatList
      data={savedPosts}
      keyExtractor={(item) => String(item.id)}
      renderItem={renderItem}
      contentContainerStyle={styles.list}
      ListEmptyComponent={<Text style={styles.empty}>No saved posts yet. Tap ☆ to bookmark.</Text>}
    />
  );
}

function AppContent() {
  const [tab, setTab] = useState('Feed');
  const isOnline = useNetworkStatus();
  const { bookmarkedIds, savedPosts, toggle, refreshSaved } = useBookmarks();

  function handleTabPress(t) {
    setTab(t);
  }

  return (
    <View style={styles.container}>
      <StatusBar style="auto" />

      {!isOnline && (
        <View style={styles.offlineBanner}>
          <Text style={styles.offlineText}>You are offline</Text>
        </View>
      )}

      <View style={styles.tabBar}>
        {TABS.map((t) => (
          <Pressable
            key={t}
            style={[styles.tab, tab === t && styles.tabActive]}
            onPress={() => handleTabPress(t)}
          >
            <Text style={[styles.tabText, tab === t && styles.tabTextActive]}>{t}</Text>
          </Pressable>
        ))}
      </View>

      {tab === 'Feed' ? (
        <Feed bookmarkedIds={bookmarkedIds} onToggle={toggle} />
      ) : (
        <Saved
          savedPosts={savedPosts}
          bookmarkedIds={bookmarkedIds}
          onToggle={toggle}
          onFocus={refreshSaved}
        />
      )}
    </View>
  );
}

export default function App() {
  return (
    <ErrorBoundary>
      <AppContent />
    </ErrorBoundary>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: '#f5f5f5', paddingTop: 60 },
  offlineBanner: { backgroundColor: '#FF3B30', paddingVertical: 6, alignItems: 'center' },
  offlineText: { color: '#fff', fontWeight: '600', fontSize: 13 },
  tabBar: {
    flexDirection: 'row',
    marginHorizontal: 16,
    marginBottom: 10,
    backgroundColor: '#e0e0e0',
    borderRadius: 10,
    padding: 3,
  },
  tab: { flex: 1, paddingVertical: 8, borderRadius: 8, alignItems: 'center' },
  tabActive: {
    backgroundColor: '#fff',
    shadowColor: '#000',
    shadowOpacity: 0.08,
    shadowRadius: 3,
    shadowOffset: { width: 0, height: 1 },
    elevation: 2,
  },
  tabText: { color: '#888', fontWeight: '500' },
  tabTextActive: { color: '#000', fontWeight: '700' },
  list: { padding: 16, gap: 12 },
  footer: { marginVertical: 16 },
  error: { color: 'red', textAlign: 'center', marginBottom: 8 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
});
