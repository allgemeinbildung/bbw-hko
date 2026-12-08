import type { APIRoute } from 'astro'
import { sanitizeEigenesPayload } from '../../../lib/eigenes-material'
import { sanitizeBewertungKommentare } from '../../../lib/feedback-kommentare'
import { setzeMitautoren } from '../../../lib/mitautoren'

const ALLOWED_FIELDS = [
  'einheit_id',
  'feedback_art',
  'eigen_titel',
  'eigen_handlungssituation',
  'eigen_handlungsprodukt',
  'eigen_kn_format',
  'eigen_kn_aufgabe',
  'eigen_selbstcheck',
  'eigen_lehrgang',
  'eigen_thema_nr',
  'eigen_lebensbezug_nr',
  'eigen_kompetenz_nrs',
  'eigen_sprachmodus_primaer',
  'eigen_links',
  'eigen_erweitert',
  'eigen_mitautoren',
  'klasse',
  'lehrjahr',
  'abteilung',
  'getestet_von',
  'getestet_bis',
  'dauer_lektionen',
  'genutzt_sit_a',
  'genutzt_sit_b',
  'genutzt_sit_c',
  'genutzt_kn',
  'kn_typ_verwendet',
  'kn_typ_anders',
  'tauglichkeit',
  'qualitaet_situation',
  'qualitaet_handlungsprodukt',
  'schwierigkeit',
  'niveau_passung',
  'noetiges_scaffolding',
  'motivation',
  'kn_validitaet',
  'kn_fairness',
  'kn_zeit_angemessen',
  'kn_raster_brauchbar',
  'kn_ergebnis',
  'bewertung_kommentare',
  'bewertungspositionen_feedback',
  'scaffolds_feedback',
  'wirksame_sk',
  'wirksame_aspekte',
  'weiterempfehlung',
  'was_funktionierte',
  'was_nicht_funktionierte',
  'aenderungsvorschlaege',
  'eigene_anpassungen',
  'begleiter_nuetzlich',
  'anmerkungen',
  'neue_idee',
  'idee_typ',
  'idee_titel',
  'idee_beschreibung',
  'freigabe_gemeinsamer_kn',
  'fuer_lp_sichtbar',
  'status',
] as const

function pick(body: Record<string, unknown>) {
  const out: Record<string, unknown> = {}
  for (const k of ALLOWED_FIELDS) if (k in body) out[k] = body[k] === '' ? null : body[k]
  return out
}

export const POST: APIRoute = async ({ locals, request }) => {
  if (!locals.user) {
    return new Response(JSON.stringify({ error: 'Nicht angemeldet.' }), { status: 401 })
  }
  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Ungueltiges JSON.' }), { status: 400 })
  }
  const feedbackArt = (body.feedback_art as string) ?? '1zu1'
  // «eigenes Material» hat keinen Einheit-Bezug; sonst ist einheit_id Pflicht.
  if (feedbackArt !== 'eigenes' && !body.einheit_id) {
    return new Response(JSON.stringify({ error: 'einheit_id fehlt.' }), { status: 400 })
  }
  const status = (body.status as string) ?? 'entwurf'
  if (!['entwurf', 'eingereicht'].includes(status)) {
    return new Response(JSON.stringify({ error: 'Ungueltiger Status fuer Erstanlage.' }), { status: 400 })
  }
  const payload: Record<string, unknown> = { ...pick(body), lp_id: locals.user.id, status }
  sanitizeEigenesPayload(payload)
  sanitizeBewertungKommentare(payload)
  await setzeMitautoren(payload, locals.user.id)
  const { data, error } = await locals.supabase
    .from('einheit_feedbacks')
    .insert(payload)
    .select()
    .single()
  if (error) {
    return new Response(JSON.stringify({ error: error.message }), { status: 400 })
  }
  return new Response(JSON.stringify({ data }), { status: 201 })
}
