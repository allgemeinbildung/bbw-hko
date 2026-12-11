// docx-heft-v42-1-4.ts — Heft v4.2 (Word), Seiten 1–4: Herausforderung ·
// Wissensecke I · Quelle · Wissensecke II. Spiegel von heft-v42/seiten-1-4.tsx:
// dieselbe Reihenfolge, derselbe Inhalt. Wer dort etwas ändert, ändert hier mit.
//
// Importiert nur aus docx-primitives.ts und docx-heft-v42-gemeinsam.ts, nie aus
// docx-builder.ts (zirkulär). Die Scaffold-Spalte ist darum hier nachgebaut statt
// railZelle() zu benutzen — sie steht ohnehin in 9 pt statt 7.5 pt (Rahmentexte im Heft).
//
// Nie gedruckt: `loesung`, `erwartungshorizont`, `prinzip_handoff`, `sk_anker`,
// `archiv_ref`, `lizenz_hinweis`, `sachlage_geprueft`, `ersatz`, `quellen_anker[].fuer_leitfrage`.

import {
  Paragraph, TextRun, Table, TableRow, ImageRun,
  AlignmentType, BorderStyle, ShadingType, WidthType, HeightRule, LineRuleType,
  HorizontalPositionAlign, HorizontalPositionRelativeFrom, VerticalPositionRelativeFrom, TextWrappingType, TextWrappingSide,
} from 'docx'
import type { KastenS4, Leitfrage, Quelle, SituationJson } from './types'
import { COLOR, MM, p, h, spacer, tcell, zweiHaelften } from './docx-primitives'
import { karoFeld } from './docx-raster'
import { seitenKopfDocx, kastenDocx, gross, type HeftDocxKontext } from './docx-heft-v42-gemeinsam'
import { landingUrl, qrPng } from './qr'
import { S12, ankerZu, beurteilenLeitfrage, heftSeite, istEba, istHeft12, kernLeitfragen, rasterLeitfrage, teileFundstelle, worte } from './v42-profil'

type Block = Paragraph | Table

// ── Kleine Helfer (doppelt in seiten-1-4.tsx — die React-Seite darf kein docx ziehen) ──

/** Ordnername der Einheit aus der Heft-ID: `1.3.1_konsum_verantworten_v42_hf_A` → `1.3.1_konsum_verantworten_v42`. */
function einheitOrdner(sit: SituationJson): string {
  return (sit.id || '').replace(/_hf_[A-Za-z]$/, '')
}

/** QR-Inhalt der Medien-Spur: Landing-Seite der Einheit mit Anker des Hefts (ENTSCHEIDE E5). */
function qrInhalt(sit: SituationJson): string {
  return landingUrl(einheitOrdner(sit), sit.buchstabe)
}

