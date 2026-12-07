/**
 * Fork-Pilot «Meine Fassung» — Selbst bearbeiten (Entscheid Pietro 15.11.2026).
 *
 * Die Lehrperson ändert den Text eines Felds selbst, ohne Modell. Das Ergebnis ist eine
 * gewöhnliche Ersetzung mit `auftrag: 'manuell'`; Speichern, Anwenden, Vorschau, Download
 * und KT1-Sicht bleiben unverändert. Geprüft wird mit denselben Regeln wie ein Vorschlag des
 * Modells (Positivliste, Form, Längenbudget, «Sie»-Anrede) — nur ohne Kommentar und Aufruf.
 *
 * Seit 07.12.2026 auch ganze Blöcke (Teilfragen, Rollenkarten, Karten …): jeder Text im Block
 * ist ein eigenes Feld; Aufbau, Anzahl und Zahlen bleiben fest (`textStellen`).
 * Nur Heft A, Heft B und Auftragsbogen, kein Dossier.
 * Reine Funktionen, laufen unter `node --test` (scripts/fork/manuell.test.mjs).
 */
import { lesePfad, kanonisch, wertHash, type FassungsDatei } from './adresse.ts'
import { wendeAn, type Ersetzung, type FassungsDateien } from './anwenden.ts'
import { feldFuer, mitTexten, pruefeWert, summe, textMax, textStellen, type Feld, type Textstelle } from './positivliste.ts'
import { pruefeAnrede } from './pruefungen.ts'

export const MANUELL_DATEIEN: readonly FassungsDatei[] = ['herausforderung_A', 'herausforderung_B', 'set']
export const MANUELL_MAX_ZEICHEN = 5000

/** Darf die Lehrperson dieses Feld selbst bearbeiten? Jedes Feld der Positivliste ausser im Dossier. */
export function manuellBearbeitbar(datei: string, pfad: string): boolean {
  return (MANUELL_DATEIEN as readonly string[]).includes(datei) && !!feldFuer(datei as FassungsDatei, pfad)
}

/** Ersetzungen desselben Pfads oder darunter liegender Pfade — die neue Ersetzung verdrängt sie (wie beim Entscheid). */
const verdraengt = (e: Ersetzung, datei: string, pfad: string) =>
  e.datei === datei && (e.pfad === pfad || e.pfad.startsWith(`${pfad}.`) || e.pfad.startsWith(`${pfad}[`))

/** Postgres (jsonb) sortiert Objektschlüssel um. Reihenfolge wieder wie im Original, sonst verrutschen die Textfelder. */
function wieOriginal(v: unknown, o: unknown): unknown {
  if (Array.isArray(v)) return v.map((x, i) => wieOriginal(x, Array.isArray(o) ? o[i] : undefined))
  if (!v || typeof v !== 'object') return v
  const alt = o && typeof o === 'object' && !Array.isArray(o) ? (o as Record<string, unknown>) : {}
  const rec = v as Record<string, unknown>
  const namen = [...Object.keys(alt).filter((k) => k in rec), ...Object.keys(rec).filter((k) => !(k in alt)).sort()]
  return Object.fromEntries(namen.map((k) => [k, wieOriginal(rec[k], alt[k])]))
}

export interface ManuellStelle { teile: (string | number)[]; wert: string; original: string }
/** Was die Karte auf ihrer Seite druckt (Server: `karten.ts`). */
export type Ansicht = (ref: any, platz: string) => { schritte: string[]; [k: string]: unknown } | null
const KARTEN_TEILE = ['fuer', 'schritte', 'kurz_beispiel', 'fehler', 'merk', 'tun'] as const
function kartenStellen(ansicht: Ansicht, ref: unknown, pfad: string): Textstelle[] {
  const a = ansicht(ref, pfad.split('.').pop()!)
  if (!a) return []
  return KARTEN_TEILE.flatMap((k): Textstelle[] => k === 'schritte'
    ? a.schritte.map((text, i) => ({ teile: [k, i], text }))
    : typeof a[k] === 'string' && a[k] ? [{ teile: [k], text: a[k] as string }] : [])
}

export type Jetzig =
  | { wert: string; max: number; original: string }
  /** Ganzer Block. `max` gilt für die Summe, `maxJe` je Eintrag; `fest` = Zeichen, die nicht änderbar sind. */
  | { stellen: ManuellStelle[]; max?: number; maxJe?: number; fest: number }

