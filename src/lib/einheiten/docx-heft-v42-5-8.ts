// docx-heft-v42-5-8.ts — Heft v4.2 (Word), Seiten 5–8: Auftrag · Methoden ·
// Arbeitsfläche · Abschluss. Spiegel von heft-v42/seiten-5-8.tsx — gleiche Folge,
// gleicher Inhalt, gleiche Texte. Kriterien, Quer-Check, Mitnahme und Checkliste
// sind echte Tabellen bzw. Absätze mit anklickbaren Word-Kästchen.
//
// methodenBlock kommt aus docx-builder.ts. Der Import ist
// zirkulär (der Builder ruft buildHeftV42 auf) und darum nur in Funktionskörpern
// benutzt — beim Aufruf ist das Modul längst ausgewertet. Nichts auf Modulebene.

import {
  Paragraph, TextRun, Table, TableRow, TableCell,
  AlignmentType, BorderStyle, HeightRule, LineRuleType, VerticalAlign, WidthType,
} from 'docx'
import { COLOR, kaestchen, kaestchenStil, p, tcell } from './docx-primitives'
import { karoFeld } from './docx-raster'
import { gross, kastenDocx, seitenKopfDocx, type HeftDocxKontext } from './docx-heft-v42-gemeinsam'
import { methodenBlock } from './docx-builder'
import { istEba, worte } from './v42-profil'
import { RUBRIK_PUNKTE_LABELS } from './rubrik-skala'
import { begriffsnetzTabelle, checklisteZweispaltigDocx, glossarBlock } from './docx-begriffsnetz-v42'
import { beispielBandDocx } from './docx-produkt-bild-v42'
import type { SituationJson } from './types'

type Block = Paragraph | Table

const KEIN = { style: BorderStyle.NIL, size: 0, color: 'FFFFFF' }
const LINIE = { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule }
const pct = (n: number) => ({ size: n, type: WidthType.PERCENTAGE })
/** Methodenkarten im EBA-Heft (halbe Punkt) — wie eba.css (.methode-txt 10.5 pt). */
const METHODEN_EBA = { intro: 20, nr: 16, name: 22, herkunft: 14, fuer: 17, label: 14, text: 21, beispiel: 17 }

/** Kleiner, fester Abstand zwischen Blöcken (spacer() wäre doppelt so hoch). */
export function abstand(after = 100): Paragraph {
  return new Paragraph({
    children: [new TextRun({ text: '', size: 4 })],
    spacing: { before: 0, after, line: 40, lineRule: LineRuleType.EXACT },
  })
}

/** Beschriftung über einem Block — Gegenstück zu `.v42-kasten-label`. */
export function label(text: string, ctx: HeftDocxKontext, farbe = ctx.akzent): Paragraph {
  return p(text.toUpperCase(), { run: { color: farbe, bold: true, size: gross(ctx, 14, 17) }, spacing: { after: 40 }, keepNext: true })
}

/** Arbeitsanweisung — Gegenstück zu `.v42-anweisung`. */
export function anweisung(text: string, ctx: HeftDocxKontext, eba = 20): Paragraph {
  return p(text, { run: { color: COLOR.inkSoft, size: gross(ctx, 18, eba) }, spacing: { after: 60 }, keepNext: true })
}

/** «01 Karte einteilen» → Nummer und Text; Spiegel von schrittTeile() im HTML. */
export function schrittTeile(text: string, i: number): { nr: string; text: string } {
  const m = /^\s*(\d{1,2})\s+(.+)$/.exec(text || '')
  return m ? { nr: m[1].padStart(2, '0'), text: m[2] } : { nr: String(i + 1).padStart(2, '0'), text: text || '' }
}

// ---------------------------------------------------------------------------
// Seite 5 — Auftrag
// ---------------------------------------------------------------------------

function schritteTabelle(sit: SituationJson, ctx: HeftDocxKontext): Table | null {
  const schritte = (sit.handlungsprodukt?.schritte || []).filter((s) => s && (s.label || s.hint))
  if (!schritte.length) return null
  const rand = { top: KEIN, left: KEIN, right: KEIN, bottom: LINIE }
  return new Table({
    width: pct(100),
    rows: schritte.map((s, i) => {
      const { nr, text } = schrittTeile(s.label, i)
      const m = { top: 50, bottom: 50, left: 0, right: 100 }
      return new TableRow({
        cantSplit: true,
        children: [
          tcell(p(nr, { run: { bold: true, color: ctx.akzent, font: 'Consolas', size: 20 }, spacing: { after: 0 } }), { width: pct(6), borders: rand, margins: m }),
          tcell(p(text, { run: { bold: true, size: gross(ctx, 20, 24) }, spacing: { after: 0 } }), { width: pct(25), borders: rand, margins: m }),
          tcell(p(s.hint || '', { run: { color: COLOR.inkSoft, size: gross(ctx, 19, 24) }, spacing: { after: 0 } }), { width: pct(69), borders: rand, margins: m }),
        ],
      })
    }),
  })
}

