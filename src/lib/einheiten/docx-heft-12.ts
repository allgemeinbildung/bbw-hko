// docx-heft-12.ts — Heft 12 (`heft_form: "12"`) als Word, Seitenplan Fassung 4
// (docs/heft-12/PROJEKT.md §1). Spiegel von heft-v42/seiten-12.tsx — gleiche Folge,
// gleiche Texte. Baut auf den Bausteinen der 8-Seiten-Builder auf; deren Ausgabe bleibt
// unverändert. Wo ein Baustein mehr zeigt als die 12-Seiten-Form will, bekommt er eine
// reduzierte Kopie von `sit` (z. B. Kriterien ohne Indikator), nie einen neuen Schalter.

import { AlignmentType, LeaderType, Tab, TabStopType, Paragraph, TextRun, Table, TableRow, TableCell, BorderStyle, LineRuleType, ShadingType, WidthType, HeightRule, VerticalAlign } from 'docx'
import type { Fundzeilen, Leitfrage, Methode, SituationJson } from './types'
import { COLOR, kaestchen, kaestchenStil, p, spacer, tcell } from './docx-primitives'
import { KAESTCHEN_MM, karoFeld } from './docx-raster'
import { gross, kastenDocx, seitenKopfDocx, type HeftDocxKontext, type HeftSeiteDocx } from './docx-heft-v42-gemeinsam'
import { kasten, kompetenzen, mini, pflichtQuelle, schluss, seite1Docx, seite3Docx, typEtikett, herausgeberDatum, vertiefungDocx } from './docx-heft-v42-1-4'
import { abstand, anweisung, kriterienBlock, label, plusKasten, schrittTeile } from './docx-heft-v42-5-8'
import { begriffsnetzTabelle, checklisteZweispaltigDocx, glossarBlock } from './docx-begriffsnetz-v42'
import { beispielBandDocx } from './docx-produkt-bild-v42'
import { grafikArt } from '../../components/einheiten/docs/heft-v42/produkt-grafik'
import { rollenVon, rollenZeile } from './rollen'
import { arbeitsflaecheSatz, FERTIG_TITEL, FUNDZEILEN_HINWEIS, TABELLE_HINWEIS, VERGLEICH_FRAGE, FUNDZEILE_MM, S12, SEPARAT_HINWEIS, SEPARAT_KOPF_LABEL, SEPARAT_LINIEN, SEPARAT_TITEL, STIMMEN_CHAT_NAME, STIMMEN_WEIL, ankerZu, beurteilenLeitfrage, fertigWennVon, frageFertigWenn, frageFundzeilen, frageHilfe, frageSeparat, frageStimmen, fundzeilenVon, karteInhalt, KARTE_UMFANG, kernLeitfragen, rasterLeitfrage, stimmenVon, worte } from './v42-profil'

type Block = Paragraph | Table
const S = S12
const KEIN = { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' }
const LINIE = { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule }
const pct = (n: number) => ({ size: n, type: WidthType.PERCENTAGE })

const istAbschluss = (produkt: string) => /abschluss/i.test(produkt || '')
const istPruefSchritt = (s?: { label?: string; hint?: string }) => !!s && /riteri/i.test(`${s.label ?? ''} ${s.hint ?? ''}`)
function schritteTeilen(sit: SituationJson) {
  const alle = (sit.handlungsprodukt?.schritte || []).filter((s) => s && (s.label || s.hint))
  const letzter = alle[alle.length - 1]
  return istPruefSchritt(letzter) ? { auftrag: alle.slice(0, -1), pruefen: letzter, nrPruefen: alle.length - 1 } : { auftrag: alle, pruefen: undefined, nrPruefen: -1 }
}

/** Höhe einer Schreiblinie im Klassenchat in mm. */
const CHAT_LINIE_MM = 4.2

/**
 * Kasten «Klassenchat» (`Leitfrage.stimmen`) in der Hilfespalte — Gegenstück zu `Stimmen` in
 * seiten-12.tsx, als Handy vereinfacht: eine Zelle mit kräftigem Rand (Word kennt keine runden Ecken),
 * darin je Aussage eine Nachricht (links, Daumen mit Ankreuzkästchen) und die eigene Antwort (rechts,
 * «weil …» auf zwei Linien, mit `drei` auf drei). Tabellen statt schwebender Formen; zwischen zwei
 * Tabellen steht immer ein Absatz, sonst verschmilzt sie Word zu einer. Die Lösung steht nie hier.
 */
function stimmenDocx(st: ReturnType<typeof stimmenVon>, drei = false): Block[] {
  if (!st) return []
  const kontur = (size: number, color: string = COLOR.inkSoft) => { const k = { style: BorderStyle.SINGLE, size, color }; return { top: k, bottom: k, left: k, right: k } }
  const weiss = { type: ShadingType.CLEAR, fill: 'FFFFFF', color: 'auto' }
  const ohne = { top: KEIN, bottom: KEIN, left: KEIN, right: KEIN }
  const T = 17
  // Eine Tabelle für alle Nachrichten (Spalten Einzug · Mitte · Einzug): so braucht es zwischen den
  // Blasen keine Trennabsätze, und die Höhe bleibt nahe bei der früheren Form mit Ankreuzkästchen.
  const BREITE = 3900
  const EINZUG = 260
  const BLASE_TWIPS = BREITE - EINZUG - 180
  const zelle = (inhalt: Paragraph[], breite: number, span: number, borders: any, rand = 20) => new TableCell({ children: inhalt, columnSpan: span, width: { size: breite, type: WidthType.DXA }, borders, shading: weiss, margins: { top: rand, bottom: rand, left: 80, right: 80 } })
  const leer = () => zelle([p('', { spacing: { after: 0, line: 20, lineRule: LineRuleType.EXACT } })], EINZUG, 1, ohne, 0)
  const rows: TableRow[] = []
  st.aussagen.forEach((a, i) => {
    if (i > 0) rows.push(new TableRow({ height: { value: Math.round(0.8 * MM_TWIPS), rule: HeightRule.EXACT }, children: [zelle([p('', { spacing: { after: 0, line: 20, lineRule: LineRuleType.EXACT } })], BREITE, 3, ohne, 0)] }))
    rows.push(new TableRow({ cantSplit: true, children: [zelle([
      new Paragraph({
        children: [
          new TextRun({ text: a.wer, bold: true, size: 14, font: 'Consolas', color: COLOR.inkSoft }),
          new TextRun({ children: [new Tab()] }),
          new TextRun({ text: '👍', size: 18, font: 'Segoe UI Symbol' }), kaestchen(),
          new TextRun({ text: '    👎', size: 18, font: 'Segoe UI Symbol' }), kaestchen(),
        ],
        style: kaestchenStil(20),
        tabStops: [{ type: TabStopType.RIGHT, position: BLASE_TWIPS }],
        spacing: { before: 0, after: 0, line: Math.round(4.4 * MM_TWIPS), lineRule: LineRuleType.EXACT },
      }),
      p(a.text, { run: { size: T }, spacing: { after: 0, line: 228, lineRule: LineRuleType.AUTO } }),
    ], BREITE - EINZUG, 2, kontur(6)), leer()] }))
    const linie = (n: number) => new Paragraph({
      children: [...(n === 0 ? [new TextRun({ text: `${STIMMEN_WEIL} `, size: T })] : []), new TextRun({ children: [new Tab()], color: '999999' })],
      tabStops: [{ type: TabStopType.RIGHT, position: BLASE_TWIPS, leader: LeaderType.UNDERSCORE }],
      spacing: { before: 0, after: 0, line: Math.round(CHAT_LINIE_MM * MM_TWIPS), lineRule: LineRuleType.EXACT },
    })
    rows.push(new TableRow({ cantSplit: true, children: [leer(), zelle(Array.from({ length: drei ? 3 : 2 }, (_, n) => linie(n)), BREITE - EINZUG, 2, kontur(12))] }))
  })
  const inhalt: Block[] = [
    new Paragraph({ children: [new TextRun({ text: (st.form === 'chat' && st.titel) || STIMMEN_CHAT_NAME, bold: true, size: 15, font: 'Consolas' }), new TextRun({ text: '  · Stimmt das?', size: 14, color: COLOR.inkSoft })], alignment: AlignmentType.CENTER, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft, space: 1 } }, spacing: { before: 0, after: 30 }, keepNext: true }),
    new Table({ width: { size: BREITE, type: WidthType.DXA }, columnWidths: [EINZUG, BREITE - 2 * EINZUG, EINZUG], rows }),
    new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 40, lineRule: LineRuleType.EXACT } }),
  ]
  return [new Table({ width: pct(100), rows: [new TableRow({ children: [tcell(inhalt, { shading: weiss, borders: kontur(18, COLOR.ink), margins: { top: 20, bottom: 20, left: 60, right: 60 } })] })] })]
}

