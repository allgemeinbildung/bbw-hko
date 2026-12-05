// fallbezug.mjs — Warnungen zu Fallbezug und Inventar der Leitfragen (Entscheid Pietro 05.12.2026,
// Audit D:\OS\_betrieb\dispatch\heft12\audit-leitfragen-situation.md). Nur WARN, nie Befund.
// Geteilt von check-v42.mjs und fallbezug-warnungen.mjs (Liste docs/heft-12/warnungen-fallbezug.md).
//
//   WARN_FALL_POSSESSIV       R-FALL: «Ihr/Ihre … <Ding aus S. 1>» im Lerntext — gemeint ist der Fall, nicht die Lernenden
//   WARN_FALL_ZAHL_FREMD      R-INVENTAR: Betrag/Zahl in Frage oder Lösung, die nirgends im Heft-Inventar steht
//   WARN_FALL_DOKUMENT_FEHLT  R-INVENTAR: Verweis auf ein Dokument («Falldokument», «die Anleitung» …), das das Heft nicht druckt
//   WARN_LF_WERKZEUG          R-INVENTAR: verlangt KI/App/Website ohne Zulassungs- oder Ersatzhinweis
//
// Bewusst konservativ: lieber eine Stelle übersehen als den Bestand mit Fehlalarmen zudecken.

import { readFileSync, existsSync, readdirSync, statSync } from 'node:fs'
import { join } from 'node:path'
import { archivWurzel } from './archiv.mjs'

let ARCHIV = null
try { ARCHIV = archivWurzel()?.pfad || null } catch { ARCHIV = null }

const SPUR_KEYS = ['ohne_medien', 'mit_medien']

/** Nomen, die die Lernenden selbst schreiben oder besitzen — «Ihr/Ihre» ist dort richtig. */
const EIGENES = new Set(('Notiz Notizen Antwort Antworten Lösung Lösungen Text Texte Satz Sätze Meinung Haltung Votum Argument Argumente ' +
  'Beleg Belege Entscheid Entscheidung Produkt Heft Seite Wahl Begründung Frage Fragen Tabelle Skizze Mindmap Ergebnis Ergebnisse ' +
  'Formulierung Vorschlag Vorschläge Einschätzung Fazit Stichworte Stichwörter Liste Reihenfolge Rangliste Markierung Markierungen ' +
  'Gruppe Klasse Partnerin Partner Partnerperson Sicht Position Standpunkt Kriterien Kriterium Wörter Worten Sprache Abgabe Version Entwurf Fassung ' +
  'Lehrperson Arbeit Zusammenfassung Erklärung Bewertung Beurteilung Gedanken Idee Ideen Rolle Gegenüber Leserin Leser Publikum Name Urteil Position Forderung Forderungen Leserbrief Leserbriefs Bedürfnis Bedürfnisse Anpassung Anpassungen Alltag Ziel Ziele Arbeit Massstab Empfehlung Beschreibung Plakat Werk Geld Wunsch Wünsche Grenze').split(' '))

/** Personen aus dem Umfeld der Ich-Figur: auf S. 1 erfunden — «Ihr Bruder» meint fast immer den Fall. */
const FALL_PERSON = /^(Bruder|Bruders|Schwester|Vater|Vaters|Mutter|Eltern|Kollege|Kollegen|Kollegin|Berufsbildnerin|Berufsbildner|Berufsbildners|Chef|Chefs|Chefin|Vorgesetzte[nr]?|Ausbildnerin|Ausbildner|Vermieter|Vermieterin|Nachbar|Nachbarin|Freundin|Freund|Freundes|Grossmutter|Grossvater|Onkel|Tante|Mitbewohnerin|Mitbewohner|Trainer|Trainerin)$/
/** Dinge und Dokumente des Falls: gemeldet nur, wenn S. 1 (Text oder Zahlentabelle) sie nennt. Bewusst ohne
 *  Plan/Budget/Anliegen/Kauf/Rechnung: diese Wörter bezeichnen ebenso oft das eigene Produkt der Lernenden. */