/**
 * Feedback-Kriterien als echte Tabelle: Kopfzeile je Kriterium (Name, Dimension,
 * Indikator), darunter die vier Stufen im Wortlaut mit ☐ in der Spalte «Selbst».
 * Name und Stufen zeichengenau aus den Daten (Invariante 8).
 */
export function kriterienBlock(sit: SituationJson, ctx: HeftDocxKontext): Block[] {
  const kriterien = (sit.feedback_kriterien || []).filter((k) => k && k.kn_kriterium)
  if (!kriterien.length) return []
  const w = worte(sit)
  // EBA: Ich-Fassung für Lernende, sonst KN-Wortlaut (Entscheid Pietro 02.11.2026) — wie im HTML.
  const eba = istEba(sit)
  // EBA auf der eigenen Seite «Prüfen» (S. 7): grössere Schrift, wie im HTML (eba.css).
  const gr = w.pruefSeite
    ? { name: 24, dim: 16, ind: 21, stufe: 24, nr: 17, box: 28 as const, kopf: 17, luft: 70 }
    : { name: 21, dim: 14, ind: 18, stufe: 18, nr: 14, box: 24 as const, kopf: 13, luft: 30 }
  const breite = w.pruefSeite ? [12, 70, 18] : eba ? [12, 74, 14] : [12, 80, 8]
  const kopfRand = { top: KEIN, left: KEIN, right: KEIN, bottom: { style: BorderStyle.SINGLE, size: 12, color: ctx.akzent } }
  const kopf = new TableRow({
    tableHeader: true,
    children: ['Punkte', w.kriterienBeschreibung, w.selbst].map((t, i) => tcell(
      p(t.toUpperCase(), { run: { bold: true, size: gr.kopf, color: ctx.akzent }, spacing: { after: 0 }, alignment: i === 2 ? AlignmentType.CENTER : undefined }),
      { width: pct(breite[i]), borders: kopfRand, margins: { top: 20, bottom: 40, left: 0, right: 80 } },
    )),
  })
  const zeilen: TableRow[] = [kopf]
  for (const k of kriterien) {
    const name: TextRun[] = [new TextRun({ text: (eba && k.name_lernende) || k.kn_kriterium, bold: true, size: gr.name })]
    if (k.dimension) name.push(new TextRun({ text: `   ${w.dimension(k.dimension)}`, bold: true, size: gr.dim, color: ctx.akzent }))
    const stufen = eba && k.stufen_lernende?.length === k.stufen.length ? k.stufen_lernende : k.stufen
    const inhalt: Paragraph[] = [new Paragraph({ children: name, spacing: { after: 20 }, keepNext: true })]
    if (k.indikator_produkt) {
      inhalt.push(new Paragraph({
        children: [
          new TextRun({ text: 'Woran sehe ich das in meinem Produkt? ', italics: true, size: gr.ind, color: COLOR.inkSoft }),
          new TextRun({ text: k.indikator_produkt, size: gr.ind, color: COLOR.inkSoft }),
        ],
        spacing: { after: 0 },
        keepNext: true,
      }))
    }
    zeilen.push(new TableRow({
      cantSplit: true,
      children: [new TableCell({
        children: inhalt,
        columnSpan: 3,
        margins: { top: 100, bottom: 40, left: 0, right: 0 },
        borders: { top: KEIN, left: KEIN, right: KEIN, bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft } },
      })],
    }))
    stufen.forEach((s, si) => {
      const rand = { top: KEIN, left: KEIN, right: KEIN, bottom: LINIE }
      const m = { top: gr.luft, bottom: gr.luft, left: 0, right: 80 }
      zeilen.push(new TableRow({
        cantSplit: true,
        children: [
          tcell(p(RUBRIK_PUNKTE_LABELS[si] ?? `${si} Punkte`, { run: { font: 'Consolas', size: gr.nr, color: COLOR.inkSoft }, spacing: { after: 0 } }), { width: pct(breite[0]), borders: rand, margins: m }),
          tcell(p(s, { run: { size: gr.stufe }, spacing: { after: 0 } }), { width: pct(breite[1]), borders: rand, margins: m }),
          tcell(new Paragraph({ children: [kaestchen()], style: kaestchenStil(gr.box), alignment: AlignmentType.CENTER, spacing: { after: 0 } }), { width: pct(breite[2]), borders: rand, margins: { ...m, right: 0 }, verticalAlign: VerticalAlign.CENTER }),
        ],
      }))
    })
  }
  return [
    label('Feedback-Kriterien', ctx),
    anweisung(w.selbstAnweisung, ctx, 22),
    new Table({ width: pct(100), rows: zeilen }),
  ]
}

