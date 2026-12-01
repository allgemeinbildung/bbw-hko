// docx-builder.ts — ported from renderer/docx-builder.jsx.
// Builds Word (.docx) versions of DOC-S, DOC-KN-S, DOC-KN-LP that mirror the
// React HTML renderers. Runs client-side (in the browser island) so generation
// stays off the Vercel function path.

import {
  Document, Packer, Paragraph, TextRun, Header, Footer,
  HeadingLevel, AlignmentType, BorderStyle, ShadingType,
  Table, TableRow, TableCell, WidthType,
  PageBreak, PageNumber, LineRuleType,
  TabStopType, TabStopPosition, ImageRun, HeightRule,
} from 'docx'

import type { KnJson, KnTyp, PrinzipJson, SetJson, SituationJson, KiJson, LernpromptJson, LernbegleiterJson, LernpromptTechnik, LernbegleiterStrategie } from './types'
import { baukastenFormatLabel, dimensionLabel, istBasisAuftrag, istBasisKarte, istBasisTechnik, istNeueFassung, knTypFuerLernende, leitfragenListe, promptZeile, skName } from './ki-toolbox'
import type { DossierJson, DossierRecherche, DossierScaffold } from '../../components/einheiten/docs/DocEbaDossier'
import { skNameByNr } from '../sk-labels'
import { lookupSprachmodus, unitSprachmodusIds, rezeptionFirst, kompetenzSprachmodusDetails, HOERVERSTAENDNIS_HINWEIS } from './sprachfoerderung'
import { RUBRIK_PUNKTE_LABELS, RUBRIK_ANKREUZ_HINWEIS } from './rubrik-skala'
import {
  A4_W, A4_H, MM, COLOR, BBW_GRUEN, BBW_GRUEN_TINT,
  p, h, sectionHead, badgeRun, spacer, pageBreak, sourceRefRun,
  tcell, dataTable, schreibfeld, skizzeBox, callout, sectionProps, STILE_EINHEIT,
} from './docx-primitives'
import type { SeitenOpts } from './docx-primitives'

/** Kleines Logo (rund 25 mm, wie im HTML) und knappere Ränder — geben der Grundschrift Arial Platz. */
const BOGEN_KOPF: SeitenOpts = { logo: [96, 37], randOben: 24, randSeite: 18 }
import { isV42 } from './spuren'
import { worte } from './v42-profil'
import { knPersonaFelder, knTexte, werkschauTexte } from './kn-lernende'
import { buildHeftV42 } from './docx-heft-v42'


export function sitPalette(sit: SituationJson | null | undefined) {
  if (!sit) return { akzent: COLOR.neutral, light: COLOR.neutralLight, mid: COLOR.neutralMid }
  const strip = (h?: string) => (h || '').replace('#', '').toUpperCase()
  return {
    akzent: strip(sit.sit_farbe) || COLOR.neutral,
    light: strip(sit.sit_farbe_light) || COLOR.neutralLight,
    mid: strip(sit.sit_farbe_mid) || COLOR.neutralMid,
  }
}


/**
 * Layoutschalter — Spiegel von isV3() in DocS.tsx. Einzige Quelle für die
 * Seitenaufteilung ist `template`, nie `status` oder ein anderes Feld.
 */
function isV3(sit: SituationJson): boolean {
  return sit.template === 'default_4page_v3'
}

// E3 — Auftakt-Typ; Spiegel von AUFTAKT_LABEL/AuftaktKasten/LeitfragenIntro in DocS.tsx.
// Feld-präsenz-gesteuert: ohne `auftakt_typ` bleibt das Intro der bisherige Absatz auf Seite 2.
const AUFTAKT_LABEL: Record<NonNullable<SituationJson['auftakt_typ']>, string> = {
  vorbereitung: 'Auftakt · Vorbereitung',
  kontext: 'Auftakt · Kontext',
  pfad: 'Auftakt · Pfad durch die Leitfragen',
}

// `vorbereitung` — Intro als Kasten auf der Cockpit-Seite (nach der Situation, vor der Checkliste).
export function auftaktBlock(sit: SituationJson, akzent: string, light: string): any[] {
  if (sit.auftakt_typ !== 'vorbereitung' || !sit.leitfragen_intro) return []
  return [callout(AUFTAKT_LABEL.vorbereitung, sit.leitfragen_intro, akzent, light), spacer(80)]
}

// Intro auf Seite 2 — bei `vorbereitung` entfällt es hier, bei `kontext`/`pfad` bekommt
// es nur eine Beschriftungszeile davor. Ohne das Feld: unverändert ein Absatz.
export function leitfragenIntroBlock(sit: SituationJson, akzent: string, size: number): any[] {
  if (!sit.leitfragen_intro || sit.auftakt_typ === 'vorbereitung') return []
  const els: any[] = []
  if (sit.auftakt_typ) {
    els.push(p(AUFTAKT_LABEL[sit.auftakt_typ].toUpperCase(), { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 40 } }))
  }
  els.push(p(sit.leitfragen_intro, { run: { color: COLOR.inkSoft, size } }))
  return els
}

// C1 — Checkliste Vollständigkeit (Produkt · Kriterien); pro Kriterien-Zeile: schwarzes ✔ + Box ☐.
// Unter v2 auf der Cockpit-Seite, unter v3 auf der Selbstcheck-Seite vor der Reflexion.
export function checklisteBlock(sit: SituationJson, akzent: string): any[] {
  if (!sit.bewertungsraster) return []
  const els: any[] = []
  els.push(p('CHECKLISTE VOLLSTÄNDIGKEIT', { run: { color: akzent, bold: true, size: 14 } }))
  els.push(dataTable(
    ['Produkt', 'Kriterien'],
    sit.bewertungsraster.map((b) => {
      const bullets = b.vollstaendig_wenn?.filter(Boolean) || []
      const lines = bullets.length ? bullets : (b.kriterium ? [b.kriterium] : [])
      const kritCell = lines.map((v) => new Paragraph({
        children: [
          new TextRun({ text: '✔ ', bold: true, size: 16, color: '000000' }),
          new TextRun({ text: v, size: 16 }),
          new TextRun({ text: '   ☐', bold: true, size: 18, color: '000000' }),
        ],
        spacing: { after: 20 },
      }))
      return [
        new Paragraph({ children: [new TextRun({ text: b.produkt, bold: true, size: 18 })] }),
        kritCell,
      ]
    }),
    akzent, [30, 70],
  ))
  els.push(spacer(80))
  return els
}

// C1 + C2 — cockpit (Deckblatt) now also carries the merged situation block.
// Order mirrors the HTML CockpitPageBody: badges/title/sub-facette → cards →
// situation_text → Leitfrage (+ Spannungsfeld) → Checkliste Vollständigkeit → Ressourcen.
export function cockpitBlock(sit: SituationJson, akzent: string, light: string): any[] {
  const els: any[] = []
  // C1 — no KOMP badge; HF badge without emotion.
  els.push(new Paragraph({
    children: [
      badgeRun('Herausforderung ' + sit.buchstabe, akzent),
    ],
    spacing: { after: 200 },
  }))
  els.push(h(sit.titel || '', 'title'))
  els.push(p(sit.modul_titel || '', { run: { color: COLOR.inkSoft, size: 22, italics: true } }))
  // C1 — sub-facette label only (no "Herausforderung X:" prefix).
  // v3 — Spiegel von CockpitHead in DocS.tsx: die Herausforderung wird zum Statement-Block
  // (12.5pt fett, kein Uppercase, sit-light hinterlegt, kräftige Akzentkante links).
  if (sit.herausforderung?.label) {
    if (isV3(sit)) {
      els.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({
          children: [tcell([
            p(sit.herausforderung.label, {
              run: { color: COLOR.ink, bold: true, size: 25 },
              spacing: { after: 0, line: 320, lineRule: LineRuleType.AUTO },
            }),
          ], {
            shading: { type: ShadingType.SOLID, color: light },
            borders: {
              top: { style: BorderStyle.NIL, size: 0 },
              bottom: { style: BorderStyle.NIL, size: 0 },
              left: { style: BorderStyle.SINGLE, size: 34, color: akzent },
              right: { style: BorderStyle.NIL, size: 0 },
            },
            margins: { top: 120, bottom: 120, left: 160, right: 160 },
          })],
        })],
      }))
      els.push(spacer(80))
    } else {
      els.push(p(sit.herausforderung.label, { run: { color: akzent, bold: true, size: 18 } }))
    }
  }
  els.push(spacer(120))

  els.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [
        tcell([
          p('PERSONA', { run: { color: akzent, bold: true, size: 14 } }),
          p(sit.persona?.beruf || '', { run: { bold: true, size: 24 } }),
          p(`${sit.persona?.betrieb || ''}, ${sit.persona?.ort || ''}`, { run: { color: COLOR.inkSoft, size: 18 } }),
        ], { shading: { type: ShadingType.SOLID, color: light }, borders: {
          left: { style: BorderStyle.SINGLE, size: 16, color: akzent },
          top: { style: BorderStyle.NIL }, bottom: { style: BorderStyle.NIL }, right: { style: BorderStyle.NIL },
        } }),
        tcell([
          p('HANDLUNGSPRODUKT', { run: { color: akzent, bold: true, size: 14 } }),
          p(sit.handlungsprodukt?.format || '', { run: { bold: true, size: 24 } }),
          p(sit.handlungsprodukt?.titel || '', { run: { color: COLOR.inkSoft, size: 18 } }),
        ], { shading: { type: ShadingType.SOLID, color: light }, borders: {
          left: { style: BorderStyle.SINGLE, size: 16, color: akzent },
          top: { style: BorderStyle.NIL }, bottom: { style: BorderStyle.NIL }, right: { style: BorderStyle.NIL },
        } }),
      ],
    })],
  }))
  els.push(spacer(80))

  // page-1 metadata (Lebensbezug + Sprachmodi) — mirrors the HTML cockpit meta (also shown on the HP page)
  {
    const lebensbezug = sit.nrlp?.lebensbezug_text
    const sprachmodi = (sit.nrlp?.sprachmodi || []).filter(Boolean)
    if (lebensbezug) {
      els.push(new Paragraph({
        children: [
          new TextRun({ text: 'LEBENSBEZUG  ', color: akzent, bold: true, size: 13 }),
          new TextRun({ text: lebensbezug, size: 16, color: COLOR.inkSoft }),
        ],
        spacing: { after: 30 },
      }))
    }
    if (sprachmodi.length) {
      els.push(new Paragraph({
        children: [
          new TextRun({ text: 'SPRACHMODI  ', color: akzent, bold: true, size: 13 }),
          new TextRun({ text: sprachmodi.join(' · '), size: 16, color: COLOR.inkSoft }),
        ],
        spacing: { after: 60 },
      }))
    }
  }
  els.push(spacer(80))

  // C2 — merged situation: situation_text + Leitfrage (+ Spannungsfeld). sit-meta + zahlen_tabelle dropped.
  // v3: gerahmte Situations-Karte mit Label — Spiegel zum SituationBlock in DocS.tsx.
  if (isV3(sit)) {
    els.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({
        children: [tcell([
          p('SITUATION', { run: { size: 14, bold: true, color: akzent }, spacing: { after: 60 } }),
          p(sit.situation_text || '', { run: { size: 21 }, spacing: { line: 340, lineRule: LineRuleType.AUTO } }),
        ], {
          width: { size: 100, type: WidthType.PERCENTAGE },
          verticalAlign: 'top',
          margins: { top: 120, bottom: 120, left: 160, right: 160 },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 8, color: akzent },
            bottom: { style: BorderStyle.SINGLE, size: 8, color: akzent },
            left: { style: BorderStyle.SINGLE, size: 8, color: akzent },
            right: { style: BorderStyle.SINGLE, size: 8, color: akzent },
          },
        })],
      })],
    }))
    els.push(spacer(140))
  } else {
    els.push(p(sit.situation_text || '', { run: { size: 22 }, spacing: { after: 160, line: 360, lineRule: LineRuleType.AUTO } }))
  }
  els.push(callout('Leitfrage', sit.leitfrage || '', akzent, light))
  if (sit.mehrdeutigkeit?.trade_off) {
    els.push(spacer(80))
    els.push(callout('Spannungsfeld', sit.mehrdeutigkeit.trade_off, akzent, light))
  }
  els.push(spacer(140))

  // E3 — Auftakt «Vorbereitung»: Intro steht hier statt auf Seite 2.
  els.push(...auftaktBlock(sit, akzent, light))

  // C1 — Checkliste Vollständigkeit; unter v3 steht sie stattdessen auf der Selbstcheck-Seite.
  if (!isV3(sit)) els.push(...checklisteBlock(sit, akzent))

  // C1 — "Quellen" → "Ressourcen"
  if (sit.quellen_anker) {
    els.push(p('RESSOURCEN', { run: { color: akzent, bold: true, size: 14 } }))
    sit.quellen_anker.forEach((q) => {
      const meta = [q.unterueberschrift, [q.ref, q.seiten].filter(Boolean).join(' · ')].filter(Boolean).join('  ·  ')
      els.push(new Paragraph({
        children: [
          new TextRun({ text: q.titel || '', bold: true, size: 18 }),
          ...(meta ? [new TextRun({ text: '  ·  ' + meta, size: 18, color: COLOR.inkSoft })] : []),
        ],
        spacing: { after: 60 },
        indent: { left: 200 },
      }))
    })
  }

  return els
}

// C2 — situationBlock removed; its content (situation_text + Leitfrage + Spannungsfeld) is now part of cockpitBlock.

// Spiegel von LeitfrageRail in DocS.tsx: schmale rechte Spalte pro Leitfrage.
// Gleiche Bedingung, gleiche Platzierung, gleiche drei Blöcke in gleicher Reihenfolge.
type LeitfrageScaffolding = NonNullable<NonNullable<SituationJson['leitfragen']>[number]['scaffolding']>

function railGruppen(sc: LeitfrageScaffolding) {
  return {
    strategien: sc.strategien?.filter(Boolean) || [],
    satzanfaenge: sc.satzanfaenge?.filter(Boolean) || [],
    produkt: sc.produkt?.trim() || '',
  }
}

function hatRailInhalt(sc: LeitfrageScaffolding | undefined): sc is LeitfrageScaffolding {
  if (!sc) return false
  const g = railGruppen(sc)
  return !!(g.strategien.length || g.satzanfaenge.length || g.produkt)
}

/** Guillemets nur setzen, wenn die Daten sie nicht schon mitbringen (wie in DocS.tsx). */
function inGuillemets(s: string): string {
  return /^«.*»$/.test(s.trim()) ? s.trim() : `«${s.trim()}»`
}

