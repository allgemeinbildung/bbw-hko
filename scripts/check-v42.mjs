#!/usr/bin/env node
/**
 * check-v42.mjs — prueft eine Einheit im Heft-Format v4.2 auf den ROHDATEIEN
 * (Kern + beide Spuren, set.json, prinzip.json, kn.json, Quellen- und
 * Methodenkartei). Nur lesend, reines Node, keine Abhaengigkeiten.
 *
 *   node scripts/check-v42.mjs 1.3.1_konsum_verantworten_v42
 *
 * Deckt ab (docs/upgrade-v4.2/01_Leitfaden_v4.2.md):
 *   §3.1   Zeichenbudgets, jede Zeile der Tabelle, Kern und beide Spuren (hart)
 *   §5     Hoechstlaenge der Pflichtquelle, gelesen aus der Karte
 *   §11.4  Pflichtfelder der Quellenkarte
 *   §11.5  Pruefregeln Nr. 1–10
 *   dazu   Methoden-Anker (4 Eintraege, genau ein «__spur__»), alle Karten-Refs,
 *          set.status = "entwurf", template = "heft_8page_v42", Platzhalter
 *
 * Jede Meldung: CODE  datei › feldpfad  [Regel]  Ist … | Soll …
 * Gruppiert nach (a) Budget, (b) Regel, (c) Platzhalter und fehlende Karten.
 * Pfade: Einheitsdateien relativ zu src/data/einheiten/<slug>/,
 *        `quellen/<id>.json` = src/data/quellen/, `methoden/<id>.json` = src/data/methoden/.
 *
 *   dazu   nachgetragene Budgets (E38, an den 16 Einheiten gemessen: NACHGETRAGEN unten) — Erwartung der
 *          Vertiefung, Loesungen S. 3/S. 4, Kartentexte fuer/tun/beispiel, Stufentexte in KN und Auftrag,
 *          Zahlentabelle des Auftrags. An gebundenen Einheiten WARN_V42_BUDGET (kein Befund).
 *
 * Exit 0 nur ohne Befund. HINWEIS- und WARN-Zeilen zaehlen nicht.
 */
import { readFileSync, existsSync } from 'node:fs'
import { join, dirname } from 'node:path'
import { fileURLToPath } from 'node:url'
import { ROLLEN_MAX, ROLLEN_TEXTFELDER, interaktivTreffer, rollenFormfehler } from './lib/rollen.mjs'
import { fallbezugWarnungen } from './lib/fallbezug.mjs'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')
const EINHEITEN = join(ROOT, 'src/data/einheiten')
const QUELLEN = join(ROOT, 'src/data/quellen')
const METHODEN = join(ROOT, 'src/data/methoden')
const TEMPLATE_V42 = 'heft_8page_v42'

const slug = process.argv.slice(2).find((a) => !a.startsWith('--'))
if (!slug) {
  console.error('usage: node scripts/check-v42.mjs <ordnername>')
  process.exit(1)
}
const DIR = join(EINHEITEN, slug)
if (!existsSync(DIR)) {
  console.error(`Einheit nicht gefunden: src/data/einheiten/${slug}`)
  process.exit(1)
}

// ------------------------------------------------------------------ Geruest

/** kat: 'budget' (a) · 'regel' (b) · 'platzhalter' (c, inkl. fehlende Karten/Dateien) */
const befunde = []
const hinweise = []
const add = (kat, code, datei, pfad, regel, ist, soll) => befunde.push({ kat, code, datei, pfad, regel, ist, soll })
const hinweis = (datei, pfad, text) => hinweise.push({ datei, pfad, text })

/** Zeichen = Laenge des Strings inkl. Leerzeichen (Codepoints). */
const len = (s) => [...String(s ?? '')].length
const kurz = (s, n = 60) => {
  const t = String(s ?? '')
  return len(t) > n ? `${[...t].slice(0, n).join('')}…` : t
}
const istText = (s) => typeof s === 'string' && s.trim() !== ''
const zeige = (v) => (v === undefined ? 'nicht gesetzt' : JSON.stringify(v))

function lade(datei) {
  const pfad = join(DIR, datei)
  if (!existsSync(pfad)) {
    add('platzhalter', 'ERR_V42_DATEI', datei, '', 'Einheit', 'Datei fehlt', 'vorhanden')
    return null
  }
  try {
    return JSON.parse(readFileSync(pfad, 'utf8'))
  } catch (e) {
    add('platzhalter', 'ERR_V42_DATEI', datei, '', 'Einheit', `kein gueltiges JSON (${e.message})`, 'gueltiges JSON')
    return null
  }
}

/** Alle String-Felder mit Pfad. */
function* strings(o, p = '') {
  if (typeof o === 'string') yield [p, o]
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* strings(o[i], `${p}[${i}]`)
  else if (o && typeof o === 'object') {
    for (const [k, v] of Object.entries(o)) yield* strings(v, p ? `${p}.${k}` : k)
  }
}

// ---------------------------------------------------------------- Karteien

const karteiCache = new Map()
/** Liest eine Karte ohne Befund. `null` = gibt es nicht, `undefined` = kaputt. */
function karte(ordner, id) {
  const key = `${ordner}|${id}`
  if (karteiCache.has(key)) return karteiCache.get(key)
  let wert = null
  const p = join(ordner, `${id}.json`)
  if (typeof id === 'string' && /^[\w.-]+$/.test(id) && existsSync(p)) {
    try {
      wert = JSON.parse(readFileSync(p, 'utf8'))
    } catch {
      wert = undefined
    }
  }
  karteiCache.set(key, wert)
  return wert
}

/** Karten dieser Einheit — fuer Budget, Platzhalter, Eszett, Fall-Ausschluss. */
const quellenDerEinheit = new Map() // id -> Karte
const methodenDerEinheit = new Map()

/** Prueft, dass eine Referenz als Karte existiert. Liefert die Karte oder null. */
function pruefeRef(art, id, datei, pfad) {
  const quelle = art === 'quelle'
  const ordner = quelle ? QUELLEN : METHODEN
  const wo = quelle ? 'src/data/quellen' : 'src/data/methoden'
  const code = quelle ? 'ERR_V42_KARTE_FEHLT_QUELLE' : 'ERR_V42_KARTE_FEHLT_METHODE'
  const regel = quelle ? '§11.5 Nr. 2 / §11.4' : 'Methoden-Anker'
  if (!istText(id)) {
    add('platzhalter', code, datei, pfad, regel, 'ref fehlt oder ist leer', `ID einer Karte in ${wo}/`)
    return null
  }
  const k = karte(ordner, id)
  if (k === null) {
    add('platzhalter', code, datei, pfad, regel, `«${id}»: ${wo}/${id}.json existiert nicht`, 'Karte vorhanden')
    return null
  }
  if (k === undefined) {
    add('platzhalter', code, datei, pfad, regel, `${wo}/${id}.json ist kein gueltiges JSON`, 'gueltiges JSON')
    return null
  }
  ;(quelle ? quellenDerEinheit : methodenDerEinheit).set(id, k)
  return k
}

const istQuellenId = (s) => typeof s === 'string' && /^q-[\w.-]+$/.test(s)

// ------------------------------------------------------------------ Budgets §3.1

const B = '§3.1'

/** Zeichenbudget, Obergrenze. */
function max(datei, pfad, wert, soll) {
  if (typeof wert !== 'string') return
  const ist = len(wert)
  if (ist > soll) add('budget', 'ERR_V42_BUDGET', datei, pfad, B, `${ist} Zeichen «${kurz(wert)}»`, `≤ ${soll} Zeichen`)
}

/** Anzahl (Zeilen, Eintraege), beide Grenzen inklusive. Fehlt die Liste, zaehlt sie 0. */
function anzahl(datei, pfad, liste, min, maxN, was = 'Eintraege') {
  const ist = Array.isArray(liste) ? liste.length : 0
  if (ist >= min && ist <= maxN) return
  const soll = min === maxN ? `genau ${min}` : min === 0 ? `≤ ${maxN}` : `${min}–${maxN}`
  add('budget', 'ERR_V42_BUDGET', datei, pfad, B, `${Array.isArray(liste) ? ist : 'fehlt (0)'} ${was}`, `${soll} ${was}`)
}

// ------------------------------------------- Nachgetragene Budgets (ENTSCHEIDE E38, Stufe B)
//
// Fuenf Budgets, die die Laufberichte als fehlend meldeten (Rueckblick 2026-10-06 §4, Zeile 1: Seitenueberlauf
// bei gruenem check-all). Die Werte sind GEMESSEN, nicht geschaetzt: Am 07.10.2026 wurden alle 16 Einheiten im
// Format v4.2 exportiert (export-v42) und in Chrome gemessen (messen-v42: jede Seite ohne Ueberlauf). Ein Budget
// ist der HOECHSTWERT, der in diesen 16 Einheiten vorkommt — also der groesste Wert, von dem gemessen ist, dass
// er passt. Bei jedem Budget steht, in welcher Einheit er steht und wie viel Reserve die Seite dort hatte.
//
// Folge: Keine der 16 Einheiten ueberschreitet ein nachgetragenes Budget. Wer darueber liegt, liegt ueber allem,
// was je gemessen gepasst hat — das heisst nicht, dass es nicht passt (eine kurze Nachbarzelle gibt Platz frei),
// aber die Messung muss es zeigen. Darum:
//   gebundene Einheit (publiziert, archiviert, kein Feld)  → WARNUNG, der Exit bleibt 0 (Bestand bleibt gruen)
//   Entwurf, Budget «hart» (Seite beim Hoechstwert voll)    → Befund ERR_V42_BUDGET
//   Entwurf, Budget nicht hart (Seite hatte Reserve, oder
//   die Seite ist nicht messbar: S. 6 misst immer 0 px)     → WARNUNG; messen-v42 entscheidet
//
// «Voll» heisst: 8.7 px Reserve — weniger als eine Zeile (die Reserven der Loesungsseiten liegen in Schritten von
// rund 18.7 px: 8.7 · 27.4 · 46 · 64.7 …). Die Zeichensumme sagt eine Seite nur grob voraus: Loesungen S. 4 hatte
// keine freie Zeile mehr bei 3026 Zeichen (5.2.1 A), aber auch bei 2157 (2.2.1 B) und 2546 (2.5.1 A). Das Budget
// ist also eine notwendige Grenze, keine hinreichende — messen-v42 bleibt das Mass.
const NACHGETRAGEN = {
  // Loesungen S. 4, Spur mit Medien: Erwartung zu einer Vertiefung (`spuren.mit_medien.quellen[i].erwartung`).
  erwartung: { soll: 730, hart: true, gemessen: '2.2.1_meinungsfreiheit_reflektieren, Heft B: 730 Zeichen, Loesungen S. 4 mit 8.7 px Reserve' },
  // Loesungen S. 4, je Spur: Erwartungshorizont LF4 + Erwartungen der Vertiefungen + ausgefuellte Denkhilfe.
  loesungS4: { soll: 3026, hart: true, gemessen: '5.2.1_gesetze_veraendern, Heft A mit Medien: 3026 Zeichen, Loesungen S. 4 mit 8.7 px Reserve' },
  // Loesungen S. 3, Spur mit Medien: kern + Zeilen (label, text, quelle) + Rasterzeilen + Befund von LF3.
  // Nicht hart: Beim Hoechstwert blieben 87 px. Dieselbe Einheit zeigt aber, wie nah die Grenze ist — Heft B hatte
  // bei 2138 Zeichen nur 14.9 px Reserve (keine freie Zeile).
  loesungS3: { soll: 2151, hart: false, gemessen: '3.2.1_konsumfolgen_beurteilen, Heft A mit Medien: 2151 Zeichen, Loesungen S. 3 mit 87.1 px Reserve (Heft B: 2138 Zeichen, 14.9 px)' },
  // Heft S. 6, Kartentexte, die das Heft selbst schreibt (Uebertragung auf die Abgabe). S. 6 misst immer
  // «Reserve 0 px» (die Karten fuellen die Seite), darum nie hart: Der Hoechstwert sagt nur «so viel hat gepasst».
  karteFuer: { soll: 106, hart: false, gemessen: '4.1.1_wohlbefinden_staerken, Heft B: 106 Zeichen' },
  karteTun: { soll: 267, hart: false, gemessen: '4.3.1_vielfalt_untersuchen, Heft A: 267 Zeichen' },
  karteBeispielZeilen: { soll: 5, hart: false, gemessen: '3.1.1_konsum_verantworten_3j, Heft A: 5 Zeilen' },
  karteBeispielZeile: { soll: 116, hart: false, gemessen: '3.3.1_kaufvertrag_beurteilen, Heft A: 116 Zeichen' },
  rezeptionFuer: { soll: 80, hart: false, gemessen: '4.2.1_risiken_absichern, Heft A mit Medien: 80 Zeichen' },
  rezeptionBeispiel: { soll: 178, hart: false, gemessen: '2.1.1_informationen_hinterfragen, Heft B mit Medien: 178 Zeichen' },
  // Stufentexte im KN und im Auftragsbogen (A4). Das Heft darf sie nicht kuerzen (Regel 6: Wortlaut des KN) —
  // ueber 120 Zeichen im KN bricht darum das Budget des Hefts. Laengster Stufentext der 16 Einheiten: 112.
  stufe: { soll: 120, hart: true, gemessen: 'Budget des Hefts (120); laengster Stufentext: 3.3.1_kaufvertrag_beurteilen, 112 Zeichen' },
  // Zahlentabelle des Auftrags (Bogen A1). Das Heft fuehrt 45/15; der Bogen ist breiter.
  auftragLabel: { soll: 45, hart: false, gemessen: 'Budget des Hefts (45); laengstes Label: 2.1.1_informationen_hinterfragen, 44 Zeichen, Bogen A1 mit 15.8 px Reserve' },
  auftragWert: { soll: 30, hart: false, gemessen: '4.2.1_risiken_absichern: 30 Zeichen, Bogen A1 mit 4 px Reserve' },
}
const warnungen = []
/** R-FALL / R-INVENTAR (scripts/lib/fallbezug.mjs) */
const fallWarnungen = []
/** Nachgetragenes Budget pruefen — siehe Kommentar oben. `ist` ist eine Zahl. */
function nachgetragen(key, datei, pfad, ist, was = 'Zeichen') {
  const b = NACHGETRAGEN[key]
  if (!(ist > b.soll)) return
  const gebunden = set?.status !== 'entwurf'
  if (b.hart && !gebunden) add('budget', 'ERR_V42_BUDGET', datei, pfad, `${B} nachgetragen (E38)`, `${ist} ${was}`, `≤ ${b.soll} ${was} — gemessen: ${b.gemessen}`)
  else warnungen.push({ datei, pfad, ist: `${ist} ${was}`, soll: `≤ ${b.soll} ${was}`, gemessen: b.gemessen, grund: gebunden ? 'gebundene Einheit' : 'Seite beim Hoechstwert nicht voll bzw. nicht messbar — messen-v42 entscheidet' })
}

function feldHoehe(datei, pfad, ist, soll) {
  if (ist !== soll) add('budget', 'ERR_V42_BUDGET', datei, pfad, `${B} feld_hoehe_mm`, `${ist === undefined ? 'nicht gesetzt' : `${ist} mm`}`, `${soll} mm`)
}

/**
 * EBA-Profil (E46): drei Leitfragen statt vier — Kern LF1, Spur LF2 (Raster, 3 Zeilen) und LF3 (Pol-Typ) —,
 * das Dossier statt des Lehrmittels, mehr Geruest (3 Strategien, bis 4 Satzanfaenge), kuerzere Situation.
 * Die Leitfragen der Spur werden darum ueber ihre Rolle gefunden, nicht ueber die Nummer; bei EFZ ist das
 * dasselbe, weil Regel 1 dort nr 3 = Raster und nr 4 = Pol-Typ erzwingt.
 */
const istEba = (sit) => sit?.lehrgang === 'EBA_2J'
/** Heft 12 (`heft_form: "12"`, Datenvertrag §13): LF3 in Fragenform, kein Raster. EBA bleibt bei 8 Seiten. */
const istZwoelf = (sit) => sit?.heft_form === '12' && !istEba(sit)
const H12 = 'Heft 12 (Datenvertrag §13)'
const rasterLf = (lfs) => (lfs ?? []).find((l) => l?.antwortform === 'raster') ?? (lfs ?? []).find((l) => l?.nr === 3)
const polLf = (lfs) => (lfs ?? []).find((l) => istText(l?.pol_typ)) ?? (lfs ?? []).find((l) => l?.nr === 4)

