// begleiter-gen.ts — erzeugt den kurzen Begleiter aus den Einheits-Daten und `didaktik.json`.
// Reine Funktion, nur für das Heft mit 11 Seiten (`heft_form: "12"`). Konzept:
// docs/begleiter-umbau-konzept.md. Ausgabe: Abschnitte als Markdown; die Darstellung
// (eingeklappt, Druckauswahl) liegt beim Aufrufer. Enthält Lösungen — nur für Lehrpersonen.
import { loesungenModell, SPUR_NAME_LS, type LoesungenModell } from './loesungen-v42'
import { S12 } from './v42-profil'
import type { EinheitFullSet, SpurKey } from './types'

export interface Didaktik {
  anlass: string
  /** Je Heft drei Zeilen: vorbereiten, Einstieg, weiter. `{quelle}` u. ä. werden zur Seitenzahl. */
  start: Record<'A' | 'B', [string, string, string]>
  vorbereitung: string[]
  achtung: { art: 'sensibel' | 'lehrmittel' | 'quelle' | 'zeit'; text: string }[]
  kriterien_begruendung: string
  quellen_hinweise?: string[]
  hefte: Record<'A' | 'B', {
    stolpersteine: { titel: string; text: string; frage: string }[]
    seiten: { stelle: keyof typeof S12; text: string }[]
  }>
  /** `produkt`: Kurzname der Abgaben für die 5-Minuten-Tabelle. */
  auftrag: { produkt: string; organisation: string; ablauf: { lektion: number; was: string; bogen: string }[] }
  /** Nur als Ersatz; sonst kommt der Erwartungshorizont aus Kapitel «Kompetenznachweis» von begleiter.md. */
  kn?: { erwartung_md?: string }
}

export interface Abschnitt {
  id: string
  titel: string
  md: string
  /** Die Kurzansicht steht offen, alles andere ist eingeklappt. */
  offen?: boolean
}

// ── Textbausteine, in jeder Einheit gleich ───────────────────────────────────
const ACHTUNG_NAME = { sensibel: 'Sensibel', lehrmittel: 'Lehrmittel', quelle: 'Quelle', zeit: 'Zeit' }
const BEWERTUNG = 'Note nur im KN, **SuK und Ges als zwei Noten**, vier Kriterien (je 0–3 Punkte). Hefte und gemeinsamer Auftrag sind Übung mit Rückmeldung.'
const SEITENPLAN: [string, string, string][] = [
  [`${S12.situation}`, 'Situation, erste Antwort', '5–15 (10)'],
  [`${S12.lf1}–${S12.lf2}`, 'LF1 verstehen, LF2 anwenden', '15–25 (20)'],
  [`${S12.quelle}–${S12.lf3b}`, 'LF3 analysieren', '20–30 (25)'],
  [`${S12.lf4}`, 'LF4 beurteilen', '10–20 (15)'],
  [`${S12.auftrag}–${S12.pruefen}`, 'Auftrag, Arbeitsfläche, prüfen', '30–60 (45)'],
  [`${S12.netz}–${S12.rueckblick}`, 'Begriffsnetz, Rückblick (Puffer)', '15–25 (20)'],
]
const SPUREN_TEXT = 'Gleich in beiden Spuren: Situation, LF1, LF2, Produkt, Kriterien, Begriffsnetz, Auftrag, KN. Verschieden: LF3 (Lehrmittel-Abschnitt oder Quelle) und LF4. Beide Spuren können im selben Zimmer laufen; LF3 und LF4 dann in zwei Gruppen besprechen.'

/** Welche Spuren die Einheit wirklich führt. */
const spurenDer = (sets: Sets) => Object.keys(sets.ohne_medien.spur_varianten ?? {}) as SpurKey[]

