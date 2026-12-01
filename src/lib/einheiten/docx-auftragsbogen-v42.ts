// docx-auftragsbogen-v42.ts — Auftragsbogen des gemeinsamen Auftrags v4.2 als
// Word-Dokument. Spiegel von DocAuftragsbogen.tsx: vier Seiten (Leitfaden §7.5),
// jede in einem eigenen Abschnitt wie in docx-heft-v42.ts; Kopf/Fuss wie buildAustausch.
//
// Die kleinen Ableitungen (Schrittnummer, Sozialform-Zeile, Sprechdauer, Glossar-
// Verweis, Stationen und Zeilen der Sprechspur) kommen aus der Komponente — eine Quelle, damit
// HTML und Word nie auseinanderlaufen. Nie gedruckt: `erwartungshorizont`,
// `kontext_ausschluss`, `aktivierte_trade_offs`, `lebensbereich`, `bogen`.

import {
  Document, Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, BorderStyle, LineRuleType, TabStopType, WidthType, VerticalAlign,
} from 'docx'
import type { AuftragProdukt, GemeinsamerAuftrag, SetJson } from './types'
import { istEba, worte } from './v42-profil'
import { BBW_GRUEN, COLOR, STILE_EINHEIT, kaestchen, kaestchenStil, p, sectionHead, sectionProps, tcell, zweiHaelften } from './docx-primitives'
import { karoFeld } from './docx-raster'
import {
  SPRECHSPUR_STATIONEN, SPRECHSPUR_ZEILEN, auftragProdukt, glossarVerweis, kriteriumFuerBogen, produktSchritt, produktStationen,
  planTitel, schrittTeile, sozialformZeile, spurZeilen, sprechDauer,
} from '../../components/einheiten/docs/DocAuftragsbogen'

export interface BuildAuftragsbogenOpts {
  set: SetJson | null
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

/** Der Auftrag gehört keinem Heft: Plattform-Grün, wie --brand im HTML. */
const AKZENT = BBW_GRUEN
const DOC_CODE = 'AUFTRAG · GEMEINSAM'

const KEIN_RAND = { style: BorderStyle.NIL, size: 0 }
const OHNE_RAENDER = { top: KEIN_RAND, bottom: KEIN_RAND, left: KEIN_RAND, right: KEIN_RAND }
const RAND = (size = 4, color = COLOR.rule) => ({ style: BorderStyle.SINGLE, size, color })

/** Schriftgrösse in halben Punkt: EBA nach src/styles/v42/eba.css (Auftragsbogen), sonst EFZ. */
const pt = (eba: boolean, efz: number, ebaGroesse: number) => (eba ? ebaGroesse : efz)

/** Kleine Grossbuchstaben-Beschriftung — Gegenstück zu .v42-auftrag-mikro. */
function mikro(text: string, after = 30): Paragraph {
  return p(text.toUpperCase(), { run: { color: AKZENT, bold: true, size: 14, font: 'Consolas' }, spacing: { before: 0, after } })
}

function absatz(text: string, size = 18, opts: { bold?: boolean; color?: string; after?: number } = {}): Paragraph {
  return p(text, {
    run: { size, bold: opts.bold, color: opts.color },
    spacing: { before: 0, after: opts.after ?? 40, line: 264, lineRule: LineRuleType.AUTO },
  })
}

/** Kasten mit Akzentlinie links — wie <Kasten> (gemeinsam.css), ohne Füllung. */
function kasten(label: string, inhalt: (Paragraph | Table)[], linie: 'voll' | 'gestrichelt' = 'voll'): Table {
  const rahmen = linie === 'voll'
    ? { top: RAND(), bottom: RAND(), right: RAND(), left: RAND(24, AKZENT) }
    : {
        top: { style: BorderStyle.DASHED, size: 6, color: AKZENT },
        bottom: { style: BorderStyle.DASHED, size: 6, color: AKZENT },
        left: { style: BorderStyle.DASHED, size: 6, color: AKZENT },
        right: { style: BorderStyle.DASHED, size: 6, color: AKZENT },
      }
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [tcell([mikro(label), ...inhalt], { borders: rahmen, margins: { top: 60, bottom: 40, left: 120, right: 120 } })],
    })],
  })
}

