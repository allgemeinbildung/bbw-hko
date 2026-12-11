import type { FrageHilfe, Fundzeilen, Leitfrage, Methode, Separat, SituationJson, StimmeAussage, Stimmen } from './types'

/**
 * Heft v4.2 — Profil je Lehrgang (EFZ / EBA).
 *
 * EINE Stelle für alles, was die v4.2-Renderer (Heft HTML + Word, Lösungen, Deck,
 * Begleiter-Lösungen, Werkstatt) je nach Lehrgang anders machen: welche Leitfrage auf
 * welcher Seite steht, welcher Dossier-/Lehrmittel-Abschnitt zum Raster gehört und welche
 * festen Sätze gedruckt werden. Die Renderer fragen hier, statt `if (eba)` zu verstreuen.
 *
 * Ohne React, ohne docx, ohne Daten-Importe — die Datei wird von beiden Seiten gezogen.
 *
 * Invariante: Für EFZ liefert jede Funktion genau das, was vorher als Literal im Renderer
 * stand — die EFZ-Ausgabe bleibt Zeichen für Zeichen gleich.
 *
 * EBA (erstes Heft: `1.1.1_lehrvertrag_orientieren_v42`): drei statt vier Leitfragen
 * (LF1 Kern · LF2 Raster · LF3 Beurteilen), nur die Spur ohne Medien, das Dossier ersetzt
 * das Lehrmittel, Sprache A2.
 */

type Sit = Pick<SituationJson, 'lehrgang' | 'leitfragen' | 'quellen_anker'> | null | undefined
type Anker = NonNullable<SituationJson['quellen_anker']>[number]

export function istEba(sit: { lehrgang?: string | null } | null | undefined): boolean {
  return sit?.lehrgang === 'EBA_2J'
}

const nachNr = (a: Leitfrage, b: Leitfrage) => a.nr - b.nr

/** Die Leitfrage mit Raster (S. 3): `antwortform: 'raster'`, sonst — wie bisher — Nr. 3. */
export function rasterLeitfrage(sit: Sit): Leitfrage | undefined {
  return sit?.leitfragen?.find((l) => l.antwortform === 'raster') ?? sit?.leitfragen?.find((l) => l.nr === 3)
}

/**
 * Heft 12, Fragenform: Hilfe, die zu Frage `i` gehört (`fragen_hilfen[i]`), nur wenn sie etwas
 * enthält. Ohne das Feld `undefined` — dann stehen alle Hilfen bei c) wie bisher.
 */
export function frageHilfe(lf: Leitfrage | undefined, i: number): FrageHilfe | undefined {
  const h = lf?.fragen_hilfen?.[i]
  const strategien = h?.strategien?.filter(Boolean) ?? []
  const satzanfaenge = h?.satzanfaenge?.filter(Boolean) ?? []
  return strategien.length || satzanfaenge.length ? { strategien, satzanfaenge } : undefined
}

/**
 * Heft 12, Fragenform: «Fundzeilen» statt Karofeld unter Frage `i` (`fragen_fundzeilen[i]`),
 * nur wenn Etiketten und Blockzahl brauchbar sind; sonst `undefined` (Karofeld wie bisher).
 */
export function frageFundzeilen(lf: Leitfrage | undefined, i: number): Fundzeilen | undefined {
  return fundzeilenVon(lf?.fragen_fundzeilen?.[i])
}

/** Fundzeilen aus Etiketten und Blockzahl (auch für die Denkhilfe, deren Spaltenköpfe zu Etiketten werden). */
export function fundzeilenVon(f: { etiketten?: string[]; zeilen?: number } | null | undefined, vorgabeZeilen?: number): Fundzeilen | undefined {
  const etiketten = f?.etiketten?.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) ?? []
  const zeilen = Math.floor(Number(f?.zeilen ?? vorgabeZeilen))
  if (!etiketten.length || !(zeilen >= 1)) return undefined
  return { etiketten, zeilen: Math.min(zeilen, 6) }
}

/**
 * Heft 12, Fragenform: Baustein «Auf einem separaten Blatt» unter Frage `i` (`fragen_separat[i]`); nur brauchbar
 * mit Anweisung und mindestens zwei Kopf-Etiketten, sonst `undefined`. Ist zugleich `fragen_fundzeilen[i]` gesetzt,
 * gewinnt `separat` (check-v42 meldet den Widerspruch als Fehler).
 */
