// docx-produkt-grafik-v42.ts — grafische Blockarten des Produktbilds (02.12.2026) in Word:
// Landkarte/Netz, Balken, Waage, Ablauf. Spiegel von heft-v42/produkt-grafik.tsx (dort SVG).
//
// Word kann nicht frei zeichnen, ohne dass Druck und Umbruch unsicher werden (DrawingML-Formen
// verrutschen, ein eingebettetes Bild bräuchte einen Rasterer im Builder). Darum wie das
// Begriffsnetz (docx-begriffsnetz-v42.ts) als Tabellen ohne sichtbares Gitter: Kästen sind
// umrandete Zellen, Linien Zellränder, Balken Zellen mit Rand (Ausgaben) oder Grau (Einnahmen).
// Kontur statt Farbe — die Hefte werden schwarz-weiss kopiert.
//
// Die Ableitungen (Seiten des Netzes, Saldo, Skala, Neigung) kommen aus der Komponente.

import {
  Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, BorderStyle, LineRuleType, ShadingType, VerticalAlign, WidthType,
} from 'docx'
import { COLOR } from './docx-primitives'
import {
  balkenAnsicht, balkenSaldo, balkenSkala, balkenZeilen, betragText, gewichtZeichen, kommRaeume, nachrichtSeite, netzSeiten, raumKopf, waageGewicht,
  type MarkeForm,
} from '../../components/einheiten/docs/heft-v42/produkt-grafik'
import type { ProduktBild, ProduktBildBlock } from './types'

type Groesse = 'klein' | 'gross'
type Rand = { style: (typeof BorderStyle)[keyof typeof BorderStyle]; size: number; color: string }
type Ausrichtung = (typeof AlignmentType)[keyof typeof AlignmentType]

const HAND = 'Segoe Print'
const SYMBOL = 'Segoe UI Symbol'
const ZEICHEN: Record<MarkeForm, string> = { voll: '●', leer: '○', halb: '◐' }
const KEIN: Rand = { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' }
const OHNE = { top: KEIN, bottom: KEIN, left: KEIN, right: KEIN }
const pct = (n: number) => ({ size: Math.max(1, Math.round(n)), type: WidthType.PERCENTAGE })
const rundum = (r: Rand) => ({ top: r, bottom: r, left: r, right: r })
const DUENN: Rand = { style: BorderStyle.SINGLE, size: 6, color: COLOR.ink }
const FETT: Rand = { style: BorderStyle.SINGLE, size: 12, color: COLOR.ink }

/** Schrift in halben Punkten und Zeilenabstand in Twips, je Grösse (wie MASS im Produktbild). */
const M: Record<Groesse, { text: number; klein: number; zeile: number; balken: number }> = {
  klein: { text: 14, klein: 13, zeile: 176, balken: 110 },
  gross: { text: 20, klein: 18, zeile: 260, balken: 170 },
}

type Marke = (key: string | undefined) => MarkeForm | null

function hand(text: string, size: number, opts: { bold?: boolean; color?: string; underline?: boolean } = {}): TextRun {
  return new TextRun({ text, font: HAND, size, bold: opts.bold, color: opts.color ?? COLOR.ink, underline: opts.underline ? {} : undefined })
}
function symbol(text: string, size: number, color: string = COLOR.ink): TextRun {
  return new TextRun({ text, font: SYMBOL, size, color })
}
function absatz(runs: TextRun[], g: Groesse, opts: { align?: Ausrichtung; after?: number; line?: number; border?: any } = {}): Paragraph {
  return new Paragraph({
    children: runs,
    alignment: opts.align,
    border: opts.border,
    spacing: { before: 0, after: opts.after ?? 0, line: opts.line ?? M[g].zeile, lineRule: LineRuleType.EXACT },
  })
}
function zelle(children: (Paragraph | Table)[], opts: { breite: number; borders?: any; shading?: any; margins?: any; span?: number; rowSpan?: number; v?: 'center' | 'bottom' | 'top' }): TableCell {
  const kinder = children.length && children[children.length - 1] instanceof Table ? [...children, schluss()] : children
  return new TableCell({
    children: kinder.length ? kinder : [schluss()],
    width: pct(opts.breite),
    borders: opts.borders ?? OHNE,
    shading: opts.shading,
    margins: opts.margins ?? { top: 0, bottom: 0, left: 0, right: 0 },
    columnSpan: opts.span,
    rowSpan: opts.rowSpan,
    verticalAlign: opts.v as any,
  })
}
/** Word verlangt am Ende jeder Zelle einen Absatz. */
function schluss(): Paragraph {
  return new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 20, lineRule: LineRuleType.EXACT } })
}
function tabelle(rows: TableRow[]): Table {
  return new Table({ width: pct(100), rows, borders: { ...OHNE, insideHorizontal: KEIN, insideVertical: KEIN } })
}