/**
 * Panel-Baustein «Fertig, wenn …» (`fertig_wenn`, `fragen_fertig_wenn`) — Gegenstück zu `FertigWenn` in
 * seiten-12.tsx: weisser Kasten mit Akzentlinie, je Punkt ein Kästchen.
 */
function fertigDocx(punkte: string[], ctx: HeftDocxKontext): Block[] {
  if (!punkte.length) return []
  const T = 18
  return [kastenDocx(FERTIG_TITEL, punkte.map((x, i) => new Paragraph({
    children: [kaestchen(), new TextRun({ text: ` ${x}`, size: T })],
    style: kaestchenStil(20),
    indent: { left: 260, hanging: 260 },
    spacing: { before: 0, after: i < punkte.length - 1 ? 30 : 0, line: 250, lineRule: LineRuleType.AUTO },
  })), ctx, undefined, 'FFFFFF')]
}

/** Höhe des Kastens «Fertig, wenn …» in mm (Schätzung wie `hilfenMm`). */
const fertigMm = (punkte: string[]) => (punkte.length ? 8.5 + punkte.reduce((a, x) => a + zeilenZahl(x, ZEICHEN_PANEL - 5) * ZEILE_MM + 0.8, 0) : 0)

/**
 * «Fundzeilen» statt Tabelle — Gegenstück zu `Fundzeilen` in seiten-12.tsx. Eine Tabelle mit je Fund einer
 * Zeile (Nummer links, rechts je Etikett ein Absatz mit Linie darunter), dazwischen eine schmale Leerzeile ohne
 * Rand. `gesamtMm` ist die Höhe des Felds, das sie ersetzen: die Blöcke teilen sie auf, mindestens {@link FUNDZEILE_MM} mm.
 */
function fundzeilenDocx(f: Fundzeilen, gesamtMm: number, breiteMm: number, ctx: HeftDocxKontext): Block[] {
  const LUECKE_MM = 2
  const paarweise = f.etiketten.length >= 4
  const reihen = paarweise ? Math.ceil(f.etiketten.length / 2) : f.etiketten.length
  const blockMm = Math.max(FUNDZEILE_MM, (gesamtMm - (f.zeilen - 1) * LUECKE_MM) / f.zeilen)
  const lineMm = Math.max(6.6, (blockMm - 4) / reihen)
  const innen = Math.round((breiteMm * 0.94 - 5) * MM_TWIPS) // Textbreite der rechten Zelle in Twips
  const rand = { style: BorderStyle.SINGLE, size: 6, color: ctx.akzent }
  const tab = () => new TextRun({ children: [new Tab()] })
  const etikett = (e: string) => new TextRun({ text: `${e}: `, bold: true, size: 18, color: COLOR.inkSoft })
  // Je Reihe ein Absatz: Etikett, dahinter die Linie als Tabulator mit Füllzeichen (bei vier Etiketten zwei je Reihe).
  const reihe = (e: string[]) => new Paragraph({
    children: e.length === 2 ? [etikett(e[0]), tab(), etikett(e[1]), tab()] : [etikett(e[0]), tab()],
    tabStops: e.length === 2
      ? [{ type: TabStopType.LEFT, position: Math.round(innen / 2) - 160, leader: LeaderType.UNDERSCORE }, { type: TabStopType.RIGHT, position: innen, leader: LeaderType.UNDERSCORE }]
      : [{ type: TabStopType.RIGHT, position: innen, leader: LeaderType.UNDERSCORE }],
    spacing: { before: 0, after: 0, line: Math.round(lineMm * MM_TWIPS), lineRule: LineRuleType.EXACT },
  })
  const absaetze: Paragraph[] = []
  if (paarweise) for (let i = 0; i < f.etiketten.length; i += 2) absaetze.push(reihe(f.etiketten.slice(i, i + 2)))
  else f.etiketten.forEach((e) => absaetze.push(reihe([e])))
  const rows: TableRow[] = []
  for (let n = 0; n < f.zeilen; n++) {
    if (n > 0) {
      const leer = (breite: number) => tcell(p('', { spacing: { after: 0, line: 20, lineRule: LineRuleType.EXACT } }), { width: pct(breite), borders: { top: KEIN, left: KEIN, right: KEIN, bottom: KEIN }, margins: { top: 0, bottom: 0, left: 0, right: 0 } })
      rows.push(new TableRow({ height: { value: Math.round(LUECKE_MM * MM_TWIPS), rule: HeightRule.EXACT }, children: [leer(6), leer(94)] }))
    }
    rows.push(new TableRow({
      cantSplit: true,
      height: { value: Math.round(blockMm * MM_TWIPS), rule: HeightRule.ATLEAST },
      children: [
        tcell(p(String(n + 1), { run: { bold: true, color: ctx.akzent, font: 'Consolas', size: 24 }, spacing: { after: 0 } }), { width: pct(6), borders: { top: rand, bottom: rand, left: rand, right: KEIN }, margins: { top: 50, bottom: 0, left: 80, right: 0 } }),
        tcell([...absaetze, schluss()], { width: pct(94), borders: { top: rand, bottom: rand, left: KEIN, right: rand }, margins: { top: 30, bottom: 30, left: 60, right: 120 }, verticalAlign: VerticalAlign.TOP }),
      ],
    }))
  }
  return [new Table({ width: pct(100), rows })]
}

/**
 * Baustein «Auf einem separaten Blatt» — Gegenstück zu `SeparatKasten` in seiten-12.tsx: Kasten in voller Breite
 * (Titel mit Symbol, Anweisung, Kopfzeile, Hinweis). Gibt die Höhe in mm (Schätzung) mit zurück.
 */