export function railZelle(sc: LeitfrageScaffolding, akzent: string): TableCell {
  const { strategien, satzanfaenge, produkt } = railGruppen(sc)
  const els: any[] = []
  const lab = (text: string) => p(text.toUpperCase(), {
    run: { color: akzent, bold: true, size: 12 }, spacing: { before: 60, after: 20 },
  })
  if (strategien.length) {
    els.push(lab('So gehen Sie vor'))
    strategien.forEach((s) => els.push(new Paragraph({
      children: [new TextRun({ text: s, size: 15, color: COLOR.inkMute })],
      bullet: { level: 0 },
      spacing: { after: 20 },
    })))
  }
  if (satzanfaenge.length) {
    els.push(lab('Satzanfänge'))
    satzanfaenge.forEach((s) => els.push(p(inGuillemets(s), {
      run: { size: 15, color: COLOR.inkMute, italics: true }, spacing: { after: 20 },
    })))
  }
  if (produkt) {
    els.push(lab('Ins Produkt'))
    els.push(p(produkt, { run: { size: 15, color: COLOR.inkMute }, spacing: { after: 20 } }))
  }
  return tcell(els, {
    width: { size: 22, type: WidthType.PERCENTAGE },
    verticalAlign: 'top',
    margins: { top: 0, bottom: 0, left: 140, right: 0 },
    borders: {
      top: { style: BorderStyle.NIL, size: 0 },
      bottom: { style: BorderStyle.NIL, size: 0 },
      left: { style: BorderStyle.SINGLE, size: 4, color: COLOR.ruleSoft },
      right: { style: BorderStyle.NIL, size: 0 },
    },
  })
}

export function leitfrageItems(sit: SituationJson, akzent: string, withField: boolean, fieldHeightMm?: number): any[] {
  const els: any[] = []
  sit.leitfragen?.forEach((lf) => {
    const kern: any[] = []
    kern.push(new Paragraph({
      children: [
        new TextRun({ text: 'LF' + lf.nr + '  ', bold: true, color: akzent, size: 22, font: 'Consolas' }),
        new TextRun({ text: lf.text, size: 20 }),
      ],
      spacing: { before: 120, after: 40, line: 320, lineRule: LineRuleType.AUTO },
      keepNext: true,
    }))
    kern.push(new Paragraph({
      children: [
        new TextRun({ text: '[' + (lf.bloom || '') + ']', color: akzent, bold: true, size: 14 }),
        new TextRun({ text: '  ' }),
        sourceRefRun(lf.knoten_ref || '', akzent),
        // Spiegelt DocS: additiv, nur wenn gesetzt — ohne `liefert` bleibt die Meta-Zeile unverändert.
        ...(lf.liefert
          ? [new TextRun({ text: '   → liefert: ' + lf.liefert, color: COLOR.inkMute, size: 15, italics: true })]
          : []),
      ],
      spacing: { after: 80 },
    }))
    if (withField) kern.push(...schreibfeld(fieldHeightMm || lf.feld_hoehe_mm || 15))

    // Ohne `scaffolding` bleibt das LF-Item die bisherige Absatzfolge; mit ihm wird es
    // eine zweispaltige Tabelle (Hauptzelle 78 % / Rail 22 %, randlos bis auf die Trennlinie).
    if (hatRailInhalt(lf.scaffolding)) {
      els.push(new Table({
        width: { size: 100, type: WidthType.PERCENTAGE },
        rows: [new TableRow({
          children: [
            tcell(kern, {
              width: { size: 78, type: WidthType.PERCENTAGE },
              verticalAlign: 'top',
              margins: { top: 0, bottom: 0, left: 0, right: 140 },
              borders: {
                top: { style: BorderStyle.NIL, size: 0 },
                bottom: { style: BorderStyle.NIL, size: 0 },
                left: { style: BorderStyle.NIL, size: 0 },
                right: { style: BorderStyle.NIL, size: 0 },
              },
            }),
            railZelle(lf.scaffolding, akzent),
          ],
        })],
      }))
      // Spiegel zu marginBottom 6mm im DocS-Rail-Item — Luft zwischen den LF-Bloecken.
      els.push(spacer(180))
    } else {
      els.push(...kern)
    }
  })
  return els
}

function reflexionItems(sit: SituationJson, akzent: string, withField: boolean, fieldHeightMm?: number): any[] {
  const els: any[] = []
  sit.reflexion_fragen?.forEach((rf) => {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: String(rf.nr) + '  ', bold: true, color: akzent, size: 22, font: 'Consolas' }),
        new TextRun({ text: rf.text, size: 20 }),
      ],
      spacing: { before: 120, after: 60, line: 320, lineRule: LineRuleType.AUTO },
    }))
    if (rf.sub) els.push(p(rf.sub, { run: { color: COLOR.inkMute, size: 18, italics: true } }))
    if (withField) els.push(...schreibfeld(fieldHeightMm || rf.feld_hoehe_mm || 10))
  })
  return els
}

// C5 — DOCX mindmap as a 2×2 quadrant: center label on top, then 4 cells
// (titel + punkte in full / titel + blank room in skeleton). 4th cell marked optional (dashed).
export function mindmapQuadrant(sit: SituationJson, akzent: string, full: boolean): any[] {
  const els: any[] = []
  const aeste = sit.mindmap_aeste || []

  // Center node (full width)
  els.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [tcell([
        p(sit.mindmap_zentrum || '', { run: { bold: true, color: 'FFFFFF', size: 22 }, alignment: AlignmentType.CENTER }),
      ], {
        shading: { type: ShadingType.SOLID, color: akzent },
        borders: { top: { style: BorderStyle.SINGLE, color: akzent, size: 12 }, bottom: { style: BorderStyle.SINGLE, color: akzent, size: 12 }, left: { style: BorderStyle.NIL }, right: { style: BorderStyle.NIL } },
        margins: { top: 160, bottom: 160, left: 120, right: 120 },
      })],
    })],
  }))
  els.push(spacer(120))

  const cellFor = (ast: typeof aeste[number] | undefined): TableCell => {
    if (!ast) return tcell(p('', { run: { size: 18 } }), { width: { size: 50, type: WidthType.PERCENTAGE } })
    const kids: any[] = [
      new Paragraph({
        children: [
          new TextRun({ text: ast.titel, bold: true, color: akzent, size: 18 }),
          ...(ast.optional ? [new TextRun({ text: '  · optional', color: COLOR.inkMute, size: 14 })] : []),
        ],
        spacing: { after: 60 },
      }),
    ]
    if (full) {
      ast.punkte?.forEach((pt) => kids.push(new Paragraph({ children: [new TextRun({ text: pt, size: 16 })], bullet: { level: 0 }, spacing: { after: 30 } })))
    } else {
      for (let s = 0; s < 4; s++) kids.push(new Paragraph({ children: [new TextRun({ text: '' })], spacing: { line: 320, lineRule: LineRuleType.AUTO } }))
    }
    return tcell(kids, {
      verticalAlign: 'top',
      width: { size: 50, type: WidthType.PERCENTAGE },
      borders: {
        top: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule },
        bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule },
        left: { style: ast.optional ? BorderStyle.DASHED : BorderStyle.SINGLE, size: 12, color: ast.optional ? COLOR.inkMute : akzent },
        right: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule },
      },
    })
  }

  els.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      new TableRow({ children: [cellFor(aeste[0]), cellFor(aeste[1])] }),
      new TableRow({ children: [cellFor(aeste[2]), cellFor(aeste[3])] }),
    ],
  }))
  return els
}

export function mindmapSkelettBlock(sit: SituationJson, akzent: string): any[] {
  const els: any[] = []
  // C5/AS-2 — same hint string as the HTML skeleton.
  els.push(p('Bauen Sie Ihre Mindmap aus Ihren Leitfragen-Antworten und den Ressourcen auf dieser Seite. Zentrum und die vier Ast-Titel sind gesetzt — ergänzen Sie die Detail-Punkte selbst.',
    { run: { italics: true, color: COLOR.inkMute, size: 16 } }))
  els.push(spacer(80))
  els.push(...mindmapQuadrant(sit, akzent, false))
  return els
}

// Dossier mindmap — no diagram (drawn on paper/another device); just hint at the four Ast-Titel.
export function mindmapHinweisBlock(sit: SituationJson, akzent: string): any[] {
  const els: any[] = []
  els.push(p('Die Mindmap erstellen Sie selbst — auf Papier oder einem Gerät. Bauen Sie sie aus dem Zentrum und diesen vier Ästen auf:',
    { run: { italics: true, color: COLOR.inkSoft, size: 16 } }))
  ;(sit.mindmap_aeste || []).forEach((ast, i) => {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: (i + 1) + '. ', bold: true, color: akzent, size: 18, font: 'Consolas' }),
        new TextRun({ text: ast.titel, size: 18 }),
        ...(ast.optional ? [new TextRun({ text: '  · optional', color: COLOR.inkMute, size: 14 })] : []),
      ],
      spacing: { after: 40 },
      indent: { left: 200 },
    }))
  })
  return els
}

// 05 · Methoden — Werkzeugseite als 2×2-Tabelle, damit sie wie im HTML auf eine Seite passt.
// Spiegelt MethodenGrid aus DocS.tsx. Wird nur aufgerufen, wenn `sit.methoden` Daten hat.
/** Schriftgrössen der Methodenkarten (halbe Punkt) — Standard = Bestand. */
const METHODEN_GROESSEN = { intro: 18, nr: 14, name: 19, herkunft: 13, fuer: 14, label: 12, text: 16, beispiel: 15 }
export type MethodenGroessen = typeof METHODEN_GROESSEN

export function methodeZelle(m: NonNullable<SituationJson['methoden']>[number], nr: number, akzent: string, hkoZeile = 'Methodenkarte · nicht im Lehrmittel', gr: MethodenGroessen = METHODEN_GROESSEN): any {
  const els: any[] = []
  els.push(new Paragraph({
    children: [
      new TextRun({ text: `${nr}  `, bold: true, color: m.quelle === 'hko' ? COLOR.inkSoft : akzent, font: 'Consolas', size: gr.nr }),
      new TextRun({ text: m.name, bold: true, size: gr.name }),
    ],
    spacing: { after: 20 },
  }))
  els.push(p(
    m.quelle === 'lehrmittel'
      ? `Lehrmittel Kap. ${m.kap ?? ''}${m.seiten ? ` · ${m.seiten}` : ''}`
      : hkoZeile,
    { run: { color: m.quelle === 'hko' ? COLOR.inkSoft : akzent, bold: true, size: gr.herkunft }, spacing: { after: 30 } },
  ))
  if (m.fuer) els.push(p(m.fuer, { run: { color: COLOR.inkMute, italics: true, size: gr.fuer }, spacing: { after: 60 } }))

  const block = (label: string, text: string) => {
    els.push(p(label.toUpperCase(), { run: { color: m.quelle === 'hko' ? COLOR.inkSoft : akzent, bold: true, size: gr.label }, spacing: { after: 20 } }))
    els.push(p(text, { run: { size: gr.text }, spacing: { after: 70 } }))
  }
  if (m.quelle === 'lehrmittel') {
    if (m.lesen) block('Lesen', m.lesen)
    if (m.tun) block('Damit tun Sie', m.tun)
  } else {
    if (m.schritte?.length) block('So geht das', m.schritte.filter(Boolean).map((s, j) => `${j + 1} ${s}`).join('  '))
    if (m.ankommt) block('Worauf es ankommt', m.ankommt)
  }
  if (m.beispiel?.length) {
    els.push(p('SO SIEHT DAS AUS', { run: { color: m.quelle === 'hko' ? COLOR.inkSoft : akzent, bold: true, size: gr.label }, spacing: { after: 20 } }))
    m.beispiel.filter(Boolean).forEach((z) => {
      els.push(p(z, { run: { color: COLOR.inkSoft, size: gr.beispiel }, indent: { left: 160 }, spacing: { after: 10 } }))
    })
    els.push(spacer(50))
  }
  if (m.fehler) block('Typischer Fehler', m.fehler)
  if (m.merk) els.push(p(m.merk, { run: { color: COLOR.inkSoft, size: gr.beispiel }, spacing: { before: 40 } }))

  const kante = m.quelle === 'hko'
    ? { style: BorderStyle.DOTTED, size: 8, color: COLOR.inkSoft }
    : { style: BorderStyle.SINGLE, size: 12, color: akzent }
  const rahmen = m.quelle === 'hko'
    ? { style: BorderStyle.DASHED, size: 4, color: COLOR.inkMute }
    : { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule }
  return tcell(els, {
    width: { size: 50, type: WidthType.PERCENTAGE },
    borders: { top: kante, bottom: rahmen, left: rahmen, right: rahmen },
  })
}

export function methodenBlock(sit: SituationJson, akzent: string, gr: MethodenGroessen = METHODEN_GROESSEN): any[] {
  // Gleiche Gewichtssortierung wie im HTML (MethodenGrid): leichte Karten zuerst.
  const angereichert = (m: NonNullable<SituationJson['methoden']>[number]) => !!(m.beispiel?.length || m.fehler)
  const items = (sit.methoden || []).filter(Boolean)
    .slice()
    .sort((a, b) => Number(angereichert(a)) - Number(angereichert(b)))
  if (!items.length) return []
  const els: any[] = []
  // Heft v4.2: Einleitung und Herkunftszeile je Lehrgang (v42-profil.ts); im Bestand fest.
  const w = isV42(sit) ? worte(sit) : null
  els.push(p(
    w?.methodenIntro ?? 'Vier Werkzeuge, vier Felder. Wo ein Kapitel steht, schlagen Sie im Lehrmittel nach — hier steht, was Sie damit für diese Abgabe machen. Die übrigen Felder stehen für sich.',
    { run: { color: COLOR.inkSoft, size: gr.intro }, spacing: { after: 140 } },
  ))
  const rows: any[] = []
  for (let i = 0; i < items.length; i += 2) {
    const paar = items.slice(i, i + 2)
    const zellen = paar.map((m, j) => methodeZelle(m, i + j + 1, akzent, w?.methodenkarteHko, gr))
    // Ungerade Restzelle auffüllen, damit die Tabelle rechteckig bleibt.
    if (zellen.length === 1) zellen.push(tcell([p('')], { width: { size: 50, type: WidthType.PERCENTAGE } }))
    rows.push(new TableRow({ children: zellen }))
  }
  els.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }))
  return els
}