/** Zwei Blöcke nebeneinander, ohne sichtbare Tabelle — wie .v42-auftrag-zweier. */
function zweiSpalten(links: (Paragraph | Table)[], rechts: (Paragraph | Table)[]): Table {
  const zelle = (inhalt: (Paragraph | Table)[], rechtsRand: number) => tcell(inhalt.length ? inhalt : [p('')], {
    width: { size: 50, type: WidthType.PERCENTAGE },
    borders: OHNE_RAENDER,
    margins: { top: 0, bottom: 0, left: rechtsRand ? 0 : 100, right: rechtsRand },
  })
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({ children: [zelle(links, 100), zelle(rechts, 0)] })],
  })
}

function luecke(twips = 100): Paragraph {
  return new Paragraph({ children: [], spacing: { before: 0, after: 0, line: twips, lineRule: LineRuleType.EXACT } })
}

// ---------------- A1 — Situation und Auftrag ----------------
function seiteA1(ga: GemeinsamerAuftrag, set: SetJson): (Paragraph | Table)[] {
  const w = worte(set)
  const gr = istEba(set) // EBA: Lauftext grösser, wie im HTML (eba.css)
  const out: (Paragraph | Table)[] = [...sectionHead('A1', ga.titel || '', AKZENT)]
  const persona = w.auftrag.persona ? [ga.persona?.beruf, ga.persona?.betrieb, ga.persona?.ort].filter(Boolean).join(' · ') : ''
  if (persona) {
    out.push(new Paragraph({
      children: [
        new TextRun({ text: 'PERSONA   ', color: AKZENT, bold: true, size: 14, font: 'Consolas' }),
        new TextRun({ text: persona, color: COLOR.inkSoft, size: 18 }),
      ],
      spacing: { before: 0, after: 80 },
    }))
  }
  // Wie im Leseblatt: die schwierigen Wörter vor dem Text.
  const woerter = (ga.woerter || []).filter((g) => g && g.begriff)
  if (woerter.length) {
    const spalte = (teil: typeof woerter) => teil.map((g) => p([
      new TextRun({ text: `${g.begriff} `, bold: true, size: pt(gr, 20, 21) }),
      new TextRun({ text: g.definition, size: pt(gr, 20, 21) }),
    ], { spacing: { before: 0, after: 20, line: 260, lineRule: LineRuleType.AUTO } }))
    const [wl, wr] = zweiHaelften(woerter, (g) => g.begriff.length + g.definition.length + 12)
    out.push(kasten('Wichtige Wörter', [zweiSpalten(spalte(wl), spalte(wr)), luecke(20)]), luecke(120))
  }
  if (ga.situation_text) {
    out.push(p(ga.situation_text, { run: { size: pt(gr, 20, 23) }, spacing: { before: 0, after: 120, line: 276, lineRule: LineRuleType.AUTO } }))
  }

  const zahlen = ga.zahlen_tabelle || []
  const links: (Paragraph | Table)[] = zahlen.length
    ? [new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [
          new TableRow({
            tableHeader: true,
            children: w.auftrag.zahlenKopf.map((t, i) => tcell(
              p(t.toUpperCase(), { run: { size: 14, bold: true, color: AKZENT }, alignment: i ? AlignmentType.RIGHT : undefined, spacing: { after: 0 } }),
              { width: { size: i ? pt(gr, 28, 40) : pt(gr, 72, 60), type: WidthType.PERCENTAGE }, borders: { ...OHNE_RAENDER, bottom: RAND(12, AKZENT) }, margins: { top: 20, bottom: 30, left: 0, right: 60 } },
            )),
          }),
          ...zahlen.map((z) => new TableRow({
            children: [
              tcell(p(z.label, { run: { size: pt(gr, 18, 21) }, spacing: { after: 0 } }), { borders: { ...OHNE_RAENDER, bottom: RAND(2, COLOR.ruleSoft) }, margins: { top: 30, bottom: 30, left: 0, right: 60 } }),
              tcell(p(z.wert, { run: { size: pt(gr, 18, 21), font: 'Consolas' }, alignment: AlignmentType.RIGHT, spacing: { after: 0 } }), { borders: { ...OHNE_RAENDER, bottom: RAND(2, COLOR.ruleSoft) }, margins: { top: 30, bottom: 30, left: 0, right: 60 } }),
            ],
          })),
        ],
      })]
    : []
  const rechts: (Paragraph | Table)[] = []
  if (ga.leitfrage) rechts.push(kasten('Leitfrage', [absatz(ga.leitfrage, pt(gr, 20, 22), { bold: true, after: 0 })]))
  if (ga.mehrdeutigkeit?.trade_off) {
    if (rechts.length) rechts.push(luecke(100))
    rechts.push(kasten(w.spannungsfeld, [
      absatz(ga.mehrdeutigkeit.trade_off, pt(gr, 19, 22), { bold: true, after: ga.mehrdeutigkeit.hint ? 20 : 0 }),
      ...(ga.mehrdeutigkeit.hint ? [absatz(ga.mehrdeutigkeit.hint, pt(gr, 18, 21), { color: COLOR.inkSoft, after: 0 })] : []),
    ], 'gestrichelt'))
  }
  if (links.length || rechts.length) out.push(zweiSpalten(links, rechts), luecke(140))

  const schritte = ga.schritte || []
  if (ga.auftrag || schritte.length) {
    out.push(kasten('Ihr Auftrag', [
      ...(ga.auftrag ? [absatz(ga.auftrag, pt(gr, 20, 24), { bold: true, after: 60 })] : []),
      ...schritte.map((s, i) => {
        const [nr, label] = schrittTeile(s.label, i)
        return new Paragraph({
          children: [
            new TextRun({ text: `${nr}\t`, color: AKZENT, bold: true, size: 18, font: 'Consolas' }),
            new TextRun({ text: label, bold: true, size: pt(gr, 19, 21) }),
            new TextRun({ text: ` — ${s.hint}`, size: pt(gr, 19, 21) }),
          ],
          tabStops: [{ type: TabStopType.LEFT, position: 450 }],
          indent: { left: 450, hanging: 450 },
          spacing: { before: 0, after: 50, line: 260, lineRule: LineRuleType.AUTO },
        })
      }),
    ]), luecke(140))
  }

  const abgaben = (ga.abgaben || []).map((a) => new Paragraph({
    children: [kaestchen(), new TextRun({ text: `\t${a}`, size: pt(gr, 18, 22) })],
    style: kaestchenStil(20),
    tabStops: [{ type: TabStopType.LEFT, position: 300 }],
    indent: { left: 300, hanging: 300 },
    spacing: { before: 0, after: 30, line: 260, lineRule: LineRuleType.AUTO },
  }))
  const moeglich = w.auftrag.sozialformNurEmpfehlung ? '' : sozialformZeile(ga.sozialform?.zulaessig)
  const sozial: Paragraph[] = []
  if (moeglich) sozial.push(p([new TextRun({ text: 'Möglich: ', bold: true, size: 18 }), new TextRun({ text: moeglich, size: 18 })], { spacing: { before: 0, after: 40, line: 260, lineRule: LineRuleType.AUTO } }))
  if (ga.sozialform?.empfehlung) {
    sozial.push(p(w.auftrag.sozialformNurEmpfehlung
      ? [new TextRun({ text: ga.sozialform.empfehlung, size: pt(gr, 20, 22) })]
      : [new TextRun({ text: 'Empfehlung: ', bold: true, size: 18 }), new TextRun({ text: ga.sozialform.empfehlung, size: 18 })],
    { spacing: { before: 0, after: 0, line: 260, lineRule: LineRuleType.AUTO } }))
  }
  if (abgaben.length || sozial.length) {
    out.push(zweiSpalten(
      abgaben.length ? [kasten('Das geben Sie ab', abgaben)] : [],
      sozial.length ? [kasten(w.auftrag.sozialform, sozial)] : [],
    ))
  }
  // Bezug auf die Hefte: der Auftrag sagt, was er braucht — das Heft nennt keine Woche.
  // EBA: auf A2 (heftBezugAufA2), A1 ist mit der grösseren Schrift voll.
  if (!w.auftrag.heftBezugAufA2) out.push(...heftBezugDocx(ga, gr))
  return out
}