// ── Netz ─────────────────────────────────────────────────────────────────

function netzDocx(b: ProduktBildBlock, g: Groesse, marke: Marke, tinte: string): Table {
  const netz = b.netz!
  const { links, rechts, titelLinks, titelRechts } = netzSeiten(netz)
  const m = M[g]
  const B = { knoten: 32, kante: 12, zentrum: 12 }
  const n = Math.max(links.length, rechts.length, 1)
  const rows: TableRow[] = []
  if (titelLinks || titelRechts) {
    rows.push(new TableRow({ children: [
      zelle([absatz([hand(titelLinks || '', m.text, { bold: true })], g)], { breite: B.knoten }),
      zelle([schluss()], { breite: B.kante * 2 + B.zentrum, span: 3 }),
      zelle([absatz([hand(titelRechts || '', m.text, { bold: true })], g, { align: AlignmentType.RIGHT })], { breite: B.knoten }),
    ] }))
  }
  const knoten = (k: (typeof links)[number] | undefined, rechtsbuendig: boolean) => {
    if (!k) return zelle([schluss()], { breite: B.knoten })
    const f = marke(k.marke)
    return zelle([absatz([...(f ? [symbol(ZEICHEN[f] + ' ', m.text, tinte)] : []), hand(k.text, m.text, { color: tinte })], g, { align: rechtsbuendig ? AlignmentType.LEFT : AlignmentType.LEFT })], {
      breite: B.knoten, borders: rundum(DUENN), margins: { top: g === 'klein' ? 90 : 50, bottom: g === 'klein' ? 90 : 50, left: 70, right: 70 }, v: VerticalAlign.CENTER,
    })
  }
  const kante = (k: (typeof links)[number] | undefined) => {
    if (!k) return zelle([schluss()], { breite: B.kante })
    // Die Linie ist der untere Rand eines Absatzes; die Beschriftung steht darauf.
    return zelle([absatz([hand(k.kante || '', m.klein, { color: tinte })], g, { align: AlignmentType.CENTER, line: Math.round(m.zeile * 0.95), border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.ink, space: 0 } } })], {
      breite: B.kante, v: VerticalAlign.CENTER, margins: { top: 0, bottom: 0, left: 20, right: 20 },
    })
  }
  const luft = () => new TableRow({ height: { value: luftHoehe, rule: 'exact' as any }, children: [
    zelle([schluss()], { breite: B.knoten }), zelle([schluss()], { breite: B.kante }),
    zelle([schluss()], { breite: B.kante }), zelle([schluss()], { breite: B.knoten }),
  ] })
  const zeilen = n * 2 - 1
  // Abstand aus den Daten: je weniger Knoten je Seite, desto mehr Luft — die Karte wird etwa gleich hoch (S. 8).
  const luftHoehe = g === 'klein' ? Math.min(560, Math.round(3000 / Math.max(1, n - 1))) : 160
  for (let i = 0; i < n; i++) {
    const kinder: TableCell[] = [knoten(links[i], false), kante(links[i])]
    if (i === 0) {
      kinder.push(zelle([absatz([hand(netz.zentrum, m.text, { bold: true })], g, { align: AlignmentType.CENTER })], {
        breite: B.zentrum, rowSpan: zeilen, v: VerticalAlign.CENTER,
        borders: rundum({ style: BorderStyle.DOUBLE, size: 6, color: COLOR.ink }), margins: { top: 60, bottom: 60, left: 60, right: 60 },
      }))
    }
    kinder.push(kante(rechts[i]), knoten(rechts[i], true))
    rows.push(new TableRow({ cantSplit: true, children: kinder }))
    if (i < n - 1) rows.push(luft())
  }
  return tabelle(rows)
}

