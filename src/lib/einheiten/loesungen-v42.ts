// loesungen-v42.ts — Dokument «Lösungen» je Heft und Spur (v4.2, E19, nur Lehrperson).
//
// Hier steht nur, WAS das Dokument zeigt: ein Modell aus dem aufgelösten Heft, Abschnitt für
// Abschnitt in der Folge der Heftseiten (S. 2 · S. 3 · S. 4 · Produkt S. 7 · Abschluss S. 8).
// Wie es aussieht, entscheiden die zwei Renderer, die beide nur dieses Modell lesen:
//   HTML  src/components/einheiten/docs/DocLoesungenV42.tsx  (Stil src/styles/v42/loesungen.css)
//   Word  src/lib/einheiten/docx-loesungen-v42.ts
// So können HTML und Word nicht auseinanderlaufen. Kein React, kein docx hier.
//
// Fehlt ein Lösungsfeld in den Daten, fehlt der Teil im Modell — kein Platzhalter.
// Die Lösungsfelder selbst (raster_zeilen, befund, loesung_zeilen, erwartung,
// abschluss.loesung, loesungsbild) liest sonst kein Dokument der Lernenden.

import type { Erwartungshorizont, Leitfrage, ProduktBild, SituationJson, SpurKey, Stimmen } from './types'
import { STIMMEN_TITEL, ankerZu, beurteilenLeitfrage, istEba, istHeft12, kernLeitfragen, kernTitel, rasterLeitfrage, stimmenRoh, worte } from './v42-profil'

export const SPUR_NAME_LS: Record<SpurKey, string> = { ohne_medien: 'ohne Medien', mit_medien: 'mit Medien' }

/** Erklärzeile im Kopf der ersten Seite. */
export const LOESUNG_ERKLAERUNG = 'Grün = mögliche Lösung. Wo Lernende mit eigenen Beispielen arbeiten, ist sie eine von vielen.'

export type LsZeile = { label?: string; text: string; quelle?: string }

/** Heft 12, «Stimmen aus der Klasse»: je Aussage, ob sie stimmt, und warum (nur Aussagen mit Lösung). */
export interface LsStimmen {
  titel: string
  aussagen: { wer: string; text: string; stimmt: boolean; warum: string }[]
}

export interface LsLeitfrage {
  nr: number
  text: string
  zeilen: LsZeile[]
}

/** Heft 12: ein Kasten «Stimmen aus der Klasse» mit seiner Stelle im Heft («Leitfrage 3 · Frage a)»). Alle stehen auf einer eigenen Seite, damit die Seiten der Leitfragen nicht überlaufen. */
export interface LsStimmenGruppe {
  titel: string
  s: LsStimmen
}

export interface LsRaster {
  nr: number
  text: string
  /** «Lehrmittel-Abschnitt: …» bzw. «Quelle: …» — eine Zeile. */
  quelle?: string
  /** Prüfdatum der Lösung gegen die Quelle (TT.MM.JJJJ). */
  stand?: string
  spalten: string[]
  /** Spaltenbreiten in %, parallel zu `spalten` (oder undefined = gleich breit). */
  breiten?: number[]
  /** Nur Spur ohne Medien: die im Heft vorgedruckte Zeile. */
  beispiel?: string[]
  /** Die mögliche Lösung, ohne die Beispielzeile. */
  zeilen: string[][]
  befund?: string
  /** Hinweise für die Lehrperson (`loesung.zeilen`): normale Farbe, kleiner. */
  hinweise: LsZeile[]
}

export interface LsVertiefung {
  titel: string
  herkunft?: string
  frage?: string
  erwartung: string
}

export interface LsBeurteilen {
  nr: number
  text: string
  gutWenn: string[]
  tragfaehig?: string
  antworten: string[]
  nichtTragfaehig?: string
  denkhilfe?: { titel: string; spalten: string[]; zeilen: string[][] }
  vertiefungTitel?: string
  vertiefungen: LsVertiefung[]
}

export interface LsProdukt {
  titel?: string
  hinweis?: string
  bild: ProduktBild
}

export interface LsAbschluss {
  verbindungen: { von: string; nach: string; text: string }[]
  eigeneKnoten: string[]
  transferTitel: string
  transfer?: string
  quercheck: { frage: string; antwort: string }[]
  mitnahme: { label: string; eintrag: string }[]
}