function kurzadresse(url: string): string {
  return url.replace(/^https?:\/\//, '')
}

const TYP_ETIKETT: Record<string, string> = {
  artikel: 'Artikel', grafik: 'Grafik', video: 'Video', audio: 'Audio', rechtstext: 'Rechtstext', webseite: 'Webseite', datensatz: 'Datensatz',
}

export function typEtikett(q: Quelle): string {
  return TYP_ETIKETT[q.typ] || q.typ
}

const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember']

function datumCh(d?: string): string {
  if (!d) return ''
  const tag = /^(\d{4})-(\d{2})-(\d{2})$/.exec(d)
  if (tag) return `${tag[3]}.${tag[2]}.${tag[1]}`
  const monat = /^(\d{4})-(\d{2})$/.exec(d)
  if (monat) return `${MONATE[Number(monat[2]) - 1] ?? monat[2]} ${monat[1]}`
  return d
}

function laenge(q: Quelle): string {
  if (q.dauer_sek) return `${Math.floor(q.dauer_sek / 60)}:${String(q.dauer_sek % 60).padStart(2, '0')} min`
  if (q.woerter) return `${q.woerter} Wörter`
  return ''
}

/** Zeile «Länge» der Quellenkarte; bei einer Grafik der Umfang (wie laengeZeile() im HTML). */
function laengeZeile(q: Quelle): { etikett: string; wert: string } {
  if (q.typ === 'grafik') return { etikett: 'Umfang', wert: `1 Seite${q.woerter ? `, rund ${q.woerter} Wörter Text` : ''}` }
  return { etikett: 'Länge', wert: laenge(q) }
}

function verortung(q: Quelle): string {
  const v = q.verortung
  if (!v) return ''
  if (v.absaetze) return v.absaetze
  return v.von && v.bis ? `${v.von}–${v.bis}` : ''
}

export function herausgeberDatum(q: Quelle): string {
  return [q.herausgeber, datumCh(q.datum)].filter(Boolean).join(', ')
}

function sekunden(t: string): number {
  const m = /^(\d{1,2}):(\d{2})$/.exec(t.trim())
  return m ? Number(m[1]) * 60 + Number(m[2]) : NaN
}

/** Was genau zu hören/sehen/lesen ist (Vertiefungskarte, S. 4) — wie vertiefungHinweis() im HTML. */
function vertiefungHinweis(q: Quelle): string {
  const v = q.verortung
  if (!v) return ''
  if (v.absaetze) return `Lesen Sie: ${v.absaetze}`
  if (!v.von || !v.bis) return ''
  const verb = q.typ === 'video' ? 'Schauen Sie' : q.typ === 'audio' ? 'Hören Sie' : 'Lesen Sie'
  const ganz = sekunden(v.von) === 0 && (!q.dauer_sek || sekunden(v.bis) === q.dauer_sek)
  return ganz ? `${verb} den ganzen Beitrag` : `${verb} ${v.von}–${v.bis}`
}

/** Spaltenbreiten des Rasters (S. 3) in % — wie rasterBreiten() im HTML. */
function rasterBreiten(spalten: string[]): number[] | undefined {
  const a = spalten.findIndex((s) => /aussage/i.test(s))
  if (spalten.length !== 4 || a < 0 || a === 3) return undefined
  const rest = [18, 22]
  return spalten.map((_, i) => (i === a ? 38 : i === 3 ? 22 : rest.shift()!))
}

export function pflichtQuelle(sit: SituationJson): Quelle | undefined {
  return sit.spur === 'mit_medien' ? sit.quellen?.find((q) => q.rolle === 'pflicht') : undefined
}

export function kompetenzen(sit: SituationJson): { nr: string; text: string }[] {
  const resolved = sit.nrlp?.kompetenzen?.filter((k) => k && k.text)
  if (resolved && resolved.length) return resolved
  return sit.nrlp?.kompetenz_text ? [{ nr: sit.nrlp?.nr || '', text: sit.nrlp.kompetenz_text }] : []
}

function inGuillemets(s: string): string {
  return /^«.*»$/.test(s.trim()) ? s.trim() : `«${s.trim()}»`
}

/**
 * Zeilenhöhen: Denkhilfe S. 4 wie im HTML (17 mm). Das Raster S. 3 ist in Word 16 statt
 * 18 mm hoch — Word setzt die Seite enger nicht, und Heft B mit Medien hat sonst keinen Platz.
 */
const RASTER_ZEILE_MM = 16
const DENKHILFE_ZEILE_MM = 17
/**
 * Word hat keinen wachsenden Block: die Schreibfelder bekommen zur Mindesthöhe
 * (`feld_hoehe_mm`) einen festen Zuschlag, in Word an allen vier Heften nachgemessen
 * (jede Seite bleibt auf ihrer Seite, unten rund 5 mm frei). S. 2 im Verhältnis 35 : 45.
 */
// lf4Eba: S. 4 mit Denkhilfe im EBA-Heft — grössere Schrift seit 02.11.2026; mit lf4Ohne sprang
// der ganze Block auf eine neunte Seite (in Word gezählt 03.11.2026).
const ZUSCHLAG_MM = { lf1: 25, lf2: 35, lf3Ohne: 30, lf3Mit: 0, lf4Ohne: 50, lf4Mit: 30, lf1Eba: 40, lf4Eba: 25 }

// ── Bausteine ──────────────────────────────────────────────────────────────

const NIL = { style: BorderStyle.NIL, size: 0 }
const OHNE_RAND = { top: NIL, bottom: NIL, left: NIL, right: NIL }
const linie = (color: string, size = 4, style: any = BorderStyle.SINGLE) => ({ style, size, color })

/** Beschriftung in Versalien — Gegenstück zu `.v42-mini`. */
export function mini(text: string, ctx: HeftDocxKontext, after = 30): Paragraph {
  return p(text.toUpperCase(), { run: { color: ctx.akzent, bold: true, size: gross(ctx, 14, 17), font: 'Consolas' }, spacing: { before: 0, after }, keepNext: true })
}

/** Leerer Schlussabsatz: Word verlangt, dass eine Tabellenzelle mit einem Absatz endet. */
export function schluss(): Paragraph {
  return new Paragraph({ children: [], spacing: { before: 0, after: 0, line: 120, lineRule: LineRuleType.EXACT } })
}

function qrBild(url: string, mm: number): ImageRun {
  const px = Math.round((mm / 25.4) * 96)
  return new ImageRun({ data: qrPng(url), transformation: { width: px, height: px }, type: 'png' } as any)
}

/** Satzbreite der Heftseite in mm (A4 minus 2 × 20 mm Rand). */
const SATZ_MM = 170

export function scaffoldZelle(sc: Leitfrage['scaffolding'], ctx: HeftDocxKontext, breite = 28, extra: (Paragraph | Table)[] = []) {
  const strategien = sc?.strategien?.filter(Boolean) ?? []
  const satzanfaenge = sc?.satzanfaenge?.filter(Boolean) ?? []
  const produkt = sc?.produkt?.trim() ?? ''
  if (!strategien.length && !satzanfaenge.length && !produkt && !extra.length) return null
  const els: (Paragraph | Table)[] = []
  const lauf = { size: gross(ctx, 18, 22), color: COLOR.inkSoft }
  if (strategien.length) {
    els.push(mini('So gehen Sie vor', ctx))
    strategien.forEach((s) => els.push(new Paragraph({ children: [new TextRun({ text: s, ...lauf })], bullet: { level: 0 }, spacing: { after: 30 } })))
  }
  if (satzanfaenge.length) {
    els.push(new Paragraph({ children: [], spacing: { after: 40 } }))
    els.push(mini('Satzanfänge', ctx))
    satzanfaenge.forEach((s) => els.push(p(inGuillemets(s), { run: { ...lauf, italics: true }, spacing: { after: 30 } })))
  }
  if (produkt) {
    els.push(new Paragraph({ children: [], spacing: { after: 40 } }))
    els.push(mini(worte(ctx.sit).insProdukt, ctx))
    els.push(p(produkt, { run: lauf, spacing: { after: 0 } }))
  }
  // Heft 12: Kasten «Klassenchat» unter den Hilfen; endet auf einem Absatz (Word verlangt das).
  if (extra.length) els.push(...(els.length ? [new Paragraph({ children: [], spacing: { after: 60 } })] : []), ...extra, schluss())
  return tcell(els, {
    width: { size: breite, type: WidthType.PERCENTAGE },
    verticalAlign: 'top',
    margins: { top: 0, bottom: 0, left: 160, right: 0 },
    borders: { ...OHNE_RAND, left: linie(COLOR.rule, 6) },
  })
}

/** Etikett im Fliesstext: gefüllt (weiss auf Akzent) oder nur umrandet — Gegenstück zu `.v42-tag`. */
function tagRun(text: string, ctx: HeftDocxKontext, size: number, gefuellt: boolean): TextRun {
  return new TextRun({
    text: ` ${text.toUpperCase()} `, bold: true, size: size - 2, font: 'Consolas',
    color: gefuellt ? 'FFFFFF' : ctx.akzent,
    ...(gefuellt ? { shading: { type: ShadingType.CLEAR, fill: ctx.akzent, color: 'auto' } } : {}),
    border: { style: BorderStyle.SINGLE, size: 8, color: ctx.akzent, space: 0 },
  })
}

/** Fundstelle fett; vor dem ersten Kapitel das Etikett «Lehrmittel». */
export function fundstelleRuns(text: string, ctx: HeftDocxKontext, size: number, abstand = ''): TextRun[] {
  const { vor, kap } = teileFundstelle(text)
  const lauf = (t: string) => new TextRun({ text: t, bold: true, size, font: 'Consolas' })
  if (!kap) return [lauf(`${abstand}${vor}`)]
  return [lauf(`${abstand}${vor}`), tagRun('Lehrmittel', ctx, size, false), lauf(` ${kap}`)]
}

/** «➜ FÜR IHR PRODUKT» als gefülltes Etikett, dahinter der Baustein fett. */
export function liefertRuns(text: string, ctx: HeftDocxKontext, size: number, abstand = ''): TextRun[] {
  return [
    new TextRun({ text: abstand, size }),
    tagRun(`➜ ${worte(ctx.sit).liefert}`, ctx, size, true),
    new TextRun({ text: ` ${text}`, bold: true, size }),
  ]
}

/** Leitfrage: Frage, Meta-Zeile, optional Blöcke vor dem Feld, Schreibfeld; rechts die Scaffold-Spalte. */
export function lfBlock(lf: Leitfrage, ctx: HeftDocxKontext, hoeheMm: number, vorFeld: Block[] = [], scaffoldBreite = istEba(ctx.sit) ? 34 : 28, hilfeExtra: Block[] = []): Block[] {
  const w = worte(ctx.sit)
  const meta: TextRun[] = []
  if (lf.bloom && w.bloomZeigen) meta.push(new TextRun({ text: `[${lf.bloom}]`, color: ctx.akzent, bold: true, size: 14 }))
  if (lf.knoten_ref) meta.push(...fundstelleRuns(w.fundstelle(lf.knoten_ref), ctx, gross(ctx, 17, 19), w.bloomZeigen ? '  ' : ''))
  if (lf.liefert) meta.push(...liefertRuns(lf.liefert, ctx, gross(ctx, 18, 21), meta.length ? '   ' : ''))
  const feldLabel = w.schreibfeld(lf.nr)
  const haupt: Block[] = [
    new Paragraph({
      children: [
        // EBA: «Leitfrage 1» ausgeschrieben, auf eigener Zeile (Besprechung 23.10.2026).
        ...(istEba(ctx.sit)
          ? [new TextRun({ text: `Leitfrage ${lf.nr}`, bold: true, color: ctx.akzent, size: 20, font: 'Consolas' }), new TextRun({ text: lf.text, size: 24, bold: true, break: 1 })]
          : [new TextRun({ text: `LF${lf.nr}  `, bold: true, color: ctx.akzent, size: 20, font: 'Consolas' }), new TextRun({ text: lf.text, size: 20, bold: true })]),
      ],
      spacing: { before: 0, after: 40, line: 300, lineRule: LineRuleType.AUTO },
      keepNext: true,
    }),
    new Paragraph({ children: meta, spacing: { after: 60 }, keepNext: true }),
    ...vorFeld,
    ...(feldLabel ? [mini(feldLabel, ctx)] : []),
  ]
  const rechts = scaffoldZelle(lf.scaffolding, ctx, scaffoldBreite, hilfeExtra)
  // Karofeld so breit wie die linke Zelle (abzüglich ihres Innenabstands rechts).
  const anteil = rechts ? (100 - scaffoldBreite) / 100 : 1
  haupt.push(karoFeld(SATZ_MM * anteil - 3, hoeheMm, ctx.akzent), schluss())
  return [
    new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: [new TableRow({
        cantSplit: true,
        children: [
          tcell(haupt, {
            width: { size: rechts ? 100 - scaffoldBreite : 100, type: WidthType.PERCENTAGE },
            verticalAlign: 'top',
            margins: { top: 0, bottom: 0, left: 0, right: 160 },
            borders: OHNE_RAND,
          }),
          ...(rechts ? [rechts] : []),
        ],
      })],
    }),
    spacer(60),
  ]
}

