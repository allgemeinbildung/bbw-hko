// docx-rollenkarten-v42.ts — Rollenkarten (Entscheid Pietro 05.12.2026) als Word-Dokument.
// Spiegel von DocRollenkarten.tsx: je Heft ein Abschnitt in der Heftfarbe, zwei Karten je Seite,
// jede Karte eine Tabelle mit gestricheltem Rand (Schnittlinie). Kontur statt Farbe.

import { Document, Paragraph, TextRun, Table, TableRow, TableCell, BorderStyle, HeightRule, LineRuleType, TabStopType, WidthType } from 'docx'
import { COLOR, STILE_EINHEIT, p, sectionHead, sectionProps } from './docx-primitives'
import { heftPalette } from './docx-heft-v42-gemeinsam'
import { ROLLEN_FELDER, ROLLEN_SATZANFAENGE, rollenSeiten, rollenVon } from './rollen'
import { ROLLEN_DOC_CODE } from '../../components/einheiten/docs/DocRollenkarten'
import type { Rollenkarte, SituationJson } from './types'

export interface BuildRollenkartenOpts {
  hefte: { buchstabe: 'A' | 'B'; sit: SituationJson | null | undefined }[]
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

const STRICH = { style: BorderStyle.DASHED, size: 10, color: COLOR.ink }

function karteDocx(k: Rollenkarte, buchstabe: string, nr: number, akzent: string): Table {
  const kinder: Paragraph[] = [
    new Paragraph({
      children: [
        new TextRun({ text: k.rolle, bold: true, size: 30 }),
        new TextRun({ text: `\tHEFT ${buchstabe} · KARTE ${nr}  ✂`, size: 16, font: 'Consolas' }),
      ],
      tabStops: [{ type: TabStopType.RIGHT, position: 9300 }],
      border: { bottom: { style: BorderStyle.SINGLE, size: 12, color: akzent, space: 3 } },
      spacing: { before: 0, after: 100 },
    }),
  ]
  for (const f of ROLLEN_FELDER) {
    kinder.push(p(f.frage, { run: { bold: true, size: 20 }, spacing: { before: 40, after: 0 } }))
    kinder.push(p(k[f.key] || '', { run: { size: 22 }, spacing: { before: 0, after: 60, line: 290, lineRule: LineRuleType.AUTO } }))
  }
  const satz = (k.satzanfaenge || []).filter(Boolean).slice(0, 2)
  if (satz.length) {
    kinder.push(new Paragraph({
      children: [new TextRun({ text: ROLLEN_SATZANFAENGE, bold: true, size: 20 })],
      border: { top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.line, space: 4 } },
      spacing: { before: 80, after: 0 },
    }))
    satz.forEach((s) => kinder.push(p([new TextRun({ text: `«${s}»`, italics: true, size: 22 })], { spacing: { before: 0, after: 20 } })))
  }
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      cantSplit: true,
      // 108 mm wie im HTML; feste Höhe, damit zwei Karten genau eine Seite füllen.
      height: { value: Math.round(108 * 56.7), rule: HeightRule.EXACT },
      children: [new TableCell({
        children: kinder,
        borders: { top: STRICH, bottom: STRICH, left: STRICH, right: STRICH },
        margins: { top: 200, bottom: 120, left: 280, right: 280 },
      })],
    })],
  })
}

/** Ein Abschnitt je Seite (zwei Karten), Akzent in der Farbe des Hefts. `null` ohne Rollenkarten. */
export function buildRollenkarten({ hefte, abteilung, logoPng = null }: BuildRollenkartenOpts): Document | null {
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
        ...sectionHead(s.buchstabe, `Rollenkarten · ${s.titel}`, akzent),
        p('Ausschneiden und verteilen. Lesen Sie nur Ihre eigene Karte. Verraten Sie Ihrem Gegenüber nicht, was darauf steht.', { run: { size: 19 }, spacing: { before: 0, after: 120 } }),
      ]
      s.karten.forEach(({ karte, nr }, i) => {
        if (i) kinder.push(p('', { spacing: { before: 0, after: 0, line: 280, lineRule: LineRuleType.EXACT } }))
        kinder.push(karteDocx(karte, s.buchstabe, nr, akzent))
      })
      return { ...sectionProps(ROLLEN_DOC_CODE, `Rollenkarten · Heft ${s.buchstabe}`, abteilung, logoPng, { logo: [96, 37], randOben: 24, balken: akzent }), children: kinder }
    }),
  })
}