const FALL_DING = /^(Fall|Falls|Plan|Plans|Offerte|Vertrag|Lehrvertrag|Arbeitsvertrag|Kaufvertrag|Police|Ferienplan|Lernplan|Garantieschein|Abo|Abonnement|Lohnabrechnung|Betrieb|Betriebs|Lehrbetrieb|Verein|Vereins|Unfall|Unfalls|Krankenkasse|Handy|Handys|Kopfhörer|Tablet|Rückblick|Sammelbestellung|Warenkorb|Shop|Shops|Bestellung|Haushalt|Wunschwoche|Übungstermin|Schwester)$/

/** Echte eigene Beispiele sind markiert (R-FALL). */
const EIGEN_MARKE = /aus Ihrem (Alltag|Leben|Umfeld)|Ihrem eigenen|Ihre eigene|Ihr eigene|Ihren eigenen|Ihres eigenen|in Ihrem Leben|bei Ihnen zu Hause|Ihre (eigenen )?Erfahrung/i

/** Wörter für Dokumente, die das Heft drucken müsste, wenn eine Frage darauf zeigt. */
const DOKWORT = /\b(?:im|in dem|in der|auf dem|auf der|laut|gemäss|aus dem|aus der|mit dem|mit der|nach dem|nach der|die|das|der|dem)\s+(Falldokument\w*|Fallblatt|Werkzeughilfe|Anleitung|Merkblatt|Formular|Checkliste|Beilage|Arbeitsblatt|Handout|Infoblatt|Dokument)\b/g

const WERKZEUG = /\b(KI|ChatGPT|Chatbot|Copilot|Gemini|App|Apps|Website|Webseite|Internetseite|Online-Rechner|Prämienrechner|Rechner|Suchmaschine|Google|geteilten Dokument|geteiltes Dokument)\b/
const WERKZEUG_TUN = /\b(probier\w*|frag\w*|nutz\w*|benutz\w*|öffne\w*|geben Sie|tippen Sie|kopier\w*|recherchier\w*|such\w*|schreib\w*|lade\w*|stell\w*)\b/i
/** Ausdrücklicher Zulassungs-/Ersatzhinweis: gilt für die ganze LF. */
const ZULASSUNG_LF = /zugelassen|zulässt|ohne Zugang|kein(en)? Zugang|ersatzweise|Ersatzquelle|ohne Werkzeug|wenn Ihre Schule/i
/** Im selben Satz genügt auch ein schwächerer Hinweis (Annahme, S. 1, fiktiv …). */
const ZULASSUNG = /zugelassen|zulässt|erlaubt|ohne Zugang|kein(en)? Zugang|falls|wenn Ihre Schule|wenn Sie keine|Ersatz|ersatzweise|Lehrperson|Annahme|im Fall|auf S\. 1|stellt .* bereit|fiktiv|erfunden|QR/i

// ---------------------------------------------------------------- Hilfen

function* strings(o, p = '') {
  if (typeof o === 'string') yield [p, o]
  else if (Array.isArray(o)) for (let i = 0; i < o.length; i++) yield* strings(o[i], `${p}[${i}]`)
  else if (o && typeof o === 'object') for (const [k, v] of Object.entries(o)) yield* strings(v, p ? `${p}.${k}` : k)
}