export function frageSeparat(lf: Leitfrage | undefined, i: number): Required<Separat> | undefined {
  const s = lf?.fragen_separat?.[i]
  const anweisung = s?.anweisung?.trim()
  const kopf = s?.kopf?.filter((x) => typeof x === 'string' && x.trim()).map((x) => x.trim()) ?? []
  if (!anweisung || kopf.length < 2) return undefined
  return { anweisung, kopf, wichtigstes: s?.wichtigstes?.trim() || SEPARAT_WICHTIGSTES }
}
export const SEPARAT_TITEL = 'Auf einem separaten Blatt'
export const SEPARAT_KOPF_LABEL = 'Kopfzeile'
export const SEPARAT_HINWEIS = 'Name und Seite oben aufs Blatt; Blatt ins Heft legen oder mit der Abgabe einreichen.'
export const SEPARAT_WICHTIGSTES = 'Das Wichtigste daraus'
/** Linien des kurzen Felds «Das Wichtigste daraus». */
export const SEPARAT_LINIEN = 3

/** Mindesthöhe eines Fundzeilen-Blocks in mm — HTML und Word teilen sie. */
export const FUNDZEILE_MM = 22

/** Satz im Hilfen-Panel, wenn die Antwort in Fundzeilen steht (Entscheid Pietro 03.12.2026). */
/** Heft 12, S. 8: Tabellen haben auf der Arbeitsfläche selten genug Platz (Entscheid Pietro 06.12.2026). */
export const TABELLE_HINWEIS = 'Eine Tabelle zeichnen Sie auf ein separates Blatt: Name und Seite oben aufs Blatt, Blatt ins Heft legen oder mit der Abgabe einreichen.'

/** S. 8 · Hinweis über der Arbeitsfläche: nennt S. 9 nur, wenn der letzte Schritt die Kriterien nennt und darum dort steht (06.12.2026). */
export function arbeitsflaecheSatz(schritte: { label?: string; hint?: string }[] | undefined): string {
  const alle = (schritte || []).filter((s) => s && (s.label || s.hint))
  const nr = (n: number) => String(n).padStart(2, '0')
  const letzter = alle[alle.length - 1]
  const pruef = !!letzter && /riteri/i.test(`${letzter.label ?? ''} ${letzter.hint ?? ''}`)
  const n = alle.length
  if (n === 0) return `Auftrag, Abgabe und Beispiel stehen auf S. ${S12.auftrag}. ${TABELLE_HINWEIS}`
  if (pruef && n > 1) return `Schritte ${nr(1)}–${nr(n - 1)}, Abgabe und Beispiel stehen auf S. ${S12.auftrag}, Schritt ${nr(n)} auf S. ${S12.pruefen}. ${TABELLE_HINWEIS}`
  return `Schritte ${nr(1)}–${nr(n)}, Abgabe und Beispiel stehen auf S. ${S12.auftrag}. ${TABELLE_HINWEIS}`
}/** Heft 12, S. 11: Vergleich mit der ersten Antwort (Entscheid Pietro 06.12.2026). */
export const VERGLEICH_FRAGE = (s: number) => `Lesen Sie Ihre Antwort auf S. ${s}. Was sehen Sie jetzt anders, was hat sich bestätigt – und warum?`
export const FUNDZEILEN_HINWEIS = 'Wenn Sie lieber tabellarisch arbeiten: Zeichnen Sie die Tabelle auf ein separates Blatt.'

/** Panel-Baustein «Fertig, wenn …»: Titel und die Punkte (2–3) einer Frage, nur brauchbare. */
export const FERTIG_TITEL = 'Fertig, wenn …'
export function fertigWennVon(liste: (string | undefined)[] | null | undefined): string[] {
  const l = (liste ?? []).filter((x): x is string => typeof x === 'string' && !!x.trim()).map((x) => x.trim())
  return l.length >= 2 && l.length <= 3 ? l : []
}
export const frageFertigWenn = (lf: Leitfrage | undefined, i: number): string[] => fertigWennVon(lf?.fragen_fertig_wenn?.[i])

/** Titel und feste Texte des Klassenchats — HTML und Word teilen sie. */
export const STIMMEN_CHAT_NAME = 'Klassenchat'
export const STIMMEN_JA = 'stimmt'
export const STIMMEN_NEIN = 'stimmt nicht'
export const STIMMEN_WEIL = 'weil …'

