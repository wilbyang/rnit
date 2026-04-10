import { useCallback, useEffect, useState } from 'react';
import { bookmarkRepository } from '../db';

/**
 * Manages bookmark state with optimistic updates:
 * the UI flips immediately, the DB write happens async in the background.
 * On failure the toggle is rolled back.
 */
export function useBookmarks() {
  const [bookmarkedIds, setBookmarkedIds] = useState(new Set());
  const [savedPosts, setSavedPosts] = useState([]);

  useEffect(() => {
    bookmarkRepository.getIds().then(setBookmarkedIds);
  }, []);

  const toggle = useCallback(async (post) => {
    const id = post.id;
    const wasBookmarked = bookmarkedIds.has(id);

    // Optimistic update
    setBookmarkedIds((prev) => {
      const next = new Set(prev);
      wasBookmarked ? next.delete(id) : next.add(id);
      return next;
    });

    try {
      if (wasBookmarked) {
        await bookmarkRepository.remove(id);
      } else {
        await bookmarkRepository.add(post);
      }
    } catch {
      // Rollback on failure
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        wasBookmarked ? next.add(id) : next.delete(id);
        return next;
      });
    }
  }, [bookmarkedIds]);

  const refreshSaved = useCallback(async () => {
    const [posts, ids] = await Promise.all([
      bookmarkRepository.getAll(),
      bookmarkRepository.getIds(),
    ]);
    setSavedPosts(posts);
    setBookmarkedIds(ids);
  }, []);

  return {
    bookmarkedIds,
    savedPosts,
    toggle,
    refreshSaved,
  };
}