function budgetLeitfrage(datei, pfad, lf, sollHoehe, eba = false) {
  max(datei, `${pfad}.text`, lf.text, 220)
  if (typeof lf.liefert === 'string') {
    max(datei, `${pfad}.liefert`, lf.liefert, 50)
    const w = lf.liefert.trim().split(/\s+/).filter(Boolean).length
    if (w < 3 || w > 7) add('budget', 'ERR_V42_BUDGET', datei, `${pfad}.liefert`, B, `${w} Woerter «${lf.liefert}»`, '3–7 Woerter')
  }
  const sc = lf.scaffolding ?? {}
  // Heft 12 (§13.2): sind Hilfen den Fragen a)/b) zugeordnet (`fragen_hilfen`), darf bei c) eine Strategie bzw. ein Satzanfang fehlen.
  const minSc = Array.isArray(lf.fragen_hilfen) && lf.fragen_hilfen.some(Boolean) ? 1 : 2
  anzahl(datei, `${pfad}.scaffolding.strategien`, sc.strategien, minSc, eba ? 3 : 2)
  ;(sc.strategien ?? []).forEach((s, i) => max(datei, `${pfad}.scaffolding.strategien[${i}]`, s, 90))
  anzahl(datei, `${pfad}.scaffolding.satzanfaenge`, sc.satzanfaenge, minSc, eba ? 4 : 3)
  ;(sc.satzanfaenge ?? []).forEach((s, i) => max(datei, `${pfad}.scaffolding.satzanfaenge[${i}]`, s, 60))
  max(datei, `${pfad}.scaffolding.produkt`, sc.produkt, 110)
  if (sollHoehe != null) feldHoehe(datei, `${pfad}.feld_hoehe_mm`, lf.feld_hoehe_mm, sollHoehe)
}

function budgetRaster(datei, pfad, r, eba = false) {
  if (!r || typeof r !== 'object') return
  max(datei, `${pfad}.auftrag`, r.auftrag, 220)
  if (r.spalten !== undefined) {
    anzahl(datei, `${pfad}.spalten`, r.spalten, 4, 4, 'Spalten')
    ;(Array.isArray(r.spalten) ? r.spalten : []).forEach((s, i) => max(datei, `${pfad}.spalten[${i}]`, s, 18))
  }
  const sollZeilen = eba ? 3 : 4
  if (r.zeilen !== undefined && r.zeilen !== sollZeilen) add('budget', 'ERR_V42_BUDGET', datei, `${pfad}.zeilen`, B, `${zeige(r.zeilen)} Zeilen`, `${sollZeilen} Zeilen`)
  if (r.beispielzeile !== undefined) {
    anzahl(datei, `${pfad}.beispielzeile`, r.beispielzeile, 4, 4, 'Zellen')
    ;(Array.isArray(r.beispielzeile) ? r.beispielzeile : []).forEach((s, i) => max(datei, `${pfad}.beispielzeile[${i}]`, s, 25))
  }
}

/** §3.1, Kern eines Hefts (in beiden Spuren gleich). */
function budgetKern(datei, sit) {
  max(datei, 'titel', sit.titel, 60)
  if (typeof sit.situation_text === 'string') {
    const n = len(sit.situation_text)
    const [von, bis] = istEba(sit) ? [350, 700] : [650, 900]
    if (n < von || n > bis) add('budget', 'ERR_V42_BUDGET', datei, 'situation_text', B, `${n} Zeichen`, `${von}–${bis} Zeichen`)
  }
  anzahl(datei, 'zahlen_tabelle', sit.zahlen_tabelle, 0, 4, 'Zeilen')
  ;(sit.zahlen_tabelle ?? []).forEach((z, i) => {
    max(datei, `zahlen_tabelle[${i}].label`, z?.label, 45)
    max(datei, `zahlen_tabelle[${i}].wert`, z?.wert, 15)
  })
  max(datei, 'leitfrage', sit.leitfrage, 140)
  max(datei, 'mehrdeutigkeit.trade_off', sit.mehrdeutigkeit?.trade_off, 70)
  max(datei, 'mehrdeutigkeit.hint', sit.mehrdeutigkeit?.hint, 160)

  // Gemessen wird die gedruckte Zeile wie in DocS.tsx (RessourcenList):
  // Titel · Unterueberschrift · Ref · Seiten.
  anzahl(datei, 'quellen_anker', sit.quellen_anker, 0, 3)
  ;(sit.quellen_anker ?? []).forEach((q, i) => {
    const zeile = typeof q === 'string' ? q : [q?.titel, q?.unterueberschrift, q?.ref, q?.seiten].filter(Boolean).join(' · ')
    max(datei, `quellen_anker[${i}] (gedruckte Zeile)`, zeile, 90)
  })

  anzahl(datei, 'wochen_plan', sit.wochen_plan, 3, 3)
  ;(sit.wochen_plan ?? []).forEach((w, i) => max(datei, `wochen_plan[${i}].text`, typeof w === 'string' ? w : w?.text, 80))

  max(datei, 'leitfragen_intro', sit.leitfragen_intro, 300)
  ;(sit.leitfragen ?? []).forEach((lf, i) => {
    const soll = istEba(sit) ? (lf.nr === 1 ? 60 : null) : lf.nr === 1 ? 35 : lf.nr === 2 ? 45 : null
    budgetLeitfrage(datei, `leitfragen[${i}]`, lf, soll, istEba(sit))
  })

  const hp = sit.handlungsprodukt ?? {}
  max(datei, 'handlungsprodukt.titel', hp.titel, 60)
  max(datei, 'handlungsprodukt.beschreibung', hp.beschreibung, 200)
  anzahl(datei, 'handlungsprodukt.schritte', hp.schritte, 5, 5, 'Schritte')
  ;(hp.schritte ?? []).forEach((s, i) => {
    max(datei, `handlungsprodukt.schritte[${i}].label`, s?.label, 30)
    max(datei, `handlungsprodukt.schritte[${i}].hint`, s?.hint, 140)
  })
  max(datei, 'handlungsprodukt.hilfe_verweis', hp.hilfe_verweis, 70)
  anzahl(datei, 'handlungsprodukt.abgaben', hp.abgaben, 0, 3)
  ;(hp.abgaben ?? []).forEach((a, i) => max(datei, `handlungsprodukt.abgaben[${i}]`, a, 80))

  ;(sit.feedback_kriterien ?? []).forEach((k, i) => {
    ;(k?.stufen ?? []).forEach((s, j) => max(datei, `feedback_kriterien[${i}].stufen[${j}]`, s, 120))
    max(datei, `feedback_kriterien[${i}].indikator_produkt`, k?.indikator_produkt, 90)
  })
  max(datei, 'lernfortschritt.scaffold_100', sit.lernfortschritt?.scaffold_100, 150)

  // Nachgetragen (E38): Kartentexte auf S. 6, die das Heft selbst schreibt (`fuer`, `tun`, `beispiel`).
  ;(Array.isArray(sit.methoden) ? sit.methoden : []).forEach((m, i) => {
    if (!m || m.ref === '__spur__') return
    if (typeof m.fuer === 'string') nachgetragen('karteFuer', datei, `methoden[${i}].fuer`, len(m.fuer))
    if (typeof m.tun === 'string') nachgetragen('karteTun', datei, `methoden[${i}].tun`, len(m.tun))
    if (Array.isArray(m.beispiel)) {
      nachgetragen('karteBeispielZeilen', datei, `methoden[${i}].beispiel`, m.beispiel.length, 'Zeilen')
      m.beispiel.forEach((b, j) => nachgetragen('karteBeispielZeile', datei, `methoden[${i}].beispiel[${j}]`, len(b)))
    }
  })

  max(datei, 'mindmap_zentrum', sit.mindmap_zentrum, 40)
  anzahl(datei, 'mindmap_aeste', sit.mindmap_aeste, 4, 4, 'Aeste')
  ;(sit.mindmap_aeste ?? []).forEach((a, i) => {
    max(datei, `mindmap_aeste[${i}].titel`, a?.titel, 30)
    // Begriffsnetz (E17): jeder Punkt ist ein Knoten und ein Glossarbegriff; bis fünf je Ast.
    anzahl(datei, `mindmap_aeste[${i}].punkte`, a?.punkte, 0, 5, 'Punkte')
    ;(a?.punkte ?? []).forEach((p, j) => max(datei, `mindmap_aeste[${i}].punkte[${j}]`, p, 25))
  })
  anzahl(datei, 'mindmap_aeste (Knoten gesamt)', (sit.mindmap_aeste ?? []).flatMap((a) => a?.punkte ?? []), 0, 10, 'Knoten')
  budgetProduktBild(datei, 'handlungsprodukt.beispielbild', hp.beispielbild, { eintraege: 5, text: 105, e26: PB_E26.klein })
  budgetProduktBild(datei, 'handlungsprodukt.loesungsbild', hp.loesungsbild, { eintraege: 7, text: 130, e26: PB_E26.gross })
  anzahl(datei, 'abschluss.quercheck', sit.abschluss?.quercheck, 2, 2)
  ;(sit.abschluss?.quercheck ?? []).forEach((q, i) => max(datei, `abschluss.quercheck[${i}]`, q, 110))
  anzahl(datei, 'abschluss.mitnahme', sit.abschluss?.mitnahme, 3, 3)
  ;(sit.abschluss?.mitnahme ?? []).forEach((q, i) => max(datei, `abschluss.mitnahme[${i}]`, q, 50))
  anzahl(datei, 'bewertungsraster', sit.bewertungsraster, 4, 4, 'Zeilen')
  ;(sit.bewertungsraster ?? []).forEach((b, i) => {
    anzahl(datei, `bewertungsraster[${i}].vollstaendig_wenn`, b?.vollstaendig_wenn, 0, 3, 'Punkte')
    ;(b?.vollstaendig_wenn ?? []).forEach((p, j) => max(datei, `bewertungsraster[${i}].vollstaendig_wenn[${j}]`, p, 70))
  })
}

/** §3.1, spur-abhaengige Felder (Seiten 3 und 4). */
function budgetSpur(datei, spurKey, spur, eba = false) {
  const basis = `spuren.${spurKey}`
  ;(spur.leitfragen ?? []).forEach((lf, i) => {
    const soll = eba
      ? (lf === rasterLf(spur.leitfragen) ? 30 : lf === polLf(spur.leitfragen) ? 45 : null)
      : lf.nr === 3 ? 25 : lf.nr === 4 ? (spurKey === 'mit_medien' ? 60 : 45) : null
    budgetLeitfrage(datei, `${basis}.leitfragen[${i}]`, lf, soll, eba)
    budgetRaster(datei, `${basis}.leitfragen[${i}].raster`, lf.raster, eba)
  })
  ;(spur.quellen ?? []).forEach((q, i) => {
    max(datei, `${basis}.quellen[${i}].auftrag`, q?.auftrag, 220)
    auftragSpalten(datei, `${basis}.quellen[${i}].auftrag`, q?.auftrag, q?.raster?.spalten)
    budgetRaster(datei, `${basis}.quellen[${i}].raster`, q?.raster)
    max(datei, `${basis}.quellen[${i}].leitfrage_vertiefung`, q?.leitfrage_vertiefung, 100)
  })
  // Nachgetragen (E38): Loesungen S. 3 und S. 4 — die Felder, die nur das Dokument «Loesungen» druckt.
  const lf3 = rasterLf(spur.leitfragen)?.loesung ?? {}
  const lf4 = polLf(spur.leitfragen)?.loesung?.erwartungshorizont ?? {}
  const erwartungen = (spur.quellen ?? []).map((q) => len(q?.erwartung))
  ;(spur.quellen ?? []).forEach((q, i) => { if (typeof q?.erwartung === 'string') nachgetragen('erwartung', datei, `${basis}.quellen[${i}].erwartung`, len(q.erwartung)) })
  const summeS3 = len(lf3.kern) + (lf3.zeilen ?? []).reduce((n, z) => n + len(z?.label) + len(z?.text) + len(z?.quelle), 0) + (lf3.raster_zeilen ?? []).flat().reduce((n, c) => n + len(c), 0) + len(lf3.befund)
  if (spurKey === 'mit_medien') nachgetragen('loesungS3', datei, `${basis}.leitfragen[LF3].loesung (kern + zeilen + raster_zeilen + befund)`, summeS3, 'Zeichen zusammen')
  const summeS4 = (lf4.gut_wenn ?? []).reduce((n, x) => n + len(x), 0) + len(lf4.beispiel_pol_1) + len(lf4.beispiel_pol_2) + len(lf4.tragfaehig) + len(lf4.nicht_tragfaehig)
    + erwartungen.reduce((a, b) => a + b, 0) + (spur.kasten_s4?.loesung_zeilen ?? []).flat().reduce((n, c) => n + len(c), 0)
  nachgetragen('loesungS4', datei, `${basis} (Erwartungshorizont LF4 + Erwartungen der Vertiefungen + Denkhilfe)`, summeS4, 'Zeichen zusammen')
  // Nachgetragen (E38): Rezeptionskarte der Spur (Heft S. 6).
  const rez = spur.methoden_ref_rezeption
  if (typeof rez?.fuer === 'string') nachgetragen('rezeptionFuer', datei, `${basis}.methoden_ref_rezeption.fuer`, len(rez.fuer))
  ;(Array.isArray(rez?.beispiel) ? rez.beispiel : []).forEach((b, i) => nachgetragen('rezeptionBeispiel', datei, `${basis}.methoden_ref_rezeption.beispiel[${i}]`, len(b)))

  const ks = spur.kasten_s4
  if (ks?.typ === 'denkhilfe') {
    anzahl(datei, `${basis}.kasten_s4.spalten`, ks.spalten, 2, 3, 'Spalten')
    ;(ks.spalten ?? []).forEach((s, i) => max(datei, `${basis}.kasten_s4.spalten[${i}]`, s, 30))
    max(datei, `${basis}.kasten_s4.hinweis`, ks.hinweis, 140)
  }
}

/**
 * Zaehlt der Auftrag ueber dem Raster nach einem Doppelpunkt auf, was in die Zeile
 * gehoert, muss jedes Glied ein Spaltenkopf sein (oder die Fundstelle, die vorn in
 * der ersten Zelle steht). Sonst suchen Lernende eine Spalte, die es nicht gibt
 * (REVIEW-lernende-t2.md, B26: «Zeitmarke, wer spricht, Grund, Absicht» ueber
 * «Wer spricht · Kernaussage · Absicht · → Begriff»). Greift erst, wenn mindestens
 * zwei Glieder Spaltenkoepfe sind — eine Aufzaehlung von Inhalten («zwei haeufige,
 * zwei seltene Pruefwege») ist keine Spaltenliste.
 */
function auftragSpalten(datei, pfad, auftrag, spalten) {
  if (!istText(auftrag) || !Array.isArray(spalten)) return
  const i = auftrag.lastIndexOf(': ')
  if (i < 0) return
  const koepfe = spalten.flatMap((s) => String(s).replace(/^→\s*/, '').toLowerCase().split(/\s*\/\s*/)).filter(Boolean)
  // Reihenfolge: zuerst die Klammern weg, dann am Satzende schneiden. Umgekehrt zerschnitt der Punkt in
  // «(Glossar, Heft S. 8)» die Klammer, ihr Rest blieb als Glied stehen und galt als fremde Spalte
  // (Bericht 2026-10-05-241). Ein Punkt nach «S», «Kap», «Abs», «vgl», «bzw» ist kein Satzende.
  const glieder = auftrag
    .slice(i + 2)
    .replace(/\([^)]*\)/g, ' ')
    .split(/(?<!\b(?:S|Kap|Abs|vgl|bzw|ca|mind|Nr))\.(?=\s|$)|;/)[0]
    .split(/,| und | dann | sowie /)
    .map((g) => g.toLowerCase().replace(/[«»]/g, '').replace(/(^|\s)(vorn|hinten|dann|je|ein|eine|einen|die|der|das)(?=\s|$)/g, ' ').replace(/\s+/g, ' ').trim())
    .filter(Boolean)
  const fundstelle = /zeitmarke|seite|absatz|fundstelle|abschnitt/
  const istKopf = (g) => koepfe.some((k) => g.includes(k) || k.includes(g))
  const treffer = glieder.filter(istKopf)
  const fremd = glieder.filter((g) => !istKopf(g) && !fundstelle.test(g))
  if (treffer.length >= 2 && fremd.length)
    add('regel', 'ERR_V42_AUFTRAG_SPALTEN', datei, pfad, 'phase-5-spuren.md §8', `nennt «${fremd.join('», «')}»`, `nur Spaltenkoepfe woertlich: ${spalten.join(' · ')} (Fundstelle vorn in der ersten Zelle)`)
}