/** Plus — freiwillig, darum gestrichelt umrandet (Gegenstück zu `.v42-plus`). */
export function plusKasten(text: string, ctx: HeftDocxKontext, etikett = 'Plus', groesse = 19): Table {
  const strich = { style: BorderStyle.DASHED, size: 4, color: COLOR.inkMute }
  return new Table({
    width: pct(100),
    rows: [new TableRow({
      cantSplit: true,
      children: [tcell([
        p(etikett.toUpperCase(), { run: { color: COLOR.inkSoft, bold: true, size: gross(ctx, 14, 17) }, spacing: { after: 30 } }),
        p(text, { run: { size: groesse }, spacing: { after: 0 } }),
      ], { borders: { top: strich, bottom: strich, right: strich, left: { style: BorderStyle.DASHED, size: 24, color: COLOR.inkMute } } })],
    })],
  })
}

export function seite5Docx(ctx: HeftDocxKontext): Block[] {
  const { sit } = ctx
  const hp = sit.handlungsprodukt
  const w = worte(sit)
  const els: Block[] = [...seitenKopfDocx(5, 'Auftrag', ctx)]

  const produkt: Paragraph[] = []
  if (hp?.titel) produkt.push(p(hp.titel, { run: { bold: true, size: gross(ctx, 25, 28) }, spacing: { after: 30 } }))
  if (hp?.beschreibung) produkt.push(p(hp.beschreibung, { run: { size: gross(ctx, 20, 24) }, spacing: { after: 0 } }))
  if (produkt.length) els.push(kastenDocx('Ihr Produkt', produkt, ctx), abstand())

  if (w.medium) {
    const rand = { style: BorderStyle.SINGLE, size: 8, color: ctx.akzent, space: 4 }
    els.push(new Paragraph({
      children: [new TextRun({ text: `${w.medium[0]} `, bold: true, size: 24 }), new TextRun({ text: w.medium[1], size: 24 })],
      border: { top: rand, bottom: rand, left: rand, right: rand },
      indent: { left: 80, right: 80 },
      spacing: { before: 0, after: 160 },
    }))
  }

  const schritte = schritteTabelle(sit, ctx)
  if (schritte) els.push(schritte, abstand(60))
  if (hp?.hilfe_verweis) els.push(p(`→ ${hp.hilfe_verweis}`, { run: { italics: true, size: gross(ctx, 18, 22), color: COLOR.inkSoft }, spacing: { after: 100 } }))

  const abgaben = (hp?.abgaben || []).filter(Boolean)
  if (abgaben.length) {
    els.push(kastenDocx('Das geben Sie ab', abgaben.map((a) => new Paragraph({
      children: [new TextRun({ text: '•  ', bold: true, color: ctx.akzent, size: gross(ctx, 20, 24) }), new TextRun({ text: a, size: gross(ctx, 20, 24) })],
      spacing: { after: 20 },
      indent: { left: 120 },
    })), ctx), abstand())
  }

  if (w.pruefSeite) {
    // EBA: das Beispiel direkt unter dem Auftrag; Kriterien und Plus stehen auf S. 7.
    const bild = hp?.beispielbild
    if (bild) els.push(...beispielBandDocx(bild, ctx.akzent, { unterzeile: w.beispielUnterzeile, groesse: 'gross' }))
    return els
  }
  return [...els, ...kriterienUndPlus(ctx)]
}

