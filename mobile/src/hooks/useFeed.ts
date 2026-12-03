import { useCallback, useRef, useState } from 'react';
import { placesAPI } from '@/src/api/places';
import { FeedPage, Place } from '@/src/types';

const EMPTY: FeedPage = { places: [], nextCursor: null };

/** Whether `a` comes after `b` in the feed: saved earlier, or in the same millisecond with a smaller ID. */
function isOlder(a: Place, b: Place) {
  const [timeA, timeB] = [Date.parse(a.createdAt), Date.parse(b.createdAt)];
  return timeA < timeB || (timeA === timeB && a.id < b.id);
}

/**
 * Puts a fresh first page on top of the feed while keeping the older places someone already scrolled to.
 * Within the stretch the fresh page covers, it replaces what was there, so new places appear and deleted
 * or hidden ones go away.
 */
export function mergeNewest(current: FeedPage, fresh: FeedPage): FeedPage {
  const oldest = fresh.places[fresh.places.length - 1];
  // A fresh page without a cursor is the whole feed
  if (!oldest || fresh.nextCursor === null) return fresh;

  const older = current.places.filter((place) => isOlder(place, oldest));
  return older.length > 0 ? { places: [...fresh.places, ...older], nextCursor: current.nextCursor } : fresh;
}

/**
 * The feed screen's data: the first page, more pages as the list scrolls, and a quiet refresh that adds
 * new places on top without losing the reader's place further down.
 */
export function useFeed() {
  const [feed, setFeed] = useState<FeedPage>(EMPTY);
  const [state, setState] = useState<'loading' | 'loaded' | 'failed'>('loading');
  const [refreshing, setRefreshing] = useState(false);
  const [loadingMore, setLoadingMore] = useState(false);
  const [moreFailed, setMoreFailed] = useState(false);

  // Only the latest refresh may change the list; a slower earlier one is ignored
  const latestRefresh = useRef(0);
  const loaded = useRef(false);
  const fetchingMore = useRef(false);
  const cursor = useRef<string | null>(null);
  cursor.current = feed.nextCursor;

  /**
   * Loads the newest page. The first time, and when pulled down, it replaces the list; otherwise it is
   * merged in on top, and a failure keeps what is already on screen.
   */
  const refresh = useCallback(async ({ replace = false }: { replace?: boolean } = {}) => {
    const id = ++latestRefresh.current;
    const merge = loaded.current && !replace;
    try {
      const fresh = await placesAPI.getFeed();
      if (id !== latestRefresh.current) return;
      setFeed((current) => (merge ? mergeNewest(current, fresh) : fresh));
      setMoreFailed(false);
      setState('loaded');
      loaded.current = true;
    } catch {
      if (id === latestRefresh.current && !merge) setState('failed');
    } finally {
      if (id === latestRefresh.current) setRefreshing(false);
    }
  }, []);

  const pullToRefresh = useCallback(() => {
    setRefreshing(true);
    refresh({ replace: true });
  }, [refresh]);

  const loadMore = useCallback(async () => {
    const after = cursor.current;
    if (!after || fetchingMore.current) return;
    fetchingMore.current = true;
    setLoadingMore(true);
    setMoreFailed(false);
    try {
      const page = await placesAPI.getFeed(after);
      // Append only if the list still ends where this page begins; a refresh may have replaced it meanwhile
      setFeed((current) => {
        if (current.nextCursor !== after) return current;
        const shown = new Set(current.places.map((p) => p.id));
        const places = [...current.places, ...page.places.filter((p) => !shown.has(p.id))];
        return { places, nextCursor: page.nextCursor };
      });
    } catch {
      setMoreFailed(true);
    } finally {
      fetchingMore.current = false;
      setLoadingMore(false);
    }
  }, []);

  return {
    places: feed.places,
    hasMore: feed.nextCursor !== null,
    state,
    refreshing,
    loadingMore,
    moreFailed,
    refresh,
    pullToRefresh,
    loadMore,
  };
}