/**
 * Tabelle zum Ausfüllen (Raster S. 3, Denkhilfe S. 4) mit Zeilen in Schreibhöhe.
 * Beispielzeile gestrichelt und kursiv mit Etikett — wie im HTML, ohne Farbe lesbar.
 */
export function ausfuellTabelle(spalten: string[], leer: number, zeileMm: number, ctx: HeftDocxKontext, beispiel?: string[], breiten?: number[], vorgabe?: string[][]): Table {
  const rand = linie(COLOR.inkSoft, 6)
  const gleich = Math.floor(100 / spalten.length)
  const kopf = new TableRow({
    tableHeader: true,
    cantSplit: true,
    children: spalten.map((s, i) => tcell(p(s, { run: { bold: true, size: istEba(ctx.sit) ? 22 : 18 }, spacing: { after: 0 } }), {
      width: { size: breiten?.[i] ?? gleich, type: WidthType.PERCENTAGE },
      verticalAlign: 'bottom',
      borders: { top: rand, left: rand, right: rand, bottom: linie(ctx.akzent, 12) },
    })),
  })
  const hoehe = { value: Math.round(zeileMm * MM), rule: HeightRule.ATLEAST }
  const zeilen: TableRow[] = []
  if (beispiel) {
    const strich = linie(COLOR.inkSoft, 6, BorderStyle.DASHED)
    zeilen.push(new TableRow({
      height: hoehe,
      cantSplit: true,
      children: spalten.map((_, c) => tcell([
        ...(c === 0 ? [p('BEISPIEL', { run: { color: ctx.akzent, bold: true, size: 13, font: 'Consolas' }, spacing: { after: 0 } })] : []),
        p(beispiel[c] ?? '', { run: { italics: true, size: gross(ctx, 18, 22), color: COLOR.inkSoft }, spacing: { after: 0 } }),
      ], {
        width: { size: breiten?.[c] ?? gleich, type: WidthType.PERCENTAGE },
        borders: { top: strich, bottom: strich, left: strich, right: strich },
      })),
    }))
  }
  for (let r = 0; r < (vorgabe ? vorgabe.length : Math.max(0, leer)); r++) {
    zeilen.push(new TableRow({
      height: hoehe,
      cantSplit: true,
      children: spalten.map((_, c) => tcell(p(vorgabe?.[r]?.[c] ?? '', vorgabe?.[r]?.[c] ? { run: { italics: true, size: gross(ctx, 18, 22), color: COLOR.inkSoft }, spacing: { after: 0 } } : undefined), {
        width: { size: breiten?.[c] ?? gleich, type: WidthType.PERCENTAGE },
        borders: { top: rand, bottom: rand, left: rand, right: rand },
      })),
    }))
  }
  return new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: [kopf, ...zeilen] })
}