export interface LoesungenModell {
  buchstabe: string
  spur: SpurKey
  /** `Lösungen · Heft A · ohne Medien` — Kopf, Fusszeile, Dokumenttitel. */
  titel: string
  /** Kopfzeile oben rechts, wie `HEFT A · OHNE MEDIEN` bei den Heften. */
  docCode: string
  heftTitel?: string
  /** «Leitfragen 1 und 2» (EFZ) bzw. «Leitfrage 1» (EBA) — aus den Nummern der Kern-Leitfragen. */
  s2Titel: string
  s2: LsLeitfrage[]
  s3: LsRaster | null
  s4: LsBeurteilen | null
  /** Heft 12: alle Kästen «Stimmen aus der Klasse» mit Lösung, in der Folge der Leitfragen (leer ohne Heft 12). */
  stimmen: LsStimmenGruppe[]
  produkt: LsProdukt | null
  abschluss: LsAbschluss | null
}

const voll = (s?: string | null): s is string => !!s && !!s.trim()

function datumCh(d?: string): string | undefined {
  const m = d?.match(/^(\d{4})-(\d{2})-(\d{2})$/)
  return m ? `${m[3]}.${m[2]}.${m[1]}` : d || undefined
}

function zeilenVon(lf?: Leitfrage): LsZeile[] {
  return (lf?.loesung?.zeilen ?? []).filter((z) => z && voll(z.text))
}

/** Die Lösung zum Kasten «Stimmen aus der Klasse» — nur, wenn der Kasten im Heft steht (`stimmenVon`). */
function stimmenModell(sit: SituationJson, lf?: Leitfrage): LsStimmen | undefined {
  return stimmenModellVon(sit, lf?.stimmen)
}

function stimmenModellVon(sit: SituationJson, st?: Stimmen | null): LsStimmen | undefined {
  if (!istHeft12(sit) || !stimmenRoh(st)) return undefined
  const aussagen = (st!.aussagen ?? [])
    .filter((a) => a && voll(a.wer) && voll(a.text) && typeof a.loesung?.stimmt === 'boolean' && voll(a.loesung.warum))
    .map((a) => ({ wer: a.wer.trim(), text: a.text.trim(), stimmt: a.loesung!.stimmt, warum: a.loesung!.warum.trim() }))
  return aussagen.length ? { titel: STIMMEN_TITEL, aussagen } : undefined
}

/** Stimmen zu Frage a), b) und c) der Fragenform (Heft 12): `fragen_stimmen[i]`, c) = `stimmen` der Leitfrage. */
function stimmenFragen(sit: SituationJson, lf: Leitfrage): { frage: string; s: LsStimmen }[] {
  const n = lf.fragen?.length ?? 0
  const alle = [...(lf.fragen_stimmen ?? []).slice(0, n).map((st, i) => ({ frage: `${'abcdef'[i]})`, s: stimmenModellVon(sit, st) })), { frage: `${'abcdef'[n]})`, s: stimmenModell(sit, lf) }]
  return alle.filter((x): x is { frage: string; s: LsStimmen } => !!x.s)
}

/** Alle Kästen «Stimmen aus der Klasse» des Hefts 12 mit Lösung: LF1, LF2, LF3 (Fragen a), b), c)), LF4. */
function stimmenGruppen(sit: SituationJson): LsStimmenGruppe[] {
  if (!istHeft12(sit)) return []
  const out: LsStimmenGruppe[] = []
  for (const lf of kernLeitfragen(sit)) {
    const s = stimmenModell(sit, lf)
    if (s) out.push({ titel: `Leitfrage ${lf.nr}`, s })
  }
  const l3 = rasterLeitfrage(sit)
  if (l3) for (const x of stimmenFragen(sit, l3)) out.push({ titel: `Leitfrage ${l3.nr} · Frage ${x.frage}`, s: x.s })
  const l4 = beurteilenLeitfrage(sit)
  const s4 = l4 ? stimmenModell(sit, l4) : undefined
  if (l4 && s4) out.push({ titel: `Leitfrage ${l4.nr}`, s: s4 })
  return out
}