/**
 * Heft 12: der Kasten «Klassenchat» einer Leitfrage (`stimmen`), nur wenn er brauchbar
 * ist: bekannte Form und zwei bis drei Aussagen mit Name und Text. Sonst `undefined` — dann
 * rendert die Hilfespalte wie bisher. Die Lösung (`loesung`) wird hier bewusst weggelassen:
 * sie gehört nie ins Heft.
 */
export function stimmenVon(lf: Leitfrage | undefined): { form: Stimmen['form']; titel?: string; aussagen: Pick<StimmeAussage, 'wer' | 'text'>[] } | undefined {
  return stimmenRoh(lf?.stimmen)
}

/** Wie {@link stimmenVon}, aber für einen einzelnen Kasten (`stimmen` bzw. `fragen_stimmen[i]`). */
export function stimmenRoh(s: Stimmen | null | undefined): { form: Stimmen['form']; titel?: string; aussagen: Pick<StimmeAussage, 'wer' | 'text'>[] } | undefined {
  if (!s || (s.form !== 'chat' && s.form !== 'sprechblasen')) return undefined
  const aussagen = (s.aussagen ?? []).filter((a) => a && typeof a.wer === 'string' && a.wer.trim() && typeof a.text === 'string' && a.text.trim()).map((a) => ({ wer: a.wer.trim(), text: a.text.trim() }))
  if (aussagen.length < 2 || aussagen.length > 3) return undefined
  const titel = typeof s.titel === 'string' && s.titel.trim() ? s.titel.trim() : undefined
  return { form: s.form, titel, aussagen }
}

/** Stimmen zu Frage a)/b) einer Fragenform-Leitfrage (`fragen_stimmen[i]`). */
export const frageStimmen = (lf: Leitfrage | undefined, i: number) => stimmenRoh(lf?.fragen_stimmen?.[i])

/** Die Leitfrage zum Beurteilen (S. 4): trägt `pol_typ`, sonst — wie bisher — Nr. 4. */
export function beurteilenLeitfrage(sit: Sit): Leitfrage | undefined {
  return sit?.leitfragen?.find((l) => !!l.pol_typ) ?? sit?.leitfragen?.find((l) => l.nr === 4)
}

/**
 * Die Leitfragen der Seite 2 (Wissensecke I): alle, die weder das Raster (S. 3) noch das
 * Beurteilen (S. 4) tragen, nach Nummer. EFZ: LF1 und LF2 · EBA: nur LF1.
 */
export function kernLeitfragen(sit: Sit): Leitfrage[] {
  const raster = rasterLeitfrage(sit)
  const beurteilen = beurteilenLeitfrage(sit)
  return (sit?.leitfragen ?? []).filter((l) => l && l !== raster && l !== beurteilen).slice().sort(nachNr)
}

/** «1», «1 und 2», «1, 2 und 3». */
export function nrListe(nrs: number[]): string {
  if (nrs.length <= 1) return nrs.join('')
  return `${nrs.slice(0, -1).join(', ')} und ${nrs[nrs.length - 1]}`
}

/** «Leitfrage 1» bzw. «Leitfragen 1 und 2» — Titel der Seite 2 in Lösungen und Deck. */
export function kernTitel(sit: Sit): string {
  const nrs = kernLeitfragen(sit).map((l) => l.nr)
  // Ohne Kern-Leitfrage (kommt im Bestand nicht vor) bleibt der bisherige Wortlaut.
  if (!nrs.length) return 'Leitfragen 1 und 2'
  return `${nrs.length > 1 ? 'Leitfragen' : 'Leitfrage'} ${nrListe(nrs)}`
}

/**
 * Abschnitt aus `quellen_anker`, der zu einem `knoten_ref` gehört.
 *
 * EFZ: der Anker, dessen `ref` am Anfang von `knoten_ref` steht («Kap. 2.7 | …»).
 * EBA: jeder Anker hat `ref: "Dossier"` — die Regel oben träfe immer den ersten. Dort
 * entscheidet `seiten` («Info-Karte A-02»): der Anker, dessen `seiten` im `knoten_ref`
 * am weitesten vorne steht («Dossier | Info-Karte B-02 und B-03» → B-02).
 */
