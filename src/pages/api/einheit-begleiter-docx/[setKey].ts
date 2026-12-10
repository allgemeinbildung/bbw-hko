import type { APIRoute } from 'astro'
import { loadEinheit, einheitById, istNurKt1, stripDraftComponents } from '../../../lib/einheiten'
import { buildBegleiterBuffer } from '../../../lib/einheiten/begleiter-builder'

export const GET: APIRoute = async ({ params, request, locals }) => {
  if (!locals.user) return new Response('Unauthorized', { status: 401 })

  // Gäste dürfen das Begleitdokument nicht herunterladen.
  const { data: gp } = await locals.supabase.from('profiles').select('role').eq('id', locals.user.id).single()
  if (gp?.role === 'gast') return new Response('Forbidden', { status: 403 })

  const setKey = params.setKey!
  const meta = einheitById(setKey)
  const fullSet = loadEinheit(setKey)

  // Entwürfe, Archiviertes und Entwurf-Bausteine nur für KT1 — auch über die direkte Adresse.
  const role = gp?.role === 'kt1' ? 'kt1' : 'lp'
  const text = meta && fullSet ? stripDraftComponents(fullSet, meta, role).begleiter?.raw : undefined
  if (!meta || !text || (istNurKt1(meta) && role !== 'kt1')) {
    return new Response('Begleitdokument nicht gefunden', { status: 404 })
  }

  // Fetch logo from the static asset origin (works in both dev and Vercel)
  const origin = new URL(request.url).origin
  const logoRes = await fetch(`${origin}/logo-bbw-doc.png`)
  const logoPng = logoRes.ok ? await logoRes.arrayBuffer() : new ArrayBuffer(0)

  const buffer = await buildBegleiterBuffer(text, logoPng)

  const filename = `${meta.kompetenz_nr}_${meta.slug}_begleiter.docx`

  return new Response(buffer, {
    headers: {
      'Content-Type': 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
      'Content-Disposition': `attachment; filename="${filename}"`,
    },
  })
}