function heftBezugDocx(ga: GemeinsamerAuftrag, gr: boolean): (Paragraph | Table)[] {
  const out: (Paragraph | Table)[] = []
  const bezug = (ga.heft_bezug || []).filter((h) => h && h.inhalte?.length)
  if (bezug.length) {
    const spalte = (h: (typeof bezug)[number]): Paragraph[] => [
      p([new TextRun({ text: `Heft ${h.heft}`, bold: true, size: pt(gr, 18, 21) }), new TextRun({ text: h.titel ? ` · ${h.titel}` : '', size: pt(gr, 18, 21) })], { spacing: { before: 0, after: 30 } }),
      ...h.inhalte.map((t) => new Paragraph({
        children: [new TextRun({ text: '•  ', size: pt(gr, 18, 21) }), new TextRun({ text: t, size: pt(gr, 18, 21) })],
        indent: { left: 240, hanging: 240 },
        spacing: { before: 0, after: 20, line: 260, lineRule: LineRuleType.AUTO },
      })),
    ]
    out.push(luecke(140), kasten('Das brauchen Sie aus Ihren Heften', [
      bezug.length === 2 ? zweiSpalten(spalte(bezug[0]), spalte(bezug[1])) : new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({ children: [tcell(bezug.flatMap(spalte), { borders: OHNE_RAENDER })] })],
      }),
    ]))
  } else {
    out.push(p('Ihre Hefte A und B dürfen Sie benutzen.', {
      run: { size: pt(gr, 19, 22), bold: true },
      spacing: { before: 120, after: 0 },
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule, space: 3 } },
    }))
  }
  return out
}