export function ankerZu(sit: Sit, knotenRef?: string): Anker | undefined {
  if (!knotenRef) return undefined
  const anker = sit?.quellen_anker ?? []
  if (!istEba(sit)) return anker.find((a) => a.ref && knotenRef.startsWith(a.ref))
  let bester: Anker | undefined
  let stelle = Infinity
  for (const a of anker) {
    const i = a.seiten ? knotenRef.indexOf(a.seiten) : -1
    if (i > -1 && i < stelle) {
      bester = a
      stelle = i
    }
  }
  return bester
}

/** `HEFT A · OHNE MEDIEN` — EBA druckt `HEFT A`; nur die zusätzliche Medien-Spur trägt `· MIT MEDIEN`. */
export function heftDocCode(sit: Pick<SituationJson, 'lehrgang' | 'buchstabe' | 'spur'>): string {
  if (istEba(sit)) return sit.spur === 'mit_medien' ? `HEFT ${sit.buchstabe} · MIT MEDIEN` : `HEFT ${sit.buchstabe}`
  return `HEFT ${sit.buchstabe} · ${sit.spur === 'mit_medien' ? 'MIT MEDIEN' : 'OHNE MEDIEN'}`
}

/** Die festen Sätze des Hefts. EFZ = der bisherige Wortlaut, EBA = A2. */
export interface V42Worte {
  /** S. 1 — Beschriftung der Liste `quellen_anker`. */
  imLehrmittel: string
  /** S. 1 — Satz nach «So starten Sie:». */
  soStarten: string
  /** S. 3 — Titel der Seite. */
  seite3Titel: string
  /** S. 3, Lösungen, Deck — Beschriftung des Abschnitts zum Raster. */
  abschnitt: string
  /** Deck — Überschrift der Folie zum Abschnitt. */
  deckAbschnittTitel: string
  /** Deck, Notiz zur Rasterlösung — wo eine andere Zeile belegt sein muss. */
  deckBelegtIn: string
  /** S. 5 — mittlere Spalte der Feedback-Kriterien. */
  kriterienBeschreibung: string
  /** S. 6 — Einleitung über den Methodenkarten. */
  methodenIntro: string
  /** S. 6 — Herkunftszeile einer eigenen Methodenkarte (`quelle: 'hko'`). */
  methodenkarteHko: string
  /** S. 7 — Hinweis über der Arbeitsfläche. */
  arbeitsflaeche: string
  /** S. 8 — Anweisung zum Begriffsnetz. */
  netzAnweisung: (transferTitel: string) => string
  /** S. 8 — Anweisung über «Das nehme ich mit» (nur ohne Begriffsnetz gedruckt). */
  mitnahme: string
  /*
   * Beschriftungen der Kästen. EBA: die Funktion für Lernende klar benannt (Besprechung
   * EBA-gold 23.10.2026, Entscheid Pietro 02.11.2026). EFZ = bisheriger Wortlaut.
   */
  /** S. 1 — Etikett des Spannungsfelds. */
  spannungsfeld: string
  /** S. 1 — Etikett der Übersicht (`wochen_plan`). */
  uebersicht: string
  /** S. 2–4 — dritter Abschnitt der Hilfe-Spalte. */
  insProdukt: string
  /** S. 2–4 — Etikett vor `liefert`: sagt, dass die Angabe ins Handlungsprodukt geht. */
  liefert: string
  /** S. 2–4 — Bloom-Stufe als Abzeichen zeigen. */
  bloomZeigen: boolean
  /** S. 2–4 — Fundstelle der Leitfrage (`knoten_ref`), wie sie gedruckt wird. */
  fundstelle: (ref: string) => string
  /** S. 2–4 — Etikett über dem Schreibfeld der Leitfrage (leer = keines). */
  schreibfeld: (nr: number) => string
  /** S. 5 — Spalte zum Ankreuzen und der Satz darüber. */
  selbst: string
  selbstAnweisung: string
  /** S. 5 — Abzeichen der Dimension eines Kriteriums («SuK», «Ges»). */
  dimension: (d: string) => string
  /** S. 5 — Etikett des Plus-Kastens. */
  plus: string
  /** S. 8 — Etikett des Quer-Checks. */
  quercheck: string
  /** S. 8 — Begriffsnetz drucken (EBA: nein, Entscheid Pietro 02.11.2026). */
  begriffsnetz: boolean
  /**
   * Seitenfolge 5–7. `false` (EFZ): S. 5 Auftrag mit Kriterien und Plus · S. 6 Methoden mit
   * Beispiel · S. 7 Arbeitsfläche. `true` (EBA, Variante B nach Besprechung 23.10. und
   * Rückmeldung M. Däniker 03.11.2026): S. 5 Auftrag mit dem Beispiel darunter · S. 6
   * Methoden · S. 7 «Prüfen» mit Kriterien und Plus — keine Arbeitsfläche, das Produkt
   * entsteht auf Papier oder am Laptop.
   */
  pruefSeite: boolean
  /** Unterzeile beim Beispielbild «So kann Ihr Produkt aussehen». */
  beispielUnterzeile: string
  /** S. 5 — Hinweis zum Medium über den Schritten ([fett, normal]); null = keiner. */
  medium: [string, string] | null
  /** Auftragsbogen (Austausch & Transfer) — Beschriftungen, EBA wie in den Heften (03.11.2026). */
  auftrag: {
    /** A1 — Zeile «Persona» drucken. */
    persona: boolean
    /** A1 — Köpfe der Zahlentabelle. */
    zahlenKopf: [string, string]
    /** A1 — Etikett des Kastens zur Sozialform; EBA ohne «Möglich/Empfehlung». */
    sozialform: string
    sozialformNurEmpfehlung: boolean
    /** A3 — Verweis auf die Wörter der Hefte (Liste «Heft A und Heft B»). */
    woerterVerweis: (hefte: string) => string
    /** A4 — Satz über der Tabelle und Spaltenköpfe. */
    selbstAnweisung: string
    spalten: [string, string, string, string]
    /** Kasten «Das brauchen Sie aus Ihren Heften» auf A2 statt A1 (EBA: A1 ist mit 12 pt voll). */
    heftBezugAufA2: boolean
  }
}

