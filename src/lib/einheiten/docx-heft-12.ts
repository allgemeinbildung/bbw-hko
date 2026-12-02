// docx-heft-12.ts — Heft 12 (`heft_form: "12"`) als Word, Seitenplan Fassung 4
// (docs/heft-12/PROJEKT.md §1). Spiegel von heft-v42/seiten-12.tsx — gleiche Folge,
// gleiche Texte. Baut auf den Bausteinen der 8-Seiten-Builder auf; deren Ausgabe bleibt
// unverändert. Wo ein Baustein mehr zeigt als die 12-Seiten-Form will, bekommt er eine
// reduzierte Kopie von `sit` (z. B. Kriterien ohne Indikator), nie einen neuen Schalter.

import { Paragraph, TextRun, Table, TableRow, BorderStyle, LineRuleType, WidthType, HeightRule, VerticalAlign } from 'docx'
import type { Leitfrage, Methode, SituationJson } from './types'
import { COLOR, p, spacer, tcell } from './docx-primitives'
import { karoFeld } from './docx-raster'
import { gross, kastenDocx, seitenKopfDocx, type HeftDocxKontext, type HeftSeiteDocx } from './docx-heft-v42-gemeinsam'
import { denkhilfeDocx, kasten, kompetenzen, lfBlock, mini, pflichtQuelle, seite1Docx, seite3Docx, typEtikett, herausgeberDatum, vertiefungDocx } from './docx-heft-v42-1-4'
import { abstand, anweisung, kriterienBlock, label, plusKasten, schrittTeile } from './docx-heft-v42-5-8'
import { begriffsnetzTabelle, checklisteZweispaltigDocx, glossarBlock } from './docx-begriffsnetz-v42'
import { beispielBandDocx } from './docx-produkt-bild-v42'
import { S12, ankerZu, beurteilenLeitfrage, kernLeitfragen, rasterLeitfrage, worte } from './v42-profil'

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

/** Leitfrage mit eigener Hilfespalte: `scaffolding` des Blocks wird für diese Seite ersetzt. */
function lf12(lf: Leitfrage, ctx: HeftDocxKontext, mm: number, sc: Leitfrage['scaffolding'], vorFeld: Block[] = []): Block[] {
  return lfBlock({ ...lf, scaffolding: sc, bloom: undefined }, ctx, mm, vorFeld)
}

function woerterDocx(titel: string, liste: { wort: string; erklaerung: string }[] | undefined, ctx: HeftDocxKontext): Block[] {
  const w = (liste || []).filter((x) => x && x.wort)
  if (!w.length) return []
  return [kasten(titel, w.map((x) => p([new TextRun({ text: `${x.wort}: `, bold: true, size: 19 }), new TextRun({ text: x.erklaerung, size: 19 })], { spacing: { after: 30 } })), ctx), spacer(60)]
}

/** Kurzkarte (Kartei `kurz`) — Gegenstück zu KarteKurz. */
function karteDocx(m: Methode | undefined, ctx: HeftDocxKontext): Block[] {
  if (!m?.kurz) return []
  const herkunft = m.quelle === 'lehrmittel' ? `Lehrmittel ${[m.kap && `Kap. ${m.kap}`, m.seiten].filter(Boolean).join(' · ')}` : 'Methodenkarte'
  const inhalt: Paragraph[] = [
    p([
      new TextRun({ text: m.name, bold: true, size: 22 }),
      ...(m.fuer ? [new TextRun({ text: `   ${m.fuer}`, italics: true, size: 19, color: COLOR.inkSoft })] : []),
      new TextRun({ text: `   ${herkunft}`, size: 15, color: ctx.akzent, font: 'Consolas' }),
    ], { spacing: { after: 60 } }),
    p(m.kurz.schritte.filter(Boolean).flatMap((s, i) => [new TextRun({ text: `${i + 1} `, bold: true, color: ctx.akzent, size: 20 }), new TextRun({ text: `${s}    `, size: 20 })]), { spacing: { after: 60 } }),
    p(`Beispiel: ${m.kurz.beispiel}`, { run: { italics: true, size: 19, color: COLOR.inkSoft }, spacing: { after: 0 } }),
  ]
  return [spacer(80), new Table({
    width: pct(100),
    rows: [new TableRow({ cantSplit: true, children: [tcell(inhalt, { borders: { top: { style: BorderStyle.SINGLE, size: 16, color: ctx.akzent }, bottom: LINIE, left: LINIE, right: LINIE }, margins: { top: 100, bottom: 100, left: 160, right: 160 } })] })],
  })]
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

const sc = (lf: Leitfrage, satz?: string[], produkt = true): Leitfrage['scaffolding'] => ({
  strategien: lf.scaffolding?.strategien,
  satzanfaenge: satz ?? lf.scaffolding?.satzanfaenge,
  produkt: produkt ? lf.scaffolding?.produkt : undefined,
})

// ── Seiten ────────────────────────────────────────────────────────────────

const seite1: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  // Der 8-Seiten-Baustein mit reduziertem Heft: ohne Kompetenz, Lehrmittel, Quelle und Übersicht (stehen auf S. 2).
  const red: SituationJson = { ...sit, quellen_anker: [], wochen_plan: [], quellen: [], nrlp: { ...(sit.nrlp ?? {}), kompetenzen: [], kompetenz_text: undefined, sprachmodi: [] } as SituationJson['nrlp'] }
  const els = seite1Docx({ ...ctx, sit: red })
  els.splice(0, 1, ...seitenKopfDocx(S.situation, 'Situation', ctx))
  els.pop() // «So starten Sie» mit Verweis auf S. 8 — hier neu
  return [
    ...els,
    ...schreibkasten('Meine erste Antwort', `Beantworten Sie die Leitfrage spontan in zwei Sätzen. Auf S. ${S.rueckblick} kommen Sie darauf zurück.`, 75, ctx),
    new Paragraph({
      children: [new TextRun({ text: 'So starten Sie: ', bold: true, size: 19 }), new TextRun({ text: `Lesen Sie die Situation genau. Markieren Sie, was Sie noch nicht wissen oder können — am Ende des Hefts prüfen Sie es im Quer-Check (S. ${S.rueckblick}).`, size: 19 })],
      border: { top: { style: BorderStyle.SINGLE, size: 6, color: COLOR.ink, space: 4 } },
      spacing: { before: 120, after: 0 },
    }),
  ]
}