function separatKastenDocx(s: { anweisung: string; kopf: string[] }, ctx: HeftDocxKontext): { els: Block[]; mm: number } {
  const lauf = { size: 20 }
  const els = [
    kasten(`▤  ${SEPARAT_TITEL}`, [
      p(s.anweisung, { run: lauf, spacing: { after: 50 } }),
      new Paragraph({ children: [new TextRun({ text: `${SEPARAT_KOPF_LABEL}:  `, size: 18, color: COLOR.inkSoft }), new TextRun({ text: s.kopf.join(' · '), size: 18, bold: true, font: 'Consolas' })], spacing: { after: 50 }, shading: { type: ShadingType.CLEAR, fill: PANEL_FUELLUNG, color: 'auto' } }),
      p(SEPARAT_HINWEIS, { run: { size: 16, italics: true, color: COLOR.inkSoft }, spacing: { after: 0 } }),
    ], ctx),
    spacer(60),
  ]
  const mm = 8 + zeilenZahl(s.anweisung, 100) * 4.6 + 6 + zeilenZahl(SEPARAT_HINWEIS, 120) * 3.8 + 3
  return { els, mm }
}

/** Kurzes Feld «Das Wichtigste daraus»: Titel und {@link SEPARAT_LINIEN} Linien (Tabulator mit Füllzeichen) in der Höhe `gesamtMm`. */
function wichtigstesDocx(titel: string, gesamtMm: number, breiteMm: number, ctx: HeftDocxKontext): Block[] {
  const innen = Math.round((breiteMm * 0.94 - 4) * MM_TWIPS)
  const lineMm = Math.max(7.5, (gesamtMm - 9) / SEPARAT_LINIEN)
  const linie = () => new Paragraph({
    children: [new TextRun({ children: [new Tab()] })],
    tabStops: [{ type: TabStopType.RIGHT, position: innen, leader: LeaderType.UNDERSCORE }],
    spacing: { before: 0, after: 0, line: Math.round(lineMm * MM_TWIPS), lineRule: LineRuleType.EXACT },
  })
  const rand = { style: BorderStyle.SINGLE, size: 6, color: ctx.akzent }
  return [new Table({
    width: pct(100),
    rows: [new TableRow({
      cantSplit: true,
      height: { value: Math.round(gesamtMm * MM_TWIPS), rule: HeightRule.ATLEAST },
      children: [tcell([mini(titel, ctx, 20), ...Array.from({ length: SEPARAT_LINIEN }, linie), schluss()], { width: pct(100), borders: { top: rand, bottom: rand, left: rand, right: rand }, margins: { top: 40, bottom: 20, left: 100, right: 100 }, verticalAlign: VerticalAlign.TOP })],
    })],
  })]
}

// ── Leitfrage und Teilfrage: Frage oben, darunter Feld links und Hilfen-Panel rechts ──────────────
// Entscheid Pietro 03.12.2026, Gegenstück zu `Lf12` in seiten-12.tsx. Frage über die volle Breite,
// darunter eine Tabelle mit einer Zeile und zwei Zellen: links das Schreibfeld, rechts das Panel
// (helle neutrale Fläche, Kontur). Word kennt kein «wächst mit»: die Zeilenhöhe wird aus den Daten
// geschätzt (`hilfenMm`, am Word-Ausdruck nachgemessen), das Karofeld bekommt dieselbe Höhe, die
// Panelzelle füllt die Zeile ohnehin. Das Feld hat mindestens die bisherige Mindesthöhe.

/** Breite des Hilfen-Panels in % der Satzbreite (HTML: 80 von 170 mm). */
const PANEL_PCT = 46
/** Fläche des Panels: neutral hell, druckt schwarz-weiss lesbar. */
const PANEL_FUELLUNG = 'F2F2EF'
const PANEL_RAND = 'AAAAAA'
const MM_TWIPS = 56.6929
/** Satzbreite der Heftseite in mm. */
const SATZ_MM = 170

const inGuillemets = (s: string) => (/^«.*»$/.test(s.trim()) ? s.trim() : `«${s.trim()}»`)

/** Ein Abschnitt des Panels: Beschriftung, dann Punkte (So gehen Sie vor), Sätze (kursiv), Text oder Wörter. */
interface HilfeAbschnitt { titel: string; punkte?: string[]; saetze?: string[]; text?: string; kursiv?: boolean; woerter?: { wort: string; erklaerung: string }[] }

const abschnitt = (titel: string, teil: Omit<HilfeAbschnitt, 'titel'>): HilfeAbschnitt[] => {
  const a = { titel, ...teil }
  return (a.punkte?.some(Boolean) || a.saetze?.some(Boolean) || a.text?.trim() || a.woerter?.some((w) => w?.wort)) ? [a] : []
}
const nurText = (liste?: string[]) => (liste ?? []).filter(Boolean)

/** Inhalt des Panels, in der Reihenfolge des HTML (So gehen Sie vor · Sätze · Wörter · Ins Produkt · Stimmen). */
function hilfenDocx(abs: HilfeAbschnitt[], st: ReturnType<typeof stimmenVon>, ctx: HeftDocxKontext, fertig: string[] = [], drei = false): Block[] {
  const lauf = { size: 18, color: COLOR.inkSoft }
  const els: Block[] = []
  abs.forEach((a, i) => {
    if (i > 0) els.push(new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 80, lineRule: LineRuleType.EXACT } }))
    if (a.titel) els.push(mini(a.titel, ctx))
    nurText(a.punkte).forEach((x) => els.push(new Paragraph({ children: [new TextRun({ text: x, ...lauf })], bullet: { level: 0 }, spacing: { after: 30 } })))
    nurText(a.saetze).forEach((x) => els.push(p(inGuillemets(x), { run: { ...lauf, italics: true }, spacing: { after: 30 } })))
    if (a.text) els.push(p(a.text, { run: a.kursiv ? { ...lauf, italics: true, size: 16 } : lauf, spacing: { after: 0 } }))
    a.woerter?.filter((w) => w?.wort).forEach((w) => els.push(p([new TextRun({ text: `${w.wort}: `, bold: true, size: 18, color: COLOR.ink }), new TextRun({ text: w.erklaerung, ...lauf })], { spacing: { after: 30 } })))
  })
  const stDocx = stimmenDocx(st, drei)
  if (stDocx.length) els.push(...(els.length ? [new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 100, lineRule: LineRuleType.EXACT } })] : []), ...stDocx)
  const fw = fertigDocx(fertig, ctx)
  if (fw.length) els.push(...(els.length ? [new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 100, lineRule: LineRuleType.EXACT } })] : []), ...fw)
  els.push(schluss())
  return els
}

/** Zeilen eines Textes bei etwa `zeichen` Zeichen je Zeile (grobe Schätzung). */
const zeilenZahl = (t: string, zeichen: number) => Math.max(1, Math.ceil(t.length / zeichen))