// ---------------- A2 — Arbeitsfläche (Schritt 04) ----------------
function seiteA2(ga: GemeinsamerAuftrag, set: SetJson): (Paragraph | Table)[] {
  const produkt = auftragProdukt(ga, 0)
  if (produkt) return produktSeite(ga, set, 2, produkt)
  const s = ga.schritte?.[3]
  const [nr, label] = s ? schrittTeile(s.label, 3) : ['04', 'Entscheidungsblatt']
  return [
    ...sectionHead('A2', label, AKZENT),
    ...(s?.hint ? [p([new TextRun({ text: `Schritt ${nr}: `, bold: true, size: 18 }), new TextRun({ text: s.hint, size: 18 })], { spacing: { before: 0, after: 100 } })] : []),
    // Höhe wie die HTML-Fläche bis zum Seitenende; ein Abschnitt je Seite, ein Zuviel würde eine fünfte Seite öffnen.
    ...karoFlaeche(226, `SCHRITT ${nr} · ${label} · SCHRIFTLICH UND BILDLICH`),
  ]
}

// ---------------- A3 — Sprechspur, am Fuss der Verweis aufs Glossar der Hefte ----------------

/** Höhe einer Schreibzeile (2 Kästchen, wie `.feld` im HTML) und Breite der Spur in mm. */
const ZEILE_MM = 8.5
const SPUR_MM = 164

/** Karierte Zeichenfläche mit Beschriftung darüber — Gegenstück zu `.skizze` im HTML. */
function karoFlaeche(hoeheMm: number, beschriftung: string): (Paragraph | Table)[] {
  return [mikro(beschriftung, 40), karoFeld(170, hoeheMm - 5, AKZENT)]
}

