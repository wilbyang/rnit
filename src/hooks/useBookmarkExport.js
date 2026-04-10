import * as FileSystem from 'expo-file-system/legacy';
import * as Sharing from 'expo-sharing';
import { useCallback, useState } from 'react';
import { bookmarkRepository } from '../db';

/**
 * Exports all bookmarks as a JSON file and opens the native share sheet.
 * The file is written to the app's cache directory (automatically cleaned up
 * by the OS) so we never accumulate stale exports.
 */
export function useBookmarkExport() {
  const [exporting, setExporting] = useState(false);

  const exportBookmarks = useCallback(async () => {
    if (exporting) return;
    setExporting(true);
    try {
      const posts = await bookmarkRepository.getAll();
      const payload = JSON.stringify({ exported_at: new Date().toISOString(), posts }, null, 2);
      const path = FileSystem.cacheDirectory + 'bookmarks.json';
      await FileSystem.writeAsStringAsync(path, payload, {
        encoding: FileSystem.EncodingType.UTF8,
      });
      if (await Sharing.isAvailableAsync()) {
        await Sharing.shareAsync(path, {
          mimeType: 'application/json',
          dialogTitle: 'Export bookmarks',
        });
      }
    } finally {
      setExporting(false);
    }
  }, [exporting]);

  return { exportBookmarks, exporting };
}
