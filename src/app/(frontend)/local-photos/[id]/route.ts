import { readPhoto } from '@/lib/local-store'

/**
 * Serves photos saved by the local demo database (`.data/photos`). Only used when
 * Revive runs outside Figma Make; in Figma Make photos live in the Media collection.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const photo = await readPhoto(id)
  if (!photo) return new Response('Not found', { status: 404 })
  const type = id.endsWith('.png') ? 'image/png' : id.endsWith('.webp') ? 'image/webp' : 'image/jpeg'
  return new Response(new Uint8Array(photo), { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=31536000, immutable' } })
}