const textAn = (wert: unknown, teile: (string | number)[]): string | undefined => {
  let v: any = wert
  for (const t of teile) v = v?.[t]
  return typeof v === 'string' ? v : undefined
}

/** Aktueller Stand des Felds in der Fassung (Original, wenn nichts ersetzt ist) und die erlaubte Länge. */
export function jetzigerWert(roh: FassungsDateien, ersetzungen: Ersetzung[], datei: FassungsDatei, pfad: string, ansicht?: Ansicht): Jetzig | null {
  if (!manuellBearbeitbar(datei, pfad)) return null
  const feld = feldFuer(datei, pfad)!
  const original = lesePfad(roh[datei], pfad)
  if (original === undefined || original === null) return null
  const { dateien } = wendeAn(roh, ersetzungen)
  const jetzt = wieOriginal(lesePfad(dateien[datei], pfad) ?? original, original)
  if (feld.form.schema === 'T') {
    if (typeof original !== 'string') return null
    return { wert: typeof jetzt === 'string' ? jetzt : original, max: textMax([...original].length), original }
  }
  if (feld.nr === 'H47') {
    if (!ansicht) return null
    const alt = kartenStellen(ansicht, original, pfad)
    const neu = kartenStellen(ansicht, jetzt, pfad).map((s) => ({ teile: s.teile, wert: s.text, original: alt.find((x) => x.teile.join() === s.teile.join())?.text ?? s.text }))
    return neu.length ? { stellen: neu, fest: 0 } : null
  }
  const stellen = textStellen(feld, jetzt).map((s) => ({ teile: s.teile, wert: s.text, original: textAn(original, s.teile) ?? s.text }))
  if (!stellen.length) return null
  return {
    stellen,
    fest: summe(jetzt) - summe(stellen.map((s) => s.wert)),
    ...(feld.form.budget === 'objekt' ? { max: textMax(summe(original)) } : {}),
    ...(feld.form.budget === 'liste' ? { maxJe: textMax(Math.max(0, ...(original as unknown[]).map(summe))) } : {}),
  }
}

export type ManuellErgebnis =
  | { ok: true; ersetzungen: Ersetzung[]; geaendert: boolean }
  | { ok: false; fehler: string }

const fehler = (text: string): ManuellErgebnis => ({ ok: false, fehler: text })

/**
 * Prüft eine Handänderung und gibt die neue Liste der Ersetzungen zurück.
 * `wert`: bei Textfeldern der Text, bei Blöcken die Liste aller Texte in der Reihenfolge von `jetzigerWert`.
 * Stand gleich dem Original → die eigene Ersetzung fällt weg («zurück zum Original»).
 */