/** Zwei Zellen nebeneinander ohne Rahmen. */
export function zweiSpalten(links: Block[], rechts: Block[], linksProzent: number, rechtsOpts: { verticalAlign?: any } = {}): Table {
  return new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      cantSplit: true,
      children: [
        tcell([...links, ...(links[links.length - 1] instanceof Table ? [schluss()] : [])], {
          width: { size: linksProzent, type: WidthType.PERCENTAGE },
          verticalAlign: 'top',
          margins: { top: 0, bottom: 0, left: 0, right: 140 },
          borders: OHNE_RAND,
        }),
        tcell([...rechts, ...(rechts[rechts.length - 1] instanceof Table ? [schluss()] : [])], {
          width: { size: 100 - linksProzent, type: WidthType.PERCENTAGE },
          verticalAlign: rechtsOpts.verticalAlign ?? 'top',
          margins: { top: 0, bottom: 0, left: 140, right: 0 },
          borders: OHNE_RAND,
        }),
      ],
    })],
  })
}

/** Kasten mit Schlussabsatz, falls der Inhalt mit einer Tabelle endet. */
export function kasten(label: string | null, inhalt: Block[], ctx: HeftDocxKontext, labelGroesse?: number): Table {
  const letzt = inhalt[inhalt.length - 1]
  return kastenDocx(label, letzt instanceof Table ? [...inhalt, schluss()] : inhalt, ctx, labelGroesse)
}

// ── Seite 1 · Herausforderung ──────────────────────────────────────────────

/**
 * `heft12`: S. 1 des 11-Seiten-Hefts (Entscheid Pietro 05.12.2026) — ohne Persona, Kompetenz und Sprachmodi
 * stehen unter der Situation statt im Kopf.
 */
