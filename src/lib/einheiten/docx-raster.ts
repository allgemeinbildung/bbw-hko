// docx-raster.ts — Bilder für die Word-Dokumente, die Word selbst nicht zeichnen kann:
// das Karo-Raster der Schreibfelder (wie `.feld` im HTML) und der Farbbalken oben.
//
// Das Raster liegt als Bild *hinter* einer Tabellenzelle: getippt wird normal in die
// Zelle, die Zeilen sind auf zwei Kästchen (8.5 mm) gestellt.

import {
  Paragraph, TextRun, Table, TableRow, TableCell, ImageRun, BorderStyle, WidthType,
  HeightRule, LineRuleType, TableLayoutType, HorizontalPositionRelativeFrom,
  VerticalPositionRelativeFrom, TextWrappingType,
} from 'docx'
import { rasterPng, farbPng } from './png'

const MM_TWIPS = 56.6929
const MM_EMU = 36000
const mmPx = (mm: number) => (mm / 25.4) * 96

/** Kästchenmass wie `--kaestchen` im Renderer-CSS. */
export const KAESTCHEN_MM = 4.25
/** Rasterfarbe wie `--line`. */
const RASTER_FARBE = 'BDC3C7'

function bildHinten(png: Uint8Array, breiteMm: number, hoeheMm: number, seite = false): ImageRun {
  return new ImageRun({
    type: 'png',
    data: png,
    transformation: { width: mmPx(breiteMm), height: mmPx(hoeheMm) },
    floating: {
      horizontalPosition: {
        relative: seite ? HorizontalPositionRelativeFrom.PAGE : HorizontalPositionRelativeFrom.COLUMN,
        offset: 0,
      },
      verticalPosition: {
        relative: seite ? VerticalPositionRelativeFrom.PAGE : VerticalPositionRelativeFrom.PARAGRAPH,
        offset: seite ? 0 : Math.round(0.1 * MM_EMU),
      },
      behindDocument: true,
      allowOverlap: true,
      layoutInCell: !seite,
      wrap: { type: TextWrappingType.NONE },
    },
  } as any)
}

/**
 * Kariertes Schreibfeld. `breiteMm` / `hoeheMm` sind Höchstmasse — gesetzt werden ganze
 * Kästchen. Eine Zelle, wächst beim Tippen mit (das Raster bleibt bei der Sollhöhe).
 */
export function karoFeld(breiteMm: number, hoeheMm: number, akzent: string): Table {
  const spalten = Math.max(4, Math.floor(breiteMm / KAESTCHEN_MM))
  const zeilen = Math.max(2, Math.floor(hoeheMm / KAESTCHEN_MM))
  const b = spalten * KAESTCHEN_MM
  const h = zeilen * KAESTCHEN_MM
  const zeile = (mm: number, children: any[] = []) => new Paragraph({
    children,
    spacing: { before: 0, after: 0, line: Math.round(mm * MM_TWIPS), lineRule: LineRuleType.EXACT },
    indent: { left: 140, right: 140 },
  })
  const volle = Math.floor(zeilen / 2)
  const absaetze: Paragraph[] = []
  for (let i = 0; i < volle; i++) {
    absaetze.push(zeile(2 * KAESTCHEN_MM, i === 0 ? [bildHinten(rasterPng(spalten, zeilen, RASTER_FARBE), b, h)] : [new TextRun({ text: '' })]))
  }
  if (zeilen % 2) absaetze.push(zeile(KAESTCHEN_MM))
  const rand = { style: BorderStyle.SINGLE, size: 6, color: akzent }
  const breite = Math.round(b * MM_TWIPS)
  return new Table({
    width: { size: breite, type: WidthType.DXA },
    columnWidths: [breite],
    layout: TableLayoutType.FIXED,
    rows: [new TableRow({
      cantSplit: true,
      height: { value: Math.round(h * MM_TWIPS), rule: HeightRule.ATLEAST },
      children: [new TableCell({
        children: absaetze,
        width: { size: breite, type: WidthType.DXA },
        margins: { top: 0, bottom: 0, left: 0, right: 0 },
        borders: { top: rand, bottom: rand, left: rand, right: rand },
      })],
    })],
  })
}

/** Farbbalken am oberen Seitenrand (volle Breite, 5 mm) — gehört in den Seitenkopf. */
export function farbBalken(farbe: string): ImageRun {
  return bildHinten(farbPng(farbe), 210, 5, true)
}