/** §3.1 Gemeinsamer Auftrag (Auftragsbogen). */
function budgetAuftrag(ga) {
  const datei = 'set.json'
  const b = 'gemeinsamer_auftrag'
  max(datei, `${b}.situation_text`, ga.situation_text, 900)
  anzahl(datei, `${b}.zahlen_tabelle`, ga.zahlen_tabelle, 0, 4, 'Zeilen')
  // Nachgetragen (E38): Zahlentabelle des Auftrags (Bogen A1) und Stufentexte auf A4.
  ;(Array.isArray(ga.zahlen_tabelle) ? ga.zahlen_tabelle : []).forEach((z, i) => {
    if (typeof z?.label === 'string') nachgetragen('auftragLabel', datei, `${b}.zahlen_tabelle[${i}].label`, len(z.label))
    if (typeof z?.wert === 'string') nachgetragen('auftragWert', datei, `${b}.zahlen_tabelle[${i}].wert`, len(z.wert))
  })
  ;(Array.isArray(ga.feedback_kriterien) ? ga.feedback_kriterien : []).forEach((k, i) => (Array.isArray(k?.stufen) ? k.stufen : []).forEach((s, j) => { if (typeof s === 'string') nachgetragen('stufe', datei, `${b}.feedback_kriterien[${i}].stufen[${j}]`, len(s)) }))
  anzahl(datei, `${b}.schritte`, ga.schritte, 5, 5, 'Schritte')
  ;(ga.schritte ?? []).forEach((s, i) => {
    max(datei, `${b}.schritte[${i}].label`, s?.label, 30)
    max(datei, `${b}.schritte[${i}].hint`, s?.hint, 140)
  })
  anzahl(datei, `${b}.abgaben`, ga.abgaben, 0, 3)
  ;(ga.abgaben ?? []).forEach((a, i) => max(datei, `${b}.abgaben[${i}]`, a, 80))
  // Bezug auf die Hefte (Auftragsbogen A1): je Heft höchstens drei kurze Verweise.
  anzahl(datei, `${b}.heft_bezug`, ga.heft_bezug, 0, 2)
  ;(ga.heft_bezug ?? []).forEach((h, i) => {
    max(datei, `${b}.heft_bezug[${i}].titel`, h?.titel, 60)
    anzahl(datei, `${b}.heft_bezug[${i}].inhalte`, h?.inhalte, 1, 3)
    ;(h?.inhalte ?? []).forEach((t, j) => max(datei, `${b}.heft_bezug[${i}].inhalte[${j}]`, t, 60))
  })
}

/**
 * E25: `gemeinsamer_auftrag.produkte` — die zwei Produkte des Auftrags, das erste auf A2,
 * das zweite auf A3 des Auftragsbogens. Geprueft nur, wenn das Feld vorhanden ist; ohne
 * das Feld rendert der Bogen wie bisher.
 */
function regelAuftragProdukte(ga) {
  const pr = ga?.produkte
  if (pr === undefined) return
  const datei = 'set.json'
  const b = 'gemeinsamer_auftrag.produkte'
  const E = 'Entscheid E25'
  const err = (pfad, ist, soll, kat = 'regel') => add(kat, 'ERR_V42_AUFTRAG_PRODUKTE', datei, pfad, E, ist, soll)
  if (!Array.isArray(pr) || pr.length !== 2) {
    err(b, Array.isArray(pr) ? `${pr.length} Eintraege` : zeige(pr), 'genau 2 Eintraege (A2, A3)')
    return
  }
  const modi = Array.isArray(ga.sprachmodi) ? ga.sprachmodi : []
  pr.forEach((x, i) => {
    const p = `${b}[${i}]`
    if (!Number.isInteger(x?.schritt) || x.schritt < 1 || x.schritt > 5) err(`${p}.schritt`, zeige(x?.schritt), 'ganze Zahl 1–5')
    if (x?.form !== 'flaeche' && x?.form !== 'spur') err(`${p}.form`, zeige(x?.form), '"flaeche" oder "spur"')
    if (!modi.includes(x?.modus)) err(`${p}.modus`, zeige(x?.modus), `woertlich einer aus sprachmodi [${modi.join(' · ')}]`)
    if (x?.form === 'spur') {
      const st = x.stationen
      if (!Array.isArray(st) || st.length < 2 || st.length > 4 || !st.every(istText)) err(`${p}.stationen`, Array.isArray(st) ? `${st.length} Stationen` : zeige(st), '2–4 Stationen, keine leer')
      ;(Array.isArray(st) ? st : []).forEach((t, j) => {
        if (len(t) > 60) err(`${p}.stationen[${j}]`, `${len(t)} Zeichen «${kurz(t)}»`, '≤ 60 Zeichen', 'budget')
      })
      if (!istText(x.hinweis)) err(`${p}.hinweis`, zeige(x.hinweis), 'gesetzt (Satz ueber den Stationen)')
      else if (len(x.hinweis) > 260) err(`${p}.hinweis`, `${len(x.hinweis)} Zeichen`, '≤ 260 Zeichen', 'budget')
      // Die Zeile «Ziel … · Probelauf» ist einzeilig bemessen.
      if (x.dauer !== undefined && (!istText(x.dauer) || len(x.dauer) > 30)) err(`${p}.dauer`, zeige(x.dauer), 'Text ≤ 30 Zeichen oder weglassen', 'budget')
    }
  })
  if (Number.isInteger(pr[0]?.schritt) && pr[0].schritt === pr[1]?.schritt) err(b, `beide schritt ${pr[0].schritt}`, 'zwei verschiedene Schritte')
  // Abdeckung: zwei Eintraege duerfen denselben Modus tragen (Auftrag mit nur einem Sprachmodus).
  for (const m of [...new Set(modi)]) {
    const n = pr.filter((x) => x?.modus === m).length
    if (n < 1) err(b, `«${m}» ist modus keines Eintrags`, 'jeder Modus aus sprachmodi ist modus mindestens eines Eintrags')
  }
}

/** §3.1 Seiten 1/3/4, Quellenkarte. `rolle` aus dem Heft, das sie einbindet. */
function budgetKarte(id, k, rolle) {
  const datei = `quellen/${id}.json`
  max(datei, 'titel', k.titel, rolle === 'vertiefung' ? 70 : 80)
  if (typeof k.herausgeber === 'string' || typeof k.datum === 'string') {
    const ist = len(k.herausgeber ?? '') + len(k.datum ?? '')
    if (ist > 40) add('budget', 'ERR_V42_BUDGET', datei, 'herausgeber + datum', B, `${ist} Zeichen zusammen («${kurz(k.herausgeber, 30)}» + «${kurz(k.datum, 15)}»)`, '≤ 40 Zeichen')
  }
  max(datei, 'kurzbeschrieb', k.kurzbeschrieb, 180)
  const v = k.verortung
  const vText = typeof v === 'string' ? v
    : v && typeof v === 'object' ? (v.absaetze ?? [v.von, v.bis].filter((x) => x != null).join('–')) : null
  if (typeof vText === 'string') max(datei, 'verortung (gedruckt)', vText, 40)
  if (rolle === 'pflicht') {
    // S. 1, Kurzeintrag der Pflichtquelle: «Titel · Herausgeber, Datum» (+ QR).
    const zeile = `${k.titel ?? ''} · ${[k.herausgeber, k.datum].filter(Boolean).join(', ')}`
    max(datei, 'Kurzeintrag S. 1 (titel · herausgeber, datum)', zeile, 100)
  }
}

// -------------------------------------------------------------- §11.5 Regeln

const SPUR_KEYS = ['ohne_medien', 'mit_medien']
const POL_TYPEN = ['lehrmittel_quelle', 'position_gegenposition', 'modell_eigener_fall', 'recht_praxis', 'quelle_quelle']
const NUR_MEDIEN = ['lehrmittel_quelle', 'quelle_quelle']
const R = (n) => `§11.5 Nr. ${n}`

/** Nr. 1 fuer EBA (E46): Kern = genau LF1; jede Spur = genau LF2 (Raster) + LF3 (pol_typ). */
function regel1Eba(datei, sit) {
  const kern = sit.leitfragen ?? []
  const nrs = kern.map((l) => l.nr)
  if (kern.length !== 1 || nrs[0] !== 1) add('regel', 'ERR_V42_R1', datei, 'leitfragen', R(1), `${kern.length} Leitfragen (nr ${nrs.join(', ') || '—'})`, 'EBA: genau LF1')
  for (const key of SPUR_KEYS) {
    const spur = sit.spuren?.[key]
    if (!spur) continue
    const lfs = spur.leitfragen ?? []
    const p = `spuren.${key}.leitfragen`
    const snrs = lfs.map((l) => l.nr)
    if (lfs.length !== 2 || !snrs.includes(2) || !snrs.includes(3)) add('regel', 'ERR_V42_R1', datei, p, R(1), `${lfs.length} Leitfragen (nr ${snrs.join(', ') || '—'})`, 'EBA: genau LF2 und LF3')
    lfs.forEach((lf, i) => {
      if (lf.nr === 2 && lf.antwortform !== 'raster') add('regel', 'ERR_V42_R1', datei, `${p}[${i}].antwortform`, R(1), zeige(lf.antwortform), '"raster"')
      if (lf.nr === 3 && !istText(lf.pol_typ)) add('regel', 'ERR_V42_R1', datei, `${p}[${i}].pol_typ`, R(1), zeige(lf.pol_typ), 'gesetzt')
    })
  }
}

/** Nr. 1: Kern = genau LF1, LF2; jede Spur = genau LF3 (Raster) + LF4 (pol_typ). */
function regel1(datei, sit) {
  if (istEba(sit)) return regel1Eba(datei, sit)
  const kern = sit.leitfragen ?? []
  const nrs = kern.map((l) => l.nr)
  if (kern.length !== 2 || !nrs.includes(1) || !nrs.includes(2)) {
    add('regel', 'ERR_V42_R1', datei, 'leitfragen', R(1), `${kern.length} Leitfragen (nr ${nrs.join(', ') || '—'})`, 'genau LF1 und LF2')
  }
  for (const key of SPUR_KEYS) {
    const spur = sit.spuren?.[key]
    if (!spur) continue
    const lfs = spur.leitfragen ?? []
    const p = `spuren.${key}.leitfragen`
    const snrs = lfs.map((l) => l.nr)
    if (lfs.length !== 2 || !snrs.includes(3) || !snrs.includes(4)) {
      add('regel', 'ERR_V42_R1', datei, p, R(1), `${lfs.length} Leitfragen (nr ${snrs.join(', ') || '—'})`, 'genau LF3 und LF4')
    }
    lfs.forEach((lf, i) => {
      const form3 = istZwoelf(sit) ? 'fragen' : 'raster'
      if (lf.nr === 3 && lf.antwortform !== form3) {
        add('regel', 'ERR_V42_R1', datei, `${p}[${i}].antwortform`, R(1), zeige(lf.antwortform), `"${form3}"`)
      }
      if (lf.nr === 3 && istZwoelf(sit)) {
        if (!istText(lf.anlass)) add('regel', 'ERR_V42_R1', datei, `${p}[${i}].anlass`, H12, zeige(lf.anlass), 'ein Satz der Situation')
        if (!Array.isArray(lf.fragen) || lf.fragen.length !== 2 || !lf.fragen.every(istText)) add('regel', 'ERR_V42_R1', datei, `${p}[${i}].fragen`, H12, zeige(lf.fragen), 'genau 2 Fragen: a) Quelle, b) eigener Fall')
        fragenFelder(datei, `${p}[${i}]`, lf)
      }
      if (lf.nr === 4 && !istText(lf.pol_typ)) {
        add('regel', 'ERR_V42_R1', datei, `${p}[${i}].pol_typ`, R(1), zeige(lf.pol_typ), 'gesetzt')
      }
    })
  }
}

/**
 * Panel-Baustein «Fertig, wenn …» (`fertig_wenn`, `fragen_fertig_wenn[i]`, Datenvertrag §13.9): zwei bis drei
 * prüfbare Punkte, je höchstens 60 Zeichen, nur im 12-Seiten-Heft (der Aufruf kommt nur von dort).
 */
function fertigWennPruefen(datei, pfad, liste) {
  if (!Array.isArray(liste) || !liste.every(istText)) return add('regel', 'ERR_V42_R1', datei, pfad, H12, zeige(liste), 'Liste mit 2–3 Texten')
  anzahl(datei, pfad, liste, 2, 3, 'Punkte')
  liste.forEach((t, k) => {
    max(datei, `${pfad}[${k}]`, t, 60)
    if (/^[☐☒□]/.test(t.trim())) add('regel', 'ERR_V42_R1', datei, `${pfad}[${k}]`, H12, zeige(t), 'ohne Kästchen-Zeichen (der Renderer setzt es)')
  })
}

/**
 * Heft 12, LF3 in Fragenform (Datenvertrag §13.2): die optionalen Felder `fragen_hilfen` (Hilfe neben der
 * Frage, zu der sie gehört) und `fragen_leitfaden` (vorgedruckte Tabelle statt Karofeld) — beide parallel
 * zu `fragen`. Form und Budgets sind Befund; eine fehlende Zuordnung der Hilfen ist nur eine Warnung.
 */