export function seite1Docx(ctx: HeftDocxKontext, opt: { heft12?: boolean } = {}): Block[] {
  const { sit } = ctx
  const pflicht = pflichtQuelle(sit)
  const els: Block[] = [...seitenKopfDocx(1, 'Herausforderung', ctx)]

  els.push(h(sit.titel || '', 'title'))

  // Kopf: zwei Zeilen mit Beschriftung links — Persona, dann Kompetenz(en).
  const pers = sit.persona
  const komp = kompetenzen(sit)
  const modi = sit.nrlp?.sprachmodi ?? []
  // Trennlinie unter dem Kopf: Unterkante der Zellen der letzten Zeile.
  const kopfRand = (letzte: boolean) => (letzte ? { ...OHNE_RAND, bottom: linie(COLOR.rule) } : OHNE_RAND)
  const labelZelle = (text: string, letzte: boolean) => tcell(mini(text, ctx, 0), {
    width: { size: 16, type: WidthType.PERCENTAGE },
    margins: { top: 20, bottom: letzte ? 80 : 20, left: 0, right: 100 },
    borders: kopfRand(letzte),
  })
  const textZelle = (inhalt: Paragraph[], letzte: boolean) => tcell(inhalt, {
    width: { size: 84, type: WidthType.PERCENTAGE },
    margins: { top: 20, bottom: letzte ? 80 : 20, left: 0, right: 0 },
    borders: kopfRand(letzte),
  })
  const kopfZeilen: TableRow[] = opt.heft12 ? [] : [new TableRow({
    children: [
      labelZelle('Persona', !komp.length && !modi.length),
      textZelle([new Paragraph({
        children: [
          new TextRun({ text: pers?.beruf || '', bold: true, size: 19 }),
          ...((pers?.betrieb || pers?.ort) ? [new TextRun({ text: ` · ${[pers?.betrieb, pers?.ort].filter(Boolean).join(', ')}`, size: 19, color: COLOR.inkSoft })] : []),
        ],
        spacing: { after: 0 },
      })], !komp.length && !modi.length),
    ],
  })]
  if (komp.length) {
    kopfZeilen.push(new TableRow({
      children: [
        labelZelle(komp.length > 1 ? 'Kompetenzen' : 'Kompetenz', !modi.length),
        textZelle(komp.map((k) => new Paragraph({
          children: [
            ...(k.nr ? [new TextRun({ text: `${k.nr} `, bold: true, color: ctx.akzent, size: 18 })] : []),
            new TextRun({ text: k.text, size: 18 }),
          ],
          spacing: { after: 20 },
        })), !modi.length),
      ],
    }))
  }
  // Sprachmodi dieses Hefts — wie im HTML unter der Kompetenz.
  if (modi.length) {
    kopfZeilen.push(new TableRow({
      children: [
        labelZelle(modi.length > 1 ? 'Sprachmodi' : 'Sprachmodus', true),
        textZelle([new Paragraph({ children: [new TextRun({ text: modi.join(' · '), size: 18 })], spacing: { after: 20 } })], true),
      ],
    }))
  }
  const kopfTabelle = kopfZeilen.length ? new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: kopfZeilen,
  }) : undefined
  if (kopfTabelle && !opt.heft12) els.push(kopfTabelle, spacer(40))
  else els.push(spacer(40))

  // EBA: «So starten Sie» steht über der Situation, umrahmt (Besprechung EBA-gold 23.10.2026); EFZ unten.
  const rahmen = { style: BorderStyle.SINGLE, size: 12, color: ctx.akzent, space: 4 }
  const soStarten = (oben: boolean) => new Paragraph({
    children: [
      new TextRun({ text: 'So starten Sie: ', bold: true, size: gross(ctx, 19, 21) }),
      new TextRun({ text: worte(sit).soStarten, size: gross(ctx, 19, 21) }),
    ],
    border: oben
      ? { top: rahmen, bottom: rahmen, left: rahmen, right: rahmen }
      : { top: { style: BorderStyle.SINGLE, size: 6, color: COLOR.ink, space: 4 } },
    spacing: oben ? { before: 0, after: 160 } : { before: 120, after: 0 },
  })
  if (istEba(sit)) els.push(soStarten(true))

  // Situation + Zahlen (zwei Paare pro Zeile, wie im HTML)
  els.push(p(sit.situation_text || '', { run: { size: gross(ctx, 20, 24) }, spacing: { after: 100, line: istEba(sit) ? 300 : 330, lineRule: LineRuleType.AUTO } }))
  const zahlen = sit.zahlen_tabelle ?? []
  if (zahlen.length) {
    const zRand = (i: number) => ({ ...OHNE_RAND, bottom: linie(COLOR.rule), ...(i === 0 ? { top: linie(COLOR.rule) } : {}) })
    const zeilen: TableRow[] = []
    for (let i = 0; i < zahlen.length; i += 2) {
      const paar = zahlen.slice(i, i + 2)
      zeilen.push(new TableRow({
        children: [0, 1].flatMap((j) => {
          const z = paar[j]
          return [
            tcell(p(z?.label ?? '', { run: { size: gross(ctx, 18, 22) }, spacing: { after: 0 } }), {
              width: { size: istEba(sit) ? 34 : 37, type: WidthType.PERCENTAGE },
              margins: { top: 30, bottom: 30, left: 0, right: 80 },
              borders: z ? zRand(i) : OHNE_RAND,
            }),
            tcell(p(z?.wert ?? '', { run: { size: gross(ctx, 18, 22), font: 'Consolas' }, alignment: AlignmentType.RIGHT, spacing: { after: 0 } }), {
              width: { size: istEba(sit) ? 16 : 13, type: WidthType.PERCENTAGE },
              margins: { top: 30, bottom: 30, left: 80, right: j === 0 ? 240 : 0 },
              borders: z ? zRand(i) : OHNE_RAND,
            }),
          ]
        }),
      }))
    }
    els.push(new Table({ width: { size: 100, type: WidthType.PERCENTAGE }, rows: zeilen }))
  }
  if (kopfTabelle && opt.heft12) els.push(spacer(60), kopfTabelle)
  els.push(spacer(60))

  // Leitfrage | Spannungsfeld
  const md = sit.mehrdeutigkeit
  els.push(new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [new TableRow({
      cantSplit: true,
      children: [
        tcell([
          mini('Leitfrage', ctx),
          p(sit.leitfrage || '', { run: { size: gross(ctx, 21, 24), bold: true }, spacing: { after: 0 } }),
        ], {
          width: { size: 50, type: WidthType.PERCENTAGE },
          shading: { type: ShadingType.SOLID, color: ctx.light },
          margins: { top: 100, bottom: 100, left: 160, right: 160 },
          borders: { ...OHNE_RAND, left: linie(ctx.akzent, 24) },
        }),
        tcell(md?.trade_off ? [
          mini(worte(sit).spannungsfeld, ctx),
          p(md.trade_off, { run: { size: gross(ctx, 20, 21), bold: true }, spacing: { after: 40 } }),
          ...(md.hint ? [p(md.hint, { run: { size: gross(ctx, 18, 20), color: COLOR.inkSoft }, spacing: { after: 0 } })] : []),
        ] : [p('')], {
          width: { size: 50, type: WidthType.PERCENTAGE },
          margins: { top: 100, bottom: 100, left: 160, right: 160 },
          borders: md?.trade_off
            ? { top: linie(ctx.akzent, 6, BorderStyle.DASHED), bottom: linie(ctx.akzent, 6, BorderStyle.DASHED), left: linie(ctx.akzent, 6, BorderStyle.DASHED), right: linie(ctx.akzent, 6, BorderStyle.DASHED) }
            : OHNE_RAND,
        }),
      ],
    })],
  }))
  els.push(spacer(60))

  // Lehrmittel-Ressourcen — ohne `fuer_leitfrage` (stimmt nicht in beiden Spuren).
  if (sit.quellen_anker?.length) {
    els.push(mini(worte(sit).imLehrmittel, ctx))
    sit.quellen_anker.forEach((a) => els.push(new Paragraph({
      children: [
        new TextRun({ text: a.titel || '', bold: true, size: gross(ctx, 18, 20) }),
        new TextRun({ text: [a.unterueberschrift, a.ref, a.seiten].filter(Boolean).map((t) => ` · ${t}`).join(''), size: gross(ctx, 18, 20), color: COLOR.inkSoft }),
      ],
      bullet: { level: 0 },
      spacing: { after: 20 },
    })))
    els.push(spacer(40))
  }

  // Nur Medien-Spur: flacher Kurzeintrag ohne QR — der QR-Code steht nur auf S. 3.
  if (pflicht) {
    els.push(kasten(`Quelle für Seite ${heftSeite(3, ctx.sit)} · ${typEtikett(pflicht)}`, [zweiSpalten(
      [p([
        new TextRun({ text: pflicht.titel, bold: true, size: 20 }),
        new TextRun({ text: ` · ${herausgeberDatum(pflicht)}`, size: 20 }),
      ], { spacing: { after: 0 } })],
      [p(`→ QR-Code auf Seite ${heftSeite(3, ctx.sit)}`, { run: { italics: true, size: 18, color: COLOR.inkSoft }, alignment: AlignmentType.RIGHT, spacing: { after: 0 } })],
      74, { verticalAlign: 'bottom' },
    )], ctx))
    els.push(spacer(40))
  }

  // Übersicht (Feld wochen_plan): drei Teile, ohne Woche und ohne Zeitangabe
  if (sit.wochen_plan?.length) {
    els.push(mini(worte(sit).uebersicht, ctx))
    els.push(new Table({
      width: { size: 100, type: WidthType.PERCENTAGE },
      rows: sit.wochen_plan.map((w, i) => new TableRow({
        children: [
          tcell(p(w.label, { run: { size: 17, font: 'Consolas', color: COLOR.inkSoft }, spacing: { after: 0 } }), {
            width: { size: 12, type: WidthType.PERCENTAGE },
            margins: { top: 100, bottom: 100, left: 0, right: 100 },
            borders: { ...OHNE_RAND, bottom: linie(COLOR.rule), ...(i === 0 ? { top: linie(COLOR.rule) } : {}) },
          }),
          tcell(p(w.text, { run: { size: gross(ctx, 19, 21) }, spacing: { after: 0 } }), {
            width: { size: 88, type: WidthType.PERCENTAGE },
            margins: { top: 100, bottom: 100, left: 0, right: 0 },
            borders: { ...OHNE_RAND, bottom: linie(COLOR.rule), ...(i === 0 ? { top: linie(COLOR.rule) } : {}) },
          }),
        ],
      })),
    }))
    els.push(spacer(60))
  }

  // Arbeitsanweisung (EFZ: unten; EBA steht sie über der Situation)
  if (!istEba(sit)) els.push(soStarten(false))
  return els
}