export function wendeManuellAn(a: {
  roh: FassungsDateien
  ersetzungen: Ersetzung[]
  datei: string
  pfad: string
  wert: unknown
  buendelId: string
  /** Begriffe aus `set.glossar` für dieses Heft (nur Begriffsnetz). */
  glossarBegriffe?: string[]
  /** Nur Methodenkarten: gedruckte Ansicht, wählbare Karten und die neu gewählte Karte. */
  ansicht?: Ansicht
  kartenRefs?: Set<string>
  karte?: string
}): ManuellErgebnis {
  const { roh, datei, pfad, wert } = a
  if (!manuellBearbeitbar(datei, pfad)) return fehler('Dieses Feld lässt sich nicht selbst bearbeiten.')
  const d = datei as FassungsDatei
  const feld: Feld = feldFuer(d, pfad)!
  const original = lesePfad(roh[d], pfad)
  const istText = feld.form.schema === 'T'
  if (original === undefined || original === null || (istText && typeof original !== 'string')) return fehler('Dieses Feld gibt es in der Einheit nicht.')
  const bisher = a.ersetzungen ?? []
  const jetzt = wieOriginal(lesePfad(wendeAn(roh, bisher).dateien[d], pfad) ?? original, original)

  const istKarte = feld.nr === 'H47'
  // Andere Karte: eigene Texte der bisherigen Karte fallen weg, `fuer` bleibt.
  if (istKarte && a.karte) {
    const fuer = (jetzt as { fuer?: string }).fuer
    return speichere({ ref: a.karte, ...(fuer ? { fuer } : {}) })
  }
  if (istKarte && !a.ansicht) return fehler('Dieses Feld lässt sich nicht selbst bearbeiten.')
  const stellen: Textstelle[] = istText ? [{ teile: [], text: jetzt as string }] : istKarte ? kartenStellen(a.ansicht!, jetzt, pfad) : textStellen(feld, jetzt)
  const roheTexte = istText ? [wert] : wert
  if (!Array.isArray(roheTexte) || roheTexte.length !== stellen.length || roheTexte.some((t) => typeof t !== 'string')) return fehler('Ungültiger Text.')
  const texte = (roheTexte as string[]).map((t) => t.trim())
  if (texte.some((t) => !t)) return fehler('Der Text darf nicht leer sein.')
  if (texte.reduce((n, t) => n + [...t].length, 0) > MANUELL_MAX_ZEICHEN) return fehler(`Der Text ist länger als ${MANUELL_MAX_ZEICHEN} Zeichen.`)
  if (!istKarte) return speichere(mitTexten(jetzt, stellen, texte))
  // Karte: nur was vom Gedruckten abweicht, wird in der Fassung festgehalten.
  const karte: any = structuredClone(jetzt)
  stellen.forEach((s, i) => {
    if (texte[i] === s.text) return
    if (s.teile[0] === 'schritte') karte.schritte = stellen.flatMap((x, j) => (x.teile[0] === 'schritte' ? [texte[j]] : []))
    else karte[s.teile[0]] = texte[i]
  })
  // Zurück zum gedruckten Original: den eigenen Eintrag wieder entfernen.
  const alt = kartenStellen(a.ansicht!, original, pfad)
  const o = original as Record<string, unknown>
  for (const k of KARTEN_TEILE) {
    if (karte[k] === undefined || o[k] !== undefined) continue
    const gedruckt = k === 'schritte' ? alt.filter((s) => s.teile[0] === k).map((s) => s.text) : alt.find((s) => s.teile[0] === k)?.text
    if (kanonisch(karte[k]) === kanonisch(gedruckt)) delete karte[k]
  }
  return speichere(karte)

  function speichere(neuerWert: unknown): ManuellErgebnis {
  const rest = bisher.filter((e) => !verdraengt(e, d, pfad))
  // Wert an dieser Stelle, nachdem alle übrigen Ersetzungen angewendet sind — daran misst `wendeAn` den Hash.
  const vorher = lesePfad(wendeAn(roh, rest).dateien[d], pfad)
  if (kanonisch(neuerWert) === kanonisch(jetzt)) return { ok: true, ersetzungen: bisher, geaendert: false }
  if (kanonisch(neuerWert) === kanonisch(vorher)) return { ok: true, ersetzungen: rest, geaendert: true }

  const ref = (neuerWert as { ref?: unknown }).ref
  const grund = pruefeWert(d, pfad, original, neuerWert, {
    methodenRefs: new Set(typeof ref === 'string' ? [ref] : []),
    glossarBegriffe: a.glossarBegriffe,
    kartenRefs: a.kartenRefs,
  })
  if (grund) {
    const lang = /zu lang: (\d+) Zeichen, erlaubt (\d+)/.exec(grund)
    if (lang) return fehler(`Der Text ist zu lang für den Platz im Heft: ${lang[1]} Zeichen, höchstens ${lang[2]}.`)
    if (/Lösung/.test(grund)) return fehler('Der Text übernimmt einen Teil der Lösung — das gehört nicht in ein Feld für Lernende.')
    if (/^Nicht im Glossar|Label muss/.test(grund)) return fehler(grund)
    return fehler('Dieser Text passt nicht in das Feld.')
  }
  // Nur neue Texte prüfen: Wer «du» neu einführt, wird gestoppt.
  const alle = (v: unknown): string[] => (typeof v === 'string' ? [v] : v && typeof v === 'object' ? Object.entries(v).filter(([k]) => !feld.lpTeile?.includes(k)).flatMap(([, x]) => alle(x)) : [])
  const schon = new Set(alle(jetzt))
  const duzt = !feld.lp && alle(neuerWert).some((t) => !schon.has(t) && pruefeAnrede(t, alle(original).join(' ')))
  if (duzt) return fehler('Die Einheit spricht die Lernenden mit «Sie» an. Bitte ohne «du», «dein», «dich».')
  const neu: Ersetzung = { datei: d, pfad, wert: neuerWert, original_hash: wertHash(vorher), auftrag: 'manuell', buendel_id: a.buendelId }
  return { ok: true, ersetzungen: [...rest, neu], geaendert: true }
  }
}