const zuordnungsWarnungen = []
function fragenFelder(datei, pfad, lf) {
  const n = Array.isArray(lf.fragen) ? lf.fragen.length : 2
  const parallel = (feld) => {
    if (lf[feld] === undefined) return false
    if (!Array.isArray(lf[feld]) || lf[feld].length !== n) {
      add('regel', 'ERR_V42_R1', datei, `${pfad}.${feld}`, H12, zeige(lf[feld]), `Liste parallel zu fragen (${n} Einträge, null = keine)`)
      return false
    }
    return true
  }
  if (parallel('fragen_hilfen')) {
    lf.fragen_hilfen.forEach((h, j) => {
      if (h === null) return
      const q = `${pfad}.fragen_hilfen[${j}]`
      if (!h || typeof h !== 'object' || Array.isArray(h)) return add('regel', 'ERR_V42_R1', datei, q, H12, zeige(h), 'null oder { strategien?, satzanfaenge? }')
      for (const [feld, grenze, zeichen] of [['strategien', 2, 90], ['satzanfaenge', 3, 60]]) {
        if (h[feld] === undefined) continue
        if (!Array.isArray(h[feld]) || !h[feld].every(istText)) { add('regel', 'ERR_V42_R1', datei, `${q}.${feld}`, H12, zeige(h[feld]), 'Liste von Texten'); continue }
        anzahl(datei, `${q}.${feld}`, h[feld], 0, grenze)
        h[feld].forEach((t, k) => max(datei, `${q}.${feld}[${k}]`, t, zeichen))
      }
      if (!(h.strategien?.length || h.satzanfaenge?.length)) add('regel', 'ERR_V42_R1', datei, q, H12, 'leer', 'null oder mindestens eine Strategie bzw. ein Satzanfang')
    })
  }
  // Tabellen sind im Heft 12 kein Antwortfeld (Entscheid Pietro 03.12.2026): die frühere vorgedruckte Tabelle
  // `fragen_leitfaden` löst im Renderer keine Tabelle mehr aus, sondern ist ein Befund. Ersatz: `fragen_fundzeilen`.
  if (lf.fragen_leitfaden !== undefined) {
    add('regel', 'ERR_V42_TABELLE', datei, `${pfad}.fragen_leitfaden`, `${H12} (Entscheid 03.12.2026)`, 'gesetzt', 'entfällt: keine Tabelle als Antwortfeld — «fragen_fundzeilen» { etiketten, zeilen } statt dessen')
  }
  if (parallel('fragen_fundzeilen')) {
    lf.fragen_fundzeilen.forEach((f, j) => {
      if (f === null) return
      const q = `${pfad}.fragen_fundzeilen[${j}]`
      if (!f || typeof f !== 'object' || Array.isArray(f)) return add('regel', 'ERR_V42_R1', datei, q, H12, zeige(f), 'null oder { etiketten, zeilen }')
      if (!Array.isArray(f.etiketten) || f.etiketten.length < 2 || f.etiketten.length > 4 || !f.etiketten.every(istText)) add('regel', 'ERR_V42_R1', datei, `${q}.etiketten`, H12, zeige(f.etiketten), '2–4 Etiketten (Text)')
      else f.etiketten.forEach((t, k) => max(datei, `${q}.etiketten[${k}]`, t, 22))
      if (!Number.isInteger(f.zeilen) || f.zeilen < 2 || f.zeilen > 4) add('regel', 'ERR_V42_R1', datei, `${q}.zeilen`, H12, zeige(f.zeilen), 'ganze Zahl 2–4 (Blöcke zu mind. 22 mm)')
    })
  }
  // Baustein «Auf einem separaten Blatt» (Entscheid Pietro 03.12.2026): ersetzt Schreibfeld bzw. Fundzeilen der Frage.
  if (parallel('fragen_separat')) {
    lf.fragen_separat.forEach((sp, j) => {
      if (sp === null) return
      const q = `${pfad}.fragen_separat[${j}]`
      if (!sp || typeof sp !== 'object' || Array.isArray(sp)) return add('regel', 'ERR_V42_R1', datei, q, H12, zeige(sp), 'null oder { anweisung, kopf, wichtigstes? }')
      if (!istText(sp.anweisung)) add('regel', 'ERR_V42_R1', datei, `${q}.anweisung`, H12, zeige(sp.anweisung), '1–2 Sätze: was genau auf dem Blatt anzulegen ist')
      else {
        max(datei, `${q}.anweisung`, sp.anweisung, 190)
        const saetze = sp.anweisung.split(/(?<=[.!?»])\s+/).filter(Boolean).length
        if (saetze > 2) add('regel', 'ERR_V42_R1', datei, `${q}.anweisung`, H12, `${saetze} Sätze`, 'höchstens 2 Sätze')
        if (/markier/i.test(sp.anweisung)) add('regel', 'ERR_V42_R1', datei, `${q}.anweisung`, H12, 'enthält «markieren»', 'keine «markieren»-Formulierung bei Quellen (harte Regel)')
      }
      if (!Array.isArray(sp.kopf) || sp.kopf.length < 2 || sp.kopf.length > 5 || !sp.kopf.every(istText)) add('regel', 'ERR_V42_R1', datei, `${q}.kopf`, H12, zeige(sp.kopf), '2–5 Spalten-/Etikettennamen (Text), eine Zeile')
      else sp.kopf.forEach((t, k) => max(datei, `${q}.kopf[${k}]`, t, 28))
      if (sp.wichtigstes !== undefined) { if (!istText(sp.wichtigstes)) add('regel', 'ERR_V42_R1', datei, `${q}.wichtigstes`, H12, zeige(sp.wichtigstes), 'Text oder weglassen'); else max(datei, `${q}.wichtigstes`, sp.wichtigstes, 30) }
      if (Array.isArray(lf.fragen_fundzeilen) && lf.fragen_fundzeilen[j]) add('regel', 'ERR_V42_R1', datei, q, H12, 'zusammen mit fragen_fundzeilen', '«separat» und «fragen_fundzeilen» schliessen sich je Frage aus')
    })
  }
  // Warnung: viele Fundzeilen auf einer Quellenseite → separates Blatt erwägen.
  if (Array.isArray(lf.fragen_fundzeilen)) {
    lf.fragen_fundzeilen.forEach((f, j) => {
      if (f && Array.isArray(f.etiketten) && Number.isInteger(f.zeilen) && f.etiketten.length * f.zeilen > 9) {
        zuordnungsWarnungen.push({ datei, pfad: `${pfad}.fragen_fundzeilen[${j}]`, text: `${f.etiketten.length} Etiketten × ${f.zeilen} Zeilen = ${f.etiketten.length * f.zeilen} Felder (mehr als 3 × 3): zu wenig Platz auf der Quellenseite — «fragen_separat» (separates Blatt) erwägen` })
      }
    })
  }
  if (parallel('fragen_fertig_wenn')) {
    lf.fragen_fertig_wenn.forEach((l, j) => { if (l !== null) fertigWennPruefen(datei, `${pfad}.fragen_fertig_wenn[${j}]`, l) })
  }
  if (lf.fertig_wenn !== undefined) fertigWennPruefen(datei, `${pfad}.fertig_wenn`, lf.fertig_wenn)
  if (parallel('fragen_stimmen')) {
    lf.fragen_stimmen.forEach((st, j) => { if (st !== null) stimmenKasten(datei, `${pfad}.fragen_stimmen[${j}]`, st) })
  }
  // Warnung: Hilfen, die zu einer Frage gehören, stehen gesammelt bei c) (kein Feld, das sie der Frage zuordnet).
  const hatStrategien = (lf.scaffolding?.strategien ?? []).some(istText) || (lf.scaffolding?.satzanfaenge ?? []).some(istText)
  const zugeordnet = Array.isArray(lf.fragen_hilfen) && lf.fragen_hilfen.some((h) => h && ((h.strategien ?? []).length || (h.satzanfaenge ?? []).length))
  if (hatStrategien && !zugeordnet) {
    zuordnungsWarnungen.push({ datei, pfad: `${pfad}.fragen_hilfen`, text: 'nicht gesetzt: «So gehen Sie vor» und Satzanfänge stehen alle bei c) (S. 6), auch die zu a) und b) — prüfen, ob eine Hilfe zu a) oder b) gehört' })
  }
}

/**
 * Heft 12: Kasten «Stimmen aus der Klasse» (`Leitfrage.stimmen`, `fragen_stimmen`). Erlaubt nur im EFZ-Heft-12,
 * an jeder Leitfrage und Teilfrage der Seiten 3–7 (Entscheid Pietro 03.12.2026). Die Felder `fertig_wenn`,
 * `fragen_fertig_wenn` und `fragen_fundzeilen` gibt es ebenfalls nur dort.
 */
const stimmenWarnungen = []
function stimmenPruefen(datei, sit) {
  const lfs = []
  ;(sit.leitfragen ?? []).forEach((lf, i) => lfs.push({ lf, pfad: `leitfragen[${i}]` }))
  for (const key of SPUR_KEYS) (sit.spuren?.[key]?.leitfragen ?? []).forEach((lf, i) => lfs.push({ lf, pfad: `spuren.${key}.leitfragen[${i}]` }))
  for (const { lf, pfad } of lfs) {
    for (const feld of ['stimmen', 'fertig_wenn', 'fragen_fertig_wenn', 'fragen_stimmen', 'fragen_fundzeilen', 'fragen_separat']) {
      if (lf?.[feld] !== undefined && !istZwoelf(sit)) add('regel', 'ERR_V42_R1', datei, `${pfad}.${feld}`, H12, 'gesetzt', 'nur im 12-Seiten-Heft (heft_form "12", EFZ)')
    }
    if (lf?.stimmen === undefined || !istZwoelf(sit)) continue
    stimmenKasten(datei, `${pfad}.stimmen`, lf.stimmen)
  }
  // Pflicht (Entscheid Pietro 07.12.2026): jedes gedruckte Heft 12 trägt mindestens einen Kasten —
  // je Spur gezählt, ein Kasten im Kern (LF1, LF2) gilt für alle Spuren.
  if (!istZwoelf(sit)) return
  const hatKasten = (liste) => (liste ?? []).some((lf) => lf?.stimmen || (lf?.fragen_stimmen ?? []).some(Boolean))
  if (hatKasten(sit.leitfragen)) return
  const spuren = SPUR_KEYS.filter((key) => sit.spuren?.[key])
  const ohne = spuren.length ? spuren.filter((key) => !hatKasten(sit.spuren[key].leitfragen)) : ['']
  for (const key of ohne) {
    add('regel', 'ERR_V42_STIMMEN_PFLICHT', datei, key ? `spuren.${key}.leitfragen` : 'leitfragen', H12, 'kein Kasten «Stimmen aus der Klasse»', 'mindestens einer je Heft (stimmen oder fragen_stimmen)')
  }
}

/**
 * Ein Kasten «Stimmen aus der Klasse» (`stimmen` an LF1, LF2, LF4 und als Frage c) an LF3, `fragen_stimmen[i]`
 * als Frage a), b)): Form, 2–3 Aussagen und das Längenbudget sind Befund; fehlende `loesung` und die Zahl der
 * Fehlvorstellungen (genau eine je Kasten) sind Warnungen (Datenvertrag §13.8).
 */
function stimmenKasten(datei, q, st) {
  if (!st || typeof st !== 'object' || Array.isArray(st)) return add('regel', 'ERR_V42_R1', datei, q, H12, zeige(st), '{ form, titel?, aussagen }')
  if (st.form !== 'chat' && st.form !== 'sprechblasen') add('regel', 'ERR_V42_R1', datei, `${q}.form`, H12, zeige(st.form), '"chat" oder "sprechblasen"')
  if (st.titel !== undefined) {
    if (!istText(st.titel)) add('regel', 'ERR_V42_R1', datei, `${q}.titel`, H12, zeige(st.titel), 'Text oder weglassen')
    else max(datei, `${q}.titel`, st.titel, 30)
  }
  if (!Array.isArray(st.aussagen)) return add('regel', 'ERR_V42_R1', datei, `${q}.aussagen`, H12, zeige(st.aussagen), 'Liste mit 2–3 Aussagen')
  anzahl(datei, `${q}.aussagen`, st.aussagen, 2, 3, 'Aussagen')
  const namen = new Set()
  let falsch = 0
  let mitLoesung = 0
  st.aussagen.forEach((a, j) => {
    const r = `${q}.aussagen[${j}]`
    if (!a || typeof a !== 'object' || Array.isArray(a)) return add('regel', 'ERR_V42_R1', datei, r, H12, zeige(a), '{ wer, text, loesung? }')
    if (!istText(a.wer)) add('regel', 'ERR_V42_R1', datei, `${r}.wer`, H12, zeige(a.wer), 'Vorname oder Kürzel')
    else {
      max(datei, `${r}.wer`, a.wer, 12)
      if (namen.has(a.wer.trim().toLowerCase())) add('regel', 'ERR_V42_R1', datei, `${r}.wer`, H12, zeige(a.wer), 'je Aussage eine andere Person')
      namen.add(a.wer.trim().toLowerCase())
    }
    if (!istText(a.text)) add('regel', 'ERR_V42_R1', datei, `${r}.text`, H12, zeige(a.text), 'Text')
    else max(datei, `${r}.text`, a.text, 80)
    if (a.loesung === undefined) return
    if (!a.loesung || typeof a.loesung !== 'object' || typeof a.loesung.stimmt !== 'boolean' || !istText(a.loesung.warum)) return add('regel', 'ERR_V42_R1', datei, `${r}.loesung`, H12, zeige(a.loesung), '{ stimmt: true | false, warum: Text }')
    max(datei, `${r}.loesung.warum`, a.loesung.warum, 200)
    mitLoesung += 1
    if (a.loesung.stimmt === false) falsch += 1
  })
  const n = st.aussagen.length
  if (mitLoesung < n) stimmenWarnungen.push({ datei, pfad: q, code: 'WARN_V42_STIMMEN_LOESUNG', text: `${n - mitLoesung} von ${n} Aussagen ohne loesung { stimmt, warum } — die Lösungen der Lehrperson zeigen sie nicht` })
  else if (falsch !== 1) stimmenWarnungen.push({ datei, pfad: q, code: 'WARN_V42_STIMMEN_FEHLVORSTELLUNG', text: `${falsch} Aussagen mit stimmt: false — Regel: genau eine typische Fehlvorstellung je Kasten` })
}

/** Nr. 2: Medien-Spur hat genau 1 Pflichtquelle, hoechstens 2 Vertiefungen. */
function regel2(datei, sit) {
  const spur = sit.spuren?.mit_medien
  if (!spur) return
  const p = 'spuren.mit_medien.quellen'
  const q = Array.isArray(spur.quellen) ? spur.quellen : []
  const pflicht = q.filter((x) => x?.rolle === 'pflicht').length
  const vert = q.filter((x) => x?.rolle === 'vertiefung').length
  if (pflicht !== 1) add('regel', 'ERR_V42_R2', datei, p, R(2), `${pflicht} mit rolle "pflicht"`, 'genau 1')
  if (vert > 2) add('regel', 'ERR_V42_R2', datei, p, R(2), `${vert} mit rolle "vertiefung"`, '≤ 2')
  const erg = q.filter((x) => x?.rolle === 'ergaenzung').length
  if (erg > 1) add('regel', 'ERR_V42_R2', datei, p, R(2), `${erg} mit rolle "ergaenzung"`, '≤ 1')
  q.forEach((x, i) => {
    if (!['pflicht', 'ergaenzung', 'vertiefung'].includes(x?.rolle)) {
      add('regel', 'ERR_V42_R2', datei, `${p}[${i}].rolle`, R(2), zeige(x?.rolle), '"pflicht", "ergaenzung" oder "vertiefung"')
    }
    if (x?.rolle === 'ergaenzung' && (x.leitfrage_vertiefung || x.auftrag)) {
      add('regel', 'ERR_V42_R2', datei, `${p}[${i}]`, R(2), 'leitfrage_vertiefung/auftrag gesetzt', 'Ergänzung: kein eigener Auftrag (steht im Auftrag der Quelle)')
    }
  })
}

/** Nr. 2 / §5: Laenge aus der Karte. `rolle` = Einsatz im Heft (Ersatz erbt die Rolle). */
function regel2Laenge(id, k, rolle) {
  const datei = `quellen/${id}.json`
  const typ = String(k.typ ?? '').toLowerCase()
  const zahl = (feld, soll, einheit) => {
    const v = k[feld]
    if (typeof v !== 'number' || !Number.isFinite(v)) {
      add('regel', 'ERR_V42_R2_LAENGE', datei, feld, `${R(2)} / §5`, `${zeige(v)} (keine Zahl)`, `Zahl ≤ ${soll} ${einheit} (${rolle}, Typ ${typ})`)
    } else if (v > soll) {
      add('regel', 'ERR_V42_R2_LAENGE', datei, feld, `${R(2)} / §5`, `${v} ${einheit}`, `≤ ${soll} ${einheit} (${rolle}, Typ ${typ})`)
    }
  }
  if (rolle === 'vertiefung' || rolle === 'ergaenzung') {
    if (typ === 'video' || typ === 'audio') zahl('dauer_sek', 360, 'Sek.')
    return
  }
  if (typ === 'video' || typ === 'audio') zahl('dauer_sek', 240, 'Sek.')
  else if (typ === 'artikel') zahl('woerter', 450, 'Woerter')
  else if (typ === 'grafik' || typ === 'datensatz') zahl('woerter', 250, 'Woerter')
  else if (typ === 'rechtstext') hinweis(datei, 'typ', 'Rechtstext: «≤ 3 Artikel» (§5) hat kein Datenfeld — von Hand pruefen')
  else add('regel', 'ERR_V42_R2_LAENGE', datei, 'typ', `${R(2)} / §5`, zeige(k.typ), 'video, audio, artikel, grafik, datensatz oder rechtstext')
}

/** §11.4: Pflichtfelder der Karte. */
function pflichtfelderKarte(id, k) {
  const datei = `quellen/${id}.json`
  const regel = '§11.4'
  if (k.id !== id) add('regel', 'ERR_V42_KARTE_PFLICHTFELD', datei, 'id', regel, zeige(k.id), `"${id}" (= Dateiname)`)
  for (const f of ['typ', 'titel', 'herausgeber', 'datum', 'url', 'kurzbeschrieb', 'sachlage_geprueft']) {
    if (!istText(k[f])) add('regel', 'ERR_V42_KARTE_PFLICHTFELD', datei, f, regel, zeige(k[f]), 'nicht-leerer Text')
  }
  if (k.konstruiert !== false) add('regel', 'ERR_V42_KARTE_PFLICHTFELD', datei, 'konstruiert', regel, zeige(k.konstruiert), 'false')
}

/** Nr. 3: Ohne-Medien-Spur hat Lehrmittel-Knoten und Beispielzeile, keine Quellen. */
function regel3(datei, sit) {
  const spur = sit.spuren?.ohne_medien
  if (!spur) return
  if (istZwoelf(sit)) return regel3Zwoelf(datei, sit, spur)
  const i = (spur.leitfragen ?? []).indexOf(rasterLf(spur.leitfragen))
  const p = `spuren.ohne_medien.leitfragen[${i < 0 ? '?' : i}].raster`
  const r = i < 0 ? null : spur.leitfragen[i].raster
  if (!r) add('regel', 'ERR_V42_R3', datei, p, R(3), 'kein raster', 'raster mit knoten_ref und beispielzeile')
  else {
    if (!istText(r.knoten_ref)) add('regel', 'ERR_V42_R3', datei, `${p}.knoten_ref`, R(3), zeige(r.knoten_ref), 'gesetzt')
    if (!Array.isArray(r.beispielzeile) || !r.beispielzeile.length || !r.beispielzeile.every(istText)) {
      add('regel', 'ERR_V42_R3', datei, `${p}.beispielzeile`, R(3), zeige(r.beispielzeile), 'gesetzt, alle Zellen gefuellt')
    }
  }
  if (Array.isArray(spur.quellen) ? spur.quellen.length : spur.quellen != null) {
    add('regel', 'ERR_V42_R3', datei, 'spuren.ohne_medien.quellen', R(3), 'quellen vorhanden', 'keine quellen')
  }
}

