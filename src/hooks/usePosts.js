import { useCallback, useEffect, useRef, useState } from 'react';
import { useDebounce } from './useDebounce';

const PAGE_SIZE = 10;
const BASE_URL = 'https://jsonplaceholder.typicode.com/posts';

function buildUrl(page, query) {
  const params = new URLSearchParams({
    _page: String(page),
    _limit: String(PAGE_SIZE),
  });
  if (query) params.set('title_like', query);
  return `${BASE_URL}?${params}`;
}

/**
 * Handles paginated fetching and client-side search.
 * Exposes a stable `loadMore` for FlatList's onEndReached.
 */
export function usePosts(query) {
  const debouncedQuery = useDebounce(query, 300);

  const [posts, setPosts] = useState([]);
  const [loading, setLoading] = useState(false);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState(null);
  const [hasMore, setHasMore] = useState(true);

  const pageRef = useRef(1);
  const fetchingRef = useRef(false);

  async function fetchPage(page, replace = false) {
    if (fetchingRef.current) return;
    fetchingRef.current = true;

    if (replace) setRefreshing(true);
    else setLoading(true);

    setError(null);
    try {
      const res = await fetch(buildUrl(page, debouncedQuery));
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      const data = await res.json();
      setHasMore(data.length === PAGE_SIZE);
      setPosts((prev) => (replace ? data : [...prev, ...data]));
      pageRef.current = page;
    } catch (e) {
      setError(e.message);
    } finally {
      setLoading(false);
      setRefreshing(false);
      fetchingRef.current = false;
    }
  }

  // Reset and re-fetch when query changes
  useEffect(() => {
    pageRef.current = 1;
    setHasMore(true);
    fetchPage(1, true);
  }, [debouncedQuery]);

  const loadMore = useCallback(() => {
    if (!hasMore || fetchingRef.current) return;
    fetchPage(pageRef.current + 1);
  }, [hasMore, debouncedQuery]);

  const refresh = useCallback(() => {
    pageRef.current = 1;
    setHasMore(true);
    fetchPage(1, true);
  }, [debouncedQuery]);

  return { posts, loading, refreshing, error, hasMore, loadMore, refresh };
}