/**
 * Fundstelle am ersten «Kap. N» geteilt, damit die Renderer das Etikett «Lehrmittel» davorsetzen.
 * Ohne Kapitel (Quelle, EBA-Info-Karte) bleibt `kap` leer — dann steht kein Etikett.
 */
export function teileFundstelle(text: string): { vor: string; kap: string } {
  const i = text.search(/Kap\.\s*\d/)
  return i < 0 ? { vor: text, kap: '' } : { vor: text.slice(0, i), kap: text.slice(i) }
}

const EFZ: V42Worte = {
  imLehrmittel: 'Im Lehrmittel',
  soStarten:
    'Lesen Sie die Situation genau. Markieren Sie, was Sie noch nicht wissen oder können — am Ende des Hefts prüfen Sie es im Quer-Check (S. 8).',
  seite3Titel: 'Quelle',
  abschnitt: 'Lehrmittel-Abschnitt',
  deckAbschnittTitel: 'Der Lehrmittel-Abschnitt zu diesem Heft.',
  deckBelegtIn: 'in der Quelle bzw. im Lehrmittel-Abschnitt',
  kriterienBeschreibung: 'Beschreibung (Wortlaut Kompetenznachweis)',
  methodenIntro:
    'Vier Werkzeuge, vier Felder. Wo ein Kapitel steht, schlagen Sie im Lehrmittel nach — hier steht, was Sie damit für diese Abgabe machen. Die übrigen Felder stehen für sich.',
  methodenkarteHko: 'Methodenkarte · nicht im Lehrmittel',
  arbeitsflaeche: 'Auftrag und Schritte stehen auf S. 5. Die Methoden auf S. 6 stehen Ihnen für Ihr Produkt frei zur Verfügung.',
  netzAnweisung: (t) =>
    `Verbinden Sie Begriffe mit Linien und schreiben Sie an jede Linie, wie die zwei Begriffe zusammenhängen — mindestens fünf Verbindungen, eine davon zum Feld «${t}»: eine andere Lage, in der dasselbe gilt. Schreiben Sie in die zwei leeren Knoten je einen Begriff aus Ihrem Raster (S. 3).`,
  mitnahme: 'Halten Sie in drei Zeilen fest, was Sie aus diesem Heft weiterverwenden.',
  spannungsfeld: 'Spannungsfeld',
  uebersicht: 'Übersicht',
  insProdukt: 'Ins Produkt',
  liefert: 'Für Ihr Produkt',
  bloomZeigen: true,
  fundstelle: (ref) => ref,
  schreibfeld: () => '',
  selbst: 'Selbst',
  selbstAnweisung: 'Kreuzen Sie vor der Abgabe in der Spalte «Selbst» Ihre Punkte an.',
  dimension: (d) => d,
  plus: 'Plus',
  quercheck: 'Quer-Check — die offenen Fragen der Situation',
  begriffsnetz: true,
  pruefSeite: false,
  beispielUnterzeile: 'Beispiel an einem anderen Fall — bei Ihnen zählt die Form, nicht der Inhalt.',
  medium: null,
  auftrag: {
    persona: true,
    zahlenKopf: ['Zahlen', 'Betrag'],
    sozialform: 'Sozialform',
    sozialformNurEmpfehlung: false,
    woerterVerweis: (hefte) => `Begriffe nachschlagen: Glossar in ${hefte}, je Seite 8.`,
    selbstAnweisung:
      'Schätzen Sie Ihre Arbeit selbst ein: Kreuzen Sie je Kriterium die Stufe an, die zutrifft (Spalte «Selbst»). Die Spalte «Fremd» ist frei für eine Rückmeldung von aussen.',
    spalten: ['Stufe', 'Kriterium', 'Selbst', 'Fremd'],
    heftBezugAufA2: false,
  },
}

