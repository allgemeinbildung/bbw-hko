#!/usr/bin/env node
/**
 * check-fakten.mjs — jede Rechts- oder Sachaussage im Text einer Einheit braucht eine
 * Zeile in fakten.json mit Urteil «belegt» (ENTSCHEIDE E38, references/belege.md §5).
 *
 *   node scripts/check-fakten.mjs <ordner> [<ordner> …]
 *   node scripts/check-fakten.mjs --v42                  # alle Einheiten im Format v4.2
 *   … --liste                                            # Arbeitsliste fürs Fakten-Audit: jede gefundene Aussage
 *                                                        # (Feld, Art, Umfeld bis 12 Wörter — eigener Text der Einheit)
 *   … --streng                                           # jede Einheit wie ein Entwurf: Befunde sind Fehler
 *   … --protokoll <datei>                                # Fassung ohne Treffertext
 *   … --heute JJJJ-MM-TT                                 # Stichtag für das Alter eines Abrufs (Vorgabe: heute)
 *   … --vor-audit                                        # erster Durchgang des Tors: Fehlt fakten.json, ist das
 *                                                        # kein Fehler, sondern der Hinweis «Audit steht aus»
 *   … --wurzel <ordner>                                  # anderer Baum statt dieses Repos (Gegenproben)
 *
 * Gesucht wird im sichtbaren Text: Hefte (Kern und beide Spuren), Lösungen, Auftragsbogen
 * und Glossar (set.json), KN, Begleiter und die Karten, die die Einheit führt. Gefunden
 * wird am Schriftbild (lib/aussagen.mjs): Gesetzeskürzel mit Artikel, «Stand …», Datum,
 * Betrag, Prozent, Frist, Menge, Abstimmungsergebnis. Was fall.json als Fallzahl führt,
 * ist keine Aussage über die Welt und braucht keine Zeile. In Beispielen mit erfundenem
 * Fall (Beispielbild, Beispiel einer Methodenkarte) zählen nur Artikel, Stand und Abstimmung.
 *
 * Keine Aussage über die Welt sind ausserdem (05.12.2026, eng gehalten): Niveaustufen 60/80/100 % im Begleiter
 * (Umfeld Grundanforderung, Vertiefung, Niveaubänder), Unterrichtszeit im Begleiter (Wochen, Stunden im Satz mit
 * Lektion, Lernende, Plenum …), eine Summe aus Fallzahlen im Begleiter («… + 2.80 = Fr. 40.80») und Fristen in den
 * Anleitungsfeldern einer Methodenkarte (schritte, fehler, merk). Funktion istAngabeDerLehrperson.
 * Urteil «nicht_belegbar» ist erlaubt, wenn das Feld die Aussage der Quelle zuschreibt («laut Lehrmittel S. 229»,
 * «laut Beitrag», «laut Artikel», «laut Video» …; RE_QUELLENAUSSAGE) oder als Fallüberlegung kennzeichnet.
 * Gelesen wird `<Quellenarchiv>/_pruefung/<ordner>/fakten.json` und `fall.json`.
 * Fehlt fakten.json, gibt es genau EINE Zeile («nicht auditiert») mit der Zahl der Aussagen.
 * Bei einer abgeleiteten Einheit (herkunft.json, E38 Stufe D) wird dazu die fakten.json der
 * Vorlage gelesen: Eine verwaiste Zeile, die dort wörtlich steht, ist übernommen.
 *
 * Codes:
 *   ERR_FAKTEN_FEHLT            fakten.json fehlt — die Aussagen der Einheit sind nicht geprüft.
 *   ERR_FAKTEN_UNLESBAR         fakten.json ist kein gültiges JSON.
 *   ERR_FAKTEN_SCHEMA           fakten.json verletzt scripts/schema/fakten.schema.json.
 *   ERR_FAKTEN_EINHEIT          `einheit` nennt einen anderen Ordner (kopierte Datei).
 *   ERR_FAKT_OHNE_ZEILE         Eine Aussage im Text hat keine Zeile in fakten.json.
 *   ERR_FAKT_ZEILE_VERWAIST     Eine Zeile nennt ein Feld, das es nicht gibt, oder ihr Wortlaut steht nicht mehr im Feld.
 *   ERR_FAKT_KOPIERT            Verwaiste Zeile, die wörtlich in der fakten.json der Vorlage steht: übernommener Beleg.
 *   ERR_FAKT_ABWEICHEND         Urteil «abweichend»: Die Primärquelle sagt etwas anderes.
 *   ERR_FAKT_NICHT_BELEGBAR     Urteil «nicht_belegbar», und die Stelle ist nicht als Fallüberlegung gekennzeichnet.
 *   WARN_FAKT_ABRUF_ALT         Der Abruf der Primärquelle ist älter als zwölf Monate.
 *   WARN_FAKT_QUELLE_NICHT_AMTLICH  Die Primärquelle ist ein Medium oder ein Lexikon, keine amtliche Stelle.
 *   HINWEIS_AUDIT_STEHT_AUS     Nur mit --vor-audit: fakten.json fehlt noch — das Fakten-Audit ist nicht gelaufen.
 *   HINWEIS_FALL_FEHLT          fall.json fehlt: Fallzahlen sind nicht ausgenommen, die Liste ist länger als nötig.
 *   HINWEIS_KEIN_V42            Die Einheit ist nicht im Format v4.2 — nichts zu prüfen.
 *
 * Exit 0  keine Fehler (Warnungen und Hinweise möglich)
 * Exit 1  mindestens ein Fehler
 * Exit 2  Aufruf falsch, oder das Quellenarchiv fehlt lokal — dann ist nichts «grün»
 *
 * Reines Node, keine Abhängigkeiten, ohne Netz, nur lesend (ausser --protokoll).
 */