const seite2: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const hp = sit.handlungsprodukt
  const w = worte(sit)
  const els: Block[] = [...seitenKopfDocx(S.ziel, 'Mein Ziel', ctx)]
  els.push(kasten('Ihr Produkt', [
    ...(hp?.titel ? [p(hp.titel, { run: { bold: true, size: 32 }, spacing: { after: 60 } })] : []),
    ...(hp?.beschreibung ? [p(hp.beschreibung, { run: { size: 23 }, spacing: { after: 0 } })] : []),
  ], ctx), spacer(160))
  if (sit.leitfragen_intro) els.push(mini('Ihr Weg durch die Leitfragen', ctx), p(sit.leitfragen_intro, { run: { size: 22 }, spacing: { after: 200 } }))
  if (sit.wochen_plan?.length) {
    els.push(mini(w.uebersicht, ctx))
    sit.wochen_plan.forEach((x) => els.push(p([new TextRun({ text: `${x.label}   `, font: 'Consolas', size: 19, color: COLOR.inkSoft }), new TextRun({ text: x.text, size: 21 })], { spacing: { after: 80 }, border: { bottom: { ...LINIE, space: 4 } } })))
    els.push(spacer(160))
  }
  if (sit.quellen_anker?.length) {
    els.push(mini(w.imLehrmittel, ctx))
    sit.quellen_anker.forEach((a) => els.push(new Paragraph({ children: [new TextRun({ text: a.titel || '', bold: true, size: 20 }), new TextRun({ text: [a.unterueberschrift, a.ref, a.seiten].filter(Boolean).map((t) => ` · ${t}`).join(''), size: 20, color: COLOR.inkSoft })], bullet: { level: 0 }, spacing: { after: 30 } })))
    els.push(spacer(160))
  }
  const pflicht = pflichtQuelle(sit)
  if (pflicht) {
    els.push(kasten(`Quelle für Seite ${S.quelle} · ${typEtikett(pflicht)}`, [p([new TextRun({ text: pflicht.titel, bold: true, size: 20 }), new TextRun({ text: ` · ${herausgeberDatum(pflicht)}   → QR-Code auf Seite ${S.quelle}`, size: 20 })], { spacing: { after: 0 } })], ctx), spacer(160))
  }
  const komp = kompetenzen(sit)
  if (komp.length) {
    els.push(mini(komp.length > 1 ? 'Kompetenzen' : 'Kompetenz', ctx))
    komp.forEach((k) => els.push(p([...(k.nr ? [new TextRun({ text: `${k.nr} `, bold: true, color: ctx.akzent, size: 20 })] : []), new TextRun({ text: k.text, size: 20 })], { spacing: { after: 40 } })))
  }
  const modi = sit.nrlp?.sprachmodi ?? []
  if (modi.length) els.push(mini(modi.length > 1 ? 'Sprachmodi' : 'Sprachmodus', ctx), p(modi.join(' · '), { run: { size: 20 }, spacing: { after: 0 } }))
  return els
}

const seite3: HeftSeiteDocx = (ctx) => {
  const lf = kernLeitfragen(ctx.sit)[0]
  return [
    ...seitenKopfDocx(S.lf1, 'Verstehen', ctx),
    ...(lf ? lf12(lf, ctx, 140, sc(lf, undefined, false)) : []),
    ...woerterDocx('Wörter für diese Seite', ctx.sit.woerter_lf1, ctx),
    ...karteDocx(ctx.sit.karten?.lf1, ctx),
  ]
}