// ── Balken ───────────────────────────────────────────────────────────────

/** Ein Balken als innere Tabelle: Leerraum · Balken · Leerraum, Breiten in Prozent der Spalte. */
function balkenStreifen(v: number, art: 'ein' | 'aus' | 'saldo' | 'vorher', skala: { links: number; proBetrag: number }, g: Groesse, hoch: number = M[g].balken): Table {
  const x0 = skala.links * 100
  const w = Math.max(0.8, Math.abs(v) * skala.proBetrag * 100)
  const start = v >= 0 ? x0 : x0 - w
  const vor = Math.max(0, start)
  const nach = Math.max(0, 100 - vor - w)
  const rand = art === 'vorher' ? rundum({ style: BorderStyle.DASHED, size: 6, color: COLOR.ink }) : art === 'saldo' ? rundum(FETT) : rundum(DUENN)
  const shading = art === 'ein' ? { type: ShadingType.CLEAR, color: 'auto', fill: 'A6A6A6' } : art === 'saldo' ? { type: ShadingType.CLEAR, color: 'auto', fill: '1A1D22' } : undefined
  const hoehe = art === 'vorher' ? Math.round(hoch * 0.75) : hoch
  // Nulllinie: linker bzw. rechter Rand der Leerzelle an der Null.
  const achse: Rand = { style: BorderStyle.SINGLE, size: 4, color: COLOR.inkSoft }
  const leer = (b: number, seite: 'left' | 'right' | null) => zelle([new Paragraph({ children: [], spacing: { before: 0, after: 0, line: hoehe, lineRule: LineRuleType.EXACT } })], { breite: b, borders: { ...OHNE, ...(seite ? { [seite]: achse } : {}) } })
  const kinder: TableCell[] = []
  if (vor >= 0.5) kinder.push(leer(vor, v >= 0 ? 'right' : null))
  kinder.push(zelle([new Paragraph({ children: [], spacing: { before: 0, after: 0, line: hoehe, lineRule: LineRuleType.EXACT } })], { breite: w, borders: rand, shading }))
  if (nach >= 0.5) kinder.push(leer(nach, v < 0 ? 'left' : null))
  return new Table({ width: pct(100), rows: [new TableRow({ children: kinder })], borders: { ...OHNE, insideHorizontal: KEIN, insideVertical: KEIN } })
}

