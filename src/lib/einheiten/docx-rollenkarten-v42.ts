// docx-rollenkarten-v42.ts — Rollenkarten (Entscheid Pietro 05.12.2026) als Word-Dokument.
// Spiegel von DocRollenkarten.tsx: je Heft ein Abschnitt in der Heftfarbe, jede Karte auf einer
// eigenen halben A4-Seite, jede Karte eine Tabelle mit gestricheltem Rand (Schnittlinie). Innen
// links die vier Felder, rechts «So spielen Sie Ihre Rolle», unten die allgemeinen Spielregeln.
// Kontur statt Farbe.

import { Document, Paragraph, TextRun, Table, TableRow, TableCell, BorderStyle, HeightRule, LineRuleType, TabStopType, WidthType, VerticalAlign } from 'docx'
import { COLOR, STILE_EINHEIT, p, sectionProps } from './docx-primitives'
import { heftPalette } from './docx-heft-v42-gemeinsam'
import { ROLLEN_FELDER, ROLLEN_REGELN, ROLLEN_SATZANFAENGE, ROLLEN_SPIELHILFE, rollenHilfe, rollenSeiten, rollenVon } from './rollen'
import { ROLLEN_DOC_CODE } from '../../components/einheiten/docs/DocRollenkarten'
import type { Rollenkarte, SituationJson } from './types'

export interface BuildRollenkartenOpts {
  hefte: { buchstabe: 'A' | 'B'; sit: SituationJson | null | undefined }[]
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
  /** Nur für die Messung: `atleast` lässt eine zu volle Karte wachsen statt sie abzuschneiden. */
  hoehe?: 'exact' | 'atleast'
}

const STRICH = { style: BorderStyle.DASHED, size: 10, color: COLOR.ink }
const KEIN = { style: BorderStyle.NONE, size: 0, color: 'FFFFFF' }
const DUENN = { style: BorderStyle.SINGLE, size: 4, color: COLOR.line }
/** Kartenhöhe: eine halbe Seite (Satzspiegel ab Kopf ca. 244 mm − Einleitung − Abstand − Schlussabsatz). */
const KARTE_MM = 112

const etikett = (t: string) => p(t, { run: { bold: true, size: 18 }, spacing: { before: 50, after: 0 } })
const text = (t: string, kursiv = false) => p([new TextRun({ text: t, size: 19, italics: kursiv })], { spacing: { before: 0, after: 20, line: 250, lineRule: LineRuleType.AUTO } })

