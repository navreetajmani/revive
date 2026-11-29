import 'server-only'

import { canonicalHobby } from './hobby-paths'
import type { FeedItem } from './revive-types'

/**
 * Real inspiration for the Feed, from the Openverse API (openverse.org) — a free,
 * keyless search over openly licensed photos, mostly shared by real hobbyists on
 * Flickr. Every item keeps its creator, license and a link back to the original.
 */

const QUERIES: Record<string, string[]> = {
  'Painting & Drawing': ['watercolor painting', 'sketchbook drawing', 'acrylic painting canvas'],
  Music: ['playing guitar', 'piano practice'],
  Singing: ['choir singing', 'singer open mic'],
  Reading: ['reading a book cozy', 'bookshelf reading'],
  Writing: ['journal writing', 'handwritten notebook'],
  Fitness: ['yoga practice', 'morning run'],
  Sports: ['tennis court', 'pickup basketball'],
  Dance: ['dance class', 'ballet dancers'],
  Photography: ['film camera photography', 'golden hour photo'],
  Cooking: ['homemade dinner cooking', 'fresh pasta'],
  Baking: ['homemade bread baking', 'cookies baking', 'homemade cake'],
  Gardening: ['herb garden', 'vegetable garden'],
  'Yarn Crafts': ['crochet project', 'hand knitting'],
  Woodworking: ['woodworking project', 'handmade wooden'],
  Crafts: ['handmade crafts', 'pottery handmade'],
  Gaming: ['board game night', 'retro video games'],
  Hiking: ['hiking trail', 'mountain hike'],
}

const BLOCKED = /\b(nude|naked|nsfw|sexy|erotic|lingerie|bikini|gun|weapon|blood|hotel|resort|sale|discount|wallpaper|stock|insurance|diet|advert|advertisement|magazine|ad|ads|promo|logo|poster)\b/i

type OpenverseImage = {
  id: string
  title?: string
  creator?: string
  creator_url?: string
  foreign_landing_url?: string
  license?: string
  license_version?: string
  provider?: string
  tags?: Array<{ name: string }>
}

function cleanTitle(title: string | undefined, hobby: string) {
  const cleaned = (title ?? '')
    .replace(/#\S+/g, '')
    .replace(/[_]+/g, ' ')
    .replace(/\s+/g, ' ')
    .trim()
  if (!cleaned || cleaned.length < 4 || /^(img|dsc|dscf|p\d|_mg|photo|untitled)\b/i.test(cleaned) || /^\d/.test(cleaned)) {
    return `${hobby} moment`
  }
  return cleaned.length > 70 ? `${cleaned.slice(0, 67).trim()}…` : cleaned
}

const licenseLabel = (license?: string, version?: string) => {
  if (!license) return undefined
  if (license === 'cc0') return 'CC0'
  if (license === 'pdm') return 'Public domain'
  return `CC ${license.toUpperCase()} ${version ?? ''}`.trim()
}

async function search(query: string, page: number): Promise<OpenverseImage[]> {
  const url = `https://api.openverse.org/v1/images/?q=${encodeURIComponent(query)}&page=${page}&page_size=16&mature=false`
  const response = await fetch(url, {
    headers: { Accept: 'application/json', 'User-Agent': 'ReviveHobbyApp/1.0' },
    next: { revalidate: 60 * 60 * 6 },
    signal: AbortSignal.timeout(8000),
  })
  if (!response.ok) throw new Error(`Openverse responded ${response.status}`)
  const body = (await response.json()) as { results?: OpenverseImage[] }
  return body.results ?? []
}

export async function fetchFeed(hobbyName: string, page = 1): Promise<FeedItem[]> {
  const hobby = canonicalHobby(hobbyName)
  const queries = QUERIES[hobby] ?? [hobby]
  const batches = await Promise.allSettled(queries.map((query) => search(query, page)))
  const seen = new Set<string>()
  const perCreator = new Map<string, number>()
  const items: FeedItem[] = []
  const lists = batches.map((batch) => (batch.status === 'fulfilled' ? batch.value : []))
  if (batches.every((batch) => batch.status === 'rejected')) throw new Error('Feed unavailable')
  // Interleave the queries so the feed feels varied.
  for (let i = 0; i < 16; i++) {
    for (const list of lists) {
      const image = list[i]
      if (!image || seen.has(image.id)) continue
      // Keep the feed varied: at most two photos from any one person per load.
      const creator = (image.creator ?? '').toLowerCase()
      if ((perCreator.get(creator) ?? 0) >= 2) continue
      perCreator.set(creator, (perCreator.get(creator) ?? 0) + 1)
      const text = `${image.title ?? ''} ${(image.tags ?? []).map((tag) => tag.name).join(' ')}`
      if (BLOCKED.test(text)) continue
      seen.add(image.id)
      items.push({
        id: `ov-${image.id}`,
        title: cleanTitle(image.title, hobby),
        image: `https://api.openverse.org/v1/images/${image.id}/thumb/`,
        hobby,
        creator: image.creator?.slice(0, 100),
        creatorUrl: image.creator_url?.startsWith('https://') ? image.creator_url : undefined,
        sourceUrl: image.foreign_landing_url?.startsWith('https://') ? image.foreign_landing_url : undefined,
        license: licenseLabel(image.license, image.license_version),
        provider: image.provider ? image.provider.charAt(0).toUpperCase() + image.provider.slice(1) : undefined,
      })
    }
  }
  return items
}