function balkenDocx(b: ProduktBildBlock, g: Groesse, marke: Marke, tinte: string): Table {
  const balken = b.balken!
  // Gruppenansicht: grössere Schrift (Ausschnitt), wie im HTML.
  const m = balken.ansicht === 'gruppen' ? { ...M[g], text: M[g].text + 4, klein: M[g].klein + 3, zeile: M[g].zeile + 60, balken: M[g].balken + 40 } : M[g]
  const ansicht = balkenAnsicht(balken)
  const zeilen = balkenZeilen(ansicht)
  const saldo = balkenSaldo(balken)
  const skala = balkenSkala(ansicht, saldo)
  const mitVorher = zeilen.some((z) => z.art === 'posten' && z.vorher !== undefined)
  const B = { text: 36, bar: 46, wert: 18 }
  const rows: TableRow[] = []
  // Legende der Füllungen + Einheit
  rows.push(new TableRow({ children: [
    zelle([absatz([
      ...(zeilen.some((z) => z.art === 'posten' && z.betrag > 0) ? [symbol('▮', m.text, '8C8C8C'), hand(' Einnahmen   ', m.klein)] : []), symbol('□', m.text), hand(' Ausgaben', m.klein),
      ...(mitVorher ? [hand('   ', m.klein), symbol('┄', m.text), hand(' vorher (oben)', m.klein)] : []),
    ], g)], { breite: B.text + B.bar, span: 2 }),
    zelle([absatz([hand(balken.einheit || '', m.klein)], g, { align: AlignmentType.RIGHT })], { breite: B.wert }),
  ] }))
  const posten = (text: string, v: number, vorher: number | undefined, f: MarkeForm | null, stark: boolean) => {
    const oben = stark ? { ...OHNE, top: { style: BorderStyle.SINGLE, size: 8, color: COLOR.ink } } : OHNE
    const anders = vorher !== undefined && vorher !== v
    const streifen: (Paragraph | Table)[] = []
    if (anders) streifen.push(balkenStreifen(vorher!, 'vorher', skala, g, m.balken))
    streifen.push(balkenStreifen(v, stark ? 'saldo' : v > 0 ? 'ein' : 'aus', skala, g, m.balken))
    rows.push(new TableRow({ cantSplit: true, children: [
      zelle([absatz([...(f ? [symbol(ZEICHEN[f] + ' ', m.text, tinte)] : []), hand(text, m.text, { bold: stark, color: tinte })], g)], { breite: B.text, borders: oben, margins: { top: 10, bottom: 10, left: 0, right: 60 }, v: VerticalAlign.CENTER }),
      zelle(streifen, { breite: B.bar, borders: oben, margins: { top: 20, bottom: 20, left: 0, right: 0 }, v: VerticalAlign.CENTER }),
      zelle([
        absatz([hand(betragText(v, stark), m.text, { bold: stark, color: tinte })], g, { align: AlignmentType.RIGHT }),
        ...(anders ? [absatz([hand(`vorher ${betragText(vorher!, stark)}`, m.klein, { color: tinte })], g, { align: AlignmentType.RIGHT })] : []),
      ], { breite: B.wert, borders: oben, v: VerticalAlign.CENTER }),
    ] }))
  }
  zeilen.forEach((z) => {
    if (z.art === 'gruppe') {
      rows.push(new TableRow({ children: [zelle([absatz([hand(z.text, m.klein, { bold: true, underline: true })], g)], { breite: 100, span: 3, margins: { top: 30, bottom: 0, left: 0, right: 0 } })] }))
    } else posten(z.text, z.betrag, z.vorher, marke(z.marke), false)
  })
  posten(balken.saldo || 'Saldo', saldo.jetzt, saldo.vorher ?? undefined, null, true)
  return tabelle(rows)
}

// ── Waage ────────────────────────────────────────────────────────────────

function waageDocx(b: ProduktBildBlock, g: Groesse, marke: Marke, tinte: string): Table {
  const w = b.waage!
  const m = M[g]
  const gw = waageGewicht(w)
  const B = { seite: 44, mitte: 12 }
  const balken: Rand = { style: BorderStyle.SINGLE, size: 18, color: COLOR.ink }
  const kopf = (titel: string, gewicht: number, sinkt: boolean, rechts: boolean) => zelle([
    absatz([hand(titel, m.text, { bold: true })], g, { align: AlignmentType.CENTER }),
    absatz([hand(`Gewicht ${gewicht}${sinkt ? ' — sinkt' : ''}`, m.klein)], g, { align: AlignmentType.CENTER }),
  ], { breite: B.seite, borders: { ...OHNE, bottom: balken }, margins: { top: 0, bottom: 30, left: rechts ? 60 : 0, right: rechts ? 0 : 60 } })
  const punkte = (s: typeof w.links) => (s?.punkte || []).filter((p) => p && p.text).map((p) => {
    const f = marke(p.marke)
    return new Paragraph({
      children: [symbol(gewichtZeichen(p.gewicht) + ' ', m.klein, tinte), ...(f ? [symbol(ZEICHEN[f] + ' ', m.text, tinte)] : []), hand(p.text, m.text, { color: tinte })],
      indent: { left: g === 'klein' ? 420 : 620, hanging: g === 'klein' ? 420 : 620 },
      spacing: { before: 0, after: g === 'klein' ? 20 : 60, line: m.zeile, lineRule: LineRuleType.EXACT },
    })
  })
  const rows = [
    new TableRow({ children: [
      kopf(w.links?.titel || '', gw.links, gw.neigung < 0, false),
      zelle([absatz([symbol('▲', m.text + 6)], g, { align: AlignmentType.CENTER, line: Math.round(m.zeile * 1.3) })], { breite: B.mitte, borders: { ...OHNE, bottom: balken }, v: VerticalAlign.BOTTOM }),
      kopf(w.rechts?.titel || '', gw.rechts, gw.neigung > 0, true),
    ] }),
    new TableRow({ children: [
      zelle(punkte(w.links), { breite: B.seite, margins: { top: 60, bottom: 40, left: 0, right: 80 } }),
      zelle([schluss()], { breite: B.mitte }),
      zelle(punkte(w.rechts), { breite: B.seite, margins: { top: 60, bottom: 40, left: 80, right: 0 } }),
    ] }),
    new TableRow({ cantSplit: true, children: [
      zelle([absatz([hand('Entscheid: ', m.text, { bold: true }), hand(w.entscheid || '', m.text, { bold: true, color: tinte })], g)], {
        breite: 100, span: 3, borders: rundum(FETT), margins: { top: 40, bottom: 40, left: 90, right: 90 },
      }),
    ] }),
  ]
  return tabelle(rows)
}