import { aufruf, ladeEinheit, Bericht, schluss, textfelder, RE_FALLKENNZEICHEN, umfeld, datumVon } from './lib/pruefung.mjs'
import { archivWurzel, liesBelegDatei } from './lib/archiv.mjs'
import { ladeSchema, validiere } from './lib/schema.mjs'
import { findeAussagen, fallzahlen, fallzahlenFuer, istFallzahl, zahlWert, ARTEN } from './lib/aussagen.mjs'

const NAME = 'check-fakten'
const A = aufruf(NAME, 'node scripts/check-fakten.mjs <ordner>… | --v42  [--liste] [--streng] [--protokoll <datei>] [--heute JJJJ-MM-TT] [--vor-audit] [--wurzel <ordner>]', { heute: 'wert', 'vor-audit': 'flag' })
const VOR_AUDIT = !!A.opt['vor-audit']
const heute = A.opt.heute ? datumVon(A.opt.heute) : new Date()
if (!heute) { console.error(`${NAME}: --heute braucht JJJJ-MM-TT`); process.exit(2) }

const archiv = archivWurzel({ wurzel: A.wurzel })
const norm = (s) => String(s ?? '').normalize('NFKC').toLowerCase().replace(/[’']/g, "'").replace(/\s+/g, ' ').trim()
// Felder mit erfundenem Fall: Zahlen und Daten dort sind keine Aussagen über die Welt.
const ERFUNDEN = /(^|\.)beispielbild(\.|$)|(^|\.)beispiel(\[|$)|(^|\.)beispielzeile(\[|$)/
// Bewertungsregeln der Einheit («unter 60 %», «80 %», «mind. 3 Kriterien»): keine Aussagen über die Welt (03.11.2026).
const BEWERTUNG = /^rubrik_shared\.niveaubaender\[\d+\]\./
const NUR_IMMER = new Set(['artikel', 'stand', 'abstimmung'])
// Angaben der Lehrperson im Begleiter und Anleitungstexte der Methodenkarten sind keine Aussagen über die Welt (05.12.2026).
// Eng gehalten: nur diese Muster, nur im Begleiter bzw. in den Anleitungsfeldern (schritte, fehler, merk) einer Methodenkarte.
//  · Niveaustufen der Bewertung und Differenzierung («80 %», «100 %», «unter 60 %») im Umfeld von Grundanforderung, Vertiefung,
//    Niveaubändern oder «80 vs. 100»;
//  · Unterrichtszeit (Wochen, Stunden) im Umfeld von Lektion, Lernende, Plenum, Zeitplan, Unterricht, Zimmer, Block;
//  · eine Summe aus Fallzahlen («8.50 + 13.50 + 2.80 = Fr. 40.80») — Ergebnis einer Rechnung, keine Angabe über die Welt;
//  · Fristangaben in den Anleitungsfeldern einer Methodenkarte («auf einen Monat umrechnen»); Beispiele dort sind ohnehin ausgenommen.
const PLAN_NIVEAU = /Grundanforderung|Vertiefung|Niveau|80 vs\.? ?100|differenzieren/i
const PLAN_ZEIT = /Lektion|Lernende|Plenum|Zeitplan|Unterricht|Zimmer|\bBlock\b/i
const METHODEN_ANLEITUNG = /^methoden\/[^ ]+ › (?:schritte\[\d+\]|fehler|merk)$/
function istAngabeDerLehrperson(f, a) {
  const t = f.text
  const links = t.slice(Math.max(0, a.pos - 220), a.pos)
  const rechts = t.slice(a.pos + a.treffer.length, a.pos + a.treffer.length + 90)
  // Umfeld der Niveaustufe: 220 Zeichen davor, 90 danach (die Überschrift «80 vs. 100» bzw. «Niveaubänder:» steht davor).
  const fenster = links + a.treffer + rechts
  // Umfeld der Unterrichtszeit: nur der Satz, in dem der Treffer steht.
  const satz = links.split(/[.!?]\s|\n/).pop() + a.treffer + rechts.split(/[.!?](?:\s|$)|\n/)[0]
  if (f.datei === 'begleiter.md') {
    if (a.art === 'prozent' && [60, 80, 100].includes(zahlWert(a.treffer)) && PLAN_NIVEAU.test(fenster)) return true
    if (a.art === 'frist' && /Woche|Stunde/i.test(a.treffer) && PLAN_ZEIT.test(satz)) return true
    const davor = t.slice(Math.max(0, a.pos - 90), a.pos)
    if (a.art === 'betrag' && /\d\s*=\s*$/.test(davor) && /\+/.test(davor)) return true
  }
  if (f.datei.startsWith('methoden/') && a.art === 'frist' && METHODEN_ANLEITUNG.test(f.feld)) return true
  return false
}
// Zuschreibung an die Quelle («laut Lehrmittel S. 229», «laut Beitrag», «Schätzung im Beitrag»): gilt für Urteil «nicht_belegbar»
// zusätzlich zu den Kennzeichen der Fallüberlegung (RE_FALLKENNZEICHEN, sprache.md §7.4). Die Zahl steht dann als Aussage der Quelle da.
const RE_QUELLENAUSSAGE = /\blaut\s+(?:dem\s+|der\s+)?(?:Lehrmittel|Beitrag|Artikel|Video|Text|Coach|Studie|Firma|Direktion|Bericht)\b|\bSchätzung(?:en)?\s+(?:im|des|der)\s+(?:Beitrag|Artikel|Video|Text|Coach|Studie)\b|\bAussagen?\s+(?:der\s+Quelle|des\s+(?:Beitrags|Artikels|Videos|Textes))\b/i
const istGekennzeichnet = (text) => RE_FALLKENNZEICHEN.test(text) || RE_QUELLENAUSSAGE.test(text)
const RE_MEDIENZUSCHREIBUNG = /\blaut\s+(?:SRF|Medien|Beitrag|Artikel|Video)\b|\bSRF\b|Tagesschau|10 vor 10|Kassensturz/i
const NICHT_AMTLICH = /(^|\.)(wikipedia\.org|srf\.ch|nzz\.ch|tagesanzeiger\.ch|20min\.ch|blick\.ch|watson\.ch|beobachter\.ch|comparis\.ch|moneyland\.ch)$/

/** Alle Aussagen einer Einheit: [{ feld, datei, traeger, art, treffer, umfeld, text }]. */
function aussagenVon(E, fz) {
  const out = []
  for (const f of textfelder(E, { dossier: true })) {
    const erfunden = ERFUNDEN.test(f.pfad) || (f.datei === 'kn.json' && BEWERTUNG.test(f.pfad))
    const liste = fallzahlenFuer(fz, f.traeger)
    for (const a of findeAussagen(f.text)) {
      if (erfunden && !NUR_IMMER.has(a.art)) continue
      if (!NUR_IMMER.has(a.art) && liste.length && istFallzahl(a.treffer, liste)) continue
      if (!NUR_IMMER.has(a.art) && istAngabeDerLehrperson(f, a)) continue
      out.push({ feld: f.feld, datei: f.datei, traeger: f.traeger, art: a.art, treffer: a.treffer, umfeld: umfeld(f.text, a.pos, a.treffer.length), text: f.text })
    }
  }
  return out
}
const zaehle = (liste, k) => { const m = {}; for (const x of liste) m[x[k]] = (m[x[k]] ?? 0) + 1; return m }
const nachArt = (liste) => { const m = zaehle(liste, 'art'); return ARTEN.filter((a) => m[a]).map((a) => `${a} ${m[a]}`).join(' · ') || 'keine' }

function ladeFall(ordner) {
  if (!archiv.pfad) return { vorhanden: false, fz: fallzahlen(null) }
  const d = liesBelegDatei(archiv.pfad, ordner, 'fall')
  return { vorhanden: d.vorhanden && !d.fehler, fz: fallzahlen(d.vorhanden && !d.fehler ? d.daten : null) }
}

if (A.liste) {
  let summe = 0
  for (const o of A.ordner) {
    const E = ladeEinheit(A.wurzel, o)
    const fall = ladeFall(o)
    const liste = aussagenVon(E, fall.fz)
    summe += liste.length
    console.log(`${o} — ${liste.length} Aussagen (${nachArt(liste)})${fall.vorhanden ? '' : ' · ohne fall.json: Fallzahlen nicht ausgenommen'}`)
    console.log(`  je Datei: ${Object.entries(zaehle(liste, 'datei')).map(([k, v]) => `${k} ${v}`).join(' · ')}`)
    for (const a of liste) console.log(`  ${a.art.padEnd(10)} ${a.feld}\n             «${a.umfeld}»`)
    console.log('')
  }
  console.log(`${summe} Aussagen in ${A.ordner.length} Einheit(en).`)
  process.exit(0)
}

if (!archiv.pfad) {
  console.log(`${NAME} — ${A.ordner.length} Einheit(en)\n  HINWEIS Quellenarchiv fehlt lokal (${archiv.grund}) — Fakten NICHT geprüft.\n\nNICHT GEPRUEFT — ohne Archiv gibt es keine fakten.json.`)
  process.exit(2)
}

const berichte = []
for (const ordner of A.ordner) {
  const E = ladeEinheit(A.wurzel, ordner)
  const B = new Bericht(NAME, E, { streng: A.streng })
  berichte.push(B)
  if (!E.v42) { B.hinweis('HINWEIS_KEIN_V42', ordner, 'kein Heft im Format heft_8page_v42 — nichts zu prüfen'); continue }
  const rel = `_pruefung/${ordner}`
  const fall = ladeFall(ordner)
  const liste = aussagenVon(E, fall.fz)
  const datei = liesBelegDatei(archiv.pfad, ordner, 'fakten')
  if (!datei.vorhanden) {
    if (VOR_AUDIT) B.hinweis('HINWEIS_AUDIT_STEHT_AUS', `${rel}/fakten.json`, `Audit steht aus: ${liste.length} Aussagen noch ohne Beleg (erster Durchgang, --vor-audit)`)
    else B.fehler('ERR_FAKTEN_FEHLT', `${rel}/fakten.json`, `nicht auditiert: ${liste.length} Aussagen ohne Beleg (${nachArt(liste)})${fall.vorhanden ? '' : ' — ohne fall.json gezählt'}`)
    continue
  }
  if (datei.fehler) { B.fehler('ERR_FAKTEN_UNLESBAR', `${rel}/fakten.json`, 'kein gültiges JSON'); continue }
  if (!fall.vorhanden) B.hinweis('HINWEIS_FALL_FEHLT', `${rel}/fall.json`, 'fehlt — Fallzahlen sind nicht ausgenommen')

  const v = validiere(ladeSchema('fakten'), datei.daten)
  for (const x of v.slice(0, 12)) B.fehler('ERR_FAKTEN_SCHEMA', `${rel}/fakten.json`, x)
  if (datei.daten.einheit !== ordner) B.fehler('ERR_FAKTEN_EINHEIT', `${rel}/fakten.json › einheit`, `«${datei.daten.einheit}» — die Datei gehört nicht zu dieser Einheit`)
  const zeilen = (Array.isArray(datei.daten.zeilen) ? datei.daten.zeilen : []).filter((z) => z && typeof z === 'object')

  const felder = new Map(textfelder(E, { dossier: true }).map((f) => [f.feld, f]))
  const begleiterTexte = [...felder.values()].filter((f) => f.datei === 'begleiter.md')
  /** Felder, in denen der Wortlaut einer Zeile wirklich steht. Im Begleiter zählt jeder Absatz (die Zählung verschiebt sich mit jeder Änderung). */
  const orte = (z) => {
    const w = norm(z.wortlaut_im_heft)
    const out = []
    for (const name of [z.feld, ...(Array.isArray(z.auch_in) ? z.auch_in : [])]) {
      if (typeof name !== 'string') continue
      if (name.startsWith('begleiter.md')) out.push(...begleiterTexte.filter((f) => norm(f.text).includes(w)).map((f) => f.feld))
      else if (felder.has(name) && norm(felder.get(name).text).includes(w)) out.push(name)
    }
    return out
  }
  // Abgeleitete Einheit: Wortlaute der Faktenzeilen der Vorlage — eine verwaiste Zeile, die dort steht, ist kopiert.
  const herkunft = liesBelegDatei(archiv.pfad, ordner, 'herkunft')
  const vorlage = herkunft.vorhanden && !herkunft.fehler && typeof herkunft.daten?.abgeleitet_von === 'string' && herkunft.daten.abgeleitet_von !== ordner ? herkunft.daten.abgeleitet_von : null
  const vf = vorlage ? liesBelegDatei(archiv.pfad, vorlage, 'fakten') : null
  const vorlageWortlaute = new Set(vf?.vorhanden && !vf.fehler ? (vf.daten?.zeilen ?? []).map((z) => norm(z?.wortlaut_im_heft)).filter(Boolean) : [])
  const zeilenOrte = zeilen.map((z) => ({ z, orte: new Set(orte(z)), w: norm(z.wortlaut_im_heft) }))

  for (const [i, { z, orte: o }] of zeilenOrte.entries()) {
    const wo = typeof z.feld === 'string' ? z.feld : `${rel}/fakten.json › zeilen[${i}]`
    const gemeint = [z.feld, ...(Array.isArray(z.auch_in) ? z.auch_in : [])].filter((x) => typeof x === 'string')
    for (const name of gemeint) {
      const da = name.startsWith('begleiter.md') ? [...o].some((x) => x.startsWith('begleiter.md')) : o.has(name)
      if (!da && vorlageWortlaute.has(norm(z.wortlaut_im_heft))) B.fehler('ERR_FAKT_KOPIERT', name, `Zeile ${i + 1}: der Wortlaut steht hier nicht, aber in der fakten.json der Vorlage ${vorlage} — übernommene Zeile, die Aussage selbst prüfen`)
      else if (!da) B.fehler('ERR_FAKT_ZEILE_VERWAIST', name, `Zeile ${i + 1}: ${name.startsWith('begleiter.md') || felder.has(name) ? 'der Wortlaut der Zeile steht nicht (mehr) im Feld — neu prüfen' : 'dieses Feld gibt es nicht'}`)
    }
    if (z.urteil === 'abweichend') B.fehler('ERR_FAKT_ABWEICHEND', wo, `Zeile ${i + 1}: Urteil «abweichend» (Art ${z.art ?? '—'}, Abruf ${z.abgerufen_am ?? '—'})`, z.wortlaut_im_heft ? `· «${z.wortlaut_im_heft}»` : '')
    if (z.urteil === 'nicht_belegbar') {
      const gekennzeichnet = [...o].some((name) => istGekennzeichnet(felder.get(name)?.text ?? ''))
      if (!gekennzeichnet) B.fehler('ERR_FAKT_NICHT_BELEGBAR', wo, `Zeile ${i + 1}: Urteil «nicht_belegbar», und das Feld kennzeichnet die Aussage nicht als Fallüberlegung, Annahme oder Aussage der Quelle («laut Lehrmittel S. …», «laut Beitrag»)`, z.wortlaut_im_heft ? `· «${z.wortlaut_im_heft}»` : '')
    }
    const abruf = datumVon(z.abgerufen_am)
    if (abruf && heute - abruf > 366 * 86400000) B.warnung('WARN_FAKT_ABRUF_ALT', wo, `Zeile ${i + 1}: Abruf ${z.abgerufen_am} ist älter als zwölf Monate`)
    let host = ''
    try { host = z.primaerquelle ? new URL(z.primaerquelle).hostname.replace(/^www\./, '') : '' } catch { /* Schema meldet es */ }
    // Ausnahme (Pietro 05.12.2026): Stand-/Datumsangaben von SRF und anderen Medien brauchen keine amtliche Quelle,
    // wenn das Feld sie dem Medium zuschreibt («laut SRF», «laut Medien», «laut Beitrag», Sendungsname).
    const medienDatum = (z.art === 'stand' || z.art === 'datum' || z.art === 'frist') && [...o].some((name) => RE_MEDIENZUSCHREIBUNG.test(felder.get(name)?.text ?? ''))
    if (host && NICHT_AMTLICH.test(host) && !medienDatum) B.warnung('WARN_FAKT_QUELLE_NICHT_AMTLICH', wo, `Zeile ${i + 1}: Primärquelle ${host} ist keine amtliche Stelle`)
  }

  // Jede gefundene Aussage braucht eine Zeile, deren Wortlaut im selben Feld steht und den Treffer enthält.
  for (const a of liste) {
    const t = norm(a.treffer)
    const hat = zeilenOrte.some(({ orte: o, w }) => w.includes(t) && o.has(a.feld))
    if (!hat) B.fehler('ERR_FAKT_OHNE_ZEILE', a.feld, `Aussage der Art ${a.art} ohne Zeile in fakten.json`, `· «${a.umfeld}»`)
  }
}
schluss(NAME, berichte, { protokoll: A.protokoll, vorspann: [`  Archiv ${archiv.pfad}`] })
