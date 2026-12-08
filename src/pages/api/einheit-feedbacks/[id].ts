import type { APIRoute } from 'astro'
import { sanitizeEigenesPayload } from '../../../lib/eigenes-material'
import { sanitizeBewertungKommentare } from '../../../lib/feedback-kommentare'
import { setzeMitautoren } from '../../../lib/mitautoren'

const LP_FIELDS = [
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

// Sichtbarkeit, Namens-Zustimmung und Stellungnahme setzt KT1 über «Meine Abteilung»
// (nach dem Gespräch mit der Lehrperson).
const KT1_FIELDS = [
  'status', 'kt1_kommentar',
  'fuer_lp_sichtbar', 'namen_freigegeben', 'kt1_stellungnahme', 'kt1_stellungnahme_text',
] as const

function pick(body: Record<string, unknown>, allowed: readonly string[]) {
  const out: Record<string, unknown> = {}
  for (const k of allowed) if (k in body) out[k] = body[k] === '' ? null : body[k]
  return out
}

export const PATCH: APIRoute = async ({ locals, params, request }) => {
  if (!locals.user) return new Response(JSON.stringify({ error: 'Nicht angemeldet.' }), { status: 401 })

  const id = params.id
  if (!id) return new Response(JSON.stringify({ error: 'id fehlt.' }), { status: 400 })

  let body: Record<string, unknown>
  try {
    body = await request.json()
  } catch {
    return new Response(JSON.stringify({ error: 'Ungültiges JSON.' }), { status: 400 })
  }

  const { data: profile } = await locals.supabase
    .from('profiles').select('role').eq('id', locals.user.id).single()
  const isKt1 = profile?.role === 'kt1'

  // Ein KT1-Mitglied, das selbst Material teilt, bearbeitet seine eigene Zeile wie
  // jede Lehrperson. Ohne diese Unterscheidung blieben bei ihm nach dem ersten
  // Speichern nur Status und Kommentar übrig — Links, Kriterien und Text gingen
  // bei jedem weiteren Speichern still verloren.
  let eigeneZeile = false
  if (isKt1) {
    const { data: zeile } = await locals.supabase
      .from('einheit_feedbacks').select('lp_id').eq('id', id).maybeSingle()
    eigeneZeile = zeile?.lp_id === locals.user.id
  }
  const update = isKt1
    ? { ...(eigeneZeile ? pick(body, LP_FIELDS) : {}), ...pick(body, KT1_FIELDS) }
    : pick(body, LP_FIELDS)
  sanitizeEigenesPayload(update)
  sanitizeBewertungKommentare(update)
  await setzeMitautoren(update, locals.user.id)
  if (Object.keys(update).length === 0) {
    return new Response(JSON.stringify({ error: 'Keine änderbaren Felder.' }), { status: 400 })
  }
  if (isKt1 && update.status) {
    update.reviewed_by = locals.user.id
    update.reviewed_at = new Date().toISOString()
  }

  const { data, error } = await locals.supabase
    .from('einheit_feedbacks')
    .update(update)
    .eq('id', id)
    .select()
    .single()

  if (error) return new Response(JSON.stringify({ error: error.message }), { status: 400 })
  return new Response(JSON.stringify({ data }), { status: 200 })
}