// ── Seite 2 · Wissensecke I ───────────────────────────────────────────────

/** Nur EBA: das Glossar des Hefts als Kasten unter LF1 — wie WichtigeWoerter im HTML. */
function wichtigeWoerterDocx(ctx: HeftDocxKontext): Block[] {
  const glossar = (ctx.sit.glossar ?? []).filter((g) => g && g.begriff)
  if (!glossar.length) return []
  const spalte = (teil: typeof glossar): Paragraph[] => teil.length
    ? teil.map((g) => new Paragraph({
        children: [
          new TextRun({ text: `${g.begriff}  `, bold: true, size: 22 }),
          new TextRun({ text: g.definition || '', size: 22 }),
        ],
        spacing: { after: 60 },
      }))
    : [p('', { spacing: { after: 0 } })]
  const [links, rechts] = zweiHaelften(glossar, (g) => g.begriff.length + (g.definition || '').length + 12)
  return [
    spacer(60),
    kasten('Wichtige Wörter', [zweiSpalten(spalte(links), spalte(rechts), 50)], ctx),
  ]
}

export function seite2Docx(ctx: HeftDocxKontext): Block[] {
  const { sit } = ctx
  const els: Block[] = [...seitenKopfDocx(2, 'Wissensecke I', ctx)]
  if (sit.leitfragen_intro) {
    els.push(mini('Ihr Weg durch die Leitfragen', ctx))
    els.push(p(sit.leitfragen_intro, { run: { size: gross(ctx, 19, 22), color: COLOR.inkSoft }, spacing: { after: 160 } }))
  }
  const eba = istEba(sit)
  for (const lf of kernLeitfragen(sit)) {
    const nr = lf.nr
    // EBA: LF1 steht allein auf der Seite — ihr Feld bekommt auch den Platz der zweiten Leitfrage.
    const zuschlag = eba ? ZUSCHLAG_MM.lf1Eba : nr === 1 ? ZUSCHLAG_MM.lf1 : ZUSCHLAG_MM.lf2
    els.push(...lfBlock(lf, ctx, (lf.feld_hoehe_mm || (nr === 1 ? 35 : 45)) + zuschlag))
  }
  if (eba) els.push(...wichtigeWoerterDocx(ctx))
  return els
}

// ── Seite 3 · Quelle ───────────────────────────────────────────────────────

function ergaenzungQuelleDocx(sit: SituationJson): Quelle | undefined {
  return sit.spur === 'mit_medien' ? sit.quellen?.find((q) => q.rolle === 'ergaenzung') : undefined
}