// ── Ablauf ───────────────────────────────────────────────────────────────

const NUMMERN = ['①', '②', '③', '④', '⑤', '⑥', '⑦', '⑧', '⑨', '⑩']

function ablaufDocx(b: ProduktBildBlock, g: Groesse, marke: Marke, tinte: string): Table {
  const schritte = (b.ablauf || []).filter((s) => s && s.text)
  const m = M[g]
  const n = Math.max(1, schritte.length)
  const br = 100 / n
  const mitZeit = schritte.some((s) => s.zeit)
  const strahl: Rand = { style: BorderStyle.SINGLE, size: 12, color: COLOR.ink }
  const rows: TableRow[] = []
  if (mitZeit) rows.push(new TableRow({ children: schritte.map((s) => zelle([absatz([hand(s.zeit || '', m.klein, { bold: true })], g, { align: AlignmentType.CENTER })], { breite: br })) }))
  rows.push(new TableRow({ children: schritte.map((s, i) => {
    const f = marke(s.marke)
    const z = f ? ZEICHEN[f] : NUMMERN[i] || String(i + 1)
    const letzte = i === n - 1
    return zelle([absatz([symbol(z, m.text + 6, tinte), ...(letzte ? [symbol('  ►', m.text)] : [])], g, { align: AlignmentType.CENTER, line: Math.round(m.zeile * 1.35) })], { breite: br, borders: { ...OHNE, bottom: strahl } })
  }) }))
  rows.push(new TableRow({ children: schritte.map((s) => zelle([absatz([hand(s.text, m.text, { color: tinte })], g, { align: AlignmentType.CENTER })], { breite: br, margins: { top: 50, bottom: 0, left: 50, right: 50 } })) }))
  return tabelle(rows)
}

// ── Kommunikation ────────────────────────────────────────────────────────

/**
 * Chat: je Raum eine umrandete Spalte, Kopf «# Raum · 7» mit Linie darunter, Nachrichten als
 * umrandete Absätze — andere links (Einzug rechts), eigene rechts (Einzug links, leicht grau).
 * Mail: umrandete Zelle mit An/Cc/Betreff und Linie, darunter der Text. Forum: ein Raum,
 * Antworten eingerückt.
 */