/** Wie rasterBreiten() in heft-v42/seiten-1-4.tsx: «Aussage» breit, «→ Begriff» 22 %. */
export function rasterBreitenLs(spalten: string[]): number[] | undefined {
  const a = spalten.findIndex((s) => /aussage/i.test(s))
  if (spalten.length !== 4 || a < 0 || a === 3) return undefined
  const rest = [18, 22]
  return spalten.map((_, i) => (i === a ? 38 : i === 3 ? 22 : rest.shift()!))
}

const gleich = (a: string[], b: string[]) => a.length === b.length && a.every((x, i) => (x ?? '').trim() === (b[i] ?? '').trim())

function s3Modell(sit: SituationJson): LsRaster | null {
  const lf = rasterLeitfrage(sit)
  if (!lf) return null
  const loesung = lf.loesung
  const raster = lf.raster
  const spalten = raster?.spalten ?? []
  const pflicht = sit.spur === 'mit_medien' ? sit.quellen?.find((q) => q.rolle === 'pflicht') : undefined
  // Wie im Heft (Seite3): Beispielzeile nur in der Spur ohne Medien.
  const beispiel = !pflicht && raster?.beispielzeile?.length ? raster.beispielzeile : undefined
  const alle = (loesung?.raster_zeilen ?? []).filter((z) => Array.isArray(z) && z.some(voll))
  const zeilen = beispiel ? alle.filter((z) => !gleich(z, beispiel)) : alle
  const hinweise = zeilenVon(lf)
  const befund = voll(loesung?.befund) ? loesung!.befund : undefined
  if (!zeilen.length && !befund && !hinweise.length) return null

  let quelle: string | undefined
  if (pflicht) {
    const herkunft = [pflicht.herausgeber, datumCh(pflicht.datum)].filter(Boolean).join(', ')
    quelle = `Quelle: ${pflicht.titel}${herkunft ? ` (${herkunft})` : ''}`
    if (pflicht.ersatz?.titel) quelle += ` · Ersatzquelle: ${pflicht.ersatz.titel}`
  } else if (raster?.knoten_ref) {
    const anker = ankerZu(sit, raster.knoten_ref)
    quelle = [
      `${worte(sit).abschnitt}: ${raster.knoten_ref.replace(/\s*\|\s*/g, ' · ')}`,
      anker && [anker.titel, anker.unterueberschrift].filter(Boolean).join(' · '),
    ].filter(Boolean).join(' · ')
  }
  return {
    nr: lf.nr,
    text: lf.text,
    quelle,
    stand: datumCh(loesung?.quelle_stand),
    spalten,
    breiten: rasterBreitenLs(spalten),
    beispiel,
    zeilen,
    befund,
    hinweise,
  }
}

function s4Modell(sit: SituationJson): LsBeurteilen | null {
  const lf = beurteilenLeitfrage(sit)
  const eh: Erwartungshorizont = lf?.loesung?.erwartungshorizont ?? {}
  const k = sit.kasten_s4
  const denkSpalten = k?.typ === 'denkhilfe' ? (k.spalten ?? []).filter(Boolean) : []
  const denkZeilen = k?.typ === 'denkhilfe' ? (k.loesung_zeilen ?? []).filter((z) => Array.isArray(z) && z.some(voll)) : []
  const vertiefungen: LsVertiefung[] = k?.typ === 'vertiefung'
    ? (sit.quellen ?? [])
        .filter((q) => q.rolle === 'vertiefung' && voll(q.erwartung))
        .slice(0, 2)
        .map((q) => ({
          titel: q.titel,
          herkunft: [q.herausgeber, datumCh(q.datum)].filter(Boolean).join(', ') || undefined,
          frage: q.leitfrage_vertiefung,
          erwartung: q.erwartung!,
        }))
    : []
  const gutWenn = (eh.gut_wenn ?? []).filter(voll)
  const antworten = [eh.beispiel_pol_1, eh.beispiel_pol_2].filter(voll)
  const denkhilfe = denkZeilen.length ? { titel: k?.titel || 'Denkhilfe', spalten: denkSpalten, zeilen: denkZeilen } : undefined
  if (!lf || (!gutWenn.length && !antworten.length && !voll(eh.nicht_tragfaehig) && !voll(eh.tragfaehig) && !denkhilfe && !vertiefungen.length)) return null
  return {
    nr: lf.nr,
    text: lf.text,
    gutWenn,
    tragfaehig: voll(eh.tragfaehig) ? eh.tragfaehig : undefined,
    antworten,
    nichtTragfaehig: voll(eh.nicht_tragfaehig) ? eh.nicht_tragfaehig : undefined,
    denkhilfe,
    vertiefungTitel: vertiefungen.length ? k?.titel || 'Vertiefung' : undefined,
    vertiefungen,
  }
}