/** Geschätzte Höhe des Panels in mm: Zeichen je Zeile und Zeilenhöhe am Word-Ausdruck nachgemessen. */
const ZEICHEN_PANEL = 40
const ZEILE_MM = 4.15
function hilfenMm(abs: HilfeAbschnitt[], st: ReturnType<typeof stimmenVon>, fertig: string[] = []): number {
  let mm = 2 * 2.6 // Innenrand oben und unten
  abs.forEach((a, i) => {
    mm += (i > 0 ? 2.6 : 0) + (a.titel ? 3.6 : 0)
    nurText(a.punkte).forEach((x) => { mm += zeilenZahl(x, ZEICHEN_PANEL - 4) * ZEILE_MM + 0.6 })
    nurText(a.saetze).forEach((x) => { mm += zeilenZahl(inGuillemets(x), ZEICHEN_PANEL) * ZEILE_MM + 0.6 })
    if (a.text) mm += zeilenZahl(a.text, ZEICHEN_PANEL) * ZEILE_MM
    a.woerter?.filter((w) => w?.wort).forEach((w) => { mm += zeilenZahl(`${w.wort}: ${w.erklaerung}`, ZEICHEN_PANEL) * ZEILE_MM + 0.6 })
  })
  if (st) {
    mm += (abs.length ? 3.2 : 0) + 6 // Rahmen und Kopfzeile
    st.aussagen.forEach((a) => { mm += zeilenZahl(a.text, ZEICHEN_PANEL - 4) * 3.7 + 5.5 + 2 * CHAT_LINIE_MM + 1.5 }) // Nachricht mit Daumen, zwei Schreiblinien
  }
  if (fertig.length) mm += (abs.length || st ? 3.2 : 0) + fertigMm(fertig)
  return mm
}

/**
 * Dritte Schreiblinie im Klassenchat: nur wenn das Feld daneben die Zeile deutlich höher macht als
 * das Panel mit zwei Linien (Word kennt kein «wächst mit», darum aus der Schätzung; sie ist rund 15 % zu hoch).
 */
function dritteLinie(st: ReturnType<typeof stimmenVon>, panelMm: number, feldMm: number, maxMm = Infinity): boolean {
  return !!st && Math.min(maxMm, feldMm) - panelMm * 0.85 >= st.aussagen.length * CHAT_LINIE_MM + 6
}

/** Denkhilfe (S. 7, Spur ohne Medien): drei Fundzeilen à {@link FUNDZEILE_MM} mm statt Tabelle; die Spaltenköpfe werden zu Etiketten. */
const DENK_ZEILEN = 3
const denkhilfeMm = (k: NonNullable<SituationJson['kasten_s4']>) => 8 + DENK_ZEILEN * Math.max(FUNDZEILE_MM + 2, (k.spalten ?? []).filter(Boolean).length * 6.6 + 5) + (DENK_ZEILEN - 1) * 2 + (k.hinweis ? zeilenZahl(k.hinweis, 90) * 4 + 2 : 0) + 8

function denkhilfeFundDocx(k: NonNullable<SituationJson['kasten_s4']>, ctx: HeftDocxKontext): Block[] {
  const f = fundzeilenVon({ etiketten: k.spalten ?? [] }, DENK_ZEILEN)
  return [
    kasten(k.titel, [
      ...(f ? fundzeilenDocx(f, 0, SATZ_MM * (100 - PANEL_PCT) / 100 - 8, ctx) : []),
      ...(k.hinweis ? [p(k.hinweis, { run: { size: 18, color: COLOR.inkSoft }, spacing: { before: 60, after: 0 } })] : []),
      // Word: der Hinweis steht hier statt im Panel (das Panel der Seite 7 ist in Word schon bis zur Karte gefüllt).
      p(FUNDZEILEN_HINWEIS, { run: { size: 16, italics: true, color: COLOR.inkSoft }, spacing: { before: 40, after: 0 } }),
    ], ctx),
    spacer(40),
  ]
}

/**
 * Zeile «Feld | Panel». `feld` baut das linke Feld für die gegebene Höhe und Breite in mm;
 * ohne Panel (`panel` leer) steht das Feld allein in voller Breite.
 */
function feldMitPanel(opts: { mm: number; panel: Block[]; panelMm: number; maxMm?: number; vorMm?: number; vor?: Block[]; feld: (mm: number, breiteMm: number) => Block[] }): Block[] {
  const { panel, panelMm, vor = [], vorMm = 0 } = opts
  const mitPanel = panel.length > 0
  const breite = mitPanel ? SATZ_MM * (100 - PANEL_PCT) / 100 - 3 : SATZ_MM
  // Zeilenhöhe: Panel bestimmt sie, das Feld hat mindestens `mm`. Das Karofeld rastet auf Kästchen ein.
  const zeile = Math.min(opts.maxMm ?? Infinity, Math.max(mitPanel ? panelMm : 0, opts.mm + vorMm + 2))
  // Aufgerundet auf ganze Kästchen plus 3 mm Reserve für die Schätzung: das Feld ist eher höher als das Panel
  // (die Panelzelle füllt die Zeile) als niedriger (dann bliebe unter dem Feld ein weisser Streifen).
  const feldMm = Math.max(KAESTCHEN_MM * 4, Math.ceil((zeile - vorMm - 2 + 3) / KAESTCHEN_MM) * KAESTCHEN_MM)
  const links = tcell([...vor, ...opts.feld(feldMm, breite), schluss()], {
    width: { size: mitPanel ? 100 - PANEL_PCT : 100, type: WidthType.PERCENTAGE },
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 0, bottom: 0, left: 0, right: mitPanel ? 160 : 0 },
    borders: { top: KEIN, left: KEIN, right: KEIN, bottom: KEIN },
  })
  const rand = { style: BorderStyle.SINGLE, size: 6, color: PANEL_RAND }
  const rechts = mitPanel ? [tcell(panel, {
    width: { size: PANEL_PCT, type: WidthType.PERCENTAGE },
    verticalAlign: VerticalAlign.TOP,
    shading: { type: ShadingType.CLEAR, fill: PANEL_FUELLUNG, color: 'auto' },
    margins: { top: 100, bottom: 100, left: 150, right: 150 },
    borders: { top: rand, bottom: rand, left: rand, right: rand },
  })] : []
  return [new Table({ width: pct(100), rows: [new TableRow({ cantSplit: true, height: { value: Math.round(zeile * MM_TWIPS), rule: HeightRule.ATLEAST }, children: [links, ...rechts] })] })]
}

/** Kopf einer Frage: Nummer bzw. a)/b)/c) und Text über die volle Breite, dazu die Meta-Zeile (Fundstelle, «liefert»). */
function frageKopf(nr: string, text: string, ctx: HeftDocxKontext, lf?: Leitfrage): Block[] {
  const w = worte(ctx.sit)
  const meta: TextRun[] = []
  if (lf?.knoten_ref) meta.push(new TextRun({ text: w.fundstelle(lf.knoten_ref), color: COLOR.inkMute, size: 15, font: 'Consolas' }))
  if (lf?.liefert) meta.push(new TextRun({ text: `${meta.length ? '   ' : ''}${w.liefert} ${lf.liefert}`, color: COLOR.inkSoft, size: 18, italics: true }))
  return [
    new Paragraph({
      children: [new TextRun({ text: `${nr}  `, bold: true, color: ctx.akzent, size: 20, font: 'Consolas' }), new TextRun({ text, size: 21, bold: true })],
      spacing: { before: 0, after: meta.length ? 40 : 80, line: 300, lineRule: LineRuleType.AUTO },
      keepNext: true,
    }),
    ...(meta.length ? [new Paragraph({ children: meta, spacing: { after: 80 }, keepNext: true })] : []),
  ]
}