/** Schluss der Spur: Zieldauer und Probelauf zum Ankreuzen. */
function probelaufAbsatz(dauer: string, gr: boolean): Paragraph {
  const wahl = (text: string) => [kaestchen(), new TextRun({ text: ` ${text}   `, size: pt(gr, 18, 22) })]
  return new Paragraph({
    children: [
      new TextRun({ text: 'ENDE   ', color: AKZENT, bold: true, size: 16, font: 'Consolas' }),
      new TextRun({ text: `Ziel ${dauer} · Probelauf:  `, size: pt(gr, 18, 22) }),
      ...wahl('zu kurz'), ...wahl('passt'), ...wahl('zu lang'),
    ],
    style: kaestchenStil(gr ? 22 : 20),
    spacing: { before: 160, after: 0 },
  })
}

/** Fusszeile von A3: Verweis aufs Glossar der Hefte, unter einer feinen Linie. */
function verweisAbsatz(verweis: string, gr: boolean): Paragraph {
  return p(verweis, {
    run: { size: pt(gr, 18, 21), color: COLOR.inkSoft },
    spacing: { before: 280, after: 0 },
    border: { top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule, space: 4 } },
  })
}

/**
 * A2/A3 mit `produkte` (E25) — Spiegel von <ProduktSeite>: Fläche oder Spur, je nach Form.
 * Stationen, Zeilenzahl und Schritt kommen aus der Komponente.
 */
function produktSeite(ga: GemeinsamerAuftrag, set: SetJson, nr: 2 | 3, produkt: AuftragProdukt): (Paragraph | Table)[] {
  const s = produktSchritt(ga, produkt)
  const verweis = nr === 3 ? glossarVerweis(set.glossar, set) : null
  const hint = (after: number) => s.hint
    ? [p([new TextRun({ text: `Schritt ${s.nr}: `, bold: true, size: pt(istEba(set), 18, 22) }), new TextRun({ text: s.hint, size: pt(istEba(set), 18, 22) })], { spacing: { before: 0, after } })]
    : []
  if (produkt.form === 'flaeche') {
    // EBA: Heft-Bezug auf A2 auch bei einer Fläche (wie im HTML); die Fläche wird um seine Höhe kürzer.
    const bezugA2 = nr === 2 && worte(set).auftrag.heftBezugAufA2
    return [
      ...sectionHead(`A${nr}`, s.label, AKZENT),
      ...(bezugA2 ? [...heftBezugDocx(ga, true), luecke(120)] : []),
      ...hint(100),
      // Wie A2 bisher (226 mm); auf A3 nimmt der Glossar-Verweis am Fuss seinen Platz weg.
      // EBA: ohne Sprachmodus (Fachsprache für die LP) — wie im HTML.
      ...karoFlaeche((verweis ? 212 : 226) - (bezugA2 ? 42 : 0), istEba(set) ? `SCHRITT ${s.nr} · ${s.label}` : `SCHRITT ${s.nr} · ${s.label} · ${produkt.modus || ''}`),
      ...(verweis ? [verweisAbsatz(verweis, istEba(set))] : []),
    ]
  }
  const mitBezug = nr === 2 && worte(set).auftrag.heftBezugAufA2
  const out: (Paragraph | Table)[] = [...sectionHead(`A${nr}`, planTitel(s.label), AKZENT)]
  if (mitBezug) out.push(...heftBezugDocx(ga, true), luecke(120))
  out.push(...hint(40))
  if (produkt.hinweis) out.push(absatz(produkt.hinweis, pt(istEba(set), 18, 21), { after: 80 }))
  const stationen = produktStationen(produkt)
  // EBA: auf A2 steht zusätzlich der Heft-Bezug — dafür je Station eine Zeile weniger (wie im HTML).
  const zeilen = spurZeilen(stationen.length).map((z) => (mitBezug ? Math.max(2, z - 1) : z))
  const spur: (Paragraph | Table)[] = []
  stationen.forEach((station, i) => {
    spur.push(new Paragraph({
      children: [
        new TextRun({ text: `${i + 1}   `, color: AKZENT, bold: true, size: 18, font: 'Consolas' }),
        new TextRun({ text: station, bold: true, size: pt(istEba(set), 20, 24) }),
      ],
      spacing: { before: i ? 160 : 0, after: 0 },
      keepNext: true,
    }))
    spur.push(karoFeld(SPUR_MM, zeilen[i] * ZEILE_MM, AKZENT))
  })
  if (produkt.dauer) {
    spur.push(probelaufAbsatz(produkt.dauer, istEba(set)))
  }
  // Eine Zelle muss mit einem Absatz enden.
  if (spur.length && !produkt.dauer) spur.push(luecke(40))
  if (spur.length) {
    out.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({
        children: [tcell(spur, {
          borders: { ...OHNE_RAENDER, left: RAND(12, AKZENT) },
          margins: { top: 0, bottom: 0, left: 240, right: 0 },
        })],
      })],
    }))
  }
  if (verweis) out.push(verweisAbsatz(verweis, istEba(set)))
  return out
}