function abschlussModell(sit: SituationJson, spur: SpurKey): LsAbschluss | null {
  const l = sit.abschluss?.loesung
  if (!l) return null
  const fragen = sit.abschluss?.quercheck ?? []
  const labels = sit.abschluss?.mitnahme ?? []
  // EBA: kein Begriffsnetz im Heft (Entscheid Pietro 02.11.2026) → auch keine Lösung dazu.
  const netz = worte(sit).begriffsnetz
  const m: LsAbschluss = {
    verbindungen: netz ? (l.verbindungen ?? []).filter((v) => v && voll(v.von) && voll(v.nach) && voll(v.text)) : [],
    eigeneKnoten: netz ? (l.eigene_knoten?.[spur] ?? []).filter(voll) : [],
    transferTitel: sit.mindmap_aeste?.find((a) => a.transfer)?.titel || 'gilt auch bei …',
    transfer: netz && voll(l.transfer) ? l.transfer : undefined,
    quercheck: fragen.map((frage, i) => ({ frage, antwort: l.quercheck?.[i] ?? '' })).filter((x) => voll(x.frage) && voll(x.antwort)),
    mitnahme: labels.map((label, i) => ({ label, eintrag: l.mitnahme?.[i] ?? '' })).filter((x) => voll(x.label) && voll(x.eintrag)),
  }
  const leer = !m.verbindungen.length && !m.eigeneKnoten.length && !m.transfer && !m.quercheck.length && !m.mitnahme.length
  return leer ? null : m
}

/** `Lösungen · Heft A · ohne Medien`. */
export function loesungenTitel(buchstabe: string, spur: SpurKey, sit?: { lehrgang?: string | null } | null): string {
  // EBA kennt nur eine Spur — der Zusatz entfällt wie im Kopf des Hefts.
  if (istEba(sit)) return `Lösungen · Heft ${buchstabe}`
  return `Lösungen · Heft ${buchstabe} · ${SPUR_NAME_LS[spur]}`
}

/**
 * Das Modell eines Hefts in genau einer Spur (`sit` ist bereits aufgelöst, `sit.spur` gesetzt).
 * `null`, wenn das Heft keine einzige Lösung trägt — dann gibt es kein Dokument.
 */
export function loesungenModell(sit: SituationJson): LoesungenModell | null {
  const spur: SpurKey = sit.spur ?? 'ohne_medien'
  const L = sit.buchstabe || '?'
  const s2: LsLeitfrage[] = kernLeitfragen(sit)
    .map((lf) => {
      return { nr: lf.nr, text: lf.text, zeilen: zeilenVon(lf) }
    })
    .filter((x) => x.zeilen.length > 0)
  const bild = sit.handlungsprodukt?.loesungsbild
  const produkt: LsProdukt | null = bild
    ? { titel: sit.handlungsprodukt?.titel, hinweis: voll(bild.hinweis) ? bild.hinweis : undefined, bild }
    : null
  const m: LoesungenModell = {
    buchstabe: L,
    spur,
    titel: loesungenTitel(L, spur, sit),
    docCode: istEba(sit) ? `LÖSUNGEN ${L}` : `LÖSUNGEN ${L} · ${SPUR_NAME_LS[spur].toUpperCase()}`,
    heftTitel: sit.titel,
    s2Titel: kernTitel(sit),
    s2,
    s3: s3Modell(sit),
    s4: s4Modell(sit),
    stimmen: stimmenGruppen(sit),
    produkt,
    abschluss: abschlussModell(sit, spur),
  }
  return m.s2.length || m.s3 || m.s4 || m.stimmen.length || m.produkt || m.abschluss ? m : null
}