/** Leitfrage (LF1, LF2, LF4 und c) auf S. 6): Frage, darunter Feld links und Panel rechts. */
function lf12(lf: Leitfrage, ctx: HeftDocxKontext, mm: number, abs: HilfeAbschnitt[], opts: { nrLabel?: string; vor?: Block[]; vorMm?: number } = {}): Block[] {
  const st = stimmenVon(lf)
  const fertig = fertigWennVon(lf.fertig_wenn)
  const mitPanel = abs.length > 0 || !!st || fertig.length > 0
  return [
    ...frageKopf(opts.nrLabel ?? `LF${lf.nr}`, lf.text, ctx, lf),
    ...feldMitPanel({ mm, panel: mitPanel ? hilfenDocx(abs, st, ctx, fertig, dritteLinie(st, hilfenMm(abs, st, fertig), mm + (opts.vorMm ?? 0) + 2)) : [], panelMm: hilfenMm(abs, st, fertig), vor: opts.vor, vorMm: opts.vorMm, feld: (h, b) => [karoFeld(b, h, ctx.akzent)] }),
    spacer(60),
  ]
}

/**
 * Mindesthöhe der Zeile «Feld | Panel» auf Seiten mit einer Leitfrage (S. 3, 4, 7): der Rest der Seite nach
 * Kopf, Frage, Fundzeile und (geschätzter) Karte — wie das Wachsen im HTML. Am Word-Ausdruck von 1.3.1 und 2.1.1
 * so gesetzt, dass die Seite mit dem höchsten Panel gerade noch passt (messen: Abschnittsende ≤ 277 mm).
 */
const SEITE_ZEILE_MM = 214
const restMm = (lf: Leitfrage, m: Methode | undefined, seite: keyof typeof KARTE_UMFANG) => SEITE_ZEILE_MM - zeilenZahl(lf.text, 95) * 5.3 - (lf.knoten_ref || lf.liefert ? 5 : 0) - karteMm(m, seite)

/** Methodenkarte unter der Leitfrage bzw. der Arbeitsfläche — Gegenstück zu KarteKurz, gleiche Auswahl (`karteInhalt`). */
/** Geschätzte Höhe der Karte in mm (Kopf, höhere der beiden Spalten, Merksatz, Rand) — für die Höhe des Felds auf S. 9. */
function karteMm(m: Methode | undefined, seite: keyof typeof KARTE_UMFANG): number {
  const k = karteInhalt(m, KARTE_UMFANG[seite])
  if (!k) return 0
  const Z = 4.3, c = 46
  const links = k.schritte.reduce((a, s) => a + zeilenZahl(s, c - 3), 0) * Z + (k.lesen ? zeilenZahl(`Im Lehrmittel: ${k.lesen}`, c) * Z + 1.5 : 0) + 3.5
  const rechts = k.beispiel.reduce((a, b) => a + zeilenZahl(b, c), 0) * Z + (k.fehler ? zeilenZahl(k.fehler, c) * Z + 6 : 0) + 3.5
  return 8.5 + Math.max(links, rechts) + (k.merk ? zeilenZahl(`Merke: ${k.merk}`, 100) * Z + 2.5 : 0) + (k.tun ? zeilenZahl(`Bei dieser Abgabe: ${k.tun}`, 100) * Z + 2.5 : 0) + 6 + 3
}

function karteDocx(m: Methode | undefined, ctx: HeftDocxKontext, seite: keyof typeof KARTE_UMFANG): Block[] {
  const k = karteInhalt(m, KARTE_UMFANG[seite])
  if (!k) return []
  const T = 19
  const beschriftung = (t: string) => p(t.toUpperCase(), { run: { bold: true, size: 14, font: 'Consolas', color: ctx.akzent }, spacing: { after: 10 }, keepNext: true })
  const links: Block[] = [
    beschriftung('Schritte'),
    ...k.schritte.map((s, i) => new Paragraph({
      children: [new TextRun({ text: `${i + 1}  `, bold: true, color: ctx.akzent, size: T }), new TextRun({ text: s, size: T })],
      indent: { left: 240, hanging: 240 },
      spacing: { after: 20 },
    })),
    ...(k.lesen ? [p([new TextRun({ text: 'Im Lehrmittel: ', bold: true, size: T }), new TextRun({ text: k.lesen, size: T, color: COLOR.inkSoft })], { spacing: { before: 40, after: 0 } })] : []),
  ]
  const rechts: Block[] = [
    beschriftung('Beispiel'),
    ...k.beispiel.map((b) => p(b, { run: { italics: true, size: T, color: COLOR.inkSoft }, spacing: { after: 10 } })),
    ...(k.fehler ? [new Paragraph({ children: [], spacing: { after: 20 } }), beschriftung('Typischer Fehler'), p(k.fehler, { run: { size: T }, spacing: { after: 0 } })] : []),
  ]
  const spalte = (inhalt: Block[], prozent: number, rechtsRand: number) => tcell([...inhalt, schluss()], { width: { size: prozent, type: WidthType.PERCENTAGE }, verticalAlign: VerticalAlign.TOP, margins: { top: 0, bottom: 0, left: 0, right: rechtsRand }, borders: { top: KEIN, left: KEIN, right: KEIN, bottom: KEIN } })
  const trenner = { top: { style: BorderStyle.DOTTED, size: 4, color: COLOR.inkSoft, space: 2 } }
  const inhalt: Block[] = [
    p([
      new TextRun({ text: k.name, bold: true, size: 22 }),
      ...(k.fuer ? [new TextRun({ text: `   ${k.fuer}`, italics: true, size: 19, color: COLOR.inkSoft })] : []),
      new TextRun({ text: `   ${k.herkunft}`, size: 15, color: ctx.akzent, font: 'Consolas' }),
    ], { spacing: { after: 50 }, keepNext: true }),
    new Table({ width: pct(100), rows: [new TableRow({ cantSplit: true, children: [spalte(links, 52, 200), spalte(rechts, 48, 0)] })] }),
    ...(k.tun ? [p([new TextRun({ text: 'Bei dieser Abgabe: ', bold: true, size: T }), new TextRun({ text: k.tun, size: T })], { spacing: { before: 60, after: 0 }, border: trenner })] : []),
    ...(k.merk ? [p([new TextRun({ text: 'Merke: ', bold: true, size: T }), new TextRun({ text: k.merk, size: T })], { spacing: { before: 60, after: 0 }, border: trenner })] : []),
  ]
  return [spacer(80), new Table({
    width: pct(100),
    rows: [new TableRow({ cantSplit: true, children: [tcell(inhalt, { borders: { top: { style: BorderStyle.SINGLE, size: 16, color: ctx.akzent }, bottom: LINIE, left: LINIE, right: LINIE }, margins: { top: 90, bottom: 90, left: 160, right: 160 } })] })],
  })]
}

function woerterDocx(titel: string, liste: { wort: string; erklaerung: string }[] | undefined, ctx: HeftDocxKontext): Block[] {
  const w = (liste || []).filter((x) => x && x.wort)
  if (!w.length) return []
  return [kasten(titel, w.map((x) => p([new TextRun({ text: `${x.wort}: `, bold: true, size: 19 }), new TextRun({ text: x.erklaerung, size: 19 })], { spacing: { after: 30 } })), ctx), spacer(60)]
}