function seiteA3(ga: GemeinsamerAuftrag, set: SetJson): (Paragraph | Table)[] {
  const produkt = auftragProdukt(ga, 1)
  if (produkt) return produktSeite(ga, set, 3, produkt)
  const s = ga.schritte?.[4]
  const [nr, label] = s ? schrittTeile(s.label, 4) : ['05', 'Sprachnachricht']
  const out: (Paragraph | Table)[] = [...sectionHead('A3', planTitel(label), AKZENT)]
  if (s?.hint) out.push(p([new TextRun({ text: `Schritt ${nr}: `, bold: true, size: 18 }), new TextRun({ text: s.hint, size: 18 })], { spacing: { before: 0, after: 40 } }))
  out.push(absatz('Notieren Sie Stichworte, keinen ganzen Text. Sprechen Sie frei und stoppen Sie die Zeit. Ihre Sprachnachricht geben Sie der Lehrperson direkt ab: live oder als Aufnahme.', 18, { after: 80 }))

  // Die Spur: Linie links, Stationen mit gleich vielen Schreiblinien — wie .v42-auftrag-spur.
  const spur: (Paragraph | Table)[] = []
  SPRECHSPUR_STATIONEN.forEach((station, i) => {
    spur.push(new Paragraph({
      children: [
        new TextRun({ text: `${i + 1}   `, color: AKZENT, bold: true, size: 18, font: 'Consolas' }),
        new TextRun({ text: station, bold: true, size: 20 }),
      ],
      spacing: { before: i ? 160 : 0, after: 0 },
      keepNext: true,
    }))
    spur.push(karoFeld(SPUR_MM, SPRECHSPUR_ZEILEN * ZEILE_MM, AKZENT))
  })
  spur.push(probelaufAbsatz(sprechDauer(s?.hint), istEba(set)))
  out.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [tcell(spur, {
        borders: { ...OHNE_RAENDER, left: RAND(12, AKZENT) },
        margins: { top: 0, bottom: 0, left: 240, right: 0 },
      })],
    })],
  }))

  // Das Glossar steht seit E17 in den Heften (je S. 8); hier nur der Verweis.
  const verweis = glossarVerweis(set.glossar, set)
  if (verweis) {
    out.push(p(verweis, {
      run: { size: 18, color: COLOR.inkSoft },
      spacing: { before: 280, after: 0 },
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule, space: 4 } },
    }))
  }
  return out
}