const EBA: V42Worte = {
  imLehrmittel: 'Im Dossier',
  soStarten:
    'Lesen Sie die Situation genau. Markieren Sie, was Sie noch nicht wissen. Am Schluss prüfen Sie es im Quer-Check (S. 8).',
  seite3Titel: 'Info-Karte und Raster',
  abschnitt: 'Info-Karte im Dossier',
  deckAbschnittTitel: 'Die Info-Karte zu diesem Heft.',
  deckBelegtIn: 'auf der Info-Karte im Dossier',
  kriterienBeschreibung: 'Beschreibung',
  methodenIntro: 'Vier Werkzeuge für Ihr Produkt. Jede Karte zeigt Schritt für Schritt, wie es geht.',
  methodenkarteHko: 'Methodenkarte',
  arbeitsflaeche: 'Der Auftrag und die Schritte stehen auf S. 5. Die Methoden auf S. 6 helfen Ihnen.',
  netzAnweisung: (t) =>
    `Verbinden Sie die Begriffe mit Linien. Schreiben Sie an jede Linie, wie die zwei Begriffe zusammengehören. Machen Sie mindestens drei Verbindungen. Eine Linie führt zum Feld «${t}». Schreiben Sie in die zwei leeren Knoten je einen Begriff aus Ihrem Raster (S. 3).`,
  mitnahme: 'Schreiben Sie in drei Zeilen auf, was Sie aus diesem Heft mitnehmen.',
  spannungsfeld: 'Zwei Wege – beide können richtig sein',
  uebersicht: 'So ist dieses Heft aufgebaut',
  insProdukt: 'Das kommt in Ihr Produkt',
  liefert: 'Für Ihr Produkt',
  bloomZeigen: false,
  // «Dossier | Info-Karte A-01» → «Lesen Sie: Info-Karte A-01»; Zusätze nach ↔ oder · fallen weg.
  fundstelle: (ref) => `Lesen Sie: ${ref.replace(/^Dossier\s*\|\s*/, '').split(/\s+(?:↔|·)\s+/)[0]}`,
  schreibfeld: (nr) => `Ihre Antwort zu Leitfrage ${nr}`,
  selbst: 'Ich kreuze an',
  selbstAnweisung: 'Selbsteinschätzung: Kreuzen Sie vor der Abgabe in der Spalte «Ich kreuze an» Ihre Punkte an.',
  dimension: (d) => (d === 'SuK' ? 'Sprache' : d === 'Ges' ? 'Gesellschaft' : d),
  plus: 'Plus – freiwillig, wenn Sie fertig sind',
  quercheck: 'Ihre Fragen vom Anfang: Können Sie sie jetzt beantworten?',
  begriffsnetz: false,
  pruefSeite: true,
  beispielUnterzeile: 'Das Beispiel zeigt einen anderen Fall. So sehen Sie, wie es geht. Ihr Produkt machen Sie selbst.',
  medium: ['Auf Papier oder am Laptop?', 'Ihre Lehrperson sagt es Ihnen.'],
  auftrag: {
    persona: false,
    zahlenKopf: ['Wichtige Zahlen', ''],
    sozialform: 'So arbeiten Sie',
    sozialformNurEmpfehlung: true,
    // Im EBA-Heft stehen die Wörter auf S. 2 («Wichtige Wörter»), S. 8 hat kein Glossar.
    woerterVerweis: (hefte) => `Wichtige Wörter nachschlagen: ${hefte}, je Seite 2.`,
    selbstAnweisung:
      'Kreuzen Sie bei jedem Kriterium an, wo Sie stehen (Spalte «Ich»). Ihre Partnerin oder Ihr Partner kreuzt in der Spalte «Partner/in» an.',
    spalten: ['Punkte', 'Kriterium', 'Ich', 'Partner/in'],
    heftBezugAufA2: true,
  },
}

