import * as Haptics from 'expo-haptics';
import { useCallback, useEffect, useState } from 'react';
import { bookmarkRepository } from '../db';
import { scheduleLocalNotification } from './useNotifications';

const MILESTONES = new Set([1, 5, 10, 25, 50]);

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

    // Haptic feedback — light tap when adding, soft warning when removing
    await Haptics.impactAsync(
      wasBookmarked
        ? Haptics.ImpactFeedbackStyle.Light
        : Haptics.ImpactFeedbackStyle.Medium
    );

    try {
      if (wasBookmarked) {
        await bookmarkRepository.remove(id);
      } else {
        await bookmarkRepository.add(post);

        // Fire a local notification on milestone counts
        const newCount = bookmarkedIds.size + 1;
        if (MILESTONES.has(newCount)) {
          await scheduleLocalNotification(
            `${newCount} bookmark${newCount > 1 ? 's' : ''} saved`,
            newCount === 1
              ? 'Your first bookmark! Keep exploring.'
              : `You've saved ${newCount} posts. Great reading list.`
          );
        }
      }
    } catch {
      // Rollback
      setBookmarkedIds((prev) => {
        const next = new Set(prev);
        wasBookmarked ? next.add(id) : next.delete(id);
        return next;
      });
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Error);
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

  return { bookmarkedIds, savedPosts, toggle, refreshSaved };
}