// C6 — Handlungsprodukt Anleitung (6a): metadata → beschreibung → Schritte → Abgabe → Gütekriterien → Scaffolding.
// No write area here; the fill-mode Arbeitsfläche (6b) is emitted in buildDocS after a page break.
export function handlungsproduktBlock(sit: SituationJson, akzent: string): any[] {
  const hp = sit.handlungsprodukt
  if (!hp) return []
  const els: any[] = []

  // metadata (Lebensbezug + Sprachmodi) — replaces the old format badge / "Du übst"-Marker
  const lebensbezug = sit.nrlp?.lebensbezug_text
  const sprachmodi = (sit.nrlp?.sprachmodi || []).filter(Boolean)
  if (lebensbezug) {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: 'LEBENSBEZUG  ', color: akzent, bold: true, size: 14 }),
        new TextRun({ text: lebensbezug, size: 18, color: COLOR.inkSoft }),
      ],
      spacing: { after: 40 },
    }))
  }
  if (sprachmodi.length) {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: 'SPRACHMODI  ', color: akzent, bold: true, size: 14 }),
        new TextRun({ text: sprachmodi.join(' · '), size: 18, color: COLOR.inkSoft }),
      ],
      spacing: { after: 140 },
    }))
  }

  els.push(p(hp.beschreibung || '', { run: { size: 22 }, spacing: { after: 160, line: 360, lineRule: LineRuleType.AUTO } }))
  hp.schritte?.forEach((s, i) => {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: String(i + 1).padStart(2, '0') + '  ', bold: true, color: akzent, font: 'Consolas', size: 20 }),
        new TextRun({ text: s.label, bold: true, size: 20 }),
      ],
      spacing: { before: 100, after: 30 },
      keepNext: true,
    }))
    els.push(p(s.hint || '', { run: { color: COLOR.inkSoft, size: 18 }, indent: { left: 400 } }))
  })

  // "Das liefern Sie ab" — konkrete Abgabe(n)
  if (hp.abgaben?.length) {
    els.push(spacer(80))
    els.push(p('DAS LIEFERN SIE AB', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 40 } }))
    hp.abgaben.filter(Boolean).forEach((a) => {
      els.push(new Paragraph({
        children: [
          new TextRun({ text: '•  ', color: akzent, bold: true, size: 20 }),
          new TextRun({ text: a, size: 20 }),
        ],
        spacing: { after: 30 },
        indent: { left: 200 },
      }))
    })
  }

  // C6 — Gütekriterien (lernfortschritt.kriterien): ☐ + kriterium — indikator (gewicht ignored)
  const kriterien = sit.lernfortschritt?.kriterien?.filter((k) => k && (k.kriterium || k.indikator)) || []
  if (kriterien.length) {
    els.push(spacer(80))
    els.push(p('GÜTEKRITERIEN', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 40 } }))
    kriterien.forEach((k) => {
      els.push(new Paragraph({
        children: [
          new TextRun({ text: '☐  ', bold: true, color: akzent, size: 20 }),
          new TextRun({ text: k.kriterium || '', bold: true, size: 18 }),
          ...(k.indikator ? [new TextRun({ text: ' — ' + k.indikator, size: 18, color: COLOR.inkSoft })] : []),
        ],
        spacing: { after: 40 },
        indent: { left: 200 },
      }))
    })
  }

  // C6 — Scaffolding (Satzanfänge · Strategien · Struktur)
  const sc = hp.scaffolding
  if (sc) {
    const groups: Array<[string, string[] | undefined]> = [
      ['Satzanfänge', sc.satzanfaenge],
      ['Strategien', sc.strategien],
      ['Struktur', sc.struktur],
    ]
    const present = groups.filter(([, items]) => (items?.filter(Boolean).length || 0) > 0)
    if (present.length) {
      els.push(spacer(80))
      els.push(p('WIE GEHT DAS?', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 40 } }))
      present.forEach(([label, items]) => {
        els.push(p(label, { run: { color: akzent, bold: true, size: 16 }, spacing: { before: 60, after: 20 } }))
        items!.filter(Boolean).forEach((it) => {
          els.push(new Paragraph({ children: [new TextRun({ text: it, size: 18 })], bullet: { level: 0 }, spacing: { after: 20 }, indent: { left: 200 } }))
        })
      })
    }
  }

  return els
}

// C8 — the embedded austausch block was removed from DOC-S. The set-level
// "Austausch & Transfer" content now lives in the standalone buildAustausch() below.

export interface BuildDocSOpts {
  sit: SituationJson
  set: SetJson | null
  abteilung?: string
  mode: 'info' | 'fill'
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildDocS(opts: BuildDocSOpts): Document {
  // Heft v4.2: eigener Builder mit acht festen Seiten (Leitfaden §3) — Spiegel der Weiche in DocS().
  if (isV42(opts.sit)) return buildHeftV42(opts)
  const { sit, abteilung, mode, logoPng = null } = opts
  const palette = sitPalette(sit)
  const akzent = palette.akzent
  const light = palette.light
  const docCode = `DOC-S · HF ${sit.buchstabe} · ${mode === 'info' ? 'DOSSIER' : 'AUFTRAG'}`
  const docTitel = sit.titel || ''

  // C1/C2/C6/C8 — page 1 cockpit carries the merged situation; HP split into Anleitung + Arbeitsfläche;
  // austausch lives in the standalone DOC-AUSTAUSCH.
  const children: any[] = []
  children.push(...cockpitBlock(sit, akzent, light))
  if (mode === 'fill') {
    children.push(...sectionHead('02 · Wissensecke', 'Leitfragen', akzent, true))
    children.push(...leitfragenIntroBlock(sit, akzent, 18))
    // v3: eine Schreiblinie weniger — Spiegel zu lfFieldMm in DocS.tsx (Rail-Umbruch).
    children.push(...leitfrageItems(sit, akzent, true, isV3(sit) ? 51 : 55))
    children.push(...sectionHead('03 · Mindmap', sit.mindmap_zentrum || '', akzent, true))
    children.push(...mindmapSkelettBlock(sit, akzent))
    children.push(...sectionHead('04 · Handlungsprodukt', sit.handlungsprodukt?.titel || '', akzent, true))
    children.push(...handlungsproduktBlock(sit, akzent))
    // Werkzeugseite nur bei vorhandenen Methoden-Daten — sonst bleibt der Bogen wie bisher.
    const hatMethoden = (sit.methoden?.length ?? 0) > 0
    if (hatMethoden) {
      children.push(...sectionHead('05 · Methoden', 'Womit Sie das herstellen', akzent, true))
      children.push(...methodenBlock(sit, akzent))
    }
    children.push(pageBreak())
    // 6b — full-page writing surface: no "Arbeitsfläche" heading, box fills the page
    children.push(skizzeBox(235, sit.handlungsprodukt?.schreib_label || 'HIER ERARBEITEN', akzent))
    children.push(...sectionHead(hatMethoden ? '06 · Selbstcheck' : '05 · Selbstcheck', 'Reflexion', akzent, true))
    // v3: erst Vollständigkeit prüfen, dann reflektieren.
    if (isV3(sit)) children.push(...checklisteBlock(sit, akzent))
    // Antwortfläche = schreibfeld(): lines = max(3, ceil(mm/8.5) + 1). 35 mm → 6 Linien (v2),
    // 8 mm → 3 Linien (v3), damit Checkliste + Reflexion auf eine Seite passen. Gleicher
    // Zahlenwert wie im HTML-Bogen, obwohl die Formel dort +2 statt +1 rechnet.
    children.push(...reflexionItems(sit, akzent, true, isV3(sit) ? 8 : 35))
  } else {
    children.push(...sectionHead('02 · Wissensecke', 'Leitfragen', akzent, true))
    children.push(...leitfragenIntroBlock(sit, akzent, 16))
    children.push(...leitfrageItems(sit, akzent, false))
    // Mindmap hint shares the Leitfragen page (Dossier saves a page) — no diagram, drawn off-sheet.
    children.push(...sectionHead('03 · Mindmap', sit.mindmap_zentrum || '', akzent))
    children.push(...mindmapHinweisBlock(sit, akzent))
    children.push(...sectionHead('04 · Handlungsprodukt', sit.handlungsprodukt?.titel || '', akzent, true))
    children.push(...handlungsproduktBlock(sit, akzent))
    children.push(...sectionHead('05 · Selbstcheck', 'Reflexion', akzent, true))
    // v3: erst Vollständigkeit prüfen, dann reflektieren.
    if (isV3(sit)) children.push(...checklisteBlock(sit, akzent))
    children.push(...reflexionItems(sit, akzent, false))
  }

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

export interface BuildAustauschOpts {
  set: SetJson | null
  sits?: (SituationJson | null)[]
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

// C8 — standalone set-level "Austausch & Transfer" document (mirrors DocAustausch.tsx).
export function buildAustausch({ set, sits = [], abteilung, logoPng = null }: BuildAustauschOpts): Document {
  const akzent = COLOR.neutral
  const docCode = 'DOC-AUSTAUSCH · SET-ABSCHLUSS'
  const docTitel = 'Austausch & Transfer'

  const validSits = (sits || []).filter((s): s is SituationJson => Boolean(s))
  const ap = set?.austausch_phase
  const da = set?.dekontextualisierungs_aufgabe
  // back-compat: prefer the new structured closure keys, fall back to the legacy names
  const gruppe = ap?.gruppenpuzzle ?? ap?.gruppenarbeit_jigsaw
  const plenum = ap?.plenum ?? ap?.einzelarbeit_plenum
  const einzel = ap?.einzelauftrag
  const konzeptFor = (s: SituationJson) => set?.konzept_progression?.find((k) => k.herausforderung === s.id)?.konzept

  // Transfer is a template-constant set task → generic writing scaffold + self-check (mirrors DocAustausch.tsx).
  const TRANSFER_SATZANFAENGE = [
    '«Das gemeinsame Prinzip meiner drei Herausforderungen ist …»',
    '«Eine neue Situation, in der dasselbe Prinzip gilt, ist …»',
    '«Dort zeigt es sich konkret so: …»',
    '«Wie in Herausforderung … muss ich auch hier …»',
  ]
  const TRANSFER_CHECKLISTE = [
    'Kernprinzip in eigenen Worten benannt',
    'Neuer, selbst gewählter Kontext (nicht aus dem Unterricht)',
    '5–7 Sätze geschrieben',
    'Mindestens zwei Lehrmittelbegriffe verwendet',
    'Bezug zu mindestens einer der drei Herausforderungen erkennbar',
  ]

  const optionHead = (kuerzel: string, label: string) => new Paragraph({
    children: [
      new TextRun({ text: '☐  ', bold: true, color: akzent, size: 22 }),
      new TextRun({ text: kuerzel + ' · ', bold: true, color: akzent, size: 18, font: 'Consolas' }),
      new TextRun({ text: label, bold: true, size: 20 }),
    ],
    spacing: { before: 120, after: 40 },
    keepNext: true,
  })

  const children: any[] = []

  // ---------------- Page 1 — Austausch ----------------
  children.push(...sectionHead('01 · Austausch', 'Eure drei Lösungen im Vergleich', akzent))
  children.push(p('Ihr habt drei Herausforderungen bearbeitet und je ein Handlungsprodukt erstellt. Vergleicht jetzt eure Lösungen und arbeitet das gemeinsame Prinzip heraus. Wählt eine Sozialform und haltet eure Ergebnisse im Notizfeld fest:',
    { run: { size: 20 }, spacing: { after: 120, line: 340, lineRule: LineRuleType.AUTO } }))
  validSits.forEach((s) => {
    const k = konzeptFor(s)
    children.push(new Paragraph({
      children: [
        new TextRun({ text: 'HF ' + s.buchstabe + ': ', bold: true, color: akzent, size: 18 }),
        new TextRun({ text: s.handlungsprodukt?.format || s.titel || '', size: 18 }),
        ...(k ? [new TextRun({ text: ' — ' + k, size: 16, color: COLOR.inkSoft })] : []),
      ],
      bullet: { level: 0 },
      spacing: { after: 40 },
    }))
  })
  children.push(spacer(80))

  if (einzel) {
    children.push(optionHead('EA', 'Einzelauftrag'))
    children.push(p(einzel, { run: { size: 20 }, indent: { left: 300 } }))
    if (gruppe?.runde_3) {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: 'Und: ', bold: true, color: akzent, size: 18 }),
          new TextRun({ text: gruppe.runde_3, size: 20 }),
        ],
        spacing: { after: 60 }, indent: { left: 300 },
      }))
    }
    children.push(...schreibfeld(8))
  }
  if (gruppe && (gruppe.runde_1 || gruppe.runde_2 || gruppe.runde_3)) {
    children.push(optionHead('GA', 'Gruppenpuzzle'))
    ;([['Runde 1', gruppe.runde_1], ['Runde 2', gruppe.runde_2], ['Runde 3', gruppe.runde_3]] as Array<[string, string | undefined]>).forEach(([lab, text]) => {
      if (!text) return
      children.push(new Paragraph({
        children: [
          new TextRun({ text: lab + '   ', color: akzent, bold: true, size: 16, font: 'Consolas' }),
          new TextRun({ text, size: 20 }),
        ],
        spacing: { after: 60 },
        indent: { left: 300 },
      }))
    })
    children.push(...schreibfeld(8))
  }
  if (plenum) {
    children.push(optionHead('PL', 'Plenum'))
    children.push(p(plenum, { run: { size: 20 }, indent: { left: 300 } }))
    children.push(...schreibfeld(8))
  }

  // ---------------- Page 2 — Transfer ----------------
  children.push(...sectionHead('02 · Transfer', 'Transfer (Einzelarbeit)', akzent, true))
  if (da) {
    children.push(p(da.auftrag || '', { run: { bold: true, size: 20 }, spacing: { after: 60 } }))
    const metaParts = [da.format ? 'Format: ' + da.format : '', da.abgabe ? 'Abgabe: ' + da.abgabe : ''].filter(Boolean)
    if (metaParts.length) children.push(p(metaParts.join('  ·  '), { run: { color: COLOR.inkSoft, size: 16 } }))
    if (validSits.some((s) => s.dekontextualisierung?.frage)) {
      children.push(p('BEISPIELE AUS EUREN HERAUSFORDERUNGEN', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 100, after: 40 } }))
      validSits.forEach((s) => {
        if (!s.dekontextualisierung?.frage) return
        children.push(new Paragraph({
          children: [
            new TextRun({ text: 'HF ' + s.buchstabe + ': ', bold: true, color: akzent, size: 16 }),
            new TextRun({ text: s.dekontextualisierung.frage, size: 18 }),
          ],
          bullet: { level: 0 },
          spacing: { after: 40 },
        }))
      })
    }
  }
  children.push(p('SCHREIBHILFE — SATZANFÄNGE', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 120, after: 40 } }))
  TRANSFER_SATZANFAENGE.forEach((s) => {
    children.push(new Paragraph({ children: [new TextRun({ text: s, size: 18 })], bullet: { level: 0 }, spacing: { after: 30 } }))
  })
  children.push(spacer(80))
  children.push(p('DEIN TRANSFER (5–7 SÄTZE)', { run: { color: akzent, bold: true, size: 14 } }))
  children.push(...schreibfeld(50))
  children.push(spacer(80))
  children.push(p('SELBSTCHECK — HABE ICH DEN TRANSFER RICHTIG GEMACHT?', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 40 } }))
  TRANSFER_CHECKLISTE.forEach((c) => {
    children.push(new Paragraph({
      children: [
        new TextRun({ text: '☐  ', bold: true, color: akzent, size: 18 }),
        new TextRun({ text: c, size: 18 }),
      ],
      spacing: { after: 30 },
      indent: { left: 200 },
    }))
  })

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

// --- EBA Glossar+ (Dossier) ------------------------------------------------
// Word-Export der EBA-Wissens-Einheit. Feldgleich zu DocEbaDossier.tsx: gleiche
// Seiten in gleicher Reihenfolge (Titel · ein Nugget pro Seite · Sprachhilfe ·
// Grundprinzip · Glossar · Notizen). Akzent set-weit BBW-Gruen.

function dossierNuggetCode(id: string): string {
  // nugget_A_01 -> A-01 ; nugget_B_03 -> B-03 ; fallback: id (wie DocEbaDossier)
  const m = id.match(/_([AB])_?0*?(\d+)$/i)
  return m ? `${m[1].toUpperCase()}-${m[2].padStart(2, '0')}` : id
}

// Learner-facing Badge-Beschriftung im Word-Glossar+ — «Info-Karte A-01» (Spiegel von
// infokarteLabel() in DocEbaDossier.tsx); nicht-Karten-IDs unveraendert.
function dossierInfokarteLabel(id: string): string {
  const code = dossierNuggetCode(id)
  return /^[AB]-\d+$/.test(code) ? `Info-Karte ${code}` : code
}