export function seite3Docx(ctx: HeftDocxKontext): Block[] {
  const { sit } = ctx
  const els: Block[] = [...seitenKopfDocx(3, worte(sit).seite3Titel, ctx)]
  const lf = rasterLeitfrage(sit)
  const raster = lf?.raster
  const pflicht = pflichtQuelle(sit)
  const auftrag = pflicht ? pflicht.auftrag : raster?.auftrag
  const beispiel = pflicht ? undefined : raster?.beispielzeile

  if (pflicht) {
    const ort = verortung(pflicht)
    const { etikett, wert: lang } = laengeZeile(pflicht)
    const meta: TextRun[] = []
    if (ort) meta.push(new TextRun({ text: 'Ausschnitt: ', bold: true, size: 18 }), new TextRun({ text: ort, size: 18, color: COLOR.inkSoft }))
    if (ort && lang) meta.push(new TextRun({ text: ' · ', size: 18, color: COLOR.inkSoft }))
    if (lang) meta.push(new TextRun({ text: `${etikett}: `, bold: true, size: 18 }), new TextRun({ text: lang, size: 18, color: COLOR.inkSoft }))
    const url = qrInhalt(sit)
    els.push(kasten(`Quelle · ${typEtikett(pflicht)}`, [zweiSpalten(
      [
        p(pflicht.titel, { run: { bold: true, size: 21 }, spacing: { after: 20 } }),
        p(herausgeberDatum(pflicht), { run: { size: 18, color: COLOR.inkSoft }, spacing: { after: 60 } }),
        p(pflicht.kurzbeschrieb, { run: { size: 19 }, spacing: { after: 60 } }),
        new Paragraph({ children: meta, spacing: { after: 0 } }),
        ...(() => {
          const erg = ergaenzungQuelleDocx(sit)
          return erg ? [new Paragraph({ children: [new TextRun({ text: 'Dazu: ', bold: true, size: 18 }), new TextRun({ text: `${erg.titel} · ${herausgeberDatum(erg)}`, size: 18, color: COLOR.inkSoft })], spacing: { before: 40, after: 0 } })] : []
        })(),
      ],
      [
        new Paragraph({ children: [qrBild(url, 25)], alignment: AlignmentType.CENTER, spacing: { after: 40 } }),
        // Umbruch nach «/m/» wie im HTML, damit die Adresse nicht mitten im Wort bricht.
        ...kurzadresse(url).replace('/m/', '/m/|').split('|').map((teil) =>
          p(teil, { run: { size: 16, font: 'Consolas' }, alignment: AlignmentType.CENTER, spacing: { after: 0 } })),
      ],
      70,
    )], ctx))
    els.push(spacer(60))
  } else if (raster?.knoten_ref) {
    const anker = ankerZu(sit, raster.knoten_ref)
    els.push(kasten(worte(sit).abschnitt, [
      p(raster.knoten_ref.replace(/\s*\|\s*/g, ' · '), { run: { bold: true, size: gross(ctx, 21, 22) }, spacing: { after: anker ? 20 : 0 } }),
      ...(anker ? [p([anker.titel, anker.unterueberschrift].filter(Boolean).join(' · '), { run: { size: gross(ctx, 18, 20), color: COLOR.inkSoft }, spacing: { after: 0 } })] : []),
    ], ctx))
    els.push(spacer(60))
  }

  const spalten = raster?.spalten ?? []
  if (auftrag) {
    els.push(mini('Auftrag', ctx))
    els.push(p(auftrag, { run: { size: gross(ctx, 20, 24) }, spacing: { after: spalten.length ? 40 : 120 } }))
    // Verweis auf die Methodenkarte (S. 6) — Rahmenschrift wie der Verweis auf S. 5.
    if (spalten.length) els.push(p(`→ Hilfe: Methodenkarte zum Raster auf S. ${heftSeite(6, ctx.sit)}`, { run: { italics: true, size: gross(ctx, 18, 20), color: COLOR.inkSoft }, spacing: { after: 120 } }))
  }

  if (spalten.length) {
    els.push(mini(`Raster${beispiel ? ' · die erste Zeile ist ein Beispiel' : raster?.vorgabe ? ' · Absatz und eine Zelle sind vorgegeben' : ''}`, ctx))
    els.push(ausfuellTabelle(spalten, (raster?.zeilen ?? 4) - (beispiel ? 1 : 0), RASTER_ZEILE_MM, ctx, beispiel, rasterBreiten(spalten), raster?.vorgabe))
    els.push(spacer(80))
  }

  // Breitere Scaffold-Spalte wie im HTML: sie ist auf S. 3 die längste und bestimmt sonst die Höhe.
  if (lf) els.push(...lfBlock(lf, ctx, (lf.feld_hoehe_mm || 25) + (pflicht ? ZUSCHLAG_MM.lf3Mit : ZUSCHLAG_MM.lf3Ohne), [], 42))
  return els
}

// ── Seite 4 · Wissensecke II ──────────────────────────────────────────────

export function denkhilfeDocx(k: KastenS4, ctx: HeftDocxKontext, zeileMm = DENKHILFE_ZEILE_MM): Block[] {
  const spalten = k.spalten?.filter(Boolean) ?? []
  return [
    kasten(k.titel, [
      ...(spalten.length ? [ausfuellTabelle(spalten, 3, zeileMm, ctx)] : []),
      ...(k.hinweis ? [p(k.hinweis, { run: { size: gross(ctx, 18, 20), color: COLOR.inkSoft }, spacing: { before: 60, after: 0 } })] : []),
    ], ctx, istEba(ctx.sit) ? 19 : undefined),
    spacer(40),
  ]
}

