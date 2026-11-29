'use server'

import { fetchFeed } from '@/lib/feed'
import type { FeedItem } from '@/lib/revive-types'

/** Loads real, openly licensed inspiration photos for one hobby. */
export async function loadFeedAction(hobby: string, page = 1): Promise<{ ok: boolean; items: FeedItem[]; message?: string }> {
  const name = typeof hobby === 'string' ? hobby.trim().slice(0, 80) : ''
  const safePage = Number.isInteger(page) ? Math.min(20, Math.max(1, page)) : 1
  if (!name) return { ok: false, items: [], message: 'Choose a hobby.' }
  try {
    return { ok: true, items: await fetchFeed(name, safePage) }
  } catch (error) {
    console.warn('[Revive] Feed fetch failed', error)
    return { ok: false, items: [], message: "We couldn't reach the photo library right now." }
  }
}
