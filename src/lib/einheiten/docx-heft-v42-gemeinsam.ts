// docx-heft-v42-gemeinsam.ts — Heft v4.2 (Word): Kontext und Helfer, die alle
// acht Seiten teilen. Spiegel von src/components/einheiten/docs/heft-v42/gemeinsam.tsx.
//
// Importiert bewusst nur aus docx-primitives.ts, nie aus docx-builder.ts: der
// Builder ruft buildHeftV42 auf, ein Rückimport wäre zirkulär.

import { Table, TableRow, Paragraph, TextRun, BorderStyle, ShadingType, WidthType } from 'docx'
import type { SetJson, SituationJson } from './types'
import { COLOR, p, tcell } from './docx-primitives'
import { istEba } from './v42-profil'

/** Was jede Word-Seite des Hefts bekommt. `sit` ist bereits in genau einer Spur aufgelöst. */
export interface HeftDocxKontext {
  sit: SituationJson
  set: SetJson | null
  mode: 'info' | 'fill'
  /** Hex ohne «#», wie überall in den docx-Bausteinen. */
  akzent: string
  light: string
  mid: string
}

/** Eine Seite = ihre Absätze/Tabellen; buildHeftV42 setzt jede in einen eigenen Abschnitt. */
export type HeftSeiteDocx = (ctx: HeftDocxKontext) => (Paragraph | Table)[]

/**
 * Palette aus `sit_farbe*`. Gleiche Regel wie sitPalette() in docx-builder.ts —
 * hier nachgebaut, weil der Builder nicht importiert werden darf (siehe Kopf).
 */
export function heftPalette(sit: SituationJson): Pick<HeftDocxKontext, 'akzent' | 'light' | 'mid'> {
  const strip = (h?: string) => (h || '').replace('#', '').toUpperCase()
  return {
    akzent: strip(sit.sit_farbe) || COLOR.neutral,
    light: strip(sit.sit_farbe_light) || COLOR.neutralLight,
    mid: strip(sit.sit_farbe_mid) || COLOR.neutralMid,
  }
}

/** Kopf jeder Heftseite: Seitennummer und Seitentitel — Gegenstück zu <SeitenKopf>. */
export function seitenKopfDocx(nr: number, titel: string, ctx: HeftDocxKontext): Paragraph[] {
  // Nummer und Titel auf einer Zeile, wie im HTML.
  return [new Paragraph({
    children: [
      new TextRun({ text: `${String(nr).padStart(2, '0')}   `, color: ctx.akzent, size: 18, bold: true, font: 'Consolas' }),
      new TextRun({ text: titel, color: COLOR.ink, size: 32, bold: true }),
    ],
    spacing: { before: 0, after: 120 },
    keepNext: true,
    keepLines: true,
  })]
}

/**
 * Schriftgrösse je Lehrgang in halben Punkt. EBA-Werte folgen src/styles/v42/eba.css
 * (Besprechung 23.10.2026) — wer dort etwas ändert, ändert hier mit.
 */
export function gross(ctx: HeftDocxKontext, efz: number, eba: number): number {
  return istEba(ctx.sit) ? eba : efz
}

/** Umrandeter Kasten mit optionaler Beschriftung — Gegenstück zu <Kasten>. */
/** `labelGroesse` in halben Punkt (Standard EFZ 7 pt, EBA 8.5 pt); EBA-Denkhilfe nutzt 19 (Besprechung 23.10.2026). */
export function kastenDocx(label: string | null, inhalt: (Paragraph | Table)[], ctx: HeftDocxKontext, labelGroesse = gross(ctx, 14, 17), fuellung?: string): Table {
  const kopf = label ? [p(label.toUpperCase(), { run: { color: ctx.akzent, bold: true, size: labelGroesse } })] : []
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [tcell([...kopf, ...inhalt], {
        ...(fuellung ? { shading: { type: ShadingType.CLEAR, fill: fuellung, color: 'auto' } } : {}),
        borders: {
          top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule },
          bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule },
          left: { style: BorderStyle.SINGLE, size: 24, color: ctx.akzent },
          right: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule },
        },
      })],
    })],
  })
}