function karteDocx(k: Rollenkarte, buchstabe: string, nr: number, akzent: string, hoehe: 'exact' | 'atleast'): Table {
  const hilfe = rollenHilfe(k)
  const links: Paragraph[] = []
  for (const f of ROLLEN_FELDER) {
    links.push(etikett(f.frage))
    links.push(p(k[f.key] || '', { run: { size: 20 }, spacing: { before: 0, after: 30, line: 260, lineRule: LineRuleType.AUTO } }))
  }
  const rechts: Paragraph[] = [p(ROLLEN_SPIELHILFE, { run: { bold: true, size: 20 }, spacing: { before: 0, after: 20 } })]
  if (hilfe.haltung) rechts.push(etikett('So trete ich auf'), text(hilfe.haltung))
  if (hilfe.start) rechts.push(etikett('Mein erster Satz'), text(`«${hilfe.start}»`, true))
  const satz = (k.satzanfaenge || []).filter(Boolean).slice(0, 2)
  if (satz.length) rechts.push(etikett(ROLLEN_SATZANFAENGE), ...satz.map((s) => text(`«${s}»`, true)))
  if (hilfe.stolpersteine.length) rechts.push(etikett('Passen Sie auf'), ...hilfe.stolpersteine.map((s) => text(`– ${s}`)))

  const innen = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    columnWidths: [5300, 4300],
    borders: { top: KEIN, bottom: KEIN, left: KEIN, right: KEIN, insideHorizontal: KEIN, insideVertical: KEIN },
    rows: [new TableRow({
      children: [
        new TableCell({ children: links, width: { size: 55, type: WidthType.PERCENTAGE }, borders: { top: KEIN, bottom: KEIN, left: KEIN, right: KEIN }, margins: { left: 0, right: 160 } }),
        new TableCell({ children: rechts, width: { size: 45, type: WidthType.PERCENTAGE }, borders: { top: KEIN, bottom: KEIN, right: KEIN, left: DUENN }, margins: { left: 200, right: 0 } }),
      ],
    })],
  })

  const kinder: (Paragraph | Table)[] = [
    new Paragraph({
      children: [
        new TextRun({ text: k.rolle, bold: true, size: 28 }),
        new TextRun({ text: `\tHEFT ${buchstabe} · KARTE ${nr}  ✂`, size: 16, font: 'Consolas' }),
      ],
      tabStops: [{ type: TabStopType.RIGHT, position: 9300 }],
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: akzent, space: 3 } },
      spacing: { before: 0, after: 60 },
    }),
    innen,
    new Paragraph({
      children: [new TextRun({ text: 'Immer gilt: ', bold: true, size: 17 }), new TextRun({ text: ROLLEN_REGELN.join(' · '), size: 17 })],
      border: { top: DUENN },
      spacing: { before: 80, after: 0, line: 230, lineRule: LineRuleType.AUTO },
    }),
  ]
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      cantSplit: true,
      // Feste Höhe: jede Karte füllt genau eine halbe Seite.
      height: { value: Math.round(KARTE_MM * 56.7), rule: hoehe === 'exact' ? HeightRule.EXACT : HeightRule.ATLEAST },
      children: [new TableCell({
        children: kinder,
        verticalAlign: VerticalAlign.TOP,
        borders: { top: STRICH, bottom: STRICH, left: STRICH, right: STRICH },
        margins: { top: 180, bottom: 100, left: 260, right: 260 },
      })],
    })],
  })
}

/** Ein Abschnitt je Seite (zwei Karten, je eine halbe Seite), Akzent in der Farbe des Hefts. `null` ohne Rollenkarten. */
export function buildRollenkarten({ hefte, abteilung, logoPng = null, hoehe = 'exact' }: BuildRollenkartenOpts): Document | null {
  const mit = hefte.map((h) => ({ ...h, karten: rollenVon(h.sit), titel: h.sit?.titel ?? '' })).filter((h) => h.karten.length)
  if (!mit.length) return null
  const seiten = rollenSeiten(mit)
  return new Document({
    creator: 'HKO Renderer',
    title: 'Rollenkarten',
    description: ROLLEN_DOC_CODE,
    styles: STILE_EINHEIT,
    sections: seiten.map((s) => {
      const sit = mit.find((h) => h.buchstabe === s.buchstabe)!.sit!
      const { akzent } = heftPalette(sit)
      const kinder: (Paragraph | Table)[] = [
        p([
          new TextRun({ text: `Rollenkarten Heft ${s.buchstabe} · ${s.titel}. `, bold: true, size: 18 }),
          new TextRun({ text: 'Entlang der Linie ausschneiden. Jede Person bekommt nur ihre eigene Hälfte und verrät nicht, was darauf steht.', size: 18 }),
        ], { spacing: { before: 0, after: 100 } }),
      ]
      s.karten.forEach(({ karte, nr }, i) => {
        if (i) kinder.push(p('', { spacing: { before: 0, after: 0, line: 240, lineRule: LineRuleType.EXACT } }))
        kinder.push(karteDocx(karte, s.buchstabe, nr, akzent, hoehe))
      })
      return { ...sectionProps(ROLLEN_DOC_CODE, `Rollenkarten · Heft ${s.buchstabe}`, abteilung, logoPng, { logo: [96, 37], randOben: 24, balken: akzent }), children: kinder }
    }),
  })
}