/** Kriterien und Plus — EFZ auf S. 5, EBA auf S. 7 «Prüfen» (wie im HTML). */
function kriterienUndPlus(ctx: HeftDocxKontext): Block[] {
  const { sit } = ctx
  const w = worte(sit)
  const els: Block[] = []
  const kriterien = kriterienBlock(sit, ctx)
  if (kriterien.length) els.push(...kriterien, abstand(w.pruefSeite ? 240 : 100))
  const plus = sit.lernfortschritt?.scaffold_100
  if (plus) els.push(plusKasten(plus, ctx, w.plus, w.pruefSeite ? 24 : 19))
  return els
}

// ---------------------------------------------------------------------------
// Seite 6 — Methoden: der Bestand, unverändert (2×2-Tabelle, Kontur statt Farbe)
// ---------------------------------------------------------------------------

export function seite6Docx(ctx: HeftDocxKontext): Block[] {
  // Mit Beispielbild: das Band als Tabelle unter den Methodenkarten (wie im HTML).
  // EBA (`pruefSeite`): das Beispiel steht auf S. 5.
  const bild = worte(ctx.sit).pruefSeite ? undefined : ctx.sit.handlungsprodukt?.beispielbild
  return [
    ...seitenKopfDocx(6, 'Methoden', ctx),
    ...methodenBlock(ctx.sit, ctx.akzent, istEba(ctx.sit) ? METHODEN_EBA : undefined),
    ...(bild ? beispielBandDocx(bild, ctx.akzent) : []),
  ]
}

// ---------------------------------------------------------------------------
// Seite 7 — Arbeitsfläche
// ---------------------------------------------------------------------------

export function seite7Docx(ctx: HeftDocxKontext): Block[] {
  // Karofläche wie im HTML, so hoch, dass Kopf, Hinweis und Fläche auf einer Seite
  // bleiben. Beschriftung = Produkttitel
  // (im HTML per CSS in Versalien, hier ausgeschrieben). Wortlaut des Hinweises wie
  // im HTML (`worte().arbeitsflaeche`, v42-profil.ts).
  // EBA: keine Arbeitsfläche (Besprechung 23.10.2026) — die Seite zum Prüfen vor der Abgabe.
  if (worte(ctx.sit).pruefSeite) return [...seitenKopfDocx(7, 'Prüfen', ctx), ...kriterienUndPlus(ctx)]
  const titel = ctx.sit.handlungsprodukt?.titel || 'Hier erarbeiten'
  return [
    ...seitenKopfDocx(7, 'Arbeitsfläche', ctx),
    p(worte(ctx.sit).arbeitsflaeche, { run: { size: gross(ctx, 18, 22), color: COLOR.inkSoft } }),
    label(titel, ctx),
    karoFeld(170, 214, ctx.akzent),
  ]
}

// ---------------------------------------------------------------------------
// Seite 8 — Abschluss
// ---------------------------------------------------------------------------

/**
 * Mindmap als 3×3-Tabelle wie das HTML-Raster: Zentrum in der Mitte, die Äste in
 * den Ecken, dazwischen freie Zellen zum Verbinden. Der Ast «gilt auch bei …»
 * (`transfer: true`) ist gestrichelt und hat Leerzeilen statt Punkten.
 */
