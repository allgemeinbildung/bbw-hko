import type { APIRoute } from 'astro'
import { lehrpersonenVerzeichnis } from '../../lib/mitautoren'

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), { status, headers: { 'Content-Type': 'application/json' } })

// Suche über Name oder E-Mail. Erst ab 3 Zeichen und höchstens 8 Treffer, damit
// sich nicht die ganze Adressliste auf einmal abziehen lässt.
export const GET: APIRoute = async ({ locals, url }) => {
  if (!locals.user) return json({ error: 'Nicht angemeldet.' }, 401)
  const { data: profile } = await locals.supabase
    .from('profiles').select('role').eq('id', locals.user.id).single()
  if (!profile || profile.role === 'gast') return json({ error: 'Keine Berechtigung.' }, 403)

  const q = (url.searchParams.get('q') ?? '').trim().toLowerCase()
  if (q.length < 3) return json({ data: [] })
  try {
    const treffer = (await lehrpersonenVerzeichnis())
      .filter((m) => m.id !== locals.user!.id)
      .filter((m) => m.email.toLowerCase().split('@')[0].includes(q) || m.name.toLowerCase().includes(q) || m.email.toLowerCase() === q)
      .slice(0, 8)
    return json({ data: treffer })
  } catch {
    return json({ error: 'Suche nicht verfügbar.' }, 500)
  }
}