/**
 * EBA mit Medien (Entscheid Pietro 03.11.2026): eine Spur `mit_medien` nur, wenn eine Kompetenz
 * audiovisuelle Rezeption verlangt. S. 3 zeigt dann die Pflichtquelle (Video) mit QR-Code statt
 * der Info-Karte; die Fundstelle der Leitfrage verweist auf die Quelle, nicht aufs Dossier.
 */
const EBA_MEDIEN: V42Worte = {
  ...EBA,
  seite3Titel: 'Video und Raster',
  abschnitt: 'Video',
  fundstelle: (ref) => (/^\s*Quelle\b/.test(ref) ? 'Schauen Sie: Video auf S. 3 (QR-Code)' : EBA.fundstelle(ref)),
}

// ── Heft 12 (docs/heft-12/PROJEKT.md §1, §3 A3) ─────────────────────────────────────────

type MitHeftForm = { lehrgang?: string | null; heft_form?: string | null } | null | undefined

/**
 * Was die Methodenkarte des Hefts 12 zeigt (S. 3, 4, 5, 6, 7, 9) — eine Auswahl aus der Kartei,
 * die HTML und Word gleich lesen. Der Umfang richtet sich nach dem Platz der Seite
 * (`KARTE_UMFANG`, je Seite gemessen mit messen-v42):
 *  - `knapp`: Kurzform — `kurz.schritte` (3–5 Schritte mit kurzer Erklärung), `kurz.beispiel`, `merk`;
 *  - `mittel`: dazu der typische Fehler (`fehler`: Symptom und Abhilfe);
 *  - `voll`: bei `hko`-Karten die vollen `schritte`, das volle `beispiel` (solange es höchstens
 *    {@link KARTE_BEISPIEL_MAX} Wörter hat), dazu `lesen` (nur Lehrmittel-Karten) und `fehler`.
 * In jedem Umfang steht `tun`, die Übertragung auf diese Abgabe, wo vorhanden (`fuer` im Kopf).
 * Ohne `kurz` kann die Karte nicht stehen (Prüfung A4) → `null`.
 */
export type KarteUmfang = 'knapp' | 'mittel' | 'voll'
export const KARTE_BEISPIEL_MAX = 45
export interface KarteInhalt {
  name: string
  fuer?: string
  /** Lehrmittel: «Lehrmittel Kap. 17.1 · S. 380»; sonst «Methodenkarte». */
  herkunft: string
  lehrmittel: boolean
  schritte: string[]
  lesen?: string
  beispiel: string[]
  fehler?: string
  merk?: string
  tun?: string
}
export function karteInhalt(m: Methode | undefined, umfang: KarteUmfang = 'voll'): KarteInhalt | null {
  if (!m?.kurz) return null
  const lehrmittel = m.quelle === 'lehrmittel'
  const voll = umfang === 'voll'
  const schritteVoll = (m.schritte ?? []).filter(Boolean)
  const bsp = (m.beispiel ?? []).filter(Boolean)
  const woerter = bsp.join(' ').split(/\s+/).filter(Boolean).length
  const t = (x?: string) => x?.trim() || undefined
  return {
    name: m.name,
    fuer: t(m.fuer),
    herkunft: lehrmittel ? `Lehrmittel ${[m.kap && `Kap. ${m.kap}`, m.seiten].filter(Boolean).join(' · ')}` : 'Methodenkarte',
    lehrmittel,
    schritte: voll && !lehrmittel && schritteVoll.length ? schritteVoll : m.kurz.schritte.filter(Boolean),
    lesen: voll && lehrmittel ? t(m.kurz.lesen) ?? t(m.lesen) : undefined,
    beispiel: voll && bsp.length && woerter <= KARTE_BEISPIEL_MAX ? bsp : [m.kurz.beispiel].filter(Boolean),
    fehler: umfang === 'knapp' ? undefined : t(m.fehler),
    merk: t(m.kurz.merk) ?? t(m.merk),
    tun: t(m.tun),
  }
}