function schreibkasten(titel: string, text: string, mm: number, ctx: HeftDocxKontext): Block[] {
  return [kastenDocx(titel, [p(text, { run: { size: 20 }, spacing: { after: 60 } }), karoFeld(160, mm, ctx.akzent), p('', { spacing: { after: 0 } })], ctx), spacer(80)]
}

function zeilenKasten(titel: string, zeilen: string[], ctx: HeftDocxKontext): Block[] {
  return [kastenDocx(titel, [new Table({
    width: pct(100),
    rows: zeilen.map((z) => new TableRow({
      cantSplit: true,
      height: { value: Math.round(9 * 56.6929), rule: HeightRule.ATLEAST },
      children: [tcell(p(z, { run: { size: 20 }, spacing: { after: 0 } }), { verticalAlign: VerticalAlign.BOTTOM, borders: { top: KEIN, left: KEIN, right: KEIN, bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft } }, margins: { top: 0, bottom: 20, left: 0, right: 0 } })],
    })),
  }), p('', { spacing: { after: 0 } })], ctx), spacer(80)]
}

// ── Seiten ────────────────────────────────────────────────────────────────

const seite1: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const hp = sit.handlungsprodukt
  const w = worte(sit)
  // S. 1 und das frühere «Mein Ziel» auf einer Seite (Entscheid Pietro 05.12.2026): ohne Persona, ohne Übersicht
  // Teil 1–3 und ohne Quellenhinweis (QR steht auf der Quellenseite); Kompetenz und Sprachmodi unter der Situation.
  const red: SituationJson = { ...sit, quellen_anker: [], wochen_plan: [], quellen: [] }
  const els = seite1Docx({ ...ctx, sit: red }, { heft12: true })
  els.splice(0, 1, ...seitenKopfDocx(S.situation, 'Situation', ctx))
  els.pop() // «So starten Sie» des 8-Seiten-Hefts — hier nach dem Schreibkasten
  els.push(
    ...schreibkasten('Meine erste Antwort', `Beantworten Sie die Leitfrage spontan in zwei Sätzen. Auf S. ${S.rueckblick} kommen Sie darauf zurück.`, 16, ctx),
    new Paragraph({
      children: [new TextRun({ text: 'So starten Sie: ', bold: true, size: 19 }), new TextRun({ text: w.soStarten, size: 19 })],
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: COLOR.ink, space: 4 } },
      spacing: { before: 60, after: 0 },
    }),
    spacer(80),
  )
  const ziel: Block[] = []
  if (sit.leitfragen_intro) ziel.push(mini('Ihr Weg durch die Leitfragen', ctx), p(sit.leitfragen_intro, { run: { size: 20 }, spacing: { after: 80 } }))
  if (hp?.titel || hp?.beschreibung) {
    ziel.push(mini('Ihr Produkt', ctx))
    if (hp?.titel) ziel.push(p(hp.titel, { run: { bold: true, size: 22 }, spacing: { after: 20 } }))
    if (hp?.beschreibung) ziel.push(p(hp.beschreibung, { run: { size: 19 }, spacing: { after: 0 } }))
  }
  if (ziel.length) els.push(kasten(null, ziel, ctx), spacer(60))
  if (sit.quellen_anker?.length) {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: `${w.imLehrmittel.toUpperCase()}   `, bold: true, size: 15, color: ctx.akzent }),
        ...sit.quellen_anker.flatMap((a, i) => [
          ...(i ? [new TextRun({ text: ' · ', size: 18, color: COLOR.inkSoft })] : []),
          new TextRun({ text: a.titel || '', bold: true, size: 18 }),
          new TextRun({ text: [a.unterueberschrift, a.ref, a.seiten].filter(Boolean).map((t) => ` · ${t}`).join(''), size: 18, color: COLOR.inkSoft }),
        ]),
      ],
      spacing: { after: 0 },
    }))
  }
  return els
}

/** «So gehen Sie vor», Satzanfänge und — wo die Seite sie hat — Wörter oder «Ins Produkt» als Panel-Abschnitte. */
const hilfenVon = (lf: Leitfrage, ctx: HeftDocxKontext, extra: { woerter?: SituationJson['woerter_lf1']; produkt?: boolean; fund?: boolean; satzTitel?: string; satz?: string[] } = {}): HilfeAbschnitt[] => [
  ...abschnitt('So gehen Sie vor', { punkte: lf.scaffolding?.strategien }),
  ...abschnitt(extra.satzTitel ?? 'Satzanfänge', { saetze: extra.satz ?? lf.scaffolding?.satzanfaenge }),
  ...abschnitt('Wörter für diese Seite', { woerter: extra.woerter }),
  ...(extra.produkt ? abschnitt(worte(ctx.sit).insProdukt, { text: lf.scaffolding?.produkt?.trim() }) : []),
  ...(extra.fund ? [{ titel: '', text: FUNDZEILEN_HINWEIS, kursiv: true } as HilfeAbschnitt] : []),
]

const seite3: HeftSeiteDocx = (ctx) => {
  const lf = kernLeitfragen(ctx.sit)[0]
  return [
    ...seitenKopfDocx(S.lf1, 'Verstehen', ctx),
    ...(lf ? lf12(lf, ctx, Math.max(60, restMm(lf, ctx.sit.karten?.lf1, 3)), hilfenVon(lf, ctx, { woerter: ctx.sit.woerter_lf1 })) : []),
    ...karteDocx(ctx.sit.karten?.lf1, ctx, 3),
  ]
}

const seite4: HeftSeiteDocx = (ctx) => {
  const lf = kernLeitfragen(ctx.sit)[1]
  return [...seitenKopfDocx(S.lf2, 'Anwenden', ctx), ...(lf ? lf12(lf, ctx, Math.max(60, restMm(lf, ctx.sit.karten?.lf2, 4)), hilfenVon(lf, ctx, { produkt: true })) : []), ...karteDocx(ctx.sit.karten?.lf2, ctx, 4)]
}

/**
 * Frage a)/b) der Fragenform. Ohne Hilfen, Fundzeilen, Stimmen und «Fertig, wenn»: Frage und Karofeld. Sonst:
 * Frage oben, darunter Feld links und Panel rechts. Mit Fundzeilen: nummerierte Blöcke statt Karofeld (keine
 * Tabelle als Antwortfeld), das Panel nennt den Ausweg «Tabelle auf einem separaten Blatt».
 */