function mindmapTabelle(sit: SituationJson, ctx: HeftDocxKontext): Table {
  const aeste = (sit.mindmap_aeste || []).slice(0, 4)
  const leer = () => tcell([p('')], { width: pct(33), borders: { top: KEIN, bottom: KEIN, left: KEIN, right: KEIN } })
  const astZelle = (ast: (typeof aeste)[number] | undefined): TableCell => {
    if (!ast) return leer()
    const offen = !!ast.transfer || !ast.punkte?.length
    const kids: Paragraph[] = [p(ast.titel, { run: { bold: true, size: 19, color: offen ? COLOR.ink : ctx.akzent }, spacing: { after: 40 } })]
    if (offen) {
      for (let i = 0; i < 3; i++) {
        kids.push(new Paragraph({
          children: [new TextRun({ text: '' })],
          spacing: { before: 0, after: 60, line: 300, lineRule: LineRuleType.AUTO },
          border: { bottom: { style: BorderStyle.DOTTED, size: 4, color: COLOR.inkMute } },
        }))
      }
    } else {
      ast.punkte!.forEach((pt) => kids.push(new Paragraph({ children: [new TextRun({ text: pt, size: 17 })], bullet: { level: 0 }, spacing: { after: 10 } })))
    }
    const kante = offen
      ? { style: BorderStyle.DASHED, size: 4, color: COLOR.inkSoft }
      : { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule }
    return tcell(kids, {
      width: pct(33),
      verticalAlign: VerticalAlign.CENTER,
      borders: {
        top: kante, bottom: kante, right: kante,
        left: offen ? { style: BorderStyle.DASHED, size: 24, color: COLOR.inkSoft } : { style: BorderStyle.SINGLE, size: 24, color: ctx.akzent },
      },
    })
  }
  const zentrum = tcell([p(sit.mindmap_zentrum || '', { run: { bold: true, size: 21 }, alignment: AlignmentType.CENTER, spacing: { after: 0 } })], {
    width: pct(34),
    verticalAlign: VerticalAlign.CENTER,
    margins: { top: 120, bottom: 120, left: 120, right: 120 },
    borders: {
      top: { style: BorderStyle.SINGLE, size: 12, color: ctx.akzent },
      bottom: { style: BorderStyle.SINGLE, size: 12, color: ctx.akzent },
      left: { style: BorderStyle.SINGLE, size: 12, color: ctx.akzent },
      right: { style: BorderStyle.SINGLE, size: 12, color: ctx.akzent },
    },
  })
  const hoehe = { value: Math.round(20 * 56.6929), rule: HeightRule.ATLEAST }
  return new Table({
    width: pct(100),
    rows: [
      new TableRow({ cantSplit: true, height: hoehe, children: [astZelle(aeste[0]), leer(), astZelle(aeste[1])] }),
      new TableRow({ cantSplit: true, height: hoehe, children: [leer(), zentrum, leer()] }),
      new TableRow({ cantSplit: true, height: hoehe, children: [astZelle(aeste[2]), leer(), astZelle(aeste[3])] }),
    ],
  })
}

/**
 * Checkliste Vollständigkeit wie im HTML: Produkt · ✔ Kriterium · Kästchen in eigener
 * Spalte rechts. Eine Zeile je Kriterium, damit Kästchen und Text auf gleicher Höhe bleiben.
 */
function checklisteDocx(ctx: HeftDocxKontext): Block[] {
  const raster = ctx.sit.bewertungsraster
  if (!raster?.length) return []
  const groesse = gross(ctx, 16, 21)
  const breite = [24, 68, 8]
  const kopfRand = { top: KEIN, left: KEIN, right: KEIN, bottom: { style: BorderStyle.SINGLE, size: 8, color: ctx.akzent } }
  const rows: TableRow[] = [new TableRow({
    tableHeader: true,
    children: ['Produkt', 'Kriterien', ''].map((t, i) => tcell(
      p(t.toUpperCase(), { run: { bold: true, size: gross(ctx, 14, 16), color: ctx.akzent }, spacing: { after: 0 } }),
      { width: pct(breite[i]), borders: kopfRand, margins: { top: 20, bottom: 40, left: 0, right: 80 } },
    )),
  })]
  for (const b of raster) {
    const punkte = b.vollstaendig_wenn?.filter(Boolean) || []
    const zeilen = punkte.length ? punkte : (b.kriterium ? [b.kriterium] : [''])
    zeilen.forEach((v, i) => {
      const rand = { top: KEIN, left: KEIN, right: KEIN, bottom: i === zeilen.length - 1 ? LINIE : KEIN }
      const m = { top: i === 0 ? 50 : 0, bottom: i === zeilen.length - 1 ? 50 : 0, left: 0, right: 80 }
      rows.push(new TableRow({
        cantSplit: true,
        children: [
          tcell(p(i === 0 ? b.produkt : '', { run: { bold: true, size: gross(ctx, 18, 21) }, spacing: { after: 0 } }), { width: pct(breite[0]), borders: rand, margins: m }),
          tcell(p(v ? `✔ ${v}` : '', { run: { size: groesse }, spacing: { after: 0 } }), { width: pct(breite[1]), borders: rand, margins: m }),
          tcell(new Paragraph({ children: [kaestchen()], style: kaestchenStil(22), alignment: AlignmentType.CENTER, spacing: { after: 0 } }), { width: pct(breite[2]), borders: rand, margins: { ...m, right: 0 } }),
        ],
      }))
    })
  }
  return [label('Checkliste Vollständigkeit', ctx), new Table({ width: pct(100), rows })]
}