/** Nr. 3 im Heft 12 (§13.4): Lehrmittel-Abschnitt statt Raster, kein Wörterkasten zur Quelle, keine Quellen. */
function regel3Zwoelf(datei, sit, spur) {
  const i = (spur.leitfragen ?? []).findIndex((l) => l?.nr === 3)
  const p = `spuren.ohne_medien.leitfragen[${i < 0 ? '?' : i}]`
  const lf = i < 0 ? null : spur.leitfragen[i]
  if (!istText(lf?.knoten_ref)) add('regel', 'ERR_V42_R3', datei, `${p}.knoten_ref`, H12, zeige(lf?.knoten_ref), 'Kap. X.Y | S. aa-bb')
  for (const f of ['kap', 'seiten', 'thema']) {
    if (!istText(lf?.abschnitt?.[f])) add('regel', 'ERR_V42_R3', datei, `${p}.abschnitt.${f}`, H12, zeige(lf?.abschnitt?.[f]), 'gesetzt')
  }
  if (!istText(lf?.auftrag)) add('regel', 'ERR_V42_R3', datei, `${p}.auftrag`, H12, zeige(lf?.auftrag), 'Leseauftrag mit Seiten, a) und b)')
  if (spur.woerter_quelle !== undefined) add('regel', 'ERR_V42_R3', datei, 'spuren.ohne_medien.woerter_quelle', `${H12} O5`, 'vorhanden', 'entfällt')
  if (Array.isArray(spur.quellen) ? spur.quellen.length : spur.quellen != null) {
    add('regel', 'ERR_V42_R3', datei, 'spuren.ohne_medien.quellen', R(3), 'quellen vorhanden', 'keine quellen')
  }
}

/** Erwähnt ein Text für Lernende das Raster (O9, O10)? */
const nenntRaster = (t) => typeof t === 'string' && /\bRaster|Beispielzeile/.test(t)

/** O10: Im Heft 12 bleibt kein Rest des Rasters stehen — auch kein leeres Feld. */
function regelRasterrest(datei, sit) {
  if (!istZwoelf(sit)) return
  const O10 = `${H12} O10`
  const rest = (pfad, ist) => add('regel', 'ERR_V42_RASTERREST', datei, pfad, O10, ist, 'entfällt')
  ;(sit.leitfragen ?? []).forEach((lf, i) => { if (lf?.raster !== undefined) rest(`leitfragen[${i}].raster`, 'raster vorhanden') })
  ;(sit.methoden ?? []).forEach((m, i) => { if (m?.ref === 'hko-quelle-raster') rest(`methoden[${i}].ref`, '"hko-quelle-raster"') })
  for (const [key, spur] of Object.entries(sit.spuren ?? {})) {
    const b = `spuren.${key}`
    ;(spur?.leitfragen ?? []).forEach((lf, i) => {
      if (lf?.raster !== undefined) rest(`${b}.leitfragen[${i}].raster`, 'raster vorhanden')
      if (lf?.antwortform === 'raster') rest(`${b}.leitfragen[${i}].antwortform`, '"raster"')
      if (lf?.loesung?.raster_zeilen !== undefined) rest(`${b}.leitfragen[${i}].loesung.raster_zeilen`, 'vorhanden')
      if (lf?.loesung?.befund !== undefined) rest(`${b}.leitfragen[${i}].loesung.befund`, 'vorhanden')
      if (lf?.nr === 3 && nenntRaster(lf.auftrag)) rest(`${b}.leitfragen[${i}].auftrag`, `«${kurz(lf.auftrag)}»`)
    })
    ;(spur?.quellen ?? []).forEach((q, i) => {
      if (q?.raster !== undefined) rest(`${b}.quellen[${i}].raster`, 'raster vorhanden')
      if (q?.rolle === 'pflicht' && nenntRaster(q.auftrag)) rest(`${b}.quellen[${i}].auftrag`, `«${kurz(q.auftrag)}»`)
    })
    if (nenntRaster(spur?.scaffold_90)) rest(`${b}.scaffold_90`, `«${kurz(spur.scaffold_90)}»`)
    if (spur?.methoden_ref_rezeption?.ref === 'hko-quelle-raster') rest(`${b}.methoden_ref_rezeption.ref`, '"hko-quelle-raster"')
    if (spur?.karten?.lf3?.ref === 'hko-quelle-raster') rest(`${b}.karten.lf3.ref`, '"hko-quelle-raster"')
  }
}

/** Wörter einer Kurzform (§13.5): Schritte + Beispiel; das Beispiel der Einheit schlägt das der Karte. */
const kurzWoerter = (k, ref) => [...(k?.kurz?.schritte ?? []), ref?.kurz_beispiel ?? k?.kurz?.beispiel ?? '']
  .join(' ').trim().split(/\s+/).filter(Boolean).length

/**
 * Steht ein Wort in LF1 — auch als Teil einer Ergänzung wie «Existenz- und Wahlbedürfnis»
 * (dann ist «Existenzbedürfnis» gefragt): Kopf mit Bindestrich und Schwanz eines LF1-Worts.
 */
function inLf1(lf1, wort) {
  if (lf1.includes(wort)) return true
  const woerter = lf1.split(/[^\p{L}]+/u)
  for (let k = 4; k <= wort.length - 4; k++) {
    if (lf1.includes(`${wort.slice(0, k)}-`) && woerter.some((w) => w.length > wort.length - k && w.endsWith(wort.slice(k)))) return true
  }
  return false
}

/**
 * HARTE REGEL Heft 12 (Entscheid Pietro 03.12.2026): Lernende lesen Quellen und Lehrmittel online — kein
 * «markieren / unterstreichen / anstreichen / hervorheben» bezogen auf Quelle, Artikel, Text, Lehrmittel oder
 * das Lesen. Ersatz: «notieren Sie die Absatznummer / Stelle», «schreiben Sie das Stichwort heraus», «halten
 * Sie die Seite fest». Erlaubt bleibt das Markieren im EIGENEN Produkt (Landkarte, Budget, Übersicht …): Ein Satz,
 * der ein Wort des eigenen Produkts nennt (EIGENES_PRODUKT), gilt nicht als Verstoss.
 */