// Recherche-Strip eines Nuggets (mirror RechercheBlock in DocEbaDossier.tsx).
function dossierRechercheBlock(r: DossierRecherche, akzent: string): any[] {
  const queries = Array.isArray(r.suchbegriffe)
    ? r.suchbegriffe.filter(Boolean)
    : (r.suchbegriffe ? [r.suchbegriffe] : [])
  const ki = r.ki_beispiel || (r.ki_prompt ? { prompt: r.ki_prompt } : undefined)
  const hasKi = !!(ki && (ki.prompt || ki.so_fragst_du))
  const lernen = (r.ki_lernen || []).filter((l) => l && l.prompt)
  if (!queries.length && !hasKi && !lernen.length && !r.selbst_pruefen) return []

  const els: any[] = []
  const stripLabel = (icon: string, label: string) => new Paragraph({
    children: [
      new TextRun({ text: icon + '  ', size: 18 }),
      new TextRun({ text: label, bold: true, color: akzent, size: 18 }),
    ],
    spacing: { before: 120, after: 40 },
    keepNext: true,
  })

  if (queries.length) {
    els.push(stripLabel('🔎', 'Suchen Sie online:'))
    queries.forEach((q) => {
      els.push(new Paragraph({ children: [new TextRun({ text: `«${q}»`, size: 18 })], bullet: { level: 0 }, spacing: { after: 20 }, indent: { left: 200 } }))
    })
  }
  if (hasKi) {
    els.push(stripLabel('🤖', 'So fragen Sie die KI:'))
    if (ki!.so_fragst_du) els.push(p(ki!.so_fragst_du, { run: { size: 18 }, indent: { left: 200 } }))
    if (ki!.prompt) els.push(promptBox(ki!.prompt))
    if (ki!.tipp) els.push(p(ki!.tipp, { run: { italics: true, color: COLOR.inkSoft, size: 17 }, indent: { left: 200 } }))
    els.push(p('Prüfen Sie die Antwort an einer sicheren Quelle.', { run: { italics: true, color: COLOR.inkMute, size: 16 }, indent: { left: 200 } }))
  }
  if (lernen.length) {
    els.push(stripLabel('📚', 'So lernen Sie mit KI:'))
    lernen.forEach((l) => {
      els.push(new Paragraph({
        children: [
          ...(l.strategie ? [new TextRun({ text: l.strategie + ': ', bold: true, size: 18 })] : []),
          new TextRun({ text: `«${l.prompt}»`, size: 18 }),
        ],
        bullet: { level: 0 }, spacing: { after: 30 }, indent: { left: 200 },
      }))
    })
  }
  if (r.selbst_pruefen) {
    els.push(new Paragraph({
      children: [
        new TextRun({ text: '✏  ', size: 18 }),
        new TextRun({ text: 'Selbst prüfen: ', bold: true, color: akzent, size: 18 }),
        new TextRun({ text: r.selbst_pruefen, size: 18 }),
      ],
      spacing: { before: 120, after: 40 }, keepNext: true,
    }))
    els.push(...schreibfeld(8))
  }
  return els
}

// Sprachhilfe-Karte (mirror ScaffoldCard: nur Satzanfaenge + so_gehst_du_vor).
function dossierScaffoldBlock(sc: DossierScaffold, akzent: string): any[] {
  const els: any[] = []
  els.push(h(`Herausforderung ${sc.tag || ''} — ${sc.modus_label || sc.sm_id || ''}`, 'section', COLOR.ink))
  const satz = (sc.satzanfaenge || []).filter(Boolean)
  if (satz.length) {
    els.push(p('Satzanfänge', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 80, after: 30 } }))
    satz.forEach((s) => els.push(new Paragraph({ children: [new TextRun({ text: s, size: 19 })], bullet: { level: 0 }, spacing: { after: 30 } })))
  }
  const schritte = (sc.so_gehst_du_vor || []).filter(Boolean)
  if (schritte.length) {
    els.push(spacer(80))
    schritte.forEach((s, i) => {
      els.push(new Paragraph({
        children: [
          new TextRun({ text: String(i + 1) + '  ', bold: true, color: akzent, size: 20, font: 'Consolas' }),
          new TextRun({ text: s.replace(/^\d+\.\s*/, ''), size: 19 }),
        ],
        spacing: { before: 60, after: 40 }, indent: { left: 200 },
      }))
    })
  }
  return els
}

export interface BuildDossierOpts {
  dossier: DossierJson
  abteilung?: string
  kompetenzNr?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildDossier({ dossier, abteilung, kompetenzNr, logoPng = null }: BuildDossierOpts): Document | null {
  if (!dossier) return null
  const kopf = dossier.kopf
  const einleitung = dossier.einleitung
  const nuggets = dossier.nuggets || []
  const scaffolds = dossier.sprachmodi_scaffolds || []
  const tw = dossier.transfer_wissensblatt
  const glossar = dossier.glossar || []

  // leeres Dossier -> kein Dokument (Workbench prueft if (docx))
  if (!kopf && !einleitung && !nuggets.length && !scaffolds.length && !tw && !glossar.length) return null

  const akzent = BBW_GRUEN
  const light = BBW_GRUEN_TINT
  const docCode = 'GLOSSAR+ · EBA'
  const docTitel = kopf?.einheit_titel || 'Glossar+'
  const komp = kompetenzNr || dossier.kompetenz_nr

  // Nuggets sortiert A -> B -> rest (wie DocEbaDossier).
  const aN = nuggets.filter((n) => n.tag === 'A')
  const bN = nuggets.filter((n) => n.tag === 'B')
  const rest = nuggets.filter((n) => n.tag !== 'A' && n.tag !== 'B')
  const ordered = [...aN, ...bN, ...rest]

  const children: any[] = []

  // ---------------- Seite 1 — Titel + Einleitung ----------------
  children.push(p('Glossar+ · EBA', { run: { color: akzent, bold: true, size: 16 }, spacing: { after: 40 } }))
  children.push(h(docTitel, 'title'))
  if (kopf?.kompetenz_text) children.push(p(kopf.kompetenz_text, { run: { italics: true, color: COLOR.inkSoft, size: 20 }, spacing: { after: 120, line: 320, lineRule: LineRuleType.AUTO } }))

  if (kopf) {
    const niveau = kopf.sprachniveau || dossier.sprachniveau || 'A2'
    const metaRows: string[][] = []
    if (kopf.thema_nr) metaRows.push(['Thema', `${kopf.thema_nr}${kopf.thema_titel ? ' · ' + kopf.thema_titel : ''}`])
    if (kopf.lebensbezug_nr) metaRows.push(['Lebensbezug', `${kopf.lebensbezug_nr}${kopf.lebensbezug_text ? ' · ' + kopf.lebensbezug_text : ''}`])
    if (kopf.kompetenz_nr || komp) metaRows.push(['Kompetenz', String(kopf.kompetenz_nr || komp)])
    metaRows.push(['Lehrgang', `EBA 2-jährig · Niveau ${niveau}`])
    children.push(spacer(80))
    children.push(dataTable(['Feld', 'Wert'], metaRows, akzent, [26, 74]))
  }

  if (einleitung && (einleitung.was_ist_das || (einleitung.so_benutzt_du_es?.length || 0) > 0)) {
    children.push(...sectionHead('Einleitung', 'Was ist das Glossar+?', akzent))
    if (einleitung.was_ist_das) children.push(p(einleitung.was_ist_das, { run: { size: 20 }, spacing: { after: 100, line: 340, lineRule: LineRuleType.AUTO } }))
    if ((einleitung.so_benutzt_du_es?.length || 0) > 0) {
      children.push(h('So benutzen Sie es', 'sub', COLOR.ink))
      einleitung.so_benutzt_du_es!.filter(Boolean).forEach((s) => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: '✓  ', bold: true, color: akzent, size: 20 }),
            new TextRun({ text: s, size: 19 }),
          ],
          spacing: { after: 40 }, indent: { left: 200 },
        }))
      })
    }
  }

  // ---------------- Wissen — EIN Nugget pro Seite ----------------
  ;(ordered.length ? ordered : [null]).forEach((n, i) => {
    children.push(pageBreak())
    if (i === 0) children.push(...sectionHead('D1', 'Ihr Glossar+', akzent))
    if (!n) return
    children.push(new Paragraph({
      children: [new TextRun({ text: dossierInfokarteLabel(n.id), bold: true, color: akzent, size: 18, font: 'Consolas' })],
      spacing: { before: 80, after: 20 }, keepNext: true,
    }))
    if (n.titel) children.push(h(n.titel, 'section', COLOR.ink))
    if (n.inhalt) children.push(p(n.inhalt, { run: { size: 20 }, spacing: { after: 120, line: 340, lineRule: LineRuleType.AUTO } }))
    if (n.beispiel) children.push(callout('Beispiel', n.beispiel, akzent, light))
    if (n.recherche) children.push(...dossierRechercheBlock(n.recherche, akzent))
  })

  // ---------------- Sprachhilfe — ein Scaffold pro Seite ----------------
  scaffolds.forEach((sc, i) => {
    children.push(pageBreak())
    if (i === 0) children.push(...sectionHead('D2', 'So schreiben Sie Schritt für Schritt', akzent))
    children.push(...dossierScaffoldBlock(sc, akzent))
  })

  // ---------------- Grundprinzip ----------------
  if (tw) {
    children.push(...sectionHead('D2', 'Das Grundprinzip', akzent, true))
    if (tw.prinzip_in_einfach) children.push(p(tw.prinzip_in_einfach, { run: { bold: true, size: 22 }, spacing: { after: 120, line: 340, lineRule: LineRuleType.AUTO } }))
    if (tw.fachsystematik) children.push(p(tw.fachsystematik, { run: { size: 20 }, spacing: { after: 120, line: 340, lineRule: LineRuleType.AUTO } }))
    const aS = (tw.austausch_scaffolds?.satzanfaenge || []).filter(Boolean)
    if (aS.length) {
      children.push(p('Austausch — Satzanfänge', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 80, after: 30 } }))
      aS.forEach((s) => children.push(new Paragraph({ children: [new TextRun({ text: s, size: 19 })], bullet: { level: 0 }, spacing: { after: 30 } })))
    }
  }

  // ---------------- Glossar (zweispaltig) ----------------
  if (glossar.length) {
    children.push(...sectionHead('D3', 'Glossar — schwierige Wörter einfach erklärt', akzent, true))
    const glossEntry = (g: typeof glossar[number]): Paragraph => new Paragraph({
      children: [
        new TextRun({ text: g.begriff || '', bold: true, size: 18 }),
        new TextRun({ text: ' — ', size: 18, color: COLOR.inkSoft }),
        new TextRun({ text: g.erklaerung_a2 || '', size: 18 }),
        ...(g.beispiel ? [new TextRun({ text: '  Bsp.: ' + g.beispiel, italics: true, size: 16, color: COLOR.inkMute })] : []),
      ],
      spacing: { after: 80, line: 300, lineRule: LineRuleType.AUTO },
    })
    const half = Math.ceil(glossar.length / 2)
    const rows: TableRow[] = []
    for (let i = 0; i < half; i++) {
      const leftG = glossar[i]
      const rightG = glossar[i + half]
      const noBorders = {
        top: { style: BorderStyle.NIL, size: 0 }, bottom: { style: BorderStyle.NIL, size: 0 },
        left: { style: BorderStyle.NIL, size: 0 }, right: { style: BorderStyle.NIL, size: 0 },
      }
      rows.push(new TableRow({
        children: [
          tcell([glossEntry(leftG)], { width: { size: 50, type: WidthType.PERCENTAGE }, verticalAlign: 'top', borders: noBorders, margins: { top: 40, bottom: 40, left: 0, right: 140 } }),
          tcell(rightG ? [glossEntry(rightG)] : [p('', { run: { size: 18 } })], { width: { size: 50, type: WidthType.PERCENTAGE }, verticalAlign: 'top', borders: noBorders, margins: { top: 40, bottom: 40, left: 140, right: 0 } }),
        ],
      }))
    }
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }))
  }

  // ---------------- Notizen ----------------
  children.push(...sectionHead('N', 'Meine Notizen', akzent, true))
  children.push(p('Hier können Sie schreiben: Antworten, Fragen oder wichtige Wörter.', { run: { color: COLOR.inkSoft, size: 18 }, spacing: { after: 120 } }))
  children.push(...schreibfeld(200))

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

// ---------------------------------------------------------------------------
// buildLeseblatt — optionales EBA Lese-Arbeitsblatt (Word). Lesetext aus den
// Dossier-Info-Karten (nuggets[].inhalt, A -> B) + autorierte Aufgaben
// (richtig/falsch, W-Fragen); die Vokabelbox aus dem Glossar steht vor dem Text. Spiegelt DocLeseblatt.
// ---------------------------------------------------------------------------
export function buildLeseblatt({ dossier, abteilung, kompetenzNr, logoPng = null }: BuildDossierOpts): Document | null {
  if (!dossier) return null
  const lese: any = (dossier as any).leseblatt
  if (!lese) return null
  const kopf = dossier.kopf
  const nuggets: any[] = dossier.nuggets || []
  const glossar: any[] = dossier.glossar || []
  const ordered = [...nuggets.filter((n) => n.tag === 'A'), ...nuggets.filter((n) => n.tag === 'B')]
  const absaetze: string[] = ordered.map((n) => n.inhalt).filter(Boolean)

  const akzent = BBW_GRUEN
  const docCode = 'LESEBLATT · EBA'
  const titel = lese.titel || 'Lesen und Verstehen'
  const komp = kompetenzNr || dossier.kompetenz_nr || kopf?.kompetenz_nr

  const children: any[] = []
  children.push(p('Lese-Arbeitsblatt · EBA', { run: { color: akzent, bold: true, size: 16 }, spacing: { after: 40 } }))
  children.push(h(titel, 'title'))
  if (komp) children.push(p('Kompetenz ' + komp, { run: { color: COLOR.inkSoft, size: 18 }, spacing: { after: 40 } }))
  if (lese.einleitung) children.push(p(lese.einleitung, { run: { italics: true, color: COLOR.inkSoft, size: 20 }, spacing: { after: 120, line: 320, lineRule: LineRuleType.AUTO } }))

  // «Wichtige Wörter» VOR dem Lesetext (Entscheid Pietro 02.11.2026) — wie DocLeseblatt.
  const vok = (lese.vokabeln || []).map((id: string) => glossar.find((g) => g.id === id)).filter(Boolean)
  if (vok.length) {
    children.push(...sectionHead('L1', 'Wichtige Wörter', akzent))
    children.push(p('Lesen Sie diese Wörter zuerst. Sie helfen Ihnen beim Text.', { run: { color: COLOR.inkSoft, size: 18 }, spacing: { after: 80 } }))
    vok.forEach((g: any) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: (g.begriff || '') + ' — ', bold: true, size: 19 }),
          new TextRun({ text: g.erklaerung_a2 || '', size: 19 }),
        ],
        spacing: { after: 50, line: 300, lineRule: LineRuleType.AUTO },
      }))
    })
    children.push(p('', { spacing: { after: 80 } }))
  }

  // Lesetext, durchnummeriert
  children.push(...sectionHead(vok.length ? 'L2' : 'L1', 'Lesetext', akzent))
  absaetze.forEach((t, i) => {
    children.push(new Paragraph({
      children: [
        new TextRun({ text: (i + 1) + '  ', bold: true, color: akzent, size: 20 }),
        new TextRun({ text: t, size: 20 }),
      ],
      spacing: { after: 120, line: 340, lineRule: LineRuleType.AUTO },
    }))
  })

  // Aufgaben
  const rf: any[] = lese.richtig_falsch || []
  const wf: string[] = lese.w_fragen || []
  if (rf.length || wf.length) {
    children.push(...sectionHead(vok.length ? 'L3' : 'L2', 'Aufgaben zum Text', akzent, true))
    if (rf.length) {
      children.push(p('1. Richtig oder falsch? Kreuzen Sie an.', { run: { bold: true, size: 20 }, spacing: { before: 60, after: 60 } }))
      rf.forEach((r) => {
        children.push(new Paragraph({
          children: [
            new TextRun({ text: r.text, size: 19 }),
            new TextRun({ text: '     ☐ richtig   ☐ falsch', size: 19, color: COLOR.inkSoft }),
          ],
          spacing: { after: 80, line: 320, lineRule: LineRuleType.AUTO },
        }))
      })
    }
    if (wf.length) {
      children.push(p('2. Beantworten Sie die Fragen in ganzen Sätzen.', { run: { bold: true, size: 20 }, spacing: { before: 120, after: 60 } }))
      wf.forEach((q, i) => {
        children.push(p((i + 1) + ') ' + q, { run: { size: 20 }, spacing: { after: 20 } }))
        children.push(...schreibfeld(12))
      })
    }
  }


  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: titel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, titel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