/** Erklärung der Spuren und was beim Ausfall einer Quelle gilt; nicht jedes Heft hat eine Ersatzquelle. */
function spurenText(sets: Sets): string {
  const spuren = spurenDer(sets)
  const ohneErsatz = (['A', 'B'] as const).filter((L) => {
    const h: any = L === 'A' ? sets.mit_medien.hf_A : sets.mit_medien.hf_B
    return (h.quellen ?? []).some((q: any) => q.rolle === 'pflicht' && !q.ersatz)
  })
  const ersatz = 'Fällt eine Quelle aus, tritt die Ersatzquelle an ihre Stelle; vorher prüfen, ob Auftrag oder Fragen anzupassen sind.'
  const frei = 'Eine Vertiefung ist freiwillig und entfällt.'
  if (spuren.length < 2) {
    return `Diese Einheit hat nur die Spur ${SPUR_NAME_LS[spuren[0] ?? 'mit_medien']}. ${ohneErsatz.length ? 'Nicht jede Quelle hat eine Ersatzquelle: vorher prüfen, ob sie erreichbar ist.' : ersatz} ${frei}`
  }
  const regel = ohneErsatz.length === 2
    ? 'Fällt eine Quelle aus, wechselt das Heft in die Spur ohne Medien.'
    : ersatz + (ohneErsatz.length ? ` Heft ${ohneErsatz[0]} hat keine Ersatzquelle und wechselt dann in die Spur ohne Medien.` : '')
  return `${SPUREN_TEXT} ${regel} ${frei}`
}

// ── Kleine Markdown-Helfer ───────────────────────────────────────────────────
const zelle = (s: unknown) => String(s ?? '').replace(/\|/g, '\\|').replace(/\s*\n\s*/g, ' ')
const tabelle = (kopf: string[], zeilen: unknown[][]) =>
  [`| ${kopf.map(zelle).join(' | ')} |`, `|${kopf.map(() => '---').join('|')}|`, ...zeilen.map((z) => `| ${z.map(zelle).join(' | ')} |`)].join('\n')
const liste = (punkte: (string | undefined | null)[]) => punkte.filter(Boolean).map((p) => `- ${p}`).join('\n')
const zitat = (s: string) => s.split('\n').map((z) => `> ${z}`).join('\n')
const bloecke = (...b: (string | false | undefined | null)[]) => b.filter(Boolean).join('\n\n')
/** `{quelle}` → Seitenzahl aus dem Seitenplan. */
const seiten = (s: string) => s.replace(/\{(\w+)\}/g, (alles, k) => String(S12[k as keyof typeof S12] ?? alles))
const datum = (iso?: string) => (iso && /^\d{4}-\d{2}-\d{2}$/.test(iso) ? iso.split('-').reverse().join('.') : iso ?? '')