const seite4: HeftSeiteDocx = (ctx) => {
  const lf = kernLeitfragen(ctx.sit)[1]
  return [...seitenKopfDocx(S.lf2, 'Anwenden', ctx), ...(lf ? lf12(lf, ctx, 170, sc(lf)) : []), ...karteDocx(ctx.sit.karten?.lf2, ctx)]
}

function frageDocx(lf: Leitfrage, i: number, mm: number, ctx: HeftDocxKontext): Block[] {
  return [
    p([new TextRun({ text: `${'abcdef'[i]})  `, bold: true, color: ctx.akzent, size: 20, font: 'Consolas' }), new TextRun({ text: lf.fragen![i], bold: true, size: 21 })], { spacing: { after: 80 }, keepNext: true }),
    karoFeld(170, mm, ctx.akzent),
    spacer(100),
  ]
}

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
  if (pflicht) els.push(...woerterDocx('Wörter zur Quelle', sit.woerter_quelle, ctx))
  if (lf?.fragen?.[0]) els.push(...frageDocx(lf, 0, pflicht ? 75 : 120, ctx))
  els.push(...karteDocx(sit.karten?.lf3, ctx))
  return els
}

const seite6: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const lf = rasterLeitfrage(sit)
  const els: Block[] = [...seitenKopfDocx(S.lf3b, 'Analysieren II', ctx)]
  if (!lf) return els
  lf.fragen?.slice(1).forEach((_, j) => els.push(...frageDocx(lf, j + 1, 85, ctx)))
  const n = lf.fragen?.length ?? 0
  els.push(mini(`${'abcdef'[n]}) Baustein für Ihr Produkt`, ctx))
  els.push(...lf12(lf, ctx, (lf.feld_hoehe_mm || 25) + 55, { ...sc(lf, sit.bruecke) }))
  return els
}

const seite7: HeftSeiteDocx = (ctx) => {
  const lf = beurteilenLeitfrage(ctx.sit)
  const k = ctx.sit.kasten_s4
  return [
    ...seitenKopfDocx(S.lf4, 'Beurteilen', ctx),
    ...(lf ? lf12(lf, ctx, (lf.feld_hoehe_mm || 45) + (k?.typ === 'denkhilfe' ? 25 : 70), sc(lf), k?.typ === 'denkhilfe' ? denkhilfeDocx(k, ctx) : []) : []),
    ...karteDocx(ctx.sit.karten?.lf4, ctx),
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

const seite8: HeftSeiteDocx = (ctx) => {
  const { sit } = ctx
  const hp = sit.handlungsprodukt
  const { auftrag } = schritteTeilen(sit)
  const abgaben = (hp?.abgaben || []).filter(Boolean)
  const krit = (sit.feedback_kriterien || []).filter((k) => k && k.indikator_produkt)
  const els: Block[] = [...seitenKopfDocx(S.auftrag, 'Auftrag', ctx)]
  if (auftrag.length) els.push(schritteDocx(auftrag, 0, ctx), spacer(120))
  if (abgaben.length) els.push(kasten('Das geben Sie ab', abgaben.map((a) => new Paragraph({ children: [new TextRun({ text: a, size: 21 })], bullet: { level: 0 }, spacing: { after: 30 } })), ctx), spacer(100))
  if (krit.length) els.push(kasten('Woran sehe ich das in meinem Produkt?', krit.map((k) => p([new TextRun({ text: `${k.kn_kriterium}: `, bold: true, size: 21 }), new TextRun({ text: k.indikator_produkt!, size: 21 })], { spacing: { after: 40 } })), ctx), spacer(100))
  if (hp?.beispielbild) els.push(...beispielBandDocx(hp.beispielbild, ctx.akzent))
  return els
}

const seite9: HeftSeiteDocx = (ctx) => [
  ...seitenKopfDocx(S.flaeche, 'Arbeitsfläche', ctx),
  p(`Schritte, Abgabe und Beispiel stehen auf S. ${S.auftrag}.`, { run: { size: 18, color: COLOR.inkSoft } }),
  label(ctx.sit.handlungsprodukt?.titel || 'Hier erarbeiten', ctx),
  karoFeld(170, 180, ctx.akzent),
  ...karteDocx(ctx.sit.karten?.produkt, ctx),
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
  els.push(...schreibkasten('Meine erste Antwort im Vergleich', `Lesen Sie Ihre Antwort auf S. ${S.situation}. Was sehen Sie heute anders, und warum?`, vertiefung ? 20 : 130, ctx))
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
export const SEITEN_12_DOCX: HeftSeiteDocx[] = [seite1, seite2, seite3, seite4, seite5, seite6, seite7, seite8, seite9, seite10, seite11, seite12]