// --- EBA Infokarten-Vorlage (leeres, anpassbares Word-Template) -----------
// Entscheidung Teammeeting 2026-07-02 (docs/eba/EBA-Material-Updates_2026-07-02.md, Punkt 5):
// kein fixes Infokarten-Design vorgeben, stattdessen ein leeres, einheitlich strukturiertes
// Word-Template zum Selbst-Ausfüllen (eigene Bilder, mehr/weniger Text) anbieten. Struktur
// spiegelt die Felder eines Nuggets (dossier.nuggets[]) — Tag, Titel, Inhalt, Beispiel,
// Fakten-Anker — bewusst ohne Recherche-Block und ohne feste Lesestrategie/Methode.
export interface BuildInfokartenTemplateOpts {
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildInfokartenTemplate({ abteilung, logoPng = null }: BuildInfokartenTemplateOpts = {}): Document {
  const akzent = BBW_GRUEN
  const light = BBW_GRUEN_TINT
  const docCode = 'INFOKARTEN-VORLAGE (LEER) · EBA'
  const docTitel = 'Infokarten-Vorlage (leer)'

  const children: any[] = []

  // ---------------- Seite 1 — Anleitung ----------------
  children.push(p('Infokarten-Vorlage (leer) · EBA', { run: { color: akzent, bold: true, size: 16 }, spacing: { after: 40 } }))
  children.push(h('Ihre eigene Infokarte', 'title'))
  children.push(p(
    'Diese Vorlage gibt kein festes Kartendesign vor. Füllen Sie sie mit eigenen Bildern, mehr oder weniger Text und passen Sie sie an Ihre Klasse an. Die Struktur bleibt einheitlich, der Inhalt ist frei gestaltbar.',
    { run: { size: 20 }, spacing: { after: 140, line: 340, lineRule: LineRuleType.AUTO } },
  ))

  children.push(p('SO FÜLLEN SIE DIE VORLAGE AUS', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 60 } }))
  ;[
    'Tag wählen: A oder B (zu welcher Herausforderung gehört die Karte?).',
    'Titel kurz und konkret formulieren.',
    'Inhalt auf A2-Niveau schreiben: einfache Sätze, keine Nebensätze.',
    'Beispiel ergänzen — macht den Inhalt greifbar.',
    'Fakten-Anker: Quelle/Verweis (Lehrmittel, Gesetz, Formular) notieren.',
    'Eigenes Bild oder Icon einfügen — grössere Bilder sind ausdrücklich erwünscht.',
  ].forEach((s) => {
    children.push(new Paragraph({
      children: [new TextRun({ text: '✓  ', bold: true, color: akzent, size: 20 }), new TextRun({ text: s, size: 19 })],
      spacing: { after: 50 },
      indent: { left: 200 },
    }))
  })

  children.push(spacer(100))
  children.push(callout(
    'Teilen erwünscht',
    'Funktioniert Ihre Karte gut? Reichen Sie sie über das Feedback-Formular ein — gute Karten werden anderen Lehrpersonen wieder zur Verfügung gestellt.',
    akzent, light,
  ))

  // ---------------- Seite 2 — leere Karte (zum Ausfüllen & Duplizieren) ----------------
  children.push(...sectionHead('VORLAGE', 'Info-Karte', akzent, true))
  children.push(p('Kopieren Sie diese Seite für jede weitere Karte (Strg+C / Strg+V in Word).', { run: { italics: true, color: COLOR.inkMute, size: 16 }, spacing: { after: 140 } }))

  children.push(new Paragraph({
    children: [new TextRun({ text: 'TAG:  ☐ A     ☐ B      ·      NR.: ____', bold: true, color: akzent, size: 18, font: 'Consolas' })],
    spacing: { after: 100 },
  }))

  children.push(skizzeBox(40, 'BILD / ICON — HIER EINFÜGEN', akzent))
  children.push(spacer(100))

  children.push(p('TITEL', { run: { color: akzent, bold: true, size: 14 } }))
  children.push(...schreibfeld(10))

  children.push(p('INHALT (A2-Niveau, kurze Sätze)', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 100 } }))
  children.push(...schreibfeld(35))

  children.push(p('BEISPIEL', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 100 } }))
  children.push(...schreibfeld(20))

  children.push(p('FAKTEN-ANKER (Quelle / Verweis)', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 100 } }))
  children.push(...schreibfeld(10))

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

// --- EBA Infokarte-Vorlage (voll) — mit KI-Prompt + vorstrukturierten Recherche-Feldern ---
// Zweite Variante zur obigen leeren Vorlage: Kopfbereich mit einem kopierbaren KI-Prompt
// (an eine KI wie Copilot zu geben, zusammen mit dieser .docx), danach eine Karte mit exakt
// denselben Feldern/Icons wie ein echtes Glossar+-Nugget (siehe dossierRechercheBlock oben),
// aber inhaltlich leer/[ ]-platzhalter — die Lehrperson kann Felder loeschen oder ergaenzen.
// Die Regeln im Prompt stammen aus der Skill-Referenz
// .claude/skills/hko-2er-EBA-set-generator/references/{dossier-architecture,a2-language-rules}.md
// (A2-Sprachregeln §1 + Recherche-Scaffold-Spezifikation §8).
const INFOKARTE_AI_PROMPT_LINES = [
  'Sie helfen mir, den Inhalt einer «Info-Karte» für Lernende der 2-jährigen beruflichen Grundbildung (EBA, Sprachniveau A2) zu erarbeiten. Die angehängte Word-Datei zeigt die Struktur der Karte (Titel, Inhalt, Beispiel, Fakten-Anker, Recherche-Hinweise).',
  'Gehen Sie in dieser Reihenfolge vor:',
  '1. Stellen Sie mir zuerst kurze Fragen: Was ist das Thema/der Titel der Karte? Welches Wissen brauchen die Lernenden (Inhalt)? Haben Sie ein konkretes Beispiel? Was ist die Quelle (Fakten-Anker, z. B. Lehrmittel, Gesetz, Formular)?',
  '2. Formulieren Sie den Karten-Text strikt auf Sprachniveau A2: kurze Sätze (im Schnitt höchstens 12, nie mehr als 18 Wörter), höchstens ein Nebensatz pro Satz, aktive statt passive Sätze, Sie-Form in Anweisungen (keine Du-Anrede), echte Umlaute statt ae/oe/ue, kein «ß». Erklären Sie jeden Fachbegriff einfach und mit Beispiel.',
  '3. Ergänzen Sie danach die Recherche-Hinweise: 2–3 einfache, alltagssprachliche Suchbegriffe (keine Gesetzesartikel); einen kurzen Hinweis, wie man eine KI dazu befragt; einen «geerdeten» Beispiel-Prompt mit einer konkreten Zahl oder Situation aus der Karte (nicht nur «Was ist X?»); zwei unterschiedliche Vorschläge, wie man mit einer KI weiterlernt (z. B. erklären lassen, abfragen lassen, selbst erklären und Lücken aufzeigen lassen, ein Rollenspiel machen, eine Checkliste erstellen lassen, Feedback zu einem eigenen Text einholen, oder etwas nachschlagen/vergleichen lassen); sowie einen kurzen Selbst-Prüfauftrag.',
  '4. Wichtig: Die Lernenden sollen lernen, wie man eine KI richtig fragt — nicht nur einen fertigen Prompt erhalten.',
  '5. Iterieren Sie mit mir, bis der Inhalt passt. Geben Sie mir am Schluss den fertigen Text abschnittsweise, in der gleichen Reihenfolge wie die Vorlage, damit ich ihn direkt einfügen kann.',
]

// Mehrzeiliger, kopierbarer Kasten (wie promptBox(), aber mit mehreren Absaetzen statt einem String).
function promptLinesBox(lines: string[]): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [tcell(
        lines.map((line, i) => p(line, {
          run: { size: 17, font: 'Consolas', color: '2A2F36' },
          spacing: { after: i === lines.length - 1 ? 0 : 140, line: 260, lineRule: LineRuleType.AUTO },
        })),
        {
          shading: { type: ShadingType.SOLID, color: 'F5F7FA' },
          borders: {
            top: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
            bottom: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
            left: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
            right: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
          },
        },
      )],
    })],
  })
}

function infokartePlaceholder(text = '[ ]'): TextRun {
  return new TextRun({ text, italics: true, color: COLOR.inkMute, size: 18 })
}

function infokarteBulletPlaceholder(): Paragraph {
  return new Paragraph({ children: [infokartePlaceholder()], bullet: { level: 0 }, spacing: { after: 30 }, indent: { left: 200 } })
}

// Recherche-Feldgruppe fuer die "volle" Vorlage — gleiche Icons/Reihenfolge wie
// dossierRechercheBlock() (echte Nuggets), Labels 🤖/📚 nennen bewusst Copilot als
// Standard-KI-Tool (Skill-Regel §9: „konkretes, schulseitig verfuegbares KI-Tool nennen").
function infokarteRechercheTemplate(akzent: string): any[] {
  const els: any[] = []
  const stripLabel = (icon: string, label: string) => new Paragraph({
    children: [
      new TextRun({ text: icon + '  ', size: 18 }),
      new TextRun({ text: label, bold: true, color: akzent, size: 18 }),
    ],
    spacing: { before: 120, after: 40 },
    keepNext: true,
  })

  els.push(stripLabel('🔎', 'Suchen Sie online:'))
  els.push(infokarteBulletPlaceholder())
  els.push(infokarteBulletPlaceholder())

  els.push(stripLabel('🤖', 'Fragen Sie eine KI Ihrer Wahl, z. B. Copilot:'))
  els.push(new Paragraph({ children: [infokartePlaceholder()], spacing: { after: 60 }, indent: { left: 200 } }))
  els.push(promptBox('[ ]'))

  els.push(stripLabel('📚', 'So lernen Sie mit Copilot (oder einer KI Ihrer Wahl):'))
  els.push(infokarteBulletPlaceholder())
  els.push(infokarteBulletPlaceholder())

  els.push(new Paragraph({
    children: [
      new TextRun({ text: '✏  ', size: 18 }),
      new TextRun({ text: 'Selbst prüfen: ', bold: true, color: akzent, size: 18 }),
      infokartePlaceholder(),
    ],
    spacing: { before: 120, after: 40 },
    keepNext: true,
  }))

  return els
}

export function buildInfokartenTemplatePrefilled({ abteilung, logoPng = null }: BuildInfokartenTemplateOpts = {}): Document {
  const akzent = BBW_GRUEN
  const light = BBW_GRUEN_TINT
  const docCode = 'INFOKARTE-VORLAGE (VOLL) · EBA'
  const docTitel = 'Infokarte-Vorlage (voll)'

  const children: any[] = []

  // ---------------- Seite 1 — KI-Prompt zum Kopieren ----------------
  children.push(p('Infokarte-Vorlage (voll) · EBA', { run: { color: akzent, bold: true, size: 16 }, spacing: { after: 40 } }))
  children.push(h('Ihre Infokarte mit KI erstellen', 'title'))
  children.push(p(
    'Diese Vorlage hat dieselben Felder wie eine echte Wissenskarte im Glossar+. Statt sie von Hand auszufüllen, lassen Sie sich von einer KI dabei helfen — mit dem Prompt unten.',
    { run: { size: 20 }, spacing: { after: 140, line: 340, lineRule: LineRuleType.AUTO } },
  ))

  children.push(p('SO GEHEN SIE VOR', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 60 } }))
  ;[
    'Kopieren Sie den Prompt weiter unten (grauer Kasten).',
    'Öffnen Sie eine KI Ihrer Wahl, z. B. Microsoft Copilot.',
    'Fügen Sie den Prompt ein und laden Sie dieses Word-Dokument dazu hoch.',
    'Beantworten Sie die Fragen der KI zu Ihrer Karte.',
    'Übertragen Sie den fertigen Text auf die Karte auf Seite 2 — oder lassen Sie die KI das Dokument direkt für Sie ausfüllen.',
  ].forEach((s) => {
    children.push(new Paragraph({
      children: [new TextRun({ text: '✓  ', bold: true, color: akzent, size: 20 }), new TextRun({ text: s, size: 19 })],
      spacing: { after: 50 },
      indent: { left: 200 },
    }))
  })

  children.push(spacer(100))
  children.push(p('PROMPT ZUM KOPIEREN', { run: { color: akzent, bold: true, size: 14 }, spacing: { after: 40 } }))
  children.push(promptLinesBox(INFOKARTE_AI_PROMPT_LINES))

  // ---------------- Seite 2 — Karte mit denselben Feldern wie ein echtes Nugget ----------------
  children.push(...sectionHead('VORLAGE', 'Info-Karte', akzent, true))
  children.push(p('Kopieren Sie diese Seite für jede weitere Karte. Felder können gelöscht oder ergänzt werden.', { run: { italics: true, color: COLOR.inkMute, size: 16 }, spacing: { after: 140 } }))

  children.push(new Paragraph({
    children: [new TextRun({ text: 'Info-Karte A-01', bold: true, color: akzent, size: 18, font: 'Consolas' })],
    spacing: { before: 80, after: 20 },
    keepNext: true,
  }))
  children.push(h('[ Titel ]', 'section', COLOR.ink))
  children.push(new Paragraph({ children: [infokartePlaceholder('[ Inhalt der Karte — kurzer Wissenstext auf Sprachniveau A2 ]')], spacing: { after: 120, line: 340, lineRule: LineRuleType.AUTO } }))
  children.push(callout('Beispiel', '[ ]', akzent, light))
  children.push(...infokarteRechercheTemplate(akzent))

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