/** Umfang der Methodenkarte je Seite des Hefts 12 (Budget: was neben Hilfen und Feld noch Platz hat). */
export const KARTE_UMFANG = { 3: 'knapp', 4: 'mittel', 5: 'knapp', 7: 'knapp', 9: 'voll' } as const satisfies Record<number, KarteUmfang>

/** Heft 12 gilt nur im EFZ; EBA rendert immer acht Seiten, auch mit dem Feld. */
export function istHeft12(sit: MitHeftForm): boolean {
  return sit?.heft_form === '12' && !istEba(sit)
}

/** Feste Seiten des 12-Seiten-Hefts — die eine Stelle für alle Verweise (Renderer HTML und Word, Deck, Werkstatt). */
export const S12 = {
  // 11 Seiten seit 05.12.2026 (Entscheid Pietro): «Mein Ziel» steht auf S. 1, alles danach rückt eine Seite vor.
  // Gedruckt bleibt S. 12 leer (Bogen). `ziel` bleibt als Schlüssel und zeigt auf S. 1.
  situation: 1, ziel: 1, lf1: 2, lf2: 3, quelle: 4, lf3b: 5, lf4: 6, auftrag: 7, flaeche: 8, pruefen: 9, netz: 10, rueckblick: 11,
} as const

/** Seite eines 8-Seiten-Hefts → Seite(n) im Heft 12 (heute 11 Seiten). 2 (LF1/LF2) → 2–3, 3 (LF3) → 4–5. */
const ALT_NACH_12: Record<number, string> = { 1: '1', 2: '2–3', 3: '4–5', 4: '6', 5: '7', 6: '7', 7: '8', 8: '11' }

/**
 * Heftseite für einen Verweis, der im 8-Seiten-Heft Seite `alt` hiesse. Im 8-Seiten-Heft
 * (und im EBA) unverändert `alt`. Nur für Heftseiten — Lehrmittel- und Quellenseiten nie.
 * Sonderorte im Heft 12 (Kriterien S. 10, Begriffsnetz und Glossar S. 11, Raster S. 5) über {@link S12}.
 */
export function heftSeite(alt: number, sit: MitHeftForm): string {
  return istHeft12(sit) ? ALT_NACH_12[alt] ?? String(alt) : String(alt)
}

/** EFZ im Heft 12: dieselben Worte, nur die Seitenverweise nach dem Seitenplan Fassung 4. */
const EFZ_12: V42Worte = {
  ...EFZ,
  soStarten: 'Lesen Sie die Situation genau.',
  arbeitsflaeche: `Schritte 01–04, Abgabe und Beispiel stehen auf S. ${S12.auftrag}, Schritt 05 auf S. ${S12.pruefen}. ${TABELLE_HINWEIS}`,
  netzAnweisung: (t) =>
    `Verbinden Sie Begriffe mit Linien und schreiben Sie an jede Linie, wie die zwei Begriffe zusammenhängen — mindestens fünf Verbindungen, eine davon zum Feld «${t}»: eine andere Lage, in der dasselbe gilt. Schreiben Sie in die zwei leeren Knoten je einen Begriff aus LF3 (S. ${S12.quelle}–${S12.lf3b}).`,
  auftrag: { ...EFZ.auftrag, woerterVerweis: (hefte) => `Begriffe nachschlagen: Glossar in ${hefte}, je Seite ${S12.netz}.` },
}

export function worte(sit: { lehrgang?: string | null; spur?: string | null; heft_form?: string | null } | null | undefined): V42Worte {
  if (istHeft12(sit)) return EFZ_12
  if (!istEba(sit)) return EFZ
  return sit?.spur === 'mit_medien' ? EBA_MEDIEN : EBA
}
