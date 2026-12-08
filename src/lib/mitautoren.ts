// mitautoren.ts — Verzeichnis der registrierten Lehrpersonen für das Feld
// «Mitautor:innen» in /eigenes-material und beim Bogen zu angepassten Einheiten
// (einheit_feedbacks.eigen_mitautoren).
//
// Nur serverseitig: E-Mail-Adressen stehen in auth.users, dafür braucht es den
// Service-Role-Client. Der Client schickt ausschliesslich Konto-IDs; Name und
// Adresse werden hier ergänzt, damit niemand erfundene Autoren speichern kann.
import { createAdminClient } from './supabase'

export const MAX_MITAUTOREN = 3

export interface Mitautor {
  id: string
  name: string
  email: string
}

/** Alle Konten ausser Gast und gesperrten. */
export async function lehrpersonenVerzeichnis(): Promise<Mitautor[]> {
  const admin = createAdminClient()
  const [users, profiles] = await Promise.all([
    admin.auth.admin.listUsers({ page: 1, perPage: 1000 }),
    admin.from('profiles').select('id, full_name, role'),
  ])
  if (users.error) throw new Error(users.error.message)
  if (profiles.error) throw new Error(profiles.error.message)
  const byId = new Map((profiles.data ?? []).map((p: any) => [p.id, p]))
  const jetzt = Date.now()
  return users.data.users.flatMap((u: any) => {
    const p: any = byId.get(u.id)
    const gesperrt = u.banned_until && new Date(u.banned_until).getTime() > jetzt
    if (!p || p.role === 'gast' || gesperrt || !u.email) return []
    return [{ id: u.id, name: p.full_name || u.email, email: u.email }]
  })
}

/** Ersetzt die vom Client geschickten IDs durch geprüfte Einträge (ohne die eigene). */
export async function setzeMitautoren(update: Record<string, unknown>, eigeneId: string): Promise<void> {
  if (!('eigen_mitautoren' in update)) return
  const raw = Array.isArray(update.eigen_mitautoren) ? update.eigen_mitautoren : []
  const ids = [...new Set(raw.filter((x): x is string => typeof x === 'string' && x !== eigeneId))]
  if (ids.length === 0) {
    update.eigen_mitautoren = []
    return
  }
  const byId = new Map((await lehrpersonenVerzeichnis()).map((m) => [m.id, m]))
  update.eigen_mitautoren = ids.flatMap((id) => byId.get(id) ?? []).slice(0, MAX_MITAUTOREN)
}

// ── Lesen als Mitautor:in ───────────────────────────────────────────────────
// RLS zeigt eine Zeile nur der Urheberin / dem Urheber und KT1. Mitautor:innen
// lesen deshalb über den Service-Role-Client, immer gefiltert auf die eigene ID.
// Schreibwege bleiben unverändert beim Urheber. KT1-Felder (Kommentar,
// Stellungnahme) gehören nicht in diese Spaltenliste.
const LESE_SPALTEN =
  'id, lp_id, feedback_art, einheit_id, eigene_anpassungen, status, created_at, updated_at, klasse, abteilung, dauer_lektionen, eigen_titel, ' +
  'eigen_lehrgang, eigen_thema_nr, eigen_lebensbezug_nr, eigen_kompetenz_nrs, eigen_sprachmodus_primaer, ' +
  'eigen_handlungssituation, eigen_handlungsprodukt, eigen_kn_format, eigen_kn_aufgabe, ' +
  'eigen_erweitert, eigen_links, eigen_mitautoren, idee_dateien'

/** Fremde Einträge, in denen diese Person als Mitautor:in steht (optional genau einer). */
export async function alsMitautor(userId: string, rowId?: string): Promise<any[]> {
  const admin = createAdminClient()
  let query = admin
    .from('einheit_feedbacks')
    .select(LESE_SPALTEN)
    .in('feedback_art', ['eigenes', 'angepasst'])
    .neq('lp_id', userId)
    .contains('eigen_mitautoren', JSON.stringify([{ id: userId }]))
  if (rowId) query = query.eq('id', rowId)
  const { data } = await query.order('created_at', { ascending: false })
  const rows: any[] = data ?? []
  if (rows.length === 0) return rows
  const { data: profs } = await admin.from('profiles').select('id, full_name').in('id', rows.map((r) => r.lp_id))
  const namen = new Map((profs ?? []).map((p: any) => [p.id, p.full_name]))
  return rows.map((r) => ({ ...r, urheber: namen.get(r.lp_id) ?? '—' }))
}
