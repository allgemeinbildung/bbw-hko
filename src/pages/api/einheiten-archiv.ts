import type { APIRoute } from 'astro'
import { createAdminClient } from '../../lib/supabase'
import { ARCHIV_BUCKET, archivPaket } from '../../lib/einheiten/archiv'

// GET /api/einheiten-archiv?datei=<name> → 302 auf eine 60-s-Signed-URL im privaten
// Bucket `einheiten-archiv`. Nur lp/kt1/reviewer; gast und anonym nie (keine Downloads).
// Ausgeliefert wird nur, was in src/data/einheiten-archiv.json steht.
function json(body: unknown, status: number) {
  return new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })
}

export const GET: APIRoute = async ({ locals, url, redirect }) => {
  if (!locals.user) return json({ error: 'Nicht angemeldet.' }, 401)

  const { data: profile } = await locals.supabase
    .from('profiles').select('role').eq('id', locals.user.id).single()
  const role = profile?.role ?? 'lp'
  if (role !== 'lp' && role !== 'kt1' && role !== 'reviewer') return json({ error: 'Keine Berechtigung.' }, 403)

  const paket = archivPaket(url.searchParams.get('datei') ?? '')
  if (!paket) return json({ error: 'Unbekanntes Archivpaket.' }, 404)

  const { data, error } = await createAdminClient()
    .storage.from(ARCHIV_BUCKET)
    .createSignedUrl(paket.datei, 60, { download: paket.datei })
  if (error || !data?.signedUrl) {
    return json({ error: 'Dieses Archivpaket ist noch nicht hochgeladen.' }, 404)
  }
  return redirect(data.signedUrl, 302)
}