const MARKIEREN = /markier|unterstreich|anstreich|hervorheb/i
const MARKIEREN_QUELLE = /quelle|artikel|\btext|lehrmittel|\blesen\b|\blies|gelesen|liest|beitrag|absatz|abschnitt|kapitel|\bstelle|\bseite|\bS\. ?\d/i
const EIGENES_PRODUKT = /zielkonflikt|landkarte|budget|übersicht|eintrag|einträge|\bposten|legende|symbol|plakat|skizze|\beigen/i
function markierenSaetze(text) {
  return String(text ?? '').split(/(?<=[.!?])\s+(?=[A-ZÄÖÜ«"„])|\n/).filter((x) => MARKIEREN.test(x) && MARKIEREN_QUELLE.test(x) && !EIGENES_PRODUKT.test(x))
}
function markierenPruefen(datei, pfad, text) {
  for (const satz of markierenSaetze(text)) {
    add('regel', 'ERR_V42_MARKIEREN', datei, pfad, `${H12} (Entscheid 03.12.2026)`, `«${kurz(satz.trim())}»`, 'kein Markieren/Unterstreichen von Quelle oder Lehrmittel — «notieren Sie die Absatznummer / Stelle», «schreiben Sie das Stichwort heraus», «halten Sie die Seite fest»')
  }
}
/** Alle Texte einer Heft-12-Einheit, die die Lernenden sehen (ohne Lösungen und Erwartungen der Lehrperson). */
function markierenWalk(datei, wert, pfad) {
  if (typeof wert === 'string') return markierenPruefen(datei, pfad, wert)
  if (Array.isArray(wert)) return wert.forEach((x, i) => markierenWalk(datei, x, `${pfad}[${i}]`))
  if (wert && typeof wert === 'object') {
    for (const [k, v] of Object.entries(wert)) {
      if (/^(loesung|loesung_zeilen|loesungsbild|erwartung|erwartungshorizont|hinweis_lp|lehrperson|begleiter)/.test(k)) continue
      markierenWalk(datei, v, pfad ? `${pfad}.${k}` : k)
    }
  }
}
/** Die Anzeige einer Methodenkarte im Heft 12: Kurzform, Merksatz, Lehrmittel-Hinweis, Fehler, Beispiel und Übertragung. */
function markierenKarte(datei, pfad, k, ref) {
  const teile = [
    ['name', k.name], ['fuer', ref.fuer ?? k.fuer], ['tun', ref.tun],
    ['kurz.merk', k.kurz?.merk ?? k.merk], ['kurz.lesen', k.kurz?.lesen ?? k.lesen], ['fehler', k.fehler],
    ['kurz.beispiel', ref.kurz_beispiel ?? k.kurz?.beispiel],
    ...(k.kurz?.schritte ?? []).map((t, i) => [`kurz.schritte[${i}]`, t]),
    ...(k.quelle === 'hko' ? (k.schritte ?? []).map((t, i) => [`schritte[${i}]`, t]) : []),
    ...(k.beispiel ?? []).map((t, i) => [`beispiel[${i}]`, t]),
  ]
  for (const [feld, text] of teile) markierenPruefen(`methoden/${ref.ref}.json`, `${feld} (angezeigt bei ${datei} › ${pfad})`, text)
}

/** Heft 12 (§13.1–13.5): gleiche Form in A und B, Karten mit Kurzform ≤ 50 Wörter, Wörter bei LF1, Brücke. */
function regelHeft12(hefte) {
  const formen = new Set(Object.values(hefte).map((s) => s?.heft_form ?? '8'))
  if (formen.size > 1) {
    for (const [L, sit] of Object.entries(hefte)) add('regel', 'ERR_V42_HEFTFORM', `herausforderung_${L}.json`, 'heft_form', H12, zeige(sit.heft_form), 'in A und B gleich')
  }
  for (const [L, sit] of Object.entries(hefte)) {
    if (!istZwoelf(sit)) continue
    const datei = `herausforderung_${L}.json`
    markierenWalk(datei, sit, '')
    const karteRef = (pfad, ref) => {
      if (!ref) return add('regel', 'ERR_V42_KARTE', datei, pfad, `${H12} §13.1`, 'fehlt', 'MethodeRef mit ref und fuer')
      const k = pruefeRef('methode', ref.ref, datei, `${pfad}.ref`)
      if (!k) return
      if (!Array.isArray(k?.kurz?.schritte) || !k.kurz.schritte.length) {
        add('regel', 'ERR_V42_KARTE_KURZ', `methoden/${ref.ref}.json`, 'kurz', `${H12} §13.5`, 'keine Kurzform', 'kurz.schritte (3–5) und kurz.beispiel')
        return
      }
      markierenKarte(datei, pfad, k, ref)
      const w = kurzWoerter(k, ref)
      if (w > 50) add('regel', 'ERR_V42_KARTE_KURZ', ref.kurz_beispiel ? datei : `methoden/${ref.ref}.json`, ref.kurz_beispiel ? `${pfad}.kurz_beispiel` : 'kurz', `${H12} §13.5`, `${w} Wörter`, '≤ 50 Wörter')
    }
    for (const f of ['lf1', 'lf2', 'produkt']) karteRef(`karten.${f}`, sit.karten?.[f])
    for (const [key, spur] of Object.entries(sit.spuren ?? {})) {
      for (const f of ['lf3', 'lf4']) karteRef(`spuren.${key}.karten.${f}`, spur?.karten?.[f] ?? sit.karten?.[f])
      anzahl(datei, `spuren.${key}.bruecke`, spur?.bruecke, 2, 3)
      if (key === 'mit_medien') anzahl(datei, 'spuren.mit_medien.woerter_quelle', spur?.woerter_quelle, 3, 4)
      const lf3 = (spur?.leitfragen ?? []).find((l) => l?.nr === 3)
      if (lf3) {
        max(datei, `spuren.${key}.leitfragen[LF3].auftrag`, lf3.auftrag, 220)
        ;(lf3.fragen ?? []).forEach((f, i) => max(datei, `spuren.${key}.leitfragen[LF3].fragen[${i}]`, f, 220))
      }
    }
    // «Wörter für diese Seite» sind Stolperwörter — nie ein Begriff, den LF1 erklären lässt.
    anzahl(datei, 'woerter_lf1', sit.woerter_lf1, 3, 4)
    const lf1 = String((sit.leitfragen ?? []).find((l) => l?.nr === 1)?.text ?? '').toLowerCase()
    ;(sit.woerter_lf1 ?? []).forEach((w, i) => {
      const wort = String(w?.wort ?? '').toLowerCase().trim()
      if (!wort || !istText(w?.erklaerung)) add('regel', 'ERR_V42_WOERTER_LF1', datei, `woerter_lf1[${i}]`, `${H12} §13.1`, zeige(w), 'wort und erklaerung gesetzt')
      else if (inLf1(lf1, wort)) add('regel', 'ERR_V42_WOERTER_LF1', datei, `woerter_lf1[${i}].wort`, `${H12} §13.1`, `«${w.wort}» steht in LF1`, 'kein Begriff, den LF1 erklären lässt')
    })
  }
}

/** Nr. 4: keine Ohne-Medien-Spur, wenn Rezeption muendlich/audiovisuell verlangt ist. */
function regel4(datei, sit, L, prinzip) {
  if (!SPUR_KEYS.some((k) => sit.spuren?.[k])) {
    add('regel', 'ERR_V42_R4', datei, 'spuren', R(4), 'keine Spur', 'ohne_medien und/oder mit_medien')
    return
  }
  const modi = [...new Set([...(sit.nrlp?.sprachmodi ?? []), ...(prinzip?.modi_pro_heft?.[L] ?? [])])]
  const verlangt = modi.filter((m) => /^Rezeption\s+(m[uü]ndlich|audiovisuell)/i.test(m))
  if (verlangt.length && sit.spuren.ohne_medien) {
    add('regel', 'ERR_V42_R4', datei, 'spuren.ohne_medien', R(4), `Spur vorhanden, Heft verlangt «${verlangt.join('», «')}»`, 'keine Spur ohne_medien')
  }
}

const polTyp = (sit, key) => polLf(sit?.spuren?.[key]?.leitfragen)?.pol_typ

/** Nr. 5: Pol-Typ A ≠ B je Spur; lehrmittel_quelle / quelle_quelle nur in der Medien-Spur. */
function regel5(hefte) {
  for (const [L, sit] of Object.entries(hefte)) {
    for (const key of SPUR_KEYS) {
      const t = polTyp(sit, key)
      if (!istText(t)) continue
      const i = sit.spuren[key].leitfragen.indexOf(polLf(sit.spuren[key].leitfragen))
      const p = `spuren.${key}.leitfragen[${i}].pol_typ`
      if (!POL_TYPEN.includes(t)) add('regel', 'ERR_V42_R5', `herausforderung_${L}.json`, p, `${R(5)} / §6.1`, `"${t}"`, POL_TYPEN.join(' | '))
      if (key === 'ohne_medien' && NUR_MEDIEN.includes(t)) {
        add('regel', 'ERR_V42_R5', `herausforderung_${L}.json`, p, R(5), `"${t}" in Spur ohne_medien`, 'lehrmittel_quelle / quelle_quelle nur in mit_medien')
      }
    }
  }
  for (const key of SPUR_KEYS) {
    const a = polTyp(hefte.A, key)
    const b = polTyp(hefte.B, key)
    if (istText(a) && a === b) {
      add('regel', 'ERR_V42_R5', 'herausforderung_A.json + herausforderung_B.json', `spuren.${key} › LF4.pol_typ`, R(5), `A = B = "${a}"`, 'A ≠ B innerhalb derselben Spur')
    }
  }
}

/** Nr. 6 (Wortlaut): Name, Dimension und vier Stufen zeichengenau aus kn.rubrik_shared. */
function wortlaut(datei, basis, liste, knKriterien, stufenFrei = false) {
  ;(liste ?? []).forEach((k, i) => {
    const p = `${basis}[${i}]`
    const kn = knKriterien.find((x) => x.name === k?.kn_kriterium)
    if (!kn) {
      add('regel', 'ERR_V42_R6', datei, `${p}.kn_kriterium`, R(6), zeige(k?.kn_kriterium), `ein Name aus kn.rubrik_shared.kriterien: ${knKriterien.map((x) => `«${x.name}»`).join(', ')}`)
      return
    }
    if (k.dimension !== kn.dimension) add('regel', 'ERR_V42_R6', datei, `${p}.dimension`, R(6), zeige(k.dimension), `"${kn.dimension}" (KN)`)
    const soll = kn.stufen ?? []
    const ist = Array.isArray(k.stufen) ? k.stufen : []
    if (ist.length !== 4) add('regel', 'ERR_V42_R6', datei, `${p}.stufen`, R(6), `${ist.length} Stufen`, '4 Stufen')
    // Heft 12 (Pietro 03.12.2026): Die Hefte legen den KN nicht fest. Name, Dimension und vier Stufen wie im KN,
    // den Text der Stufen formuliert das Heft mit eigenen Begriffen (R-KN3). Der Auftragsbogen bleibt zeichengenau.
    if (stufenFrei) return
    for (let j = 0; j < Math.max(ist.length, soll.length); j++) {
      if (ist[j] !== soll[j]) {
        add('regel', 'ERR_V42_R6', datei, `${p}.stufen[${j}]`, `${R(6)} Wortlaut`, `«${kurz(ist[j] ?? '—', 70)}»`, `«${kurz(soll[j] ?? '—', 70)}» (kn.rubrik_shared, zeichengenau)`)
      }
    }
  })
}

function regel6(hefte, set, kn) {
  const knKriterien = kn?.rubrik_shared?.kriterien
  if (!Array.isArray(knKriterien) || !knKriterien.length) {
    add('regel', 'ERR_V42_R6', 'kn.json', 'rubrik_shared.kriterien', R(6), 'fehlt', 'Liste der KN-Kriterien')
    return
  }
  const alle = new Set()
  for (const [L, sit] of Object.entries(hefte)) {
    const datei = `herausforderung_${L}.json`
    const fk = Array.isArray(sit.feedback_kriterien) ? sit.feedback_kriterien : []
    const dim = (k) => knKriterien.find((x) => x.name === k?.kn_kriterium)?.dimension ?? k?.dimension
    const suk = fk.filter((k) => dim(k) === 'SuK').length
    const ges = fk.filter((k) => dim(k) === 'Ges').length
    if (fk.length !== 2 || suk !== 1 || ges !== 1) {
      add('regel', 'ERR_V42_R6', datei, 'feedback_kriterien', R(6), `${fk.length} Kriterien (${suk} SuK, ${ges} Ges)`, 'genau 2 (1 SuK + 1 Ges)')
    }
    fk.forEach((k) => alle.add(k?.kn_kriterium))
    wortlaut(datei, 'feedback_kriterien', fk, knKriterien, istZwoelf(sit))
  }
  if (hefte.A && hefte.B) {
    const fehlt = knKriterien.map((k) => k.name).filter((n) => !alle.has(n))
    if (fehlt.length) {
      add('regel', 'ERR_V42_R6', 'herausforderung_A.json + herausforderung_B.json', 'feedback_kriterien', R(6), `A ∪ B ohne ${fehlt.map((x) => `«${x}»`).join(', ')}`, `alle ${knKriterien.length} KN-Kriterien`)
    }
  }
  if (set) {
    const fk = Array.isArray(set.gemeinsamer_auftrag?.feedback_kriterien) ? set.gemeinsamer_auftrag.feedback_kriterien : []
    const namen = new Set(fk.map((k) => k?.kn_kriterium))
    const fehlt = knKriterien.map((k) => k.name).filter((n) => !namen.has(n))
    if (fk.length !== knKriterien.length || fehlt.length) {
      add('regel', 'ERR_V42_R6', 'set.json', 'gemeinsamer_auftrag.feedback_kriterien', R(6), `${fk.length} Kriterien${fehlt.length ? `, es fehlt ${fehlt.map((x) => `«${x}»`).join(', ')}` : ''}`, `alle ${knKriterien.length} KN-Kriterien`)
    }
    wortlaut('set.json', 'gemeinsamer_auftrag.feedback_kriterien', fk, knKriterien)
  }
}

/**
 * Produkt als Bild (E17): drei Blöcke nebeneinander, Liste oder Tabelle. Das Beispielbild
 * steht im Heft auf S. 6 und ist darum enger als das Blatt im Dokument «Lösungen» der Lehrperson.
 */
// Budgets der Blockarten `text` und `wechsel` (E26), gemessen am gerenderten Blatt
// (messen-v42.mjs fuer das HTML, Seitenzahl in Word fuer das .docx; Gold-Einheit als Traeger,
// je das engere der beiden Hefte und das engere der beiden Formate): `klein` = Heft
// S. 6 unter den Methodenkarten, `gross` = Dokument «Lösungen». Zeichen zaehlen je Block,
// ueber alle Absaetze bzw. Beitraege. Die Spalten sind bei drei Bloecken schmaler als bei
// zwei — darum je Blockzahl eine Grenze. Gemessen an Blaettern mit lauter gleichen Bloecken;
// ein gemischtes Blatt (Text neben Tabelle) zusaetzlich mit messen-v42.mjs pruefen.
const PB_E26 = {
  klein: {
    2: { absaetze: 4, textZeichen: 520, beitraege: 5, wechselZeichen: 360 },
    3: { absaetze: 3, textZeichen: 320, beitraege: 5, wechselZeichen: 180 },
  },
  gross: {
    2: { absaetze: 5, textZeichen: 1100, beitraege: 8, wechselZeichen: 550 },
    3: { absaetze: 5, textZeichen: 750, beitraege: 6, wechselZeichen: 240 },
  },
}
/** Sprecher der Wechselrede: die Spalte ist so breit wie der laengste Name. */
const PB_WER = 12

/**
 * Grafische Blockarten (02.12.2026): Form minimal pruefen. Grenzen aus dem Heft-12-S.-8-Mass
 * (eine Grafik ueber die ganze Breite): Netz ≤ 10 Knoten, Balken ≤ 12 Posten, Waage ≤ 4 Punkte
 * je Seite, Ablauf ≤ 6 Schritte. Marken muessen ein key aus legende sein.
 */
function grafikBlock(datei, pfad, b, keys) {
  const marken = []
  const istZahl = (n) => typeof n === 'number' && Number.isFinite(n)
  if (b?.netz !== undefined) {
    const n = b.netz
    if (!n || !istText(n.zentrum) || !Array.isArray(n.knoten)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.netz`, 'Produktbild', kurz(zeige(n), 80), 'zentrum (Text) und knoten[] mit text')
    else {
      max(datei, `${pfad}.netz.zentrum`, n.zentrum, 40)
      anzahl(datei, `${pfad}.netz.knoten`, n.knoten, 3, 10, 'Knoten')
      anzahl(datei, `${pfad}.netz.gruppen`, n.gruppen, 0, 2)
      const gk = new Set((n.gruppen ?? []).map((g) => g?.key))
      n.knoten.forEach((k, j) => {
        if (!istText(k?.text)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.netz.knoten[${j}].text`, 'Produktbild', zeige(k?.text), 'Text')
        max(datei, `${pfad}.netz.knoten[${j}].text`, k?.text, 60)
        max(datei, `${pfad}.netz.knoten[${j}].kante`, k?.kante, 32)
        if (k?.gruppe !== undefined && gk.size && !gk.has(k.gruppe)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.netz.knoten[${j}].gruppe`, 'Produktbild', zeige(k.gruppe), 'ein key aus netz.gruppen')
        marken.push([`netz.knoten[${j}]`, k?.marke])
      })
    }
  }
  if (b?.balken !== undefined) {
    const x = b.balken
    if (!x || !Array.isArray(x.posten) || !x.posten.every((p) => istText(p?.text) && istZahl(p?.betrag) && (p.vorher === undefined || istZahl(p.vorher)))) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.balken.posten`, 'Produktbild', kurz(zeige(x?.posten), 80), 'posten[] mit text und betrag (Zahl; Einnahmen positiv, Ausgaben negativ), vorher optional Zahl')
    else {
      anzahl(datei, `${pfad}.balken.posten`, x.posten, 2, 12, 'Posten')
      const gk = new Set((x.gruppen ?? []).map((g) => g?.key))
      x.posten.forEach((p, j) => {
        max(datei, `${pfad}.balken.posten[${j}].text`, p.text, 30)
        if (p.gruppe !== undefined && !gk.has(p.gruppe)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.balken.posten[${j}].gruppe`, 'Produktbild', zeige(p.gruppe), 'ein key aus balken.gruppen')
        marken.push([`balken.posten[${j}]`, p.marke])
      })
    }
  }
  if (b?.waage !== undefined) {
    const w = b.waage
    const seite = (s) => s && istText(s.titel) && Array.isArray(s.punkte) && s.punkte.every((p) => istText(p?.text) && (p.gewicht === undefined || [1, 2, 3].includes(p.gewicht)))
    if (!w || !seite(w.links) || !seite(w.rechts) || !istText(w.entscheid)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.waage`, 'Produktbild', kurz(zeige(w), 80), 'links/rechts mit titel und punkte[] (gewicht 1–3), entscheid')
    else {
      for (const k of ['links', 'rechts']) {
        anzahl(datei, `${pfad}.waage.${k}.punkte`, w[k].punkte, 1, 4, 'Punkte')
        w[k].punkte.forEach((p, j) => { max(datei, `${pfad}.waage.${k}.punkte[${j}].text`, p.text, 70); marken.push([`waage.${k}.punkte[${j}]`, p.marke]) })
      }
      max(datei, `${pfad}.waage.entscheid`, w.entscheid, 160)
    }
  }
  if (b?.ablauf !== undefined) {
    const a = b.ablauf
    if (!Array.isArray(a) || !a.every((s) => istText(s?.text))) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.ablauf`, 'Produktbild', kurz(zeige(a), 80), 'Liste von Schritten mit text')
    else {
      anzahl(datei, `${pfad}.ablauf`, a, 2, 6, 'Schritte')
      a.forEach((s, j) => { max(datei, `${pfad}.ablauf[${j}].text`, s.text, 70); max(datei, `${pfad}.ablauf[${j}].zeit`, s.zeit, 14); marken.push([`ablauf[${j}]`, s.marke]) })
    }
  }
  if (b?.kommunikation !== undefined) {
    // Digitale Kommunikation (05.12.2026, references/produktbild.md): chat · mail · forum.
    const k = b.kommunikation
    const p0 = `${pfad}.kommunikation`
    if (!k || !['chat', 'mail', 'forum'].includes(k.variante)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${p0}.variante`, 'Produktbild', zeige(k?.variante), '"chat", "mail" oder "forum"')
    else if (k.variante === 'mail') {
      const m = k.mail
      if (!m || !istText(m.an) || !istText(m.betreff) || !Array.isArray(m.text) || !m.text.every(istText)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${p0}.mail`, 'Produktbild', kurz(zeige(m), 80), 'mail mit an, betreff (Text) und text[] (Absaetze); cc optional')
      else {
        max(datei, `${p0}.mail.an`, m.an, 60)
        max(datei, `${p0}.mail.cc`, m.cc, 60)
        max(datei, `${p0}.mail.betreff`, m.betreff, 70)
        anzahl(datei, `${p0}.mail.text`, m.text, 1, 4, 'Absaetze')
        const summe = m.text.reduce((n, t) => n + len(t), 0)
        if (summe > 420) add('budget', 'ERR_V42_BUDGET', datei, `${p0}.mail.text (alle Absaetze)`, B, `${summe} Zeichen`, '≤ 420 Zeichen')
        marken.push(['kommunikation.mail', m.marke])
      }
      if (k.raeume !== undefined) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${p0}.raeume`, 'Produktbild', 'gesetzt', 'bei variante "mail" keine raeume')
    } else {
      const r = k.raeume
      const forum = k.variante === 'forum'
      if (!Array.isArray(r) || !r.every((x) => istText(x?.name) && Array.isArray(x?.nachrichten) && x.nachrichten.every((n) => istText(n?.wer) && istText(n?.text) && (n.seite === undefined || ['links', 'rechts'].includes(n.seite)))) || r.some((x) => x.mitglieder !== undefined && !(Number.isInteger(x.mitglieder) && x.mitglieder >= 2))) {
        add('regel', 'ERR_V42_PRODUKTBILD', datei, `${p0}.raeume`, 'Produktbild', kurz(zeige(r), 80), 'raeume[] mit name, mitglieder (ganze Zahl ≥ 2, optional) und nachrichten[] mit wer, text, seite links/rechts (optional)')
      } else {
        anzahl(datei, `${p0}.raeume`, r, 1, forum ? 1 : 2, 'Raeume')
        let gesamt = 0
        r.forEach((x, i) => {
          max(datei, `${p0}.raeume[${i}].name`, x.name, 28)
          anzahl(datei, `${p0}.raeume[${i}].nachrichten`, x.nachrichten, 1, forum ? 5 : 6, 'Nachrichten')
          x.nachrichten.forEach((n, j) => {
            max(datei, `${p0}.raeume[${i}].nachrichten[${j}].wer`, n.wer, PB_WER)
            max(datei, `${p0}.raeume[${i}].nachrichten[${j}].text`, n.text, 100)
            marken.push([`kommunikation.raeume[${i}].nachrichten[${j}]`, n.marke])
            gesamt++
          })
        })
        if (gesamt > 8) add('budget', 'ERR_V42_BUDGET', datei, `${p0}.raeume (alle Nachrichten)`, B, `${gesamt} Nachrichten`, '≤ 8 Nachrichten je Block')
      }
      if (k.mail !== undefined) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${p0}.mail`, 'Produktbild', 'gesetzt', `bei variante "${k.variante}" kein mail`)
    }
  }
  for (const [wo, m] of marken) {
    if (m && !keys.has(m)) add('regel', 'ERR_V42_PRODUKTBILD', datei, `${pfad}.${wo}.marke`, 'Entscheid E17', zeige(m), 'ein key aus legende')
  }
}

function budgetProduktBild(datei, basis, bild, grenze) {
  if (!bild) {
    add('regel', 'ERR_V42_PRODUKTBILD', datei, basis, 'Entscheid E17', 'fehlt', 'vorhanden (Beispiel im Heft und Blatt im Dokument «Lösungen»)')
    return
  }
  max(datei, `${basis}.titel`, bild.titel, 90)
  anzahl(datei, `${basis}.legende`, bild.legende, 0, 3)
  ;(bild.legende ?? []).forEach((l, i) => max(datei, `${basis}.legende[${i}].text`, l?.text, 28))
  const keys = new Set((bild.legende ?? []).map((l) => l?.key))
  anzahl(datei, `${basis}.bloecke`, bild.bloecke, 2, 3, 'Bloecke')
  // Grafische Bloecke stehen ueber die ganze Breite; nebeneinander stehen nur die Textbloecke.
  const textBloecke = (bild.bloecke ?? []).filter((b) => !['netz', 'balken', 'waage', 'ablauf', 'kommunikation'].some((k) => b?.[k] !== undefined)).length
  const e26 = grenze.e26[textBloecke <= 2 ? 2 : 3]
  ;(bild.bloecke ?? []).forEach((b, i) => {
    max(datei, `${basis}.bloecke[${i}].titel`, b?.titel, 32)
    anzahl(datei, `${basis}.bloecke[${i}].eintraege`, b?.eintraege, 0, grenze.eintraege)
    ;(b?.eintraege ?? []).forEach((e, j) => {
      max(datei, `${basis}.bloecke[${i}].eintraege[${j}].text`, e?.text, grenze.text)
      max(datei, `${basis}.bloecke[${i}].eintraege[${j}].notiz`, e?.notiz, 60)
    })
    anzahl(datei, `${basis}.bloecke[${i}].zeilen`, b?.zeilen, 0, 12, 'Zeilen')
    ;(b?.zeilen ?? []).forEach((z, j) => max(datei, `${basis}.bloecke[${i}].zeilen[${j}].zellen[0]`, z?.zellen?.[0], 30))
    // E26: genau eine Blockart je Block.
    const voll = (x) => Array.isArray(x) && x.length > 0
    const arten = [
      voll(b?.eintraege) && 'eintraege', (voll(b?.kopf) || voll(b?.zeilen)) && 'kopf/zeilen',
      b?.text !== undefined && 'text', b?.wechsel !== undefined && 'wechsel',
      // Grafische Blockarten (02.12.2026, references/produktbild.md der Skill)
      b?.netz !== undefined && 'netz', b?.balken !== undefined && 'balken',
      b?.waage !== undefined && 'waage', b?.ablauf !== undefined && 'ablauf',
      b?.kommunikation !== undefined && 'kommunikation',
    ].filter(Boolean)
    if (arten.length !== 1) {
      add('regel', 'ERR_V42_PRODUKTBILD', datei, `${basis}.bloecke[${i}]`, 'Entscheid E26', arten.length ? `${arten.length} Blockarten (${arten.join(' + ')})` : 'keine Blockart', 'genau eine von eintraege · kopf/zeilen · text · wechsel · netz · balken · waage · ablauf · kommunikation')
    }
    grafikBlock(datei, `${basis}.bloecke[${i}]`, b, keys)
    if (b?.text !== undefined) {
      const pfad = `${basis}.bloecke[${i}].text`
      if (!Array.isArray(b.text) || !b.text.every(istText)) add('regel', 'ERR_V42_PRODUKTBILD', datei, pfad, 'Entscheid E26', zeige(b.text), 'Liste nicht-leerer Absaetze')
      else {
        anzahl(datei, pfad, b.text, 1, e26.absaetze, 'Absaetze')
        const summe = b.text.reduce((n, t) => n + len(t), 0)
        if (summe > e26.textZeichen) add('budget', 'ERR_V42_BUDGET', datei, `${pfad} (alle Absaetze)`, B, `${summe} Zeichen`, `≤ ${e26.textZeichen} Zeichen je Block`)
      }
    }
    if (b?.wechsel !== undefined) {
      const pfad = `${basis}.bloecke[${i}].wechsel`
      if (!Array.isArray(b.wechsel) || !b.wechsel.every((w) => istText(w?.wer) && istText(w?.text))) add('regel', 'ERR_V42_PRODUKTBILD', datei, pfad, 'Entscheid E26', kurz(zeige(b.wechsel), 80), 'Liste von Beitraegen mit wer und text')
      else {
        anzahl(datei, pfad, b.wechsel, 2, e26.beitraege, 'Beitraege')
        b.wechsel.forEach((w, j) => max(datei, `${pfad}[${j}].wer`, w.wer, PB_WER))
        const summe = b.wechsel.reduce((n, w) => n + len(w.text), 0)
        if (summe > e26.wechselZeichen) add('budget', 'ERR_V42_BUDGET', datei, `${pfad} (alle Beitraege)`, B, `${summe} Zeichen`, `≤ ${e26.wechselZeichen} Zeichen je Block`)
      }
    }
    for (const [liste, name] of [[b?.eintraege, 'eintraege'], [b?.zeilen, 'zeilen'], [Array.isArray(b?.wechsel) ? b.wechsel : [], 'wechsel']]) {
      ;(liste ?? []).forEach((e, j) => {
        if (e?.marke && !keys.has(e.marke)) {
          add('regel', 'ERR_V42_PRODUKTBILD', datei, `${basis}.bloecke[${i}].${name}[${j}].marke`, 'Entscheid E17', zeige(e.marke), 'ein key aus legende')
        }
      })
    }
  })
}

/**
 * Rollenkarten (Entscheid Pietro 05.12.2026, references/datenvertrag.md): falsche Form = Fehler;
 * interaktives Produkt ohne `rollen` = Warnung (Bestand bleibt gruen), gesammelt fuer die Rollout-Liste.
 */
const rollenWarnungen = []
function regelRollen(datei, sit, L) {
  const hp = sit?.handlungsprodukt ?? {}
  for (const f of rollenFormfehler(hp.rollen)) add('regel', 'ERR_V42_ROLLEN', datei, f.pfad, 'Rollenkarten', f.ist, f.soll)
  if (Array.isArray(hp.rollen)) {
    hp.rollen.forEach((k, i) => {
      for (const f of ROLLEN_TEXTFELDER) max(datei, `handlungsprodukt.rollen[${i}].${f}`, k?.[f], ROLLEN_MAX[f])
      if (typeof k?.haltung === 'string') max(datei, `handlungsprodukt.rollen[${i}].haltung`, k.haltung, ROLLEN_MAX.haltung)
      ;(Array.isArray(k?.stolpersteine) ? k.stolpersteine : []).forEach((t, j) => max(datei, `handlungsprodukt.rollen[${i}].stolpersteine[${j}]`, t, ROLLEN_MAX.stolperstein))
      ;(Array.isArray(k?.satzanfaenge) ? k.satzanfaenge : []).forEach((t, j) => max(datei, `handlungsprodukt.rollen[${i}].satzanfaenge[${j}]`, t, ROLLEN_MAX.satzanfang))
    })
  }
  const treffer = interaktivTreffer(hp)
  if (treffer && hp.rollen === undefined) rollenWarnungen.push({ datei, heft: L, treffer, format: hp.format ?? '' })
}

/**
 * Glossar je Heft und Begriffsnetz (E17): Die Knoten der Mindmap sind Glossarbegriffe des
 * Hefts, die in beiden Spuren gelten; jeder solche Begriff ist auch ein Knoten.
 */
function regelGlossar(set, hefte) {
  const glossar = Array.isArray(set?.glossar) ? set.glossar : []
  glossar.forEach((g, i) => {
    max('set.json', `glossar[${i}].begriff`, g?.begriff, 25)
    max('set.json', `glossar[${i}].definition`, g?.definition, 90)
    if (typeof g?.beispielsatz === 'string') max('set.json', `glossar[${i}].beispielsatz`, g.beispielsatz, 200)
  })
  for (const [L, sit] of Object.entries(hefte)) {
    const kern = glossar.filter((g) => g?.heft === L && !g?.spur).map((g) => g.begriff)
    const knoten = (sit.mindmap_aeste ?? []).filter((a) => !a?.transfer).flatMap((a) => a?.punkte ?? [])
    if (!kern.length) add('regel', 'ERR_V42_GLOSSAR', 'set.json', 'glossar', 'Entscheid E17', `kein Eintrag für Heft ${L}`, 'Glossar je Heft')
    for (const k of knoten) {
      if (!kern.includes(k)) add('regel', 'ERR_V42_GLOSSAR', `herausforderung_${L}.json`, 'mindmap_aeste', 'Entscheid E17', `Knoten ${zeige(k)} steht nicht im Glossar von Heft ${L}`, 'jeder Knoten ist ein Glossarbegriff (ohne spur)')
    }
    for (const b of kern) {
      if (!knoten.includes(b)) add('regel', 'ERR_V42_GLOSSAR', 'set.json', 'glossar', 'Entscheid E17', `Begriff ${zeige(b)} (Heft ${L}) ist kein Knoten der Mindmap`, 'jeder Glossarbegriff ohne spur ist ein Knoten')
    }
    for (const spur of ['ohne_medien', 'mit_medien']) {
      anzahl('set.json', `glossar (Heft ${L}, nur ${spur})`, glossar.filter((g) => g?.heft === L && g?.spur === spur), 0, 2)
    }
  }
}

/**
 * Lösungen für alle Felder (E19): Das Dokument «Lösungen» der Lehrperson braucht je Heft
 * und Spur ein ausgefülltes Raster mit Befund, die Denkhilfe bzw. die Erwartungen zu den
 * Vertiefungen und eine Lösung des Abschlusses.
 */
function regelLoesungen(hefte) {
  const E = 'Entscheid E19'
  for (const [L, sit] of Object.entries(hefte)) {
    const datei = `herausforderung_${L}.json`
    for (const [key, spur] of Object.entries(sit.spuren ?? {})) {
      const basis = `spuren.${key}`
      if (istZwoelf(sit)) loesungFragen(datei, basis, spur)
      else {
      const lf3 = (spur?.leitfragen ?? []).find((l) => l?.antwortform === 'raster')
      const r = lf3?.raster ?? {}
      const zeilen = lf3?.loesung?.raster_zeilen
      const soll = Number(r.zeilen) || 0
      const spalten = (r.spalten ?? []).length || ((spur?.quellen ?? []).find((q) => q?.rolle === 'pflicht')?.raster?.spalten ?? []).length
      if (!Array.isArray(zeilen) || zeilen.length !== soll || zeilen.some((z) => !Array.isArray(z) || z.length !== spalten)) {
        add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.leitfragen[LF3].loesung.raster_zeilen`, E, Array.isArray(zeilen) ? `${zeilen.length} Zeilen` : 'fehlt', `${soll} Zeilen mit je ${spalten} Zellen`)
      } else if (Array.isArray(r.beispielzeile) && JSON.stringify(zeilen[0]) !== JSON.stringify(r.beispielzeile)) {
        add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.leitfragen[LF3].loesung.raster_zeilen[0]`, E, zeige(zeilen[0].join(' | ')), 'gleich wie raster.beispielzeile')
      }
      if (!istText(lf3?.loesung?.befund)) add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.leitfragen[LF3].loesung.befund`, E, 'fehlt', 'ein möglicher Befund')
      }
      const k = spur?.kasten_s4
      if (k?.typ === 'denkhilfe') {
        const n = (k.spalten ?? []).length
        const lz = k.loesung_zeilen
        if (!Array.isArray(lz) || !lz.length || lz.some((z) => !Array.isArray(z) || z.length !== n)) {
          add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.kasten_s4.loesung_zeilen`, E, Array.isArray(lz) ? `${lz.length} Zeilen` : 'fehlt', `mindestens 1 Zeile mit je ${n} Zellen`)
        }
      }
      ;(spur?.quellen ?? []).forEach((q, i) => {
        if (q?.rolle === 'vertiefung' && !istText(q.erwartung)) add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.quellen[${i}].erwartung`, E, 'fehlt', 'Erwartung zur Leitfrage der Vertiefung')
      })
      const eigene = sit.abschluss?.loesung?.eigene_knoten?.[key]
      if (!Array.isArray(eigene) || eigene.length !== 2) add('regel', 'ERR_V42_LOESUNG', datei, `abschluss.loesung.eigene_knoten.${key}`, E, zeige(eigene), '2 Begriffe für die leeren Knoten')
    }
    const lo = sit.abschluss?.loesung
    if (!lo) { add('regel', 'ERR_V42_LOESUNG', datei, 'abschluss.loesung', E, 'fehlt', 'vorhanden'); continue }
    const transferTitel = (sit.mindmap_aeste ?? []).find((a) => a?.transfer)?.titel
    const knoten = new Set((sit.mindmap_aeste ?? []).flatMap((a) => a?.punkte ?? []))
    const v = lo.verbindungen ?? []
    if (v.length < 5) add('regel', 'ERR_V42_LOESUNG', datei, 'abschluss.loesung.verbindungen', E, `${v.length} Verbindungen`, 'mindestens 5')
    if (!v.some((x) => x?.nach === transferTitel || x?.von === transferTitel)) add('regel', 'ERR_V42_LOESUNG', datei, 'abschluss.loesung.verbindungen', E, 'keine Verbindung zum Transfer-Feld', `eine zu ${zeige(transferTitel)}`)
    v.forEach((x, i) => {
      for (const ende of [x?.von, x?.nach]) {
        if (ende !== transferTitel && !knoten.has(ende)) add('regel', 'ERR_V42_LOESUNG', datei, `abschluss.loesung.verbindungen[${i}]`, E, zeige(ende), 'ein Knoten des Begriffsnetzes oder das Transfer-Feld')
      }
    })
    if (!istText(lo.transfer)) add('regel', 'ERR_V42_LOESUNG', datei, 'abschluss.loesung.transfer', E, 'fehlt', 'Eintrag für das Transfer-Feld')
    if ((lo.quercheck ?? []).length !== (sit.abschluss?.quercheck ?? []).length) add('regel', 'ERR_V42_LOESUNG', datei, 'abschluss.loesung.quercheck', E, `${(lo.quercheck ?? []).length} Antworten`, 'eine je Quer-Check-Frage')
    if ((lo.mitnahme ?? []).length !== (sit.abschluss?.mitnahme ?? []).length) add('regel', 'ERR_V42_LOESUNG', datei, 'abschluss.loesung.mitnahme', E, `${(lo.mitnahme ?? []).length} Einträge`, 'einer je Zeile')
  }
}

/** Heft 12 (§13.2, O7): Lösung zu LF3 je Frage statt Raster und Befund. */
function loesungFragen(datei, basis, spur) {
  const lf3 = (spur?.leitfragen ?? []).find((l) => l?.nr === 3)
  const zeilen = lf3?.loesung?.zeilen ?? []
  const labels = zeilen.map((z) => String(z?.label ?? '').trim())
  const soll = ['a)', 'b)', 'c) Beispiel', 'Gut, wenn']
  for (const l of soll) {
    if (!labels.includes(l)) add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.leitfragen[LF3].loesung.zeilen`, `${H12} O7`, `keine Zeile «${l}»`, `Zeilen ${soll.join(' · ')}`)
  }
  zeilen.forEach((z, i) => {
    if (!istText(z?.text)) add('regel', 'ERR_V42_LOESUNG', datei, `${basis}.leitfragen[LF3].loesung.zeilen[${i}].text`, `${H12} O7`, 'leer', 'Lösungstext')
  })
}

/** Nr. 7: Mindmap-Zentrum gleich in A und B; genau ein Transfer-Ast je Heft. */
function regel7(hefte) {
  const { A, B: Bh } = hefte
  if (A && Bh && A.mindmap_zentrum !== Bh.mindmap_zentrum) {
    add('regel', 'ERR_V42_R7', 'herausforderung_A.json + herausforderung_B.json', 'mindmap_zentrum', R(7), `A ${zeige(A.mindmap_zentrum)}, B ${zeige(Bh.mindmap_zentrum)}`, 'identisch in A und B')
  }
  for (const [L, sit] of Object.entries(hefte)) {
    const n = (sit.mindmap_aeste ?? []).filter((a) => a?.transfer === true).length
    if (n !== 1) add('regel', 'ERR_V42_R7', `herausforderung_${L}.json`, 'mindmap_aeste', R(7), `${n} Aeste mit transfer: true`, 'genau 1')
  }
}

/** Nr. 8: Sprachmodi des Auftrags = prinzip.modi_auftrag (als Menge); Interaktion schliesst Einzelarbeit aus. */
function regel8(set, prinzip) {
  const ga = set?.gemeinsamer_auftrag
  if (!ga) {
    if (set) add('regel', 'ERR_V42_R8', 'set.json', 'gemeinsamer_auftrag', R(8), 'fehlt', 'vorhanden')
    return
  }
  const ist = Array.isArray(ga.sprachmodi) ? ga.sprachmodi : []
  const soll = Array.isArray(prinzip?.modi_auftrag) ? prinzip.modi_auftrag : null
  if (!soll) {
    add('regel', 'ERR_V42_R8', 'prinzip.json', 'modi_auftrag', R(8), 'fehlt', 'Liste der Sprachmodi des Auftrags')
  } else {
    const a = [...new Set(ist)].sort()
    const b = [...new Set(soll)].sort()
    if (a.length !== b.length || a.some((x, i) => x !== b[i])) {
      add('regel', 'ERR_V42_R8', 'set.json', 'gemeinsamer_auftrag.sprachmodi', R(8), `[${ist.join(' · ')}]`, `= prinzip.modi_auftrag [${soll.join(' · ')}]`)
    }
  }
  const interaktion = ist.filter((m) => /^Interaktion/i.test(m))
  const einzel = (ga.sozialform?.zulaessig ?? []).filter((s) => /einzel/i.test(String(s)))
  if (interaktion.length && einzel.length) {
    add('regel', 'ERR_V42_R8', 'set.json', 'gemeinsamer_auftrag.sozialform.zulaessig', R(8), `enthaelt «${einzel.join('», «')}» bei «${interaktion.join('», «')}»`, 'keine Einzelarbeit')
  }
}

/**
 * Nr. 9, soweit ein Skript sie fassen kann: Lebensbereich und `kontext_ausschluss`
 * sind gefuehrt, und kein dort genannter Gegenstand von A/B steht im Text des
 * gemeinsamen Auftrags. Der KN-Fall laeuft ueber den Fall-Ausschluss (unten).
 * Ob die Lebensbereiche inhaltlich verschieden sind, bleibt ein Urteil.
 */
function regel9Kontext(set, fallBegriffe) {
  const ga = set?.gemeinsamer_auftrag
  if (!ga) return
  if (!istText(ga.lebensbereich)) add('regel', 'ERR_V42_R9', 'set.json', 'gemeinsamer_auftrag.lebensbereich', R(9), zeige(ga.lebensbereich), 'gesetzt')
  const ka = ga.kontext_ausschluss
  if (!Array.isArray(ka) || !ka.length) {
    add('regel', 'ERR_V42_R9', 'set.json', 'gemeinsamer_auftrag.kontext_ausschluss', R(9), zeige(ka), 'nicht-leere Liste')
    return
  }
  const begriffe = ka
    .flatMap((e) => String(e).replace(/\s*\([^)]*\)\s*$/, '').split(','))
    .map((s) => s.trim())
    .filter((s) => len(s) >= 4)
    .filter((s) => !fallBegriffe.some((f) => s.toLowerCase().includes(f)))
  const sichtbar = {
    titel: ga.titel, situation_text: ga.situation_text, zahlen_tabelle: ga.zahlen_tabelle, leitfrage: ga.leitfrage,
    mehrdeutigkeit: ga.mehrdeutigkeit, auftrag: ga.auftrag, schritte: ga.schritte, abgaben: ga.abgaben,
  }
  for (const [pfad, text] of strings(sichtbar, 'gemeinsamer_auftrag')) {
    const t = text.toLowerCase()
    const treffer = begriffe.filter((b) => t.includes(b.toLowerCase()))
    if (treffer.length) {
      add('regel', 'ERR_V42_R9', 'set.json', pfad, R(9), `nennt ${treffer.map((x) => `«${x}»`).join(', ')} (steht in kontext_ausschluss)`, 'kein Gegenstand von A/B im Auftrag')
    }
  }
}

/** Nr. 9, Fall-Ausschluss: kein Begriff des KN-Falls. `ausnahme(pfad)` nimmt Felder aus. */
function fallAusschluss(datei, wurzel, basis, begriffe, ausnahme) {
  for (const [pfad, text] of strings(wurzel, basis)) {
    if (ausnahme(pfad)) continue
    const t = text.toLowerCase()
    const treffer = begriffe.filter((b) => t.includes(b))
    if (treffer.length) {
      add('regel', 'ERR_V42_R9_FALL', datei, pfad, `${R(9)} Fall-Ausschluss`, `nennt ${treffer.map((x) => `«${x}»`).join(', ')}: «${kurz(text)}»`, 'kein Begriff des KN-Falls')
    }
  }
}

/** Ausnahmen beim Fall-Ausschluss: woertlicher KN-Wortlaut, das Ausschluss-Feld selbst, KN-Uebergabe. */
const FALL_AUSNAHME = (p) =>
  /(^|\.)feedback_kriterien\[\d+\]\.stufen\[\d+\]$/.test(p) ||
  /(^|\.)kontext_ausschluss(\[\d+\])?$/.test(p) ||
  /(^|\.)prinzip_handoff\.kn_aktivierung$/.test(p)

/** Platzhalter: genau die benannten Zeichenfolgen. */
const PLATZHALTER = ['[QUELLE SUCHEN', '[URL', '[JJJJ', '[HERAUSGEBER', 'verifizieren]', '[Beispiel aus', '[nach ', '[abhängig', '[Datum', '[Vier ']

function platzhalter(datei, wurzel) {
  for (const [pfad, text] of strings(wurzel)) {
    const treffer = PLATZHALTER.filter((m) => text.includes(m))
    if (treffer.length) add('platzhalter', 'ERR_V42_PLATZHALTER', datei, pfad, 'Platzhalter', `${treffer.map((m) => `«${m}»`).join(' + ')} in «${kurz(text)}»`, 'kein Platzhalter')
  }
}

/** Nr. 10, erster Teil: kein «ß». */
function eszett(datei, wurzel) {
  for (const [pfad, text] of strings(wurzel)) {
    if (text.includes('ß')) add('regel', 'ERR_V42_R10_ESZETT', datei, pfad, R(10), `«ß» in «${kurz(text)}»`, 'kein «ß»')
  }
}

/** Nr. 10, zweiter Teil: keine Volltexte — kein String-Feld einer Quellenkarte > 400 Zeichen. */
function regel10Volltext(id, k) {
  for (const [pfad, text] of strings(k)) {
    if (len(text) > 400) add('regel', 'ERR_V42_R10_VOLLTEXT', `quellen/${id}.json`, pfad, R(10), `${len(text)} Zeichen`, '≤ 400 Zeichen (kein Volltext im Repo)')
  }
}

// -------------------------------------------------------------------- Lauf

const set = lade('set.json')
const prinzip = lade('prinzip.json')
const kn = lade('kn.json')
const hefte = {}
for (const L of ['A', 'B']) {
  const sit = lade(`herausforderung_${L}.json`)
  if (sit) hefte[L] = sit
}

// Seit der Freigabe vom 05.10.2026 (E32) darf eine v4.2-Einheit publiziert sein. Dass ein
// frisch erzeugter Ordner «entwurf» trägt, erzwingt check-all unter --neu und --cloud.
// «archiviert» (E37) ist der dritte Status: eine abgelöste Einheit, nur für KT1 sichtbar.
if (set && !['entwurf', 'publiziert', 'archiviert'].includes(set.status)) {
  add('regel', 'ERR_V42_STATUS', 'set.json', 'status', 'E32/E37', zeige(set.status), '"entwurf", "publiziert" oder "archiviert"')
}

// Fall-Begriffe: aus dem Prinzip, plus Wortformen. Vergleich in Kleinbuchstaben.
const fallListe = prinzip?.hybrid_situation_spec?.fall_ausschluss_hefte_und_auftrag
if (prinzip && (!Array.isArray(fallListe) || !fallListe.length)) {
  add('regel', 'ERR_V42_R9', 'prinzip.json', 'hybrid_situation_spec.fall_ausschluss_hefte_und_auftrag', R(9), zeige(fallListe), 'Liste der Begriffe des KN-Falls')
}
const FALL_BEGRIFFE = [...new Set([
  ...(Array.isArray(fallListe) ? fallListe : []).map((s) => String(s).toLowerCase().trim()).filter(Boolean),
])]

/** Rolle, unter der eine Quellenkarte eingebunden ist (Budget, §5). Pflicht schlaegt Vertiefung. */
const rolleDerKarte = new Map()
const setzeRolle = (id, rolle) => {
  if (rolle && (!rolleDerKarte.has(id) || rolle === 'pflicht')) rolleDerKarte.set(id, rolle)
}

for (const [L, sit] of Object.entries(hefte)) {
  const datei = `herausforderung_${L}.json`

  if (sit.template !== TEMPLATE_V42) {
    add('regel', 'ERR_V42_TEMPLATE', datei, 'template', '§11.1', zeige(sit.template), `"${TEMPLATE_V42}"`)
  }

  regel1(datei, sit)
  stimmenPruefen(datei, sit)
  regel2(datei, sit)
  regel3(datei, sit)
  regel4(datei, sit, L, prinzip)
  regelRasterrest(datei, sit)
  regelRollen(datei, sit, L)

  // Methoden-Anker: genau 4 Eintraege, genau einer «__spur__», alle Refs als Karte.
  const methoden = Array.isArray(sit.methoden) ? sit.methoden : []
  if (methoden.length !== 4) add('regel', 'ERR_V42_METHODEN', datei, 'methoden', 'Methoden-Anker §3 S. 6', `${Array.isArray(sit.methoden) ? methoden.length : 'fehlt (0)'} Eintraege`, 'genau 4')
  const spurPlatz = methoden.filter((m) => m?.ref === '__spur__').length
  if (spurPlatz !== 1) add('regel', 'ERR_V42_METHODEN', datei, 'methoden', 'Methoden-Anker §4.1', `${spurPlatz} Eintraege mit ref "__spur__"`, 'genau 1')
  methoden.forEach((m, i) => {
    if (m?.ref !== '__spur__') pruefeRef('methode', m?.ref, datei, `methoden[${i}].ref`)
  })

  for (const key of SPUR_KEYS) {
    const spur = sit.spuren?.[key]
    if (!spur) continue
    const basis = `spuren.${key}`
    pruefeRef('methode', spur.methoden_ref_rezeption?.ref, datei, `${basis}.methoden_ref_rezeption.ref`)

    ;(Array.isArray(spur.quellen) ? spur.quellen : []).forEach((q, i) => {
      if (pruefeRef('quelle', q?.ref, datei, `${basis}.quellen[${i}].ref`)) setzeRolle(q.ref, q.rolle)
    })
    budgetSpur(datei, key, spur, istEba(sit))
  }

  // raster.quelle_ref und loesung.quelle_ref (wenn Quellen-ID) in Kern und Spuren.
  const lfMitPfad = [
    ...(sit.leitfragen ?? []).map((lf, i) => [`leitfragen[${i}]`, lf]),
    ...SPUR_KEYS.flatMap((key) => (sit.spuren?.[key]?.leitfragen ?? []).map((lf, i) => [`spuren.${key}.leitfragen[${i}]`, lf])),
  ]
  for (const [p, lf] of lfMitPfad) {
    if (lf?.raster?.quelle_ref !== undefined) pruefeRef('quelle', lf.raster.quelle_ref, datei, `${p}.raster.quelle_ref`)
    if (istQuellenId(lf?.loesung?.quelle_ref)) pruefeRef('quelle', lf.loesung.quelle_ref, datei, `${p}.loesung.quelle_ref`)
  }

  budgetKern(datei, sit)
  fallAusschluss(datei, sit, '', FALL_BEGRIFFE, FALL_AUSNAHME)
  // R-FALL / R-INVENTAR (Entscheid 05.12.2026): nur Warnungen, Bestand bleibt grün.
  fallWarnungen.push(...fallbezugWarnungen(sit, datei, ROOT))
}

// Ersatzketten: jede Karte mit ersatz_ref -> Ersatzkarte existiert, gleicher Typ ODER gleicher Sprachmodus.
for (const [id, k] of [...quellenDerEinheit]) {
  const gesehen = new Set([id])
  let cur = k
  let curId = id
  while (cur && cur.ersatz_ref != null && cur.ersatz_ref !== '') {
    const eid = cur.ersatz_ref
    if (gesehen.has(eid)) {
      add('regel', 'ERR_V42_ERSATZ', `quellen/${curId}.json`, 'ersatz_ref', '§5 Ersatzquelle', `Kette laeuft im Kreis (${eid})`, 'Kette ohne Kreis')
      break
    }
    gesehen.add(eid)
    const e = pruefeRef('quelle', eid, `quellen/${curId}.json`, 'ersatz_ref')
    if (!e) break
    if (e.typ !== cur.typ && e.sprachmodus !== cur.sprachmodus) {
      add('regel', 'ERR_V42_ERSATZ', `quellen/${eid}.json`, 'typ / sprachmodus', `${R(2)} Ersatzquelle`,
        `typ ${zeige(e.typ)}, sprachmodus ${zeige(e.sprachmodus)}`, `typ ${zeige(cur.typ)} ODER sprachmodus ${zeige(cur.sprachmodus)} (wie ${curId})`)
    }
    // Die Ersatzkarte tritt an die Stelle der Karte — gleiche Rolle, gleiche Grenzen.
    setzeRolle(eid, rolleDerKarte.get(curId))
    cur = e
    curId = eid
  }
}

regel5(hefte)
regel6(hefte, set, kn)
regel7(hefte)
regelGlossar(set, hefte)
regelLoesungen(hefte)
regelHeft12(hefte)
regel8(set, prinzip)
regel9Kontext(set, FALL_BEGRIFFE)

// Nachgetragen (E38): Stufentexte im KN — das Heft uebernimmt sie woertlich (Regel 6) und hat 120 Zeichen.
if (kn) (Array.isArray(kn.rubrik_shared?.kriterien) ? kn.rubrik_shared.kriterien : []).forEach((k, i) => (Array.isArray(k?.stufen) ? k.stufen : []).forEach((s, j) => { if (typeof s === 'string') nachgetragen('stufe', 'kn.json', `rubrik_shared.kriterien[${i}].stufen[${j}]`, len(s)) }))

if (set) {
  if (set.gemeinsamer_auftrag) budgetAuftrag(set.gemeinsamer_auftrag)
  regelAuftragProdukte(set.gemeinsamer_auftrag)
  fallAusschluss('set.json', set.gemeinsamer_auftrag ?? {}, 'gemeinsamer_auftrag', FALL_BEGRIFFE, FALL_AUSNAHME)
  fallAusschluss('set.json', set.glossar ?? [], 'glossar', FALL_BEGRIFFE, FALL_AUSNAHME)
}

// Platzhalter und Eszett: alle fuenf Dateien.
for (const [datei, obj] of [['herausforderung_A.json', hefte.A], ['herausforderung_B.json', hefte.B],
  ['set.json', set], ['prinzip.json', prinzip], ['kn.json', kn]]) {
  if (!obj) continue
  platzhalter(datei, obj)
  eszett(datei, obj)
}

for (const [id, k] of quellenDerEinheit) {
  const datei = `quellen/${id}.json`
  const rolle = rolleDerKarte.get(id)
  pflichtfelderKarte(id, k)
  budgetKarte(id, k, rolle)
  if (rolle) regel2Laenge(id, k, rolle)
  regel10Volltext(id, k)
  fallAusschluss(datei, k, '', FALL_BEGRIFFE, () => false)
  platzhalter(datei, k)
  eszett(datei, k)
}
for (const [id, k] of methodenDerEinheit) eszett(`methoden/${id}.json`, k)

// ----------------------------------------------------------------- Ausgabe

const KAT = [
  ['budget', '(a) Budget-Ueberlauf (§3.1)'],
  ['regel', '(b) Regelverstoss (§11.5, §11.4, §5, Methoden, Status, Template)'],
  ['platzhalter', '(c) Platzhalter und fehlende Karten/Dateien'],
]

console.log(`check-v42 · ${slug}`)
console.log('Pfade: Einheitsdateien relativ zu src/data/einheiten/<slug>/ · quellen/ = src/data/quellen/ · methoden/ = src/data/methoden/')
if (!existsSync(QUELLEN)) console.log('Hinweis: src/data/quellen/ existiert nicht — jede Quellen-Referenz ist eine fehlende Karte.')

for (const [kat, titel] of KAT) {
  const liste = befunde.filter((b) => b.kat === kat)
  console.log(`\n${titel} — ${liste.length}`)
  for (const b of liste) {
    console.log(`  ${b.code}  ${b.datei}${b.pfad ? ` › ${b.pfad}` : ''}  [${b.regel}]`)
    console.log(`      Ist: ${b.ist}  |  Soll: ${b.soll}`)
  }
}

if (hinweise.length) {
  console.log(`\nHinweise (nicht maschinell pruefbar, kein Befund) — ${hinweise.length}`)
  for (const h of hinweise) console.log(`  HINWEIS  ${h.datei}${h.pfad ? ` › ${h.pfad}` : ''}  — ${h.text}`)
}

if (warnungen.length) {
  console.log(`\nWarnungen (nachgetragene Budgets, E38 — kein Befund, Exit unveraendert) — ${warnungen.length}`)
  for (const w of warnungen) {
    console.log(`  WARN_V42_BUDGET  ${w.datei}${w.pfad ? ` › ${w.pfad}` : ''}  [${w.grund}]`)
    console.log(`      Ist: ${w.ist}  |  Soll: ${w.soll} — gemessen: ${w.gemessen}`)
  }
}

if (zuordnungsWarnungen.length) {
  console.log(`
Warnungen (Zuordnung der Hilfen, Heft 12 — kein Befund, Exit unveraendert) — ${zuordnungsWarnungen.length}`)
  for (const w of zuordnungsWarnungen) console.log(`  WARN_V42_HILFE_ZUORDNUNG  ${w.datei}${w.pfad ? ` › ${w.pfad}` : ''}  — ${w.text}`)
}

if (stimmenWarnungen.length) {
  console.log(`
Warnungen («Stimmen aus der Klasse», Heft 12 — kein Befund, Exit unveraendert) — ${stimmenWarnungen.length}`)
  for (const w of stimmenWarnungen) console.log(`  ${w.code}  ${w.datei} › ${w.pfad}  — ${w.text}`)
}

if (fallWarnungen.length) {
  console.log(`
Warnungen (Fallbezug und Inventar der Leitfragen, R-FALL / R-INVENTAR — kein Befund, Exit unveraendert) — ${fallWarnungen.length}`)
  for (const w of fallWarnungen) console.log(`  ${w.code}  ${w.datei} › ${w.pfad}  — ${w.text}`)
}

if (rollenWarnungen.length) {
  console.log(`
Warnungen (Rollenkarten — kein Befund, Exit unveraendert) — ${rollenWarnungen.length}`)
  for (const w of rollenWarnungen) console.log(`  WARN_V42_ROLLEN_FEHLEN  ${w.datei} › handlungsprodukt.rollen  — interaktives Produkt («${w.treffer}») ohne Rollenkarten`)
  console.log(`  Rollout-Liste: ${rollenWarnungen.map((w) => `${slug} Heft ${w.heft}`).join(' · ')} (alle Einheiten: node scripts/rollenkarten-rollout.mjs)`)
}

const proCode = {}
for (const b of befunde) proCode[b.code] = (proCode[b.code] ?? 0) + 1
console.log('')
for (const [code, n] of Object.entries(proCode).sort((a, b) => a[0].localeCompare(b[0]))) {
  console.log(`${String(n).padStart(4)}  ${code}`)
}
console.log(`\n${slug}: ${befunde.length} Befunde (${KAT.map(([k]) => befunde.filter((b) => b.kat === k).length).join(' / ')} in a / b / c).`)
process.exit(befunde.length ? 1 : 0)