// ---------------- A4 — Selbsteinschätzung (neutral, ENTSCHEIDE E18) ----------------
function seiteA4(ga: GemeinsamerAuftrag, set: SetJson): (Paragraph | Table)[] {
  const w = worte(set)
  const eba = istEba(set)
  const out: (Paragraph | Table)[] = [...sectionHead('A4', 'Selbsteinschätzung', AKZENT)]
  out.push(absatz(w.auftrag.selbstAnweisung, pt(eba, 18, 22), { after: 80 }))

  const BREITEN = eba ? [9, 65, 10, 16] : [7, 73, 10, 10]
  const linie = { ...OHNE_RAENDER, bottom: RAND(2, COLOR.rule) }
  const zelle = (inhalt: Paragraph[], i: number, borders: any = linie) => new TableCell({
    children: inhalt,
    width: { size: BREITEN[i], type: WidthType.PERCENTAGE },
    borders,
    verticalAlign: VerticalAlign.TOP,
    margins: { top: 20, bottom: 20, left: 60, right: 60 },
  })
  const mitte = (text: string, size: number, opts: any = {}) =>
    p(text, { run: { size, ...opts }, alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 } })

  const kaestchenMitte = () => new Paragraph({ children: [kaestchen()], style: kaestchenStil(22), alignment: AlignmentType.CENTER, spacing: { before: 0, after: 0 } })

  const rows: TableRow[] = [new TableRow({
    tableHeader: true,
    children: w.auftrag.spalten.map((t, i) => zelle(
      [p(t.toUpperCase(), { run: { size: 14, bold: true, color: AKZENT, font: 'Consolas' }, alignment: i === 1 ? undefined : AlignmentType.CENTER, spacing: { before: 0, after: 0 } })],
      i, { ...OHNE_RAENDER, bottom: RAND(12, AKZENT) },
    )),
  })]
  for (const k of ga.feedback_kriterien || []) {
    const { name, stufen } = kriteriumFuerBogen(k, set)
    rows.push(new TableRow({
      cantSplit: true,
      children: [new TableCell({
        columnSpan: 4,
        borders: { ...OHNE_RAENDER, bottom: RAND(6, COLOR.ink) },
        margins: { top: 80, bottom: 20, left: 60, right: 60 },
        children: [
          new Paragraph({
            children: [
              new TextRun({ text: name, bold: true, size: pt(eba, 19, 23) }),
              new TextRun({ text: `   ${w.dimension(k.dimension)}`, bold: true, size: 14, color: AKZENT, font: 'Consolas' }),
            ],
            spacing: { before: 0, after: 0 },
            keepNext: true,
          }),
          ...(k.indikator_produkt
            ? [p(`Woran ich es sehe: ${k.indikator_produkt}`, { run: { size: pt(eba, 18, 21), color: COLOR.inkSoft }, spacing: { before: 0, after: 0 }, keepNext: true })]
            : []),
        ],
      })],
    }))
    stufen.forEach((st, si) => rows.push(new TableRow({
      cantSplit: true,
      children: [
        zelle([mitte(String(si), 17, { bold: true, font: 'Consolas' })], 0),
        zelle([p(st, { run: { size: pt(eba, 18, 21) }, spacing: { before: 0, after: 0, line: eba ? 240 : 252, lineRule: LineRuleType.AUTO } })], 1),
        zelle([kaestchenMitte()], 2),
        zelle([kaestchenMitte()], 3),
      ],
    })))
  }
  out.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }))

  out.push(p('DAS VERBESSERE ICH …', { run: { color: AKZENT, bold: true, size: 14, font: 'Consolas' }, spacing: { before: 160, after: 0 }, keepNext: true }))
  out.push(karoFeld(170, 17, AKZENT))
  out.push(p('RÜCKMELDUNG, DIE ICH ERHALTEN HABE', { run: { color: AKZENT, bold: true, size: 14, font: 'Consolas' }, spacing: { before: 120, after: 0 }, keepNext: true }))
  out.push(karoFeld(170, ZEILE_MM, AKZENT))
  return out
}

/** Vier Abschnitte = vier Seiten in der Folge A1–A4. `null` ohne `gemeinsamer_auftrag`. */
export function buildAuftragsbogen({ set, abteilung, logoPng = null }: BuildAuftragsbogenOpts): Document | null {
  const ga = set?.gemeinsamer_auftrag
  if (!set || !ga) return null
  const docTitel = `Auftragsbogen · ${ga.titel ?? ''}`.trim()
  const seiten = [seiteA1(ga, set), seiteA2(ga, set), seiteA3(ga, set), seiteA4(ga, set)]
  return new Document({
    creator: 'HKO Renderer',
    title: docTitel,
    description: DOC_CODE,
    styles: STILE_EINHEIT,
    sections: seiten.map((children) => ({ ...sectionProps(DOC_CODE, docTitel, abteilung, logoPng, { logo: [96, 37], randOben: 24, balken: AKZENT }), children })),
  })
}