// SuS-Ansicht: Prozentzahlen (80 % / 100 %) nur im LP-Material; hier Wort-Labels.
// Spiegelt susNiveauLabel() in DocKnS.tsx. Daten (kn.json) bleiben unveraendert.
function susNiveauLabel(label: string): string {
  const l = (label || '').toLowerCase()
  if (l.includes('100')) return 'Vollständig & selbstständig'
  if (l.includes('unter')) return 'Grundanforderung noch nicht erfüllt'
  if (l.includes('80') || l.includes('90')) return 'Grundanforderung erfüllt'
  return label.replace(/\s*\d+\s*%/g, '').trim() || label
}

export interface BuildKnSOpts {
  kn: KnJson
  knTyp: string
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildKnS({ kn, knTyp, abteilung, logoPng = null }: BuildKnSOpts): Document | null {
  const t: KnTyp | undefined = (kn.kn_typen || []).find((x) => x.typ === knTyp) || kn.kn_typen?.[0]
  if (!t) return null
  // Texte für Lernende — dieselbe Quelle wie DocKnS.tsx (EBA: wie in den Heften, 03.11.2026).
  const tx = knTexte(kn)
  const gr = tx.eba ? 2 : 0 // EBA: Lauftext 1 pt grösser
  const akzent = COLOR.neutral
  const light = COLOR.neutralLight
  const docCode = `DOC-KN-S · ${t.typ.toUpperCase()}`
  const docTitel = kn.hybrid_situation?.titel || ''
  const hs = kn.hybrid_situation || {}

  const children: any[] = []
  children.push(new Paragraph({
    children: [
      badgeRun('KN ' + (kn.kompetenz_nr || ''), akzent, 'outline'),
      new TextRun({ text: '  ' }),
      badgeRun(t.label, akzent),
    ],
    spacing: { after: 200 },
  }))
  children.push(h(hs.titel || '', 'title'))
  children.push(spacer(80))
  children.push(...sectionHead(tx.fallKicker, tx.fallTitel, akzent))
  children.push(p(tx.definition, { run: { italics: true, color: COLOR.inkSoft, size: 18 + gr }, spacing: { after: 100 } }))
  // Nur Felder mit Inhalt (vorher stand «EMOTION» ohne Wert da); EBA ohne Persona.
  const persona = knPersonaFelder(kn)
  if (persona.length) {
    children.push(new Paragraph({
      children: persona.flatMap((f, i) => [
        new TextRun({ text: `${i ? '   ·   ' : ''}${f.label.toUpperCase()} `, color: COLOR.inkMute, size: 14, bold: true }),
        new TextRun({ text: f.wert, size: 18 }),
      ]),
      spacing: { after: 160 },
    }))
  }
  children.push(p(hs.text || '', { run: { size: 22 }, spacing: { after: 160, line: 360, lineRule: LineRuleType.AUTO } }))
  children.push(callout('Leitfrage', hs.leitfrage || '', akzent, light))

  children.push(...sectionHead('02 · Rahmen', 'Format & Ablauf', akzent))
  children.push(new Paragraph({
    children: [
      new TextRun({ text: 'Format: ', color: akzent, bold: true, size: 18 }),
      new TextRun({ text: t.format || '', size: 20 + gr }),
    ],
    spacing: { after: 100 },
  }))
  t.ablauf?.forEach((a) => {
    children.push(new Paragraph({ children: [new TextRun({ text: a, size: 20 + gr })], bullet: { level: 0 }, spacing: { after: 60 } }))
  })

  children.push(pageBreak())
  if (t.typ === 'fachgespraech') {
    children.push(...sectionHead('03 · Vorbereitung', 'Notizen zu den Fragen', akzent))
    children.push(p(tx.eba ? tx.notizenIntro : 'Stichwortartige Notizen zu jeder Frage. Im Gespräch sprechen Sie frei.', { run: { color: COLOR.inkSoft, size: 18 + gr } }))
    t.fragestruktur?.forEach((f) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: 'F' + f.nr + '  ', bold: true, color: akzent, size: 20, font: 'Consolas' }),
          new TextRun({ text: f.frage, size: 20 + gr }),
        ],
        spacing: { before: 120, after: 40 },
        keepNext: true,
      }))
      if (tx.typAbzeichen) children.push(new Paragraph({ children: [new TextRun({ text: '[' + (f.typ || '') + ']', color: akzent, bold: true, size: 14 })], spacing: { after: 60 } }))
      children.push(...schreibfeld(25))
    })
  } else if (t.typ === 'mini_case_schriftlich') {
    children.push(...sectionHead('03 · Aufgaben', tx.aufgabenTitel, akzent))
    children.push(p(tx.eba ? tx.aufgabenIntro : 'Bearbeiten Sie alle Aufgaben schriftlich. Lehrmittel nach Anweisung der Lehrperson, kein Internet.', { run: { color: COLOR.inkSoft, size: 18 + gr } }))
    t.aufgaben?.forEach((a) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: 'A' + a.nr + '  ', bold: true, color: akzent, size: 20, font: 'Consolas' }),
          new TextRun({ text: a.aufgabe, size: 20 + gr }),
        ],
        spacing: { before: 120, after: 40 },
        keepNext: true,
      }))
      if (tx.typAbzeichen) children.push(new Paragraph({ children: [new TextRun({ text: '[' + (a.typ || '') + ']', color: akzent, bold: true, size: 14 })], spacing: { after: 60 } }))
      // Leere Tabelle zum Ausfüllen (`aufgaben[].tabelle`), dann ein kürzeres Schreibfeld.
      const tab = a.tabelle
      if (tab?.spalten?.length) {
        const rand = { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule }
        const breite = Math.floor(100 / tab.spalten.length)
        children.push(new Table({
          width: { size: 100, type: WidthType.PERCENTAGE },
          rows: [
            new TableRow({
              tableHeader: true,
              children: tab.spalten.map((sp) => tcell(p(sp, { run: { bold: true, size: 20 }, spacing: { after: 0 } }), { width: { size: breite, type: WidthType.PERCENTAGE }, borders: { top: rand, bottom: rand, left: rand, right: rand } })),
            }),
            ...Array.from({ length: Math.max(1, tab.zeilen ?? 3) }, () => new TableRow({
              height: { value: Math.round(12 * 56.6929), rule: HeightRule.ATLEAST },
              children: tab.spalten.map(() => tcell(p(''), { width: { size: breite, type: WidthType.PERCENTAGE }, borders: { top: rand, bottom: rand, left: rand, right: rand } })),
            })),
          ],
        }))
        children.push(...schreibfeld(20))
      } else {
        children.push(...schreibfeld(55))
      }
    })
  } else {
    children.push(...sectionHead('03 · Werkwahl', tx.werkwahlTitel, akzent))
    children.push(p(werkschauTexte(kn, t).werkwahl, { run: { color: COLOR.inkSoft, size: 18 + gr } }))
    children.push(...schreibfeld(28))
    children.push(...sectionHead('04 · Transfer-Reflexion', 'Drei Reflexionsfragen', akzent))
    children.push(p(werkschauTexte(kn, t).reflexionIntro, { run: { color: COLOR.inkSoft, size: 18 + gr } }))
    t.reflexionsfragen?.forEach((f, i) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: 'R' + (i + 1) + '  ', bold: true, color: akzent, size: 20, font: 'Consolas' }),
          new TextRun({ text: f, size: 20 + gr }),
        ],
        spacing: { before: 120, after: 40 },
        keepNext: true,
      }))
      children.push(...schreibfeld(40))
    })
  }

  children.push(...sectionHead('05 · Bewertungskriterien', 'Worauf geachtet wird', akzent, true))
  children.push(p(tx.eba ? tx.rubrikIntro : 'Vier Kriterien, zwei Dimensionen: Sprache und Kommunikation (SuK) und gesellschaftliche Werthaltung (Ges). Beide werden separat benotet.', { run: { color: COLOR.inkSoft, size: 18 + gr } }))
  if (tx.stufenZeigen && kn.rubrik_shared?.kriterien) {
    // EBA: wie Heft S. 7 — je Kriterium Name, Bereich und die vier Stufen für Lernende.
    const linie = { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule }
    const ohne = { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' }
    const rows: TableRow[] = []
    for (const k of kn.rubrik_shared.kriterien) {
      const { name, stufen } = tx.kriterium(k)
      rows.push(new TableRow({
        cantSplit: true,
        children: [new TableCell({ columnSpan: 2, margins: { top: 0, bottom: 20, left: 100, right: 100 }, children: [new Paragraph({
          children: [
            new TextRun({ text: name, bold: true, size: 22 }),
            new TextRun({ text: `   ${tx.dimension(k.dimension)}`, bold: true, size: 15, color: akzent }),
          ],
          spacing: { before: 120, after: 20 },
          keepNext: true,
        })], borders: { top: ohne, left: ohne, right: ohne, bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft } } })],
      }))
      stufen.forEach((st, si) => rows.push(new TableRow({
        cantSplit: true,
        children: [
          tcell(p(RUBRIK_PUNKTE_LABELS[si] ?? `${si} Punkte`, { run: { font: 'Consolas', size: 15, color: COLOR.inkSoft }, spacing: { after: 0 } }), { width: { size: 14, type: WidthType.PERCENTAGE }, borders: { top: ohne, left: ohne, right: ohne, bottom: linie } }),
          tcell(p(st, { run: { size: 21 }, spacing: { after: 0 } }), { width: { size: 86, type: WidthType.PERCENTAGE }, borders: { top: ohne, left: ohne, right: ohne, bottom: linie } }),
        ],
      })))
    }
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows }))
  } else if (kn.rubrik_shared?.kriterien) {
    children.push(dataTable(
      ['Kriterium', 'Dimension'],
      kn.rubrik_shared.kriterien.map((k) => [
        new Paragraph({ children: [new TextRun({ text: k.name, bold: true, size: 20 })] }),
        new Paragraph({ children: [new TextRun({ text: k.dimension, bold: true, size: 16, color: akzent })] }),
      ]),
      akzent, [75, 25],
    ))
  }
  children.push(spacer(160))
  children.push(p(tx.eba ? tx.niveauTitel.toUpperCase() : 'NIVEAUBAENDER', { run: { color: akzent, bold: true, size: 14 } }))
  kn.rubrik_shared?.niveaubaender?.forEach((n) => {
    children.push(new Paragraph({
      children: [
        new TextRun({ text: susNiveauLabel(n.label) + '   ', bold: true, color: akzent, size: 18 + gr }),
        new TextRun({ text: tx.niveau(n), size: 18 + gr }),
      ],
      spacing: { after: 80 },
    }))
  })

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

export interface BuildKnLpOpts {
  kn: KnJson
  prinzip: PrinzipJson | null
  set: SetJson | null
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
  sits?: (SituationJson | null)[]
}