function kommunikationDocx(b: ProduktBildBlock, g: Groesse, marke: Marke, tinte: string): Table {
  const k = b.kommunikation!
  const m = M[g]
  const absRand = rundum({ style: BorderStyle.SINGLE, size: 6, color: COLOR.ink, space: 2 } as Rand)
  if (k.variante === 'mail' && k.mail) {
    const ml = k.mail
    const f = marke(ml.marke)
    const kopf: [string, string][] = [['An', ml.an], ...(ml.cc ? [['Cc', ml.cc] as [string, string]] : []), ['Betreff', ml.betreff]]
    const kinder: Paragraph[] = kopf.map(([lbl, wert], i) => absatz([hand(`${lbl}: `, m.text, { bold: true }), hand(wert || '', m.text, { bold: lbl === 'Betreff', color: tinte })], g, {
      after: 40, border: i === kopf.length - 1 ? { bottom: { style: BorderStyle.SINGLE, size: 10, color: COLOR.ink, space: 2 } } : undefined,
    }))
    ;(ml.text || []).filter(Boolean).forEach((t, i) => kinder.push(absatz([...(f && i === 0 ? [symbol(`${ZEICHEN[f]} `, m.text)] : []), hand(t, m.text, { color: tinte })], g, { after: 60, line: Math.round(m.zeile * 1.05) })))
    return tabelle([new TableRow({ children: [zelle(kinder, { breite: 100, borders: rundum(FETT), margins: { top: 80, bottom: 80, left: 120, right: 120 } })] })])
  }
  const raeume = kommRaeume(k)
  const forum = k.variante === 'forum'
  const br = (100 - 2 * (raeume.length - 1)) / Math.max(1, raeume.length)
  const zellen = raeume.map((r) => {
    const kinder: Paragraph[] = [absatz([hand(forum ? r.name : `# ${raumKopf(r)}`, m.text, { bold: true })], g, {
      after: 80, border: { bottom: { style: BorderStyle.SINGLE, size: 8, color: COLOR.ink, space: 2 } },
    })]
    ;(r.nachrichten || []).filter((x) => x && x.text).forEach((nr, i) => {
      const rechts = !forum && nachrichtSeite(nr) === 'rechts'
      const f = marke(nr.marke)
      const einzug = forum ? (i > 0 ? { left: 400 } : {}) : rechts ? { left: 900 } : { right: 900 }
      kinder.push(new Paragraph({
        children: [hand(nr.wer || '', m.klein, { bold: true })],
        alignment: rechts ? AlignmentType.RIGHT : AlignmentType.LEFT,
        indent: einzug,
        spacing: { before: 40, after: 20, line: m.zeile, lineRule: LineRuleType.EXACT },
        keepNext: true,
      }))
      kinder.push(new Paragraph({
        children: [...(f ? [symbol(`${ZEICHEN[f]} `, m.text)] : []), hand(nr.text, m.text, { color: tinte })],
        indent: einzug,
        border: absRand,
        shading: rechts ? { type: ShadingType.CLEAR, color: 'auto', fill: 'EDEDED' } : undefined,
        spacing: { before: 0, after: 60, line: m.zeile, lineRule: LineRuleType.EXACT },
      }))
    })
    return zelle(kinder, { breite: br, borders: rundum(DUENN), margins: { top: 60, bottom: 80, left: 100, right: 100 } })
  })
  // Lücke zwischen den Räumen: eine schmale leere Spalte.
  const mitLuecke: TableCell[] = []
  zellen.forEach((z, i) => { if (i) mitLuecke.push(zelle([], { breite: 2 })); mitLuecke.push(z) })
  return tabelle([new TableRow({ children: mitLuecke })])
}

/** Ein grafischer Block als Word-Tabelle, sonst `null`. */
export function grafikDocx(bild: ProduktBild, b: ProduktBildBlock, g: Groesse, markeForm: (bild: ProduktBild, key: string | undefined) => MarkeForm | null, tinte: string): Table | null {
  const marke: Marke = (key) => markeForm(bild, key)
  if (b.kommunikation) return kommunikationDocx(b, g, marke, tinte)
  if (b.netz) return netzDocx(b, g, marke, tinte)
  if (b.balken) return balkenDocx(b, g, marke, tinte)
  if (b.waage) return waageDocx(b, g, marke, tinte)
  if (b.ablauf?.length) return ablaufDocx(b, g, marke, tinte)
  return null
}