/** Pfade, die nie Lerntext sind oder nicht geprüft werden. */
const NICHT_LERNTEXT = /(^|\.)(knoten_ref|quelle_ref|quelle_stand|quelle|bloom|antwortform|nr|pol_typ|liefert|label|kern)$|(^|\.)(abschnitt|stimmen|fragen_stimmen|fragen_fundzeilen|fragen_fertig_wenn|fertig_wenn)(\.|\[|$)/
const IST_LOESUNG = /(^|\.)(loesung|beispiel_pol_\w+|erwartung\w*)(\.|\[|$)/

/** Zahlen als normalisierte Werte. Seiten, Kapitel, Absätze, LF-, Schritt- und Jahresangaben fallen weg. */
const ZAHL = /(\d{1,3}(?:['’]\d{3})+|\d+(?:[.,]\d+)?)/g
const VOR_REFERENZ = /(S\.|Seite|Seiten|Kap\.|Kapitel|Abs\.|Absatz|Absätze|LF|Schritt|Abb\.|Nr\.|Art\.|Zeile|Zeilen|R|SK|SM|T|Min\.|Minute|bis|–|-|Folie|Teil)\s*$/
/** Seitenlisten («S. 172 und 177–179», «S. 74, 76 und 77») als Ganzes entfernen. */
const SEITENLISTE = /(S\.|Seiten?|Kap\.|Abs\.)\s*\d+(?:[.,]\d+)*(?:\s*(?:[–\-,]|und|sowie|bis|bzw\.)\s*(?:S\.\s*)?\d+(?:[.,]\d+)*)*/g
function zahlen(text, alle = false, nurBetraege = false) {
  const out = []
  if (!alle) text = text.replace(SEITENLISTE, (m) => ' '.repeat(m.length))
  for (const m of text.matchAll(ZAHL)) {
    const roh = m[1]
    const vor = text.slice(Math.max(0, m.index - 12), m.index)
    const nach = text.slice(m.index + roh.length, m.index + roh.length + 3)
    const wert = Number(roh.replace(/['’]/g, '').replace(',', '.'))
    if (!Number.isFinite(wert)) continue
    if (!alle) {
      if (VOR_REFERENZ.test(vor)) continue
      if (/^[.:]\d/.test(nach) || /\d[.:]$/.test(vor)) continue // 4.2.1, 12.1, Zeitmarke 1:57
      const nachLang = text.slice(m.index + roh.length, m.index + roh.length + 8)
      if (/^\s*(Uhr|Min|Sek|s\b|W[öo]r|Zei|S[äa]t)/.test(nachLang) || /[×x÷]\s*$/.test(vor)) continue // 80 Wörter · × 100
      if (/^\s*[–-]\s*\d/.test(nachLang)) continue // Spanne 200–250 (Wortzahl o. ä.)
      if (wert >= 1800 && wert <= 2100 && !/['’]/.test(roh)) continue // Jahreszahlen
      // Beträge und Prozente immer; sonst nur Zahlen ab 13 (kleine Zahlen sind Mengenwörter des Auftrags).
      const betrag = /(CHF|Fr\.|Franken|€|\$)\s*$/.test(vor) || /^\s*(%|Prozent|Franken|CHF|Fr\.|Rp)/.test(nach)
      if (nurBetraege && !betrag) continue
      if (!betrag && wert < 13) continue
    }
    out.push({ roh, wert })
  }
  return out
}

function fallInventar(sit) {
  const teile = [sit.situation_text ?? '']
  for (const z of sit.zahlen_tabelle ?? []) teile.push(`${z?.label ?? ''} ${z?.wert ?? ''}`)
  return teile.join(' \n ')
}

function ladeQuelle(root, id) {
  const p = join(root, 'src/data/quellen', `${id}.json`)
  if (!existsSync(p)) return ''
  let karte
  try { karte = JSON.parse(readFileSync(p, 'utf8')) } catch { return '' }
  const teile = [...strings(karte)].map(([, s]) => s)
  // Volltext aus dem lokalen Archiv (nicht im Repo), wenn vorhanden: Quelle und Transkript.
  if (ARCHIV) {
    const ordner = join(ARCHIV, ...String(karte.archiv_ref || `${id}/gewaehlt`).split('/'))
    try {
      if (existsSync(ordner) && statSync(ordner).isDirectory()) {
        for (const f of readdirSync(ordner)) if (/\.(md|txt)$/i.test(f)) teile.push(readFileSync(join(ordner, f), 'utf8'))
      }
    } catch { /* Archiv fehlt: nur die Karte */ }
  }
  return teile.join(' \n ')
}

/** Werte, die als «im Inventar» gelten: die Zahl selbst und einfache Rechnungen daraus (Summe, Differenz, ×12, ÷12, ×2). */
function erweitere(werte) {
  const basis = [...werte]
  const s = new Set(basis.map((w) => +w.toFixed(2)))
  const add = (x) => { if (Number.isFinite(x)) s.add(+x.toFixed(2)) }
  for (const a of basis) { add(a * 12); add(a / 12); add(a * 2); add(a / 2); add(a * 52); add(a * 4) }
  if (basis.length <= 60) for (const a of basis) for (const b of basis) { add(a + b); add(Math.abs(a - b)); add(a * b); if (b) { add(a / b * 100); add(Math.round(a / b * 100)); add(Math.round(a / b * 1000) / 10) } }
  return s
}

// ---------------------------------------------------------------- Prüfung

/**
 * @param sit   geladene herausforderung_<L>.json
 * @param datei Dateiname für die Meldung
 * @param root  Repo-Wurzel (Quellenkarten)
 * @returns Liste `{ code, datei, pfad, text }`
 */
export function fallbezugWarnungen(sit, datei, root) {
  const w = []
  if (!sit || typeof sit !== 'object') return w
  const fall = fallInventar(sit)
  const fallKlein = fall.toLowerCase()
  const fallNomen = [...fall.matchAll(/\p{Lu}[\p{L}-]+/gu)].map((m) => m[0].replace(/(es|s)$/, '').toLowerCase())
  const fallMeins = [...fall.matchAll(/\b(?:mein|meine|meinen|meinem|meines|meiner)\s+(?:[a-zäöü]+e[nmrs]?\s+)?(\p{Lu}[\p{L}-]+)/gu)].map((m) => m[1].replace(/(es|s)$/, '').toLowerCase())

  // Inventar der Zahlen: S. 1, Zahlentabelle, Quellenkarten der Spuren, Beispielbild, Anlass-Kästen (sind gedruckt).
  const invText = [fall]
  for (const key of SPUR_KEYS) {
    const spur = sit.spuren?.[key]
    if (!spur) continue
    for (const q of spur.quellen ?? []) if (q?.ref) invText.push(ladeQuelle(root, q.ref))
    for (const lf of spur.leitfragen ?? []) if (typeof lf?.anlass === 'string') invText.push(lf.anlass)
    if (spur.kasten_s4) invText.push([...strings(spur.kasten_s4)].map(([, s]) => s).join(' '))
  }
  invText.push(...[...strings(sit.handlungsprodukt?.beispielbild ?? {})].map(([, s]) => s))
  // Zahlen im Lehrmittel kann das Skript nicht sehen: Sätze mit Kapitel-/Seitenverweis gelten als belegt (s. u.).
  const inventar = erweitere(zahlen(invText.join(' \n '), true).map((z) => z.wert))
  // Kern-LF (LF1/LF2) arbeiten ohne Quelle: dort zählt nur S. 1, Zahlentabelle und Beispielbild.
  const kernText = [fall, ...[...strings(sit.handlungsprodukt?.beispielbild ?? {})].map(([, x]) => x)].join(' \n ')
  const kernInventar = erweitere(zahlen(kernText, true).map((z) => z.wert))

  // Alle Leitfragen der Reihe nach (Kern, dann je Spur), damit frühere Lösungen ins Inventar wachsen.
  const reihen = SPUR_KEYS.filter((k) => sit.spuren?.[k]).map((k) => [
    ...(sit.leitfragen ?? []).map((lf, i) => [`leitfragen[${i}]`, lf]),
    ...(sit.spuren[k].leitfragen ?? []).map((lf, i) => [`spuren.${k}.leitfragen[${i}]`, lf]),
  ])
  if (!reihen.length) reihen.push((sit.leitfragen ?? []).map((lf, i) => [`leitfragen[${i}]`, lf]))

  const gemeldet = new Set()
  const melde = (code, pfad, text) => {
    const k = `${code}|${pfad}|${text}`
    if (gemeldet.has(k)) return
    gemeldet.add(k)
    w.push({ code, datei, pfad, text })
  }

  // Zusätzliche Lerntexte ausserhalb der Leitfragen (Intro, Schritte, Format).
  const extra = [
    ['leitfragen_intro', sit.leitfragen_intro],
    ...(sit.handlungsprodukt?.schritte ?? []).map((s, i) => [`handlungsprodukt.schritte[${i}].hint`, s?.hint]),
    ['handlungsprodukt.format_detail', sit.handlungsprodukt?.format_detail],
  ].filter(([, t]) => typeof t === 'string')

  for (const reihe of reihen) {
    const frueher = new Set(inventar)
    const frueherKern = new Set(kernInventar)
    for (const [basis, lf] of reihe) {
      const istKern = basis.startsWith('leitfragen[')
      if (lf.braucht !== undefined) {
        const liste = Array.isArray(lf.braucht) ? lf.braucht : [lf.braucht]
        liste.forEach((b, i) => {
          if (typeof b !== 'string' || !BRAUCHT_FORM.test(b.trim())) melde('WARN_LF_BRAUCHT_FORM', `${basis}.braucht[${i}]`, `${JSON.stringify(b)} — erlaubt: "S. 1", "LM S. n", "Quelle Abs. n" / "Quelle 1:20–2:05", "Glossar[: Begriff]", "LF n"`)
        })
      }
      if (!lf || typeof lf !== 'object') continue
      const lfText = [...strings(lf)].map(([, s]) => s).join(' \n ')
      const zugelassen = ZULASSUNG_LF.test(lfText)
      for (const [p, s] of strings(lf)) {
        if (NICHT_LERNTEXT.test(p)) continue
        if (/^anlass$/.test(p)) continue // Ich-Stimme des Falls, gedruckt
        const pfad = `${basis}.${p}`
        const loesung = IST_LOESUNG.test(p)
        if (!loesung && !/satzanfaenge/.test(p)) possessiv(s, pfad)
        zahlFremd(s, pfad, istKern ? frueherKern : frueher, loesung)
        if (!loesung) dokument(s, pfad)
        if (!loesung && !zugelassen) werkzeug(s, pfad)
      }
      // Was diese LF als Lösung liefert, darf die nächste verwenden.
      for (const z of zahlen([...strings(lf.loesung ?? {})].map(([, s]) => s).join(' '), true)) { frueher.add(+z.wert.toFixed(2)); frueherKern.add(+z.wert.toFixed(2)) }
    }
  }
  for (const [p, s] of extra) { possessiv(s, p); dokument(s, p); zahlFremd(s, p, inventar, false); if (!ZULASSUNG.test(s)) werkzeug(s, p) }

  return w

  function possessiv(s, pfad) {
    for (const m of s.matchAll(/\b(Ihr|Ihre|Ihren|Ihrem|Ihres|Ihrer)\s+((?:[a-zäöü]+e[nmrs]?\s+)?)(\p{Lu}[\p{L}-]+)/gu)) {
      const nomen = m[3]
      const satz = satzUm(s, m.index)
      if (EIGEN_MARKE.test(satz)) continue
      if (nomen === 'Fall' || nomen === 'Falls') continue // «Ihr Fall» = eigener Fall = S. 1 (Definition R-FALL)
      const person = FALL_PERSON.test(nomen) || /^Unfall(s)?$/.test(nomen) // ein Unfall der Lernenden ist nie gemeint
      const stamm = nomen.replace(/(es|s)$/, '').toLowerCase()
      // S. 1 spricht in der Ich-Form: «mein Plan» dort heisst «Ihr Plan» hier = Ding des Falls.
      const meins = !EIGENES.has(nomen) && stamm.length >= 4 && fallMeins.some((n) => n === stamm || n.endsWith(stamm))
      const ding = FALL_DING.test(nomen) && fallNomen.some((n) => n === stamm || n.endsWith(stamm))
      if (!person && !meins && !ding) continue
      melde('WARN_FALL_POSSESSIV', pfad, `«${m[0]}» — ${person ? 'Person oder Ereignis aus dem Fall' : meins ? `S. 1 sagt «mein…» dazu` : 'Ding aus S. 1'}: «… auf S. 1», «im Fall», «die Person im Fall» schreiben, oder ein eigenes Beispiel markieren («aus Ihrem Alltag»)`)
    }
  }

  function zahlFremd(s, pfad, erlaubt, loesung) {
    for (const z of zahlen(s, false, loesung)) {
      if (erlaubt.has(+z.wert.toFixed(2))) continue
      const satz = satzUm(s, s.indexOf(z.roh))
      if (/Annahme|z\.\s*B\.|zum Beispiel|etwa|Beispiel|anderer Zahl|Stand \d{4}/i.test(satz)) continue
      // In der Lösung belegt ein Kapitel-/Seiten-/Quellenverweis die Zahl (Lehrmittel liest das Skript nicht).
      // In der Frage nicht: dort muss die Zahl auf S. 1 oder in einer früheren Lösung stehen.
      if (loesung && /Kap\.|S\.\s*\d|Seite|Lehrmittel|Quelle|Abs\.|Grafik|Abb\.|Tabelle|Def\./.test(satz)) continue
      melde('WARN_FALL_ZAHL_FREMD', pfad, `«${z.roh}» in ${loesung ? 'der Lösung' : 'der Frage'} steht weder auf S. 1 noch in Zahlentabelle, Quellenkarte oder früherer Lösung — belegen (braucht[]) oder als «Annahme:» kennzeichnen`)
    }
  }

  function dokument(s, pfad) {
    for (const m of s.matchAll(DOKWORT)) {
      const wort = m[1]
      if (/^Dokument$/.test(wort) && !/geteilt|Fall/i.test(s)) continue
      if (fallKlein.includes(wort.toLowerCase())) continue
      if (/QR|Begleit|Lehrperson|Rollenkarte/.test(satzUm(s, m.index))) continue
      melde('WARN_FALL_DOKUMENT_FEHLT', pfad, `«${m[0]}» — das Heft druckt kein solches Dokument (S. 1 nennt es nicht). Material ausserhalb der 12 Seiten nur über Rollenkarten, Quellenkarte/QR-Seite oder Begleiter`)
    }
  }

  function werkzeug(s, pfad) {
    const m = WERKZEUG.exec(s)
    if (!m) return
    const satz = satzUm(s, m.index)
    if (!WERKZEUG_TUN.test(satz)) return
    if (ZULASSUNG.test(satz)) return
    melde('WARN_LF_WERKZEUG', pfad, `«${m[0]}» als Werkzeug ohne Zulassungs-/Ersatzhinweis («an Ihrer Schule zugelassen …, ohne Zugang: …»)`)
  }
}

function satzUm(s, i) {
  const a = Math.max(s.lastIndexOf('. ', i), s.lastIndexOf('? ', i), s.lastIndexOf('! ', i), s.lastIndexOf('\n', i))
  const ends = ['. ', '? ', '! ', '\n'].map((t) => s.indexOf(t, i)).filter((x) => x >= 0)
  const b = ends.length ? Math.min(...ends) + 1 : s.length
  return s.slice(a < 0 ? 0 : a, b)
}

/** R-INVENTAR: erlaubte Formen eines `braucht[]`-Eintrags (Form, nicht Inhalt). */
export const BRAUCHT_FORM = /^(S\. 1|LM S\. \d+(?:[–-]\d+)?|Quelle .+|Glossar(?:: .+)?|LF ?\d)$/