export function seite8Docx(ctx: HeftDocxKontext): Block[] {
  const { sit } = ctx
  const els: Block[] = [...seitenKopfDocx(8, 'Abschluss', ctx)]
  // Begriffsnetz + Glossar (E17), sobald das Heft ein Glossar trägt; sonst die Mindmap.
  // EBA: weder noch (Entscheid Pietro 02.11.2026) — wie im HTML.
  const ohneNetz = !worte(sit).begriffsnetz
  const netz = !ohneNetz && (sit.glossar?.length ?? 0) > 0 && (sit.mindmap_aeste?.length ?? 0) > 0

  if (netz) {
    const transferTitel = sit.mindmap_aeste?.find((a) => a.transfer)?.titel || 'gilt auch bei …'
    els.push(anweisung(worte(sit).netzAnweisung(transferTitel), ctx))
    els.push(begriffsnetzTabelle(sit, ctx), abstand(60), ...glossarBlock(sit, ctx), abstand(60))
  } else if (!ohneNetz && (sit.mindmap_aeste?.length ?? 0) > 0) {
    const transferTitel = sit.mindmap_aeste?.find((a) => a.transfer)?.titel || 'gilt auch bei …'
    els.push(anweisung(
      `Verbinden Sie die Begriffe mit Linien und schreiben Sie an jede Linie, wie die zwei Begriffe zusammenhängen — mindestens fünf Verbindungen. Ergänzen Sie mindestens zwei Begriffe aus Ihrem Raster (S. 3). Tragen Sie im Feld «${transferTitel}» ein, wo dasselbe sonst noch gilt, und führen Sie eine Verbindung dorthin.`,
      ctx,
    ))
    els.push(mindmapTabelle(sit, ctx), abstand(60))
  }

  const quercheck = (sit.abschluss?.quercheck || []).filter(Boolean)
  if (quercheck.length) {
    els.push(label(worte(sit).quercheck, ctx))
    quercheck.forEach((q) => {
      els.push(new Paragraph({
        children: [kaestchen(), new TextRun({ text: `   ${q}`, size: ohneNetz ? gross(ctx, 21, 22) : 19 })],
        style: kaestchenStil(22),
        spacing: { before: 20, after: 40 },
        border: ohneNetz ? undefined : { bottom: { style: BorderStyle.SINGLE, size: 4, color: COLOR.rule, space: 2 } },
      }))
      // EBA: eine Antwortzeile pro Frage (wie im HTML).
      if (ohneNetz) els.push(new Paragraph({ children: [], spacing: { before: 280, after: 60 }, border: { bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft, space: 2 } } }))
    })
    els.push(abstand(60))
  }

  const mitnahme = (sit.abschluss?.mitnahme || []).filter(Boolean)
  if (mitnahme.length) {
    els.push(label('Das nehme ich mit', ctx))
    // Mit Begriffsnetz fehlt der Platz für die Anweisung — wie im HTML.
    if (!netz) els.push(anweisung(worte(sit).mitnahme, ctx))
    // Beschriftung unten in der Zelle, ohne Innenabstand unten: die Grundlinie sitzt
    // bündig auf der eigenen Schreiblinie (Unterkante der rechten Zelle), nicht mittig
    // zwischen zwei Linien — wie .v42-mitnahme-zeile im HTML.
    const unten = { top: 0, bottom: 20, left: 0, right: 100 }
    els.push(new Table({
      width: pct(100),
      rows: mitnahme.map((m) => new TableRow({
        cantSplit: true,
        height: { value: Math.round((netz ? 7.5 : 9) * 56.6929), rule: HeightRule.ATLEAST },
        children: [
          tcell(p(m, { run: { bold: true, size: gross(ctx, 19, 22) }, spacing: { before: 0, after: 0 } }), { width: pct(30), verticalAlign: VerticalAlign.BOTTOM, margins: unten, borders: { top: KEIN, left: KEIN, right: KEIN, bottom: KEIN } }),
          tcell(p('', { spacing: { before: 0, after: 0 } }), { width: pct(70), verticalAlign: VerticalAlign.BOTTOM, margins: { ...unten, right: 0 }, borders: { top: KEIN, left: KEIN, right: KEIN, bottom: { style: BorderStyle.SINGLE, size: 6, color: COLOR.inkSoft } } }),
        ],
      })),
    }), abstand(60))
  }

  // Checkliste Vollständigkeit (✔ … ☐): mit Begriffsnetz im 2×2-Raster, sonst der Bestand.
  els.push(...(netz ? checklisteZweispaltigDocx(sit, ctx) : checklisteDocx(ctx)))
  return els
}