function frageDocx(lf: Leitfrage, i: number, mm: number, ctx: HeftDocxKontext, woerter?: SituationJson['woerter_quelle'], maxMm?: number): Block[] {
  const hilfe = frageHilfe(lf, i)
  const separat = frageSeparat(lf, i)
  const fund = separat ? undefined : frageFundzeilen(lf, i)
  const st = frageStimmen(lf, i)
  const fertig = frageFertigWenn(lf, i)
  const sepKasten = separat ? separatKastenDocx(separat, ctx) : undefined
  const abs = [
    ...(hilfe ? [...abschnitt('So gehen Sie vor', { punkte: hilfe.strategien }), ...abschnitt('Satzanfänge', { saetze: hilfe.satzanfaenge })] : []),
    ...abschnitt('Wörter zur Quelle', { woerter }),
    ...(fund ? [{ titel: '', text: FUNDZEILEN_HINWEIS, kursiv: true } as HilfeAbschnitt] : []),
  ]
  const mitPanel = abs.length > 0 || !!st || fertig.length > 0
  return [
    ...frageKopf(`${'abcdef'[i]})`, lf.fragen![i], ctx),
    ...(sepKasten?.els ?? []),
    ...feldMitPanel({
      mm: separat ? 28 : mm,
      maxMm,
      panel: mitPanel ? hilfenDocx(abs, st, ctx, fertig, dritteLinie(st, hilfenMm(abs, st, fertig), (separat ? 28 : mm) + 2, maxMm)) : [],
      panelMm: hilfenMm(abs, st, fertig),
      feld: (h, b) => separat ? wichtigstesDocx(separat.wichtigstes, h - 3, b, ctx) : fund ? fundzeilenDocx(fund, h, b, ctx) : [karoFeld(b, h, ctx.akzent)],
    }),
    spacer(100),
  ]
}

/**
 * S. 4 mit Pflichtquelle: Obergrenze der Zeile «Fundzeilen | Hilfen». Die Panel-Schätzung (`hilfenMm`) liegt mit
 * «Wörter zur Quelle» rund 35 mm über dem gedruckten Panel; ohne Deckel schob das Feld in 1.1.1 Rechte B die
 * Methodenkarte auf eine zwölfte Seite (06.12.2026). Wächst das echte Panel darüber, wächst die Zeile in Word trotzdem.
 */
const FRAGE_A_MAX_MM = 85

const seite5: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const lf = rasterLeitfrage(sit)
  const pflicht = pflichtQuelle(sit)
  const els: Block[] = [...seitenKopfDocx(S.quelle, 'Analysieren I', ctx)]
  if (pflicht) {
    // Quellenkarte und Auftrag aus dem 8-Seiten-Baustein (ohne Raster und ohne LF-Block).
    els.push(...seite3Docx({ ...ctx, sit: { ...sit, leitfragen: [] } }).slice(1))
  } else if (lf?.abschnitt) {
    const anker = ankerZu(sit, lf.knoten_ref)
    const unter = [...new Set([lf.abschnitt.thema, anker?.titel].filter(Boolean))].join(' · ')
    els.push(kasten(worte(sit).abschnitt, [p(`Kap. ${lf.abschnitt.kap} · ${lf.abschnitt.seiten}`, { run: { bold: true, size: 21 }, spacing: { after: 20 } }), p(unter, { run: { size: 18, color: COLOR.inkSoft }, spacing: { after: 0 } })], ctx), spacer(60))
    if (lf.auftrag) els.push(mini('Auftrag', ctx), p(lf.auftrag, { run: { size: 20 }, spacing: { after: 120 } }))
  }
  if (lf?.anlass) els.push(p([new TextRun({ text: `LF${lf.nr}  `, bold: true, color: ctx.akzent, size: 20, font: 'Consolas' }), new TextRun({ text: lf.anlass, italics: true, size: 21 })], { spacing: { after: 120 } }))
  // «Wörter zur Quelle» stehen im Hilfen-Panel von Frage a) (wie im HTML).
  if (lf?.fragen?.[0]) els.push(...frageDocx(lf, 0, pflicht ? 55 : 105, ctx, pflicht ? sit.woerter_quelle : undefined, pflicht ? FRAGE_A_MAX_MM : undefined))
  els.push(...karteDocx(sit.karten?.lf3, ctx, 5))
  return els
}

const seite6: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const lf = rasterLeitfrage(sit)
  const els: Block[] = [...seitenKopfDocx(S.lf3b, 'Analysieren II', ctx)]
  if (!lf) return els
  // b): 65 statt 80 mm (03.12.2026) — mit Panel wächst die Zeile ohnehin; 80 schob c) in 1.3.1 ohne Medien auf S. 7.
  lf.fragen?.slice(1).forEach((_, j) => els.push(...frageDocx(lf, j + 1, 65, ctx)))
  const n = lf.fragen?.length ?? 0
  // c): «Von der Quelle zu mir» statt Satzanfänge.
  els.push(...lf12(lf, ctx, Math.max(lf.feld_hoehe_mm || 25, 45), hilfenVon(lf, ctx, { satzTitel: 'Von der Quelle zu mir', satz: sit.bruecke ?? lf.scaffolding?.satzanfaenge, produkt: true }), { nrLabel: `${'abcdef'[n]})` }))
  return els
}

const seite7: HeftSeiteDocx = (ctx) => {
  const lf = beurteilenLeitfrage(ctx.sit)
  const k = ctx.sit.kasten_s4
  return [
    ...seitenKopfDocx(S.lf4, 'Beurteilen', ctx),
    ...(lf ? lf12(lf, ctx, Math.max(lf.feld_hoehe_mm || 45, restMm(lf, ctx.sit.karten?.lf4, 7) - (k?.typ === 'denkhilfe' ? denkhilfeMm(k) + 4 : 0)), hilfenVon(lf, ctx, { produkt: true }), k?.typ === 'denkhilfe' ? { vor: denkhilfeFundDocx(k, ctx), vorMm: denkhilfeMm(k) } : {}) : []),
    ...karteDocx(ctx.sit.karten?.lf4, ctx, 7),
  ]
}

function schritteDocx(schritte: NonNullable<NonNullable<SituationJson['handlungsprodukt']>['schritte']>, start: number, ctx: HeftDocxKontext): Table {
  const rand = { top: KEIN, left: KEIN, right: KEIN, bottom: LINIE }
  const m = { top: 70, bottom: 70, left: 0, right: 100 }
  return new Table({
    width: pct(100),
    rows: schritte.map((s, i) => {
      const { nr, text } = schrittTeile(s.label, start + i)
      return new TableRow({
        cantSplit: true,
        children: [
          tcell(p(nr, { run: { bold: true, color: ctx.akzent, font: 'Consolas', size: 20 }, spacing: { after: 0 } }), { width: pct(6), borders: rand, margins: m }),
          tcell([p(text, { run: { bold: true, size: 21 }, spacing: { after: 0 } }), ...(s.fundstelle ? [p(`→ ${s.fundstelle}`, { run: { bold: true, size: 16, color: ctx.akzent, font: 'Consolas' }, spacing: { after: 0 } })] : [])], { width: pct(25), borders: rand, margins: m }),
          tcell(p(s.hint || '', { run: { color: COLOR.inkSoft, size: 21 }, spacing: { after: 0 } }), { width: pct(69), borders: rand, margins: m }),
        ],
      })
    }),
  })
}

/** S. 8: Unterkante des Textbereichs (mm von oben), Kopf des Bands (Beschriftung), Sicherheitsabstand.
 * Sicherheit 16 statt 4 mm (03.12.2026): die Schätzung des Seitenanfangs lag bei 2.2.1 A rund 7–10 mm zu früh, das Band schob S. 8 auf zwei Seiten. */
const SEITE_UNTEN_MM = 281
const BAND_KOPF_MM = 6
const BAND_SICHER_MM = 16

