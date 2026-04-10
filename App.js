import * as Haptics from 'expo-haptics';
import { StatusBar } from 'expo-status-bar';
import { useCallback, useEffect, useState } from 'react';
import { ActivityIndicator, FlatList, Pressable, StyleSheet, Text, View } from 'react-native';
import { ErrorBoundary } from './src/components/ErrorBoundary';
import { PostCard } from './src/components/PostCard';
import { SearchBar } from './src/components/SearchBar';
import { useBookmarkExport } from './src/hooks/useBookmarkExport';
import { useBookmarks } from './src/hooks/useBookmarks';
import { useNetworkStatus } from './src/hooks/useNetworkStatus';
import { requestNotificationPermission, useNotificationListener } from './src/hooks/useNotifications';
import { usePosts } from './src/hooks/usePosts';
import { useShakeDetector } from './src/hooks/useShakeDetector';

const TABS = ['Feed', 'Saved'];

// ─── Feed ─────────────────────────────────────────────────────────────────────

function Feed({ bookmarkedIds, onToggle }) {
  const [query, setQuery] = useState('');
  const { posts, loading, refreshing, error, hasMore, loadMore, refresh } = usePosts(query);

  // Shake device to refresh the feed
  const handleShake = useCallback(async () => {
    await Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Heavy);
    refresh();
  }, [refresh]);

  useShakeDetector(handleShake);

  const renderItem = useCallback(
    ({ item }) => (
      <PostCard post={item} bookmarked={bookmarkedIds.has(item.id)} onToggle={onToggle} />
    ),
    [bookmarkedIds, onToggle]
  );

  return (
    <>
      <SearchBar value={query} onChange={setQuery} />
      <Text style={styles.hint}>Shake device to refresh</Text>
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
        ListFooterComponent={loading && !refreshing ? <ActivityIndicator style={styles.footer} /> : null}
        ListEmptyComponent={!loading ? <Text style={styles.empty}>No posts found.</Text> : null}
      />
    </>
  );
}

// ─── Saved ────────────────────────────────────────────────────────────────────

function Saved({ savedPosts, bookmarkedIds, onToggle, onFocus }) {
  useEffect(() => { onFocus(); }, []);

  const { exportBookmarks, exporting } = useBookmarkExport();

  const renderItem = useCallback(
    ({ item }) => (
      <PostCard post={item} bookmarked={bookmarkedIds.has(item.id)} onToggle={onToggle} />
    ),
    [bookmarkedIds, onToggle]
  );

  return (
    <>
      {savedPosts.length > 0 && (
        <Pressable
          style={[styles.exportBtn, exporting && styles.exportBtnDisabled]}
          onPress={exportBookmarks}
          disabled={exporting}
        >
          <Text style={styles.exportText}>
            {exporting ? 'Exporting…' : `Export ${savedPosts.length} bookmark${savedPosts.length !== 1 ? 's' : ''}`}
          </Text>
        </Pressable>
      )}
      <FlatList
        data={savedPosts}
        keyExtractor={(item) => String(item.id)}
        renderItem={renderItem}
        contentContainerStyle={styles.list}
        ListEmptyComponent={<Text style={styles.empty}>No saved posts yet. Tap ☆ to bookmark.</Text>}
      />
    </>
  );
}

// ─── App ──────────────────────────────────────────────────────────────────────

function AppContent() {
  const [tab, setTab] = useState('Feed');
  const isOnline = useNetworkStatus();
  const { bookmarkedIds, savedPosts, toggle, refreshSaved } = useBookmarks();

  // Request notification permission on first launch
  useEffect(() => { requestNotificationPermission(); }, []);

  // Log foreground notifications (swap for in-app banner in production)
  useNotificationListener(useCallback((n) => {
    console.log('[Notification]', n.request.content.title, n.request.content.body);
  }, []));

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
            onPress={() => {
              setTab(t);
              if (t === 'Saved') refreshSaved();
            }}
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

// ─── Styles ───────────────────────────────────────────────────────────────────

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
  hint: { textAlign: 'center', fontSize: 11, color: '#bbb', marginBottom: 6 },
  list: { padding: 16, gap: 12 },
  footer: { marginVertical: 16 },
  error: { color: 'red', textAlign: 'center', marginBottom: 8 },
  empty: { textAlign: 'center', color: '#888', marginTop: 40 },
  exportBtn: {
    alignSelf: 'center',
    backgroundColor: '#34C759',
    paddingHorizontal: 20,
    paddingVertical: 9,
    borderRadius: 8,
    marginVertical: 8,
  },
  exportBtnDisabled: { opacity: 0.5 },
  exportText: { color: '#fff', fontWeight: '600', fontSize: 14 },
});