export function buildKnLp({ kn, prinzip, set, abteilung, logoPng = null, sits = [] }: BuildKnLpOpts): Document {
  const akzent = COLOR.neutral
  const light = COLOR.neutralLight
  const docCode = 'DOC-KN-LP'
  const docTitel = kn.hybrid_situation?.titel || `KN ${kn.kompetenz_nr}`
  const hs = kn.hybrid_situation || {}

  const children: any[] = []
  children.push(new Paragraph({
    children: [
      badgeRun('LEHRPERSON', akzent, 'outline'),
      new TextRun({ text: '  ' }),
      badgeRun('KN ' + (kn.kompetenz_nr || ''), akzent),
      new TextRun({ text: '  ' }),
      badgeRun('Dominanter Aspekt: ' + (kn.dominanter_aspekt || '—'), akzent, 'outline'),
    ],
    spacing: { after: 200 },
  }))
  children.push(h(prinzip?.kern_kompetenzversprechen || kn.kern_kompetenzversprechen || '', 'title'))
  children.push(p(kn.mehrdeutigkeits_pflicht || '', { run: { italics: true, color: COLOR.inkSoft, size: 20 } }))

  // 00 · Lehrplan-Bezug + Sprachförderung (Cluster 1 + 3) — from situation data
  {
    const real = (sits || []).filter((s): s is SituationJson => Boolean(s))
    const ref = real[0]?.nrlp
    const kompId = ref?.kompetenz_id || ref?.nr || kn.kompetenz_nr || ''
    const kompText = ref?.kompetenz_text || prinzip?.kern_kompetenzversprechen || kn.kern_kompetenzversprechen || ''
    const lbId = ref?.lebensbezug_id || ref?.lebensbezug || ''
    const lbText = ref?.lebensbezug_text || '—'
    const aspekte = prinzip?.aspekte
      ? Object.entries(prinzip.aspekte).map(([a, it]) => a + (it ? ` (${it})` : ''))
      : Array.from(new Set(real.flatMap((s) => (s.nrlp?.gesellschaft || []).map((g) => g.aspekt + (g.iteration ? ` (${g.iteration})` : '')))))
    const smIds = unitSprachmodusIds(real)
    const skSet = new Set<number>()
    real.forEach((s) => (s.nrlp?.sk || []).forEach((n) => skSet.add(n)))
    if (!skSet.size && prinzip?.sk_schnittmenge_kn?.primary) prinzip.sk_schnittmenge_kn.primary.forEach((n) => skSet.add(n))
    const skList = Array.from(skSet).sort((a, b) => a - b)

    children.push(...sectionHead('00 · Lehrplan-Bezug', 'Vollständige Metadaten dieser Einheit', akzent))
    children.push(dataTable(
      ['Feld', 'Wert'],
      [
        [`Kompetenz ${kompId}`, kompText],
        [`Lebensbezug ${lbId}`, lbText],
        ['Gesellschaftliche Aspekte', aspekte.length ? aspekte.join(' · ') : '—'],
        ['Sprachmodi', smIds.length ? smIds.map((id) => `${id} ${lookupSprachmodus(id)?.bezeichnung || ''}`).join(' · ') : '—'],
        ['Schlüsselkompetenzen', skList.length ? skList.map((n) => `SK ${n} ${skNameByNr(n)}`).join(' · ') : '—'],
      ],
      akzent, [30, 70],
    ))

    children.push(...sectionHead('00 · Sprachförderung', 'Welche Sprachmodi geübt werden — mit Methode', akzent))
    const lehrgang = real[0]?.lehrgang || prinzip?.lehrgang
    const smDetails = kompetenzSprachmodusDetails(kompId, lehrgang)
    rezeptionFirst(smIds)
      .map((id) => lookupSprachmodus(id))
      .filter((sm): sm is NonNullable<typeof sm> => Boolean(sm))
      .forEach((sm) => {
        children.push(p(`${sm.id} · ${sm.bezeichnung}`, { run: { bold: true, color: akzent, size: 18 }, spacing: { before: 100, after: 20 } }))
        children.push(p('Ziel: ' + sm.ziel, { run: { size: 16 } }))
        sm.schritte.forEach((s, i) => {
          children.push(new Paragraph({ children: [new TextRun({ text: `${i + 1}. ${s}`, size: 16 })], spacing: { after: 20 }, indent: { left: 200 } }))
        })
        children.push(p('Material: ' + sm.material.join(' · '), { run: { size: 16, color: COLOR.inkSoft } }))
        const detail = smDetails.get(sm.bezeichnung)
        if (detail) children.push(p('In dieser Einheit konkret: ' + detail, { run: { size: 16, color: akzent } }))
      })
    if (smIds.includes('SM1') || smIds.includes('SM2')) {
      children.push(p(HOERVERSTAENDNIS_HINWEIS, { run: { italics: true, color: COLOR.inkSoft, size: 16 }, spacing: { before: 100 } }))
    }
  }

  children.push(pageBreak())
  // v4.2 (zwei Hefte, gemeinsamer Auftrag): Wortlaut für zwei Herausforderungen — wie DocKnLp.tsx.
  const zweiHefte = !!set?.gemeinsamer_auftrag
  children.push(...sectionHead(zweiHefte ? '01 · Herausforderungen A·B' : '01 · Herausforderungen A·B·C', zweiHefte ? 'Was die zwei Herausforderungen versprechen' : 'Was die drei Herausforderungen versprechen', akzent))
  if (prinzip?.herausforderungen) {
    ;['A', 'B', 'C'].forEach((letter) => {
      const sf = prinzip.herausforderungen![letter]
      if (!sf) return
      children.push(new Paragraph({
        children: [new TextRun({ text: 'HERAUSFORDERUNG ' + letter, bold: true, color: akzent, size: 14 })],
        spacing: { before: 100, after: 30 },
      }))
      children.push(p(sf.herausforderung, { run: { bold: true, size: 22 } }))
      children.push(p('Konfliktart: ' + sf.konfliktart, { run: { color: COLOR.inkSoft, size: 18 } }))
    })
  }

  if (prinzip?.zirkularitaet) {
    children.push(...sectionHead('02 · Zirkularität', 'R1 jetzt — Ausblick T4 / T7', akzent))
    ;([
      ['R1 · Aktuell', prinzip.zirkularitaet.r1_aktuell],
      ['R2 · Voraussicht', prinzip.zirkularitaet.r2_voraussicht],
      ['R3 · Voraussicht', prinzip.zirkularitaet.r3_voraussicht],
    ] as Array<[string, string | undefined]>).forEach(([k, v]) => {
      if (!v) return
      children.push(new Paragraph({
        children: [
          new TextRun({ text: k + '   ', bold: true, color: akzent, size: 16, font: 'Consolas' }),
          new TextRun({ text: v, size: 20 }),
        ],
        spacing: { after: 80 },
      }))
    })
  }

  if (set?.konzept_progression) {
    children.push(...sectionHead('03 · Konzeptbogen', zweiHefte ? 'Progression A → B' : 'Progression A → B → C', akzent))
    children.push(dataTable(
      ['#', 'Konzept'],
      set.konzept_progression.map((kp) => [
        new Paragraph({ children: [new TextRun({ text: String(kp.position), bold: true, size: 22, font: 'Consolas' })] }),
        kp.konzept,
      ]),
      akzent, [8, 92],
    ))
  }

  children.push(...sectionHead('04 · Hybrid-Herausforderung', hs.titel || '', akzent, true))
  children.push(p(hs.definition_lang
    || 'Die Hybrid-Herausforderung ist die Prüfungssituation des Kompetenznachweises: Sie führt die drei vorangehenden Herausforderungen (A, B, C) und die darin geübten Kompetenzen in einer neuen, zusammengesetzten Aufgabe zusammen und prüft so den Transfer.',
    { run: { italics: true, color: COLOR.inkSoft, size: 18 }, spacing: { after: 100 } }))
  children.push(new Paragraph({
    children: [
      new TextRun({ text: 'BERUF ', color: COLOR.inkMute, size: 14, bold: true }),
      new TextRun({ text: hs.persona?.beruf || '', size: 18 }),
      new TextRun({ text: '   ·   ' + (hs.persona?.betrieb || '') + ', ' + (hs.persona?.ort || ''), size: 18, color: COLOR.inkSoft }),
    ],
    spacing: { after: 160 },
  }))
  children.push(p(hs.text || '', { run: { size: 22 }, spacing: { after: 160, line: 360, lineRule: LineRuleType.AUTO } }))
  children.push(callout('Leitfrage', hs.leitfrage || '', akzent, light))
  if (hs.aktivierte_trade_offs?.length) {
    children.push(spacer(120))
    children.push(p('AKTIVIERTE TRADE-OFFS', { run: { color: akzent, bold: true, size: 14 } }))
    hs.aktivierte_trade_offs.forEach((to) => {
      children.push(new Paragraph({ children: [new TextRun({ text: to, size: 20 })], bullet: { level: 0 } }))
    })
  }
  if (hs.alignment_note?.herausforderungen_mapping) {
    children.push(...sectionHead('05 · Alignment', 'Welche Herausforderung welches Szenen-Element aktiviert', akzent))
    children.push(dataTable(
      ['Herausforderung', 'Szenen-Element'],
      hs.alignment_note.herausforderungen_mapping.map((m) => [
        new Paragraph({ children: [new TextRun({ text: m.hf_letter, bold: true, size: 22, font: 'Consolas' })] }),
        m.scene_element,
      ]),
      akzent, [14, 86],
    ))
  }

  ;(kn.kn_typen || []).forEach((kt, idx) => {
    children.push(...sectionHead(`06.${idx + 1} · Durchführung`, kt.label, akzent, true))
    children.push(new Paragraph({
      children: [
        new TextRun({ text: 'Format: ', color: akzent, bold: true, size: 18 }),
        new TextRun({ text: kt.format || '', size: 20 }),
      ],
      spacing: { after: 100 },
    }))
    if (kt.ablauf) {
      kt.ablauf.forEach((a) => {
        children.push(new Paragraph({ children: [new TextRun({ text: a, size: 18 })], bullet: { level: 0 }, spacing: { after: 50 } }))
      })
    }
    const list: any[] = kt.fragestruktur || kt.aufgaben
      || (kt.reflexionsfragen ? kt.reflexionsfragen.map((f, i) => ({ nr: i + 1, frage: f })) : [])
    const prefix = kt.fragestruktur ? 'F' : kt.aufgaben ? 'A' : 'R'
    if (list && list.length) {
      children.push(spacer(80))
      list.forEach((item) => {
        const txt = item.frage || item.aufgabe || ''
        children.push(new Paragraph({
          children: [
            new TextRun({ text: prefix + item.nr + '  ', bold: true, color: akzent, size: 20, font: 'Consolas' }),
            new TextRun({ text: txt, size: 20 }),
          ],
          spacing: { before: 100, after: 30 },
          keepNext: true,
        }))
        const tags: string[] = []
        if (item.typ) tags.push(item.typ)
        if (item.k_stufe) tags.push('K' + item.k_stufe)
        if (tags.length) {
          children.push(new Paragraph({
            children: tags.map((tt, i) => new TextRun({ text: (i > 0 ? '  ' : '') + '[' + tt + ']', color: akzent, bold: true, size: 14 })),
            spacing: { after: 100 },
          }))
        }
      })
    }
    if (kt.sk || kt.aspekte) {
      const tagRuns: TextRun[] = []
      ;(kt.sk || []).forEach((s) => tagRuns.push(badgeRun('SK ' + s, akzent, 'outline'), new TextRun({ text: ' ' })))
      ;(kt.aspekte || []).forEach((a) => tagRuns.push(badgeRun(a, akzent), new TextRun({ text: ' ' })))
      children.push(new Paragraph({ children: tagRuns, spacing: { before: 160 } }))
    }
  })

  children.push(...sectionHead('07 · Bewertung', 'Bi-dimensionaler Rubrik-Grid', akzent, true))
  children.push(p(RUBRIK_ANKREUZ_HINWEIS, { run: { color: COLOR.inkSoft, size: 16 } }))
  const rs = kn.rubrik_shared
  if (rs?.kriterien) {
    const headerCells = ['Kriterium', 'Dim.', ...RUBRIK_PUNKTE_LABELS]
    const rows = rs.kriterien.map((k) => {
      const cells: any[] = [
        // EBA: so heisst das Kriterium für die Lernenden (DOC-KN-S, Heft S. 7) — wie im HTML.
        [new Paragraph({ children: [new TextRun({ text: k.name, bold: true, size: 18 })] }),
          ...(k.name_lernende ? [new Paragraph({ children: [new TextRun({ text: `Lernende: «${k.name_lernende}»`, size: 14, color: COLOR.inkSoft })] })] : [])],
        new Paragraph({ children: [new TextRun({ text: k.dimension, bold: true, color: akzent, size: 14 })] }),
      ]
      ;(k.stufen || []).forEach((s) => {
        cells.push([
          new Paragraph({ children: [new TextRun({ text: '☐  ', size: 18, bold: true })], spacing: { after: 30 } }),
          new Paragraph({ children: [new TextRun({ text: s, size: 14, color: COLOR.inkSoft })] }),
        ])
      })
      return cells
    })
    const headerRow = new TableRow({
      tableHeader: true,
      children: headerCells.map((label) => tcell(
        p(label.toUpperCase(), { run: { size: 14, bold: true, color: akzent } }),
        { shading: { type: ShadingType.SOLID, color: light } },
      )),
    })
    const dataRows = rows.map((row) => new TableRow({
      children: row.map((cell: any, i: number) => {
        const widthPct = [25, 8, 17, 17, 17, 16][i]
        return tcell(
          Array.isArray(cell) ? cell : (cell instanceof Paragraph ? [cell] : [p(cell, { run: { size: 18 } })]),
          { width: { size: widthPct, type: WidthType.PERCENTAGE }, verticalAlign: 'top' },
        )
      }),
    }))
    children.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [headerRow, ...dataRows] }))
    // EBA: wie im HTML (DocKnLp.tsx) — die Lernenden lesen eine eigene Fassung.
    if (rs.kriterien.some((k) => k.stufen_lernende?.length)) {
      children.push(p('Die Lernenden lesen dieselben Stufen in der Ich-Form und in einfacher Sprache (DOC-KN-S, letzte Seite). Bewertet wird nach dem Wortlaut oben.', { run: { color: COLOR.inkSoft, size: 16 }, spacing: { before: 80 } }))
    }
  }

  children.push(spacer(160))
  children.push(p('NIVEAUBAENDER', { run: { color: akzent, bold: true, size: 14 } }))
  rs?.niveaubaender?.forEach((n) => {
    children.push(new Paragraph({
      children: [
        new TextRun({ text: n.label + '   ', bold: true, color: akzent, size: 18 }),
        new TextRun({ text: n.definition, size: 18 }),
      ],
      spacing: { after: 80 },
    }))
  })

  children.push(spacer(160))
  children.push(p('NOTE PRO DIMENSION (SEPARAT)', { run: { color: akzent, bold: true, size: 14 } }))
  children.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [
        tcell([
          p('SuK · Sprache und Kommunikation', { run: { color: akzent, bold: true, size: 14 } }),
          p('___________', { run: { size: 28, bold: true, font: 'Consolas' } }),
        ], { borders: {
          top: { style: BorderStyle.SINGLE, size: 6, color: akzent },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: akzent },
          left: { style: BorderStyle.SINGLE, size: 6, color: akzent },
          right: { style: BorderStyle.SINGLE, size: 6, color: akzent },
        } }),
        tcell([
          p('Ges · Gesellschaft', { run: { color: akzent, bold: true, size: 14 } }),
          p('___________', { run: { size: 28, bold: true, font: 'Consolas' } }),
        ], { borders: {
          top: { style: BorderStyle.SINGLE, size: 6, color: akzent },
          bottom: { style: BorderStyle.SINGLE, size: 6, color: akzent },
          left: { style: BorderStyle.SINGLE, size: 6, color: akzent },
          right: { style: BorderStyle.SINGLE, size: 6, color: akzent },
        } }),
      ],
    })],
  }))
  children.push(p('Aggregation: SuK-Note = Mittel der SuK-Kriterien · Ges-Note = Mittel der Ges-Kriterien. Beide Noten gleichgewichtet, aber nie zu einer Gesamtnote verschmolzen.',
    { run: { color: COLOR.inkMute, size: 14, italics: true } }))

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

// ===========================================================================
// KI-Toolbox builders (additive). Mirror DocKi / DocLernprompt / DocLernbegleiter.
// Local accent constants — never the green brand color.
// ===========================================================================

const KI_AKZENT = '1E3A5F'
const KI_LIGHT = 'E8F0FE'
const LP_AKZENT = '3B6FD4'
const WARN_AKZENT = 'D97706'
const WARN_LIGHT = 'FFF7ED'

// monospace, shaded prompt box (kopierbarer Prompt)
function promptBox(text: string): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      children: [tcell([
        p(text, { run: { size: 17, font: 'Consolas', color: '2A2F36' }, spacing: { after: 0, line: 260, lineRule: LineRuleType.AUTO } }),
      ], {
        shading: { type: ShadingType.SOLID, color: 'F5F7FA' },
        borders: {
          top: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
          bottom: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
          left: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
          right: { style: BorderStyle.SINGLE, size: 2, color: 'D8DDE4' },
        },
      })],
    })],
  })
}

function microLabel(text: string, akzent: string): Paragraph {
  return p(text.toUpperCase(), { run: { color: akzent, bold: true, size: 13 }, spacing: { before: 80, after: 20 } })
}