const seite8: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const hp = sit.handlungsprodukt
  const { auftrag } = schritteTeilen(sit)
  const abgaben = (hp?.abgaben || []).filter(Boolean)
  const krit = (sit.feedback_kriterien || []).filter((k) => k && k.indikator_produkt)
  const els: Block[] = [...seitenKopfDocx(S.auftrag, 'Auftrag', ctx)]
  if (auftrag.length) els.push(schritteDocx(auftrag, 0, ctx), spacer(120))
  const rollen = rollenVon(sit).length > 0
  if (abgaben.length) els.push(kasten('Das geben Sie ab', [
    ...abgaben.map((a) => new Paragraph({ children: [new TextRun({ text: a, size: 21 })], bullet: { level: 0 }, spacing: { after: 30 } })),
    // Rollenkarten (05.12.2026): eine Zeile, wo die Karte liegt.
    ...(rollen ? [new Paragraph({ children: [new TextRun({ text: rollenZeile(sit, S.quelle), size: 21, bold: true })], spacing: { before: 20, after: 0 } })] : []),
  ], ctx), spacer(100))
  if (krit.length) els.push(kasten('Woran sehe ich das in meinem Produkt?', krit.map((k) => p([new TextRun({ text: `${k.kn_kriterium}: `, bold: true, size: 21 }), new TextRun({ text: k.indikator_produkt!, size: 21 })], { spacing: { after: 40 } })), ctx), spacer(100))
  if (hp?.beispielbild) {
    // Band bis zum Seitenfuss (Pietro 03.12.2026): Beginn der Seite aus Schritten, Abgaben und Kriterien geschätzt
    // (an Word-Messungen der sieben Hefte geeicht), Rest als Mindesthöhe der Bildzeile.
    const bisBand = 24.3 + 16.5 * auftrag.length + 4 + (abgaben.length ? 15 + 4.8 * (abgaben.length + (rollen ? 1 : 0)) : 0)
      + (krit.length ? 15.6 + 4.2 * krit.reduce((a, k) => a + zeilenZahl(`${k.kn_kriterium}: ${k.indikator_produkt}`, 100), 0) : 0)
    const restMm = SEITE_UNTEN_MM - bisBand - BAND_KOPF_MM - BAND_SICHER_MM
    const grafik = (hp.beispielbild.bloecke || []).some((b) => b && grafikArt(b))
    els.push(...beispielBandDocx(hp.beispielbild, ctx.akzent, { groesse: grafik ? 'klein' : 'gross', mindesthoeheTwips: Math.round(restMm * 56.7) }))
  }
  return els
}

const seite9: HeftSeiteDocx = (ctx) => [
  ...seitenKopfDocx(S.flaeche, 'Arbeitsfläche', ctx),
  p(arbeitsflaecheSatz(ctx.sit.handlungsprodukt?.schritte), { run: { size: 18, color: COLOR.inkSoft } }),
  label(ctx.sit.handlungsprodukt?.titel || 'Hier erarbeiten', ctx),
  // Höhe des Felds: der Rest der Seite nach Kopf, Zeile, Beschriftung und der (geschätzten) Karte.
  karoFeld(170, Math.max(80, 204 - karteMm(ctx.sit.karten?.produkt, 9)), ctx.akzent),
  ...karteDocx(ctx.sit.karten?.produkt, ctx, 9),
]

const seite10: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const { pruefen, nrPruefen } = schritteTeilen(sit)
  const ohneIndikator: SituationJson = { ...sit, feedback_kriterien: (sit.feedback_kriterien || []).map((k) => ({ ...k, indikator_produkt: undefined })) }
  const els: Block[] = [...seitenKopfDocx(S.pruefen, 'Prüfen und überarbeiten', ctx)]
  if (pruefen) els.push(schritteDocx([pruefen], nrPruefen, ctx), spacer(80))
  els.push(...kriterienBlock(ohneIndikator, ctx), spacer(100))
  els.push(...zeilenKasten('Meine Überarbeitung', ['Um einen Punkt mehr zu erreichen, ändere ich …', ''], ctx))
  els.push(...zeilenKasten('Rückmeldung von jemand anderem', ['Das gelingt schon:', 'Das fehlt noch:', 'Das habe ich danach geändert:'], ctx))
  els.push(...checklisteZweispaltigDocx({ ...sit, bewertungsraster: (sit.bewertungsraster || []).filter((b) => !istAbschluss(b.produkt)) }, ctx))
  const plus = sit.lernfortschritt?.scaffold_100
  if (plus) els.push(abstand(80), plusKasten(plus, ctx, worte(sit).plus))
  return els
}

const seite11: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const transferTitel = sit.mindmap_aeste?.find((a) => a.transfer)?.titel || 'gilt auch bei …'
  return [
    ...seitenKopfDocx(S.netz, 'Begriffe vernetzen', ctx),
    anweisung(`Verbinden Sie Begriffe mit Linien und schreiben Sie an jede Linie, wie die zwei Begriffe zusammenhängen — mindestens fünf Verbindungen, eine davon zum Feld «${transferTitel}»: eine andere Lage, in der dasselbe gilt. Schreiben Sie in die zwei leeren Knoten je einen Begriff aus LF3 (S. ${S.quelle}–${S.lf3b}).`, ctx),
    ...((sit.glossar?.length ?? 0) > 0 ? [begriffsnetzTabelle(sit, ctx), abstand(60)] : []),
    ...glossarBlock(sit, ctx),
  ]
}

const seite12: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const els: Block[] = [...seitenKopfDocx(S.rueckblick, 'Rückblick', ctx)]
  const quercheck = (sit.abschluss?.quercheck || []).filter(Boolean)
  if (quercheck.length) {
    els.push(label(worte(sit).quercheck, ctx))
    quercheck.forEach((q) => els.push(p(`☐   ${q}`, { run: { size: 21 }, spacing: { before: 20, after: 60 } })))
    els.push(abstand(80))
  }
  const vertiefung = sit.kasten_s4?.typ === 'vertiefung'
  els.push(...schreibkasten('Meine erste Antwort im Vergleich', VERGLEICH_FRAGE(S.situation), vertiefung ? 20 : 130, ctx))
  const mitnahme = (sit.abschluss?.mitnahme || []).filter(Boolean)
  if (mitnahme.length) {
    els.push(label('Das nehme ich mit', ctx))
    mitnahme.forEach((m) => els.push(p(m, { run: { bold: true, size: 20 }, spacing: { before: vertiefung ? 200 : 400, after: 40 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft, space: 2 } } })))
    els.push(abstand(80))
  }
  const abschluss = (sit.bewertungsraster || []).filter((b) => istAbschluss(b.produkt))
  if (abschluss.length) els.push(...checklisteZweispaltigDocx({ ...sit, bewertungsraster: abschluss }, ctx), abstand(80))
  if (vertiefung) els.push(...vertiefungDocx(sit.kasten_s4!, ctx))
  return els
}

/** Feste Seitenfolge des 12-Seiten-Hefts in Word, Index + 1 = Seitenzahl. */
export const SEITEN_12_DOCX: HeftSeiteDocx[] = [seite1, seite3, seite4, seite5, seite6, seite7, seite8, seite9, seite10, seite11, seite12]