/** Text einer Vertiefungskarte: Etikett, Titel, Herkunft, Hinweis, Kurzbeschrieb, Leitfrage. */
function vertiefungKarte(q: Quelle, qr?: string): Paragraph[] {
  const lang = laenge(q)
  const hinweis = vertiefungHinweis(q)
  // Heft 12: kleiner QR (11 mm) rechts oben in der Karte, Text fliesst links daran vorbei.
  const bild = qr ? [new ImageRun({ data: qrPng(qr), transformation: { width: Math.round((11 / 25.4) * 96), height: Math.round((11 / 25.4) * 96) }, type: 'png',
    floating: { horizontalPosition: { relative: HorizontalPositionRelativeFrom.COLUMN, align: HorizontalPositionAlign.RIGHT }, verticalPosition: { relative: VerticalPositionRelativeFrom.PARAGRAPH, offset: 0 },
      wrap: { type: TextWrappingType.SQUARE, side: TextWrappingSide.LEFT }, margins: { left: 114300 } } } as any)] : []
  return [
    new Paragraph({ children: [...bild, new TextRun({ text: `${typEtikett(q)}${lang ? ` · ${lang}` : ''}`.toUpperCase(), bold: true, size: 14, font: 'Consolas', color: COLOR.inkSoft })], spacing: { after: 20 } }),
    p(q.titel, { run: { bold: true, size: 20 }, spacing: { after: 20 } }),
    p(herausgeberDatum(q), { run: { size: 18, color: COLOR.inkSoft }, spacing: { after: 60 } }),
    ...(hinweis ? [p(hinweis, { run: { bold: true, size: 18 }, spacing: { after: 30 } })] : []),
    p(q.kurzbeschrieb || '', { run: { size: 17, color: COLOR.inkSoft }, spacing: { after: 60 } }),
    ...(q.leitfrage_vertiefung ? [p(q.leitfrage_vertiefung, { run: { size: 19, italics: true }, spacing: { after: 0 } })] : []),
  ]
}

/**
 * Zwei Karten nebeneinander, gleich hoch: Zeile 1 trägt die Texte, Zeile 2 «Meine Antwort»
 * mit dem Schreibfeld (30 mm) — so stehen die Felder auf gleicher Höhe, wie das subgrid im HTML.
 * Die schmale Mittelspalte ohne Rand ist der Abstand zwischen den Karten.
 */
export function vertiefungDocx(k: KastenS4, ctx: HeftDocxKontext): Block[] {
  const quellen = ctx.sit.quellen?.filter((q) => q.rolle === 'vertiefung').slice(0, 2) ?? []
  if (!quellen.length) return []
  const rand = linie(COLOR.inkSoft, 6)
  const breite = quellen.length > 1 ? 48 : 100
  const luecke = () => tcell([p('', { spacing: { after: 0 } })], { width: { size: 4, type: WidthType.PERCENTAGE }, borders: OHNE_RAND, margins: { top: 0, bottom: 0, left: 0, right: 0 } })
  const zeile = (inhalt: (q: Quelle) => Block[], oben: boolean) => new TableRow({
    cantSplit: true,
    children: quellen.flatMap((q, i) => [
      ...(i > 0 ? [luecke()] : []),
      tcell(inhalt(q), {
        width: { size: breite, type: WidthType.PERCENTAGE },
        verticalAlign: oben ? 'top' : 'bottom',
        margins: oben ? { top: 80, bottom: 40, left: 120, right: 120 } : { top: 40, bottom: 80, left: 120, right: 120 },
        borders: oben ? { top: rand, left: rand, right: rand, bottom: NIL } : { top: NIL, left: rand, right: rand, bottom: rand },
      }),
    ]),
  })
  const karten = new Table({
    width: { size: 100, type: WidthType.PERCENTAGE },
    rows: [
      zeile((q) => vertiefungKarte(q, istHeft12(ctx.sit) ? `${qrInhalt(ctx.sit).replace(/#.*$/, '')}#vt-${(ctx.sit.buchstabe || 'a').toLowerCase()}-${quellen.indexOf(q) + 1}` : undefined), true),
      zeile(() => [mini('Meine Antwort', ctx, 20), karoFeld(quellen.length > 1 ? 73 : 155, 30, ctx.akzent), schluss()], false),
    ],
  })
  return [kasten(k.titel, [
    karten,
    p((istHeft12(ctx.sit) ? (quellen.length === 1 ? 'Scannen Sie den Code bei der Quelle.' : 'Scannen Sie den Code bei der Quelle, die Sie wählen.') : null) || k.hinweis || (istHeft12(ctx.sit) && (ctx.sit.quellen ?? []).filter((q) => q.rolle === 'vertiefung').length === 1 ? `Der Link steht auf der QR-Seite (Code auf Seite ${S12.quelle}).` : null) || `Die Links zu beiden Quellen stehen auf der QR-Seite (Code auf Seite ${istHeft12(ctx.sit) ? S12.quelle : 3}).`, { run: { size: 18, color: COLOR.inkSoft }, spacing: { before: 80, after: 0 } }),
  ], ctx)]
}

export function seite4Docx(ctx: HeftDocxKontext): Block[] {
  const { sit } = ctx
  const els: Block[] = [...seitenKopfDocx(4, 'Wissensecke II', ctx)]
  const lf = beurteilenLeitfrage(sit)
  const k = sit.kasten_s4
  if (lf) {
    const hoehe = (lf.feld_hoehe_mm || (sit.spur === 'mit_medien' ? 60 : 45)) + (k?.typ === 'vertiefung' ? ZUSCHLAG_MM.lf4Mit : istEba(sit) ? ZUSCHLAG_MM.lf4Eba : ZUSCHLAG_MM.lf4Ohne)
    // Denkhilfe VOR dem Schreibfeld: erst füllen, dann schreiben.
    els.push(...lfBlock(lf, ctx, hoehe, k?.typ === 'denkhilfe' ? denkhilfeDocx(k, ctx) : []))
  }
  // Vertiefung NACH dem Schreibfeld — freiwillig.
  if (k?.typ === 'vertiefung') els.push(...vertiefungDocx(k, ctx))
  return els
}