export interface BuildKiOpts {
  ki: KiJson
  which: 'ki_1' | 'ki_2'
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildKi({ ki, which, abteilung, logoPng = null }: BuildKiOpts): Document | null {
  const list = ki.assignments || []
  const a = list.find((x) => x.key === which) || (which === 'ki_1' ? list[0] : list[1])
  if (!a) return null
  const akzent = KI_AKZENT
  const light = KI_LIGHT
  const num = which === 'ki_1' ? '1' : '2'
  const docCode = `DOC-KI-${num}`
  const docTitel = a.titel || `KI-Auftrag ${num}`

  const children: any[] = []
  children.push(new Paragraph({
    children: [
      badgeRun('KI ' + num, akzent),
      new TextRun({ text: '   KI-Toolbox · Auftrag', color: LP_AKZENT, bold: true, size: 14 }),
    ],
    spacing: { after: 120 },
  }))
  children.push(h(docTitel, 'title'))
  if (a.ziel) children.push(callout('Ziel', a.ziel, akzent, light))
  if (a.bezug) { children.push(spacer(60)); children.push(callout('Bezug', a.bezug, akzent, light)) }

  // Kompetenzen + Leitfragen. Volle Dichte: am Anfang (parallel zur Preview-Seite 1);
  // Basis-Form: am Schluss, nach der Reflexion (wie in DocKi).
  const anker = ki.nrlp_anker
  const leitfragen = leitfragenListe(ki.ki_leitfragen)
  const skTexte = anker?.schluesselkompetenzen_texte || []
  const basis = istNeueFassung(ki) && istBasisAuftrag(a)
  const rahmen = () => {
    if (anker?.thema_text || skTexte.length) {
      children.push(...sectionHead('Kompetenzen', 'Das üben Sie', akzent))
      if (anker?.thema_text) children.push(p(anker.thema_text, { run: { size: 18 }, spacing: { after: 80 } }))
      if (skTexte.length) children.push(p(skTexte.map(skName).join(' · '), { run: { size: 16, color: COLOR.inkSoft }, spacing: { after: 30 } }))
    }
    if (leitfragen.length) {
      children.push(...sectionHead('Leitfragen', 'Behalten Sie diese Fragen im Kopf', akzent))
      leitfragen.forEach((v) => {
        children.push(new Paragraph({
          children: [new TextRun({ text: '•  ', bold: true, color: akzent, size: 16 }), new TextRun({ text: v, size: 16 })],
          spacing: { after: 30 },
        }))
      })
    }
  }
  if (!basis) rahmen()

  if (a.auftrag) {
    children.push(...sectionHead('01 · Auftrag', 'Das ist Ihre Aufgabe', akzent))
    children.push(p(a.auftrag, { run: { size: 20 }, spacing: { after: 100, line: 340, lineRule: LineRuleType.AUTO } }))
  }
  if (a.ki_frei_vorher) {
    children.push(...sectionHead('Ohne KI zuerst', 'Eigene Position festhalten', akzent))
    children.push(p(a.ki_frei_vorher, { run: { size: 20 } }))
    children.push(...schreibfeld(17))
  }
  if (a.prompt_strategie?.length) {
    children.push(...sectionHead('02 · Prompts', 'So sprechen Sie mit der KI', akzent, !basis))
    a.prompt_strategie.forEach((s) => {
      const z = istNeueFassung(ki) ? promptZeile(s) : null
      if (z) {
        children.push(p(z.vor, { run: { bold: true, size: 20 }, spacing: { before: 60, after: 20 }, keepNext: true }))
        children.push(promptBox(z.prompt))
      } else {
        children.push(p(s, { run: { size: 20 }, spacing: { before: 60, after: 60 } }))
      }
    })
  }

  if (a.schritte?.length) {
    children.push(...sectionHead('03 · Schritte', 'Schritt für Schritt', akzent))
    a.schritte.forEach((s, i) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: String(i + 1).padStart(2, '0') + '  ', bold: true, color: akzent, size: 20, font: 'Consolas' }),
          new TextRun({ text: s, size: 20 }),
        ],
        spacing: { after: 60 }, indent: { left: 200 },
      }))
    })
  }
  if (a.guetekriterien?.length) {
    children.push(...sectionHead('04 · Kontrolle', 'Daran erkennen Sie gute Arbeit', akzent, basis))
    a.guetekriterien.forEach((g) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: '☐  ', bold: true, color: akzent, size: 20 }),
          new TextRun({ text: g.kriterium, bold: true, size: 18 }),
          new TextRun({ text: ' — ' + g.indikator, size: 18, color: COLOR.inkSoft }),
        ],
        spacing: { after: 40 }, indent: { left: 200 },
      }))
    })
    // Notiz-Feld: was haben Sie mit der KI gemacht?
    children.push(p('NOTIEREN SIE, WAS SIE MIT DER KI GEMACHT HABEN', { run: { color: akzent, bold: true, size: 14 }, spacing: { before: 120, after: 20 } }))
    children.push(p(ki.lehrgang === 'EBA_2J' ? 'Welcher Prompt? Was hat die KI geantwortet? Was haben Sie geprüft?' : 'Welchen Prompt haben Sie genutzt, was hat die KI geantwortet, was haben Sie geprüft oder geändert?', { run: { color: COLOR.inkSoft, size: 16 }, spacing: { after: 40 } }))
    children.push(...schreibfeld(31))
  }
  if (a.reflexion?.length) {
    children.push(...sectionHead('05 · Reflexion', 'Denken Sie darüber nach', akzent, !basis))
    a.reflexion.forEach((r, i) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: (i + 1) + '.  ', bold: true, color: akzent, size: 20 }),
          new TextRun({ text: r, size: 20 }),
        ],
        spacing: { before: 100, after: 40 }, keepNext: true,
      }))
      children.push(...schreibfeld(basis ? 20 : 29))
    })
  }
  if (basis) rahmen()

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

export interface BuildLernpromptOpts {
  lernprompt: LernpromptJson
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildLernprompt({ lernprompt, abteilung, logoPng = null }: BuildLernpromptOpts): Document | null {
  const lp = lernprompt.lernprompt
  if (!lp) return null
  const akzent = LP_AKZENT
  const docCode = 'DOC-LERNPROMPT'
  const docTitel = 'KI-Lernprompt'

  const children: any[] = []
  children.push(new Paragraph({
    children: [
      badgeRun('P', akzent),
      new TextRun({ text: '   KI-Toolbox · Prompting', color: KI_AKZENT, bold: true, size: 14 }),
    ],
    spacing: { after: 120 },
  }))
  children.push(h('Prompting lernen', 'title'))
  if (lp.thema_kontext) children.push(p(lp.thema_kontext, { run: { color: COLOR.inkSoft, size: 18 }, spacing: { after: 120 } }))

  const techniken = lp.techniken || []
  const titelVon = (k: string) => techniken.find((t) => t.key === k)?.titel || k
  const technik = (t: LernpromptTechnik) => {
    children.push(...sectionHead('Technik', t.titel || '', akzent))
    if (t.erklaerung) children.push(p(t.erklaerung, { run: { size: 19 } }))
    if (t.thema_bezug) children.push(p(t.thema_bezug, { run: { italics: true, color: COLOR.inkSoft, size: 17 } }))
    if (t.beispiel_basis) { children.push(microLabel(t.beispiel_fortgeschritten ? 'Beispiel · Basis' : 'Fertiger Prompt', akzent)); children.push(promptBox(t.beispiel_basis)) }
    if (t.beispiel_fortgeschritten) { children.push(microLabel('Beispiel · fortgeschritten', akzent)); children.push(promptBox(t.beispiel_fortgeschritten)) }
    if (t.warnung) { children.push(spacer(40)); children.push(callout('Achtung', t.warnung, WARN_AKZENT, WARN_LIGHT)) }
    const bk = t.baukasten
    if (bk) {
      ;([['Rolle', bk.rolle], ['Kontext', bk.kontext], ['Aufgabe', bk.aufgabe], [baukastenFormatLabel(lp.prompt_vorlage), bk.format]] as Array<[string, string[] | undefined]>).forEach(([label, items]) => {
        if (!items?.length) return
        children.push(new Paragraph({
          children: [
            new TextRun({ text: label + ': ', bold: true, color: akzent, size: 16 }),
            new TextRun({ text: items.join(' · '), size: 16, color: COLOR.inkSoft }),
          ],
          spacing: { after: 30 },
        }))
      })
    }
    children.push(spacer(60))
  }

  const stack = (label: string, s: typeof lp.stacking_seite_1) => {
    if (!s) return
    children.push(...sectionHead(label, 'Zwei Prompts nacheinander', akzent))
    if (s.technik_keys?.length) children.push(p(s.technik_keys.map(titelVon).join(' · '), { run: { color: akzent, bold: true, size: 14 } }))
    if (s.logik_und_ziel) children.push(p(s.logik_und_ziel, { run: { size: 18, color: COLOR.inkSoft } }))
    if (s.prompt_1) { children.push(microLabel('Prompt 1', akzent)); children.push(promptBox(s.prompt_1)) }
    if (s.prompt_2) { children.push(microLabel('Prompt 2', akzent)); children.push(promptBox(s.prompt_2)) }
  }
  // Basis-Form (wie DocLernprompt): der erste Block ist kurz → Technik 1+2 und
  // ihr Nachfragen zuerst, dann als eigene Seite die weiteren Techniken.
  if (istNeueFassung(lernprompt) && techniken.length > 2 && techniken.slice(0, 2).every(istBasisTechnik)) {
    techniken.slice(0, 2).forEach(technik)
    stack('Nachfragen · 1', lp.stacking_seite_1)
    const dlg = lp.beispiel_dialog
    if (dlg?.frage || dlg?.antwort) {
      children.push(...sectionHead('Beispiel', 'So sieht das aus', akzent))
      if (dlg.frage) { children.push(microLabel('Das habe ich geschrieben', akzent)); children.push(promptBox(dlg.frage)) }
      if (dlg.antwort) { children.push(microLabel('Das hat die KI geantwortet', akzent)); children.push(p(dlg.antwort, { run: { size: 18 } })) }
      if (dlg.pruefung) { children.push(microLabel('Das habe ich geprüft', akzent)); children.push(p(dlg.pruefung, { run: { size: 18 } })) }
    }
    children.push(pageBreak())
    techniken.slice(2).forEach(technik)
    stack('Nachfragen · 2', lp.stacking_seite_2)
  } else {
    techniken.forEach(technik)
    children.push(pageBreak())
    stack('Nachfragen · 1', lp.stacking_seite_1)
    stack('Nachfragen · 2', lp.stacking_seite_2)
  }

  if (lp.prompt_vorlage) {
    children.push(spacer(120))
    children.push(new Paragraph({
      children: [new TextRun({ text: lp.prompt_vorlage, bold: true, color: 'FFFFFF', size: 20 })],
      alignment: AlignmentType.CENTER,
      shading: { type: ShadingType.SOLID, color: KI_AKZENT },
      spacing: { before: 120, after: 120, line: 320, lineRule: LineRuleType.AUTO },
    }))
  }

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

export interface BuildLernbegleiterOpts {
  lernbegleiter: LernbegleiterJson
  abteilung?: string
  logoPng?: ArrayBuffer | Uint8Array | null
}

export function buildLernbegleiter({ lernbegleiter, abteilung, logoPng = null }: BuildLernbegleiterOpts): Document | null {
  const lb = lernbegleiter.lernbegleiter
  if (!lb) return null
  const akzent = LP_AKZENT
  const docCode = 'DOC-LERNBEGLEITER'
  const docTitel = lb.titel || 'KI-Lernbegleiter'

  const children: any[] = []
  children.push(new Paragraph({
    children: [
      badgeRun('L', akzent),
      new TextRun({ text: '   KI-Toolbox · Lernen', color: KI_AKZENT, bold: true, size: 14 }),
    ],
    spacing: { after: 120 },
  }))
  children.push(h(docTitel, 'title'))
  if (lb.ziel) children.push(p(lb.ziel, { run: { color: COLOR.inkSoft, size: 18 }, spacing: { after: 120 } }))

  const frei = lb.ki_frei_zuerst
  if (frei) {
    children.push(...sectionHead('Ohne KI zuerst', 'Wo stehen Sie?', akzent))
    if (frei.auftrag) children.push(p(frei.auftrag, { run: { size: 20 } }))
    ;(frei.selbsteinschaetzung || []).forEach((line) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: line, size: 18 }),
          new TextRun({ text: '   1 ☐  2 ☐  3 ☐  4 ☐  5 ☐', color: akzent, bold: true, size: 16, font: 'Consolas' }),
        ],
        spacing: { after: 40 },
        border: { bottom: { style: BorderStyle.SINGLE, size: 2, color: COLOR.ruleSoft } },
      }))
    })
  }

  // Basis-Form (wie DocLernbegleiter): Karte 1+2 kurz → die übrigen Karten folgen
  // als «Plus» nach der KN-Seite.
  const alleKarten = lb.strategie_karten || []
  const neu = istNeueFassung(lernbegleiter)
  const basisForm = neu && alleKarten.length > 2 && alleKarten.slice(0, 2).every(istBasisKarte)
  const notizreihe = (labels: string[]) => {
    labels.forEach((l) => { children.push(microLabel(l, akzent)); children.push(...schreibfeld(8)) })
  }
  const karte = (s: LernbegleiterStrategie, mitNotiz = false) => {
    children.push(p(s.technik || '', { run: { bold: true, color: KI_AKZENT, size: 20 }, spacing: { before: 100, after: 20 }, keepNext: true }))
    if (s.wann) children.push(p('Wann: ' + s.wann, { run: { size: 18, color: COLOR.inkSoft } }))
    if (s.prompt_basis) { children.push(microLabel(s.prompt_fortgeschritten ? 'Prompt · Basis' : 'Fertiger Prompt', akzent)); children.push(promptBox(s.prompt_basis)) }
    if (s.prompt_fortgeschritten) { children.push(microLabel('Prompt · fortgeschritten', akzent)); children.push(promptBox(s.prompt_fortgeschritten)) }
    if (s.warnung) { children.push(spacer(40)); children.push(callout('Achtung', s.warnung, WARN_AKZENT, WARN_LIGHT)) }
    if (mitNotiz) notizreihe(['Das hat die KI gesagt', 'Das stimmt', 'Das stimmt nicht'])
  }
  if (neu && lb.begriffe?.length) {
    children.push(...sectionHead('Meine Begriffe', 'Kann ich das erklären?', akzent))
    children.push(p(lb.begriffe.map((b) => '☐ ' + b).join('    '), { run: { size: 18 }, spacing: { after: 80 } }))
  }
  if (alleKarten.length) {
    children.push(...sectionHead('Strategien', 'So lernen Sie mit der KI', akzent))
    if (basisForm) alleKarten.slice(0, 2).forEach((s) => karte(s, true))
    else alleKarten.forEach((s) => karte(s))
  }

  if (lb.kn_typ_tracks?.length) {
    children.push(...sectionHead('Kompetenznachweis', 'Üben für Ihren Kompetenznachweis', akzent, true))
    lb.kn_typ_tracks.forEach((t) => {
      children.push(p(knTypFuerLernende(t.typ, t.label, lernbegleiter.lehrgang), { run: { bold: true, color: KI_AKZENT, size: 19 }, spacing: { before: 100, after: 20 }, keepNext: true }))
      if (t.uebungsfokus) children.push(p(t.uebungsfokus, { run: { size: 18, color: COLOR.inkSoft } }))
      if (t.prompt) children.push(promptBox(t.prompt))
    })
  }

  if (lb.rubrik_fokus?.length) {
    children.push(...sectionHead('Kriterien', 'Worauf es im Kompetenznachweis ankommt', akzent))
    lb.rubrik_fokus.forEach((r) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: dimensionLabel(r.dimension) + '  ', bold: true, color: akzent, size: 18 }),
          ...(r.kriterien?.length ? [new TextRun({ text: '— ' + r.kriterien.join(' · '), size: 16, color: COLOR.inkMute })] : []),
        ],
        spacing: { before: 80, after: 20 },
      }))
      if (r.so_uebst_du) children.push(p(r.so_uebst_du, { run: { size: 18 } }))
    })
  }

  if (lb.integritaet_warnung) {
    children.push(spacer(80))
    children.push(callout('Fairness', lb.integritaet_warnung, 'DC2626', 'FEF2F2'))
  }

  if (lb.selbstcheck?.length) {
    children.push(...sectionHead('Selbstcheck', 'Habe ich gut gelernt?', akzent))
    lb.selbstcheck.forEach((c) => {
      children.push(new Paragraph({
        children: [
          new TextRun({ text: '☐  ', bold: true, color: akzent, size: 20 }),
          new TextRun({ text: c, size: 18 }),
        ],
        spacing: { after: 40 }, indent: { left: 200 },
      }))
    })
  }

  if (basisForm) {
    children.push(...sectionHead('Nach dem Üben', 'Das halte ich fest', akzent))
    notizreihe(['Mein Übungsfall', 'Das konnte ich', 'Das übe ich noch'])
    children.push(...sectionHead('Plus', 'Weitere Strategien', akzent, true))
    alleKarten.slice(2).forEach((s) => karte(s))
  }

  return new Document({
    creator: 'HKO Renderer',
    styles: STILE_EINHEIT,
    title: docTitel,
    description: docCode,
    sections: [{ ...sectionProps(docCode, docTitel, abteilung, logoPng, BOGEN_KOPF), children }],
  })
}

export async function docToBlob(doc: Document): Promise<Blob> {
  return Packer.toBlob(doc)
}