/** Erwartungshorizont-Blöcke aus dem Kapitel «Kompetenznachweis» des ausführlichen Begleiters. */
export function knErwartung(begleiterMd: string): string {
  const gefunden: string[][] = []
  let imKn = false
  let block: string[] | null = null
  for (const z of begleiterMd.replace(/<!--[\s\S]*?-->/g, '').split(/\r?\n/)) {
    if (z.startsWith('## ')) imKn = z.includes('Kompetenznachweis')
    if (imKn && /^>\s*\[!erwartungshorizont\]/.test(z)) gefunden.push((block = [z]))
    else if (block && z.startsWith('>') && !/^>\s*\[!/.test(z)) block.push(z)
    else block = null
  }
  return gefunden.map((b) => b.join('\n')).join('\n\n')
}

type Sets = Record<SpurKey, EinheitFullSet>

function heftAbschnitt(sets: Sets, d: Didaktik, L: 'A' | 'B'): Abschnitt {
  const hf: any = L === 'A' ? sets.ohne_medien.hf_A : sets.ohne_medien.hf_B
  const med: any = L === 'A' ? sets.mit_medien.hf_A : sets.mit_medien.hf_B
  const p = hf.handlungsprodukt ?? {}
  const hand = d.hefte[L]
  const fragen = (h: any) => (h.leitfragen ?? []).map((l: any) => `**LF${l.nr}** ${l.text}`)
  const [o, m] = [fragen(hf), fragen(med)]
  const lf = o.map((t: string, i: number) => (t === m[i] ? t : `${t}\n  - *mit Medien:* ${m[i]?.replace(/^\*\*LF\d+\*\* /, '')}`))
  return {
    id: `heft-${L.toLowerCase()}`,
    titel: `Heft ${L} — ${hf.titel}`,
    md: bloecke(
      zitat(hf.situation_text),
      `**Leitfrage:** ${hf.leitfrage}`,
      `### Produkt: ${p.titel}`,
      p.beschreibung,
      liste(p.abgaben ?? []),
      (p.schritte ?? []).length > 0 && tabelle(['Schritt', 'Was die Lernenden tun', 'Fundstelle'], p.schritte.map((s: any) => [s.label, s.hint, s.fundstelle ?? '—'])),
      '### Leitfragen',
      liste(lf),
      '### Stolpersteine',
      liste(hand.stolpersteine.map((s) => `**${s.titel}.** ${s.text} Rückfrage: «${s.frage}»`)),
      '### Hinweise zu einzelnen Seiten',
      liste(hand.seiten.map((s) => `**S. ${S12[s.stelle]}:** ${s.text}`)),
      hf.mehrdeutigkeit?.hint && `**Spannungsfeld:** ${hf.mehrdeutigkeit.trade_off}. ${hf.mehrdeutigkeit.hint}`,
    ),
  }
}

function loesungSpur(m: LoesungenModell): string {
  const s3 = m.s3
  const s4 = m.s4
  const a = m.abschluss
  return bloecke(
    `### Spur ${SPUR_NAME_LS[m.spur]}`,
    s3 && bloecke(
      `**LF${s3.nr}** ${s3.text}`,
      s3.quelle && `*${s3.quelle}*`,
      s3.zeilen.length > 0 && tabelle(s3.spalten, s3.zeilen),
      s3.befund && `**Befund:** ${s3.befund}`,
      liste(s3.hinweise.map((z) => (z.label ? `**${z.label}:** ${z.text}` : z.text))),
    ),
    s4 && bloecke(
      `**LF${s4.nr}** ${s4.text}`,
      liste([
        ...s4.gutWenn.map((g) => `Gut, wenn: ${g}`),
        s4.tragfaehig && `Tragfähig: ${s4.tragfaehig}`,
        ...s4.antworten.map((x) => `Beispielantwort: ${x}`),
        s4.nichtTragfaehig && `Nicht tragfähig: ${s4.nichtTragfaehig}`,
      ]),
      s4.denkhilfe && bloecke(`**${s4.denkhilfe.titel}**`, tabelle(s4.denkhilfe.spalten, s4.denkhilfe.zeilen)),
      s4.vertiefungen.length > 0 && bloecke(`**${s4.vertiefungTitel}**`, liste(s4.vertiefungen.map((v) => `${v.titel}: ${v.erwartung}`))),
    ),
    m.stimmen.length > 0 && bloecke(
      '**Klassenchat**',
      tabelle(['Wo', 'Aussage', 'stimmt?', 'weil'], m.stimmen.flatMap((g) => g.s.aussagen.map((x) => [g.titel, `${x.wer}: ${x.text}`, x.stimmt ? 'ja' : 'nein', x.warum]))),
    ),
    a && bloecke(
      '**Begriffsnetz und Rückblick**',
      liste([
        ...a.verbindungen.map((v) => `${v.von} → ${v.nach}: ${v.text}`),
        a.eigeneKnoten.length ? `Eigene Knoten: ${a.eigeneKnoten.join(', ')}` : null,
        a.transfer && `${a.transferTitel}: ${a.transfer}`,
        ...a.quercheck.map((q) => `${q.frage} — ${q.antwort}`),
        ...a.mitnahme.map((x) => `${x.label}: ${x.eintrag}`),
      ]),
    ),
  )
}

function loesungAbschnitt(sets: Sets, L: 'A' | 'B'): Abschnitt {
  const modelle = (['ohne_medien', 'mit_medien'] as const)
    .map((s) => loesungenModell((L === 'A' ? sets[s].hf_A : sets[s].hf_B)!))
    .filter((m): m is LoesungenModell => !!m)
    // Bei nur einer Spur liefern beide Abrufe dasselbe Heft.
    .filter((m, i, alle) => alle.findIndex((n) => n.spur === m.spur) === i)
  const kern = modelle[0]
  return {
    id: `loesungen-${L.toLowerCase()}`,
    titel: `Lösungen Heft ${L}`,
    md: bloecke(
      'Mögliche Lösungen. Wo Lernende mit eigenen Beispielen arbeiten, ist es eine von vielen.',
      ...kern.s2.map((lf) => bloecke(`**LF${lf.nr}** ${lf.text}`, liste(lf.zeilen.map((z) => (z.label ? `**${z.label}:** ${z.text}` : z.text))))),
      ...modelle.map(loesungSpur),
      kern.produkt?.hinweis && `**Produkt:** ${kern.produkt.hinweis}`,
    ),
  }
}

export function baueBegleiter(sets: Sets, d: Didaktik): Abschnitt[] {
  const set: any = sets.ohne_medien
  const { hf_A: a, hf_B: b, kn, prinzip } = set
  const unit = set.set
  const ga = unit.gemeinsamer_auftrag
  const L = (n: number) => unit.wochenplan?.find((w: any) => w.woche === n)?.lektionen ?? '—'

  const kurz: Abschnitt = {
    id: 'kurz',
    titel: 'In 5 Minuten',
    offen: true,
    md: bloecke(
      d.anlass,
      `**Die Lernenden am Schluss:** «${kn.kern_kompetenzversprechen}»`,
      tabelle(['Baustein', 'Lektionen', 'Produkt'], [
        [`Heft A «${a.titel}»`, L(1), a.handlungsprodukt.titel],
        [`Heft B «${b.titel}»`, L(2), b.handlungsprodukt.titel],
        [`Gemeinsamer Auftrag «${ga.titel}»`, L(3), d.auftrag.produkt],
        ['Kompetenznachweis', L(4), `«${kn.hybrid_situation.titel}»: Fachgespräch, Mini Case oder Werkschau`],
      ]),
      '### Vorher',
      liste([
        ...d.vorbereitung,
        ga.bogen?.length && !/Auftragsbogen/.test(d.vorbereitung.join(' ')) && `Für den gemeinsamen Auftrag: Auftragsbogen (${ga.bogen.length} Seiten) pro Person drucken.`,
      ].map((p) => p || null)),
      '### So startest du',
      tabelle(['', `Heft A «${a.titel}»`, `Heft B «${b.titel}»`], [
        'Vorbereiten',
        `Einstieg (S. ${S12.situation})`,
        `Weiter (S. ${S12.lf1}–${S12.lf2})`,
      ].map((z, i) => [z, seiten(d.start.A[i]), seiten(d.start.B[i])])),
      '### Bewertung',
      BEWERTUNG,
      '### Achtung',
      liste(d.achtung.slice(0, 3).map((x) => `**${ACHTUNG_NAME[x.art]}:** ${x.text}`)),
    ),
  }

  const blick: Abschnitt = {
    id: 'blick',
    titel: 'Die Einheit in einem Blick',
    md: bloecke(
      `**Prinzip, das durch alles trägt:** «${prinzip.dekontextualisierungs_anker.anker_statement}»`,
      tabelle(['Heft', 'Nr.', 'Kompetenz'], [a, b].flatMap((h: any, i: number) =>
        (h.nrlp.kompetenzen?.length ? h.nrlp.kompetenzen : [{ nr: h.nrlp.kompetenz_id, text: h.nrlp.kompetenz_text }])
          .map((k: any) => [i ? 'B' : 'A', k.nr, k.text]))),
      tabelle(['Heft', 'KN-Kriterium', 'Dim.', 'Woran man es am Produkt sieht'], [a, b].flatMap((h: any, i: number) =>
        h.feedback_kriterien.map((k: any) => [i ? 'B' : 'A', k.kn_kriterium, k.dimension, k.indikator_produkt]))),
      d.kriterien_begruendung,
      `**Spannungsfelder:** A: ${a.mehrdeutigkeit.trade_off} · B: ${b.mehrdeutigkeit.trade_off} · Auftrag: ${ga.mehrdeutigkeit.trade_off}. Beide Seiten bleiben begründbar.`,
    ),
  }

  const zeit: Abschnitt = {
    id: 'zeit',
    titel: 'Zeitplan',
    md: bloecke(
      tabelle(['Woche', 'Lektionen', 'Inhalt'], unit.wochenplan.map((w: any) => [w.woche, w.lektionen, w.inhalt])),
      '### Seitenplan eines Hefts (Minuten, Richtwert in Klammern)',
      tabelle(['S.', 'Block', 'Min.'], SEITENPLAN),
    ),
  }

  const quellen = (['A', 'B'] as const).flatMap((x) => {
    const h: any = x === 'A' ? sets.mit_medien.hf_A : sets.mit_medien.hf_B
    return (h.quellen ?? []).flatMap((q: any) => [q, q.ersatz].filter(Boolean).map((y: any, i: number) => [
      `${x} · ${i ? 'Ersatz' : q.rolle === 'pflicht' ? 'Quelle' : 'Vertiefung'}`,
      `[${y.titel}](${y.url})`, y.herausgeber, datum(y.datum), datum(y.sachlage_geprueft),
    ]))
  })

  const spuren: Abschnitt = {
    id: 'spuren',
    titel: 'Spuren und Quellen',
    md: bloecke(
      spurenText(sets),
      `QR-Seite der Einheit: https://bbw-hko.ch/m/${set.id}`,
      tabelle(['Heft · Rolle', 'Titel', 'Herausgeber', 'Datum', 'Geprüft'], quellen),
      liste(d.quellen_hinweise ?? []),
    ),
  }

  const eh = ga.erwartungshorizont ?? {}
  const auftrag: Abschnitt = {
    id: 'auftrag',
    titel: `Gemeinsamer Auftrag — ${ga.titel}`,
    md: bloecke(
      zitat(ga.situation_text),
      `**Leitfrage:** ${ga.leitfrage}`,
      tabelle(['Schritt', 'Was die Lernenden tun'], ga.schritte.map((s: any) => [s.label, s.hint])),
      liste(ga.abgaben),
      '### Ablauf',
      tabelle(['Lektion', 'Was geschieht', 'Bogen'], d.auftrag.ablauf.map((x) => [x.lektion, x.was, x.bogen])),
      d.auftrag.organisation,
      '### Erwartungshorizont',
      liste([
        ...(eh.gut_wenn ?? []).map((g: string) => `Gut, wenn: ${g}`),
        eh.tragfaehig && `Tragfähig: ${eh.tragfaehig}`,
        eh.nicht_tragfaehig && `Nicht tragfähig: ${eh.nicht_tragfaehig}`,
      ]),
    ),
  }

  const [fg, mc, ws] = kn.kn_typen
  const knAbschnitt: Abschnitt = {
    id: 'kn',
    titel: `Kompetenznachweis — ${kn.hybrid_situation.titel}`,
    md: bloecke(
      zitat(kn.hybrid_situation.text),
      '### Fachgespräch',
      fg.format,
      tabelle(['#', 'Frage'], fg.fragestruktur.map((f: any, i: number) => [i + 1, f.frage])),
      '### Mini Case schriftlich',
      mc.format,
      mc.aufgaben.map((x: any, i: number) => `${i + 1}. ${x.aufgabe}`).join('\n'),
      '### Werkschau + Transfer',
      ws.format,
      liste(ws.ablauf ?? []),
      (ws.reflexionsfragen ?? []).map((x: string, i: number) => `${i + 1}. ${x}`).join('\n'),
      '### Erwartungshorizont',
      d.kn?.erwartung_md ?? knErwartung(set.begleiter?.raw ?? ''),
      '### Raster (0–3 Punkte)',
      tabelle(['Kriterium', '0', '1', '2', '3'], kn.rubrik_shared.kriterien.map((k: any) => [`${k.name} (${k.dimension})`, ...k.stufen])),
      'SuK und Ges als zwei getrennte Noten ausweisen, nie zu einer Zahl verrechnen.',
    ),
  }

  return [
    kurz, blick, zeit, spuren,
    heftAbschnitt(sets, d, 'A'), heftAbschnitt(sets, d, 'B'),
    auftrag, knAbschnitt,
    loesungAbschnitt(sets, 'A'), loesungAbschnitt(sets, 'B'),
  ]
}
