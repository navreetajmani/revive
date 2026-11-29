import { readStoredPhoto } from '@/lib/revive-store'

/**
 * Serves photos saved by the Postgres database (when hosted, e.g. on Netlify) or
 * the local demo database (`.data/photos`). In Figma Make, photos live in Payload's
 * Media collection instead and never use this route.
 */
export async function GET(_request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const photo = await readStoredPhoto(id)
  if (!photo) return new Response('Not found', { status: 404 })
  const type = id.endsWith('.png') ? 'image/png' : id.endsWith('.webp') ? 'image/webp' : 'image/jpeg'
  return new Response(new Uint8Array(photo), { headers: { 'Content-Type': type, 'Cache-Control': 'private, max-age=31536000, immutable' } })
}
