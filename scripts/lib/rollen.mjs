// rollen.mjs — Rollenkarten (Entscheid Pietro 05.12.2026): Heuristik «interaktives Produkt» und
// Formprüfung von `handlungsprodukt.rollen[]`. Geteilt von check-v42.mjs (WARN_V42_ROLLEN_FEHLEN,
// ERR_V42_ROLLEN) und rollenkarten-rollout.mjs (Rollout-Liste docs/heft-12/rollenkarten-rollout.md).

/**
 * Interaktiv = das Produkt entsteht mit einem Gegenüber, das eine Rolle spielt oder antwortet.
 * Gelesen werden nur `format` und `format_detail`. Absichtlich grob: lieber eine Warnung zu viel
 * als ein Gespräch ohne Material für die Gegenseite.
 */
export const INTERAKTIV = /gespräch|interview|diskussion|debatte|rollenspiel|gegenrolle|aus der gegenrolle|verhandl|podium|zu zweit|zu dritt|zu viert|partnerperson|rollen tauschen|rollenwechsel/i

/** Erstes Trefferwort oder `null`. */
export function interaktivTreffer(hp) {
  const text = [hp?.format, hp?.format_detail].filter((x) => typeof x === 'string').join(' · ')
  const m = INTERAKTIV.exec(text)
  return m ? m[0] : null
}

export const ROLLEN_TEXTFELDER = ['rolle', 'wer_bin_ich', 'was_weiss_ich', 'was_will_ich', 'wann_gebe_ich_nach']
/** Höchstlängen in Zeichen: die Karte ist 108 mm hoch, zwei je A4-Seite. */
export const ROLLEN_MAX = { rolle: 32, wer_bin_ich: 160, was_weiss_ich: 220, was_will_ich: 160, wann_gebe_ich_nach: 140, satzanfang: 60, haltung: 110, start_satz: 110, stolperstein: 110 }
/** Optionale Spielhilfe (05.12.2026, «So spielen Sie Ihre Rolle»): `haltung`, `start_satz` (Text), `stolpersteine` (1–2 Texte). */
export const ROLLEN_OPTIONAL = ['haltung', 'start_satz', 'stolpersteine']

/** Formfehler als Liste `{ pfad, ist, soll }`; leer = in Ordnung. Fehlt das Feld, gibt es keinen Fehler. */
export function rollenFormfehler(rollen) {
  if (rollen === undefined) return []
  const fehler = []
  const istText = (s) => typeof s === 'string' && s.trim() !== ''
  if (!Array.isArray(rollen)) return [{ pfad: 'handlungsprodukt.rollen', ist: typeof rollen, soll: 'Liste von 2–4 Karten' }]
  if (rollen.length < 2 || rollen.length > 4) fehler.push({ pfad: 'handlungsprodukt.rollen', ist: `${rollen.length} Karten`, soll: '2–4 Karten' })
  rollen.forEach((k, i) => {
    const p = `handlungsprodukt.rollen[${i}]`
    if (!k || typeof k !== 'object') { fehler.push({ pfad: p, ist: JSON.stringify(k), soll: 'Objekt' }); return }
    for (const f of ROLLEN_TEXTFELDER) if (!istText(k[f])) fehler.push({ pfad: `${p}.${f}`, ist: k[f] === undefined ? 'fehlt' : JSON.stringify(k[f]), soll: 'Text' })
    if (!Array.isArray(k.satzanfaenge) || k.satzanfaenge.length !== 2 || !k.satzanfaenge.every(istText)) {
      fehler.push({ pfad: `${p}.satzanfaenge`, ist: JSON.stringify(k.satzanfaenge ?? 'fehlt'), soll: 'genau 2 Satzanfänge (Text)' })
    }
    for (const f of ['haltung', 'start_satz']) if (k[f] !== undefined && !istText(k[f])) fehler.push({ pfad: `${p}.${f}`, ist: JSON.stringify(k[f]), soll: 'Text (optional)' })
    if (k.stolpersteine !== undefined && (!Array.isArray(k.stolpersteine) || k.stolpersteine.length < 1 || k.stolpersteine.length > 2 || !k.stolpersteine.every(istText))) {
      fehler.push({ pfad: `${p}.stolpersteine`, ist: JSON.stringify(k.stolpersteine), soll: '1–2 Texte (optional)' })
    }
    const erlaubt = new Set([...ROLLEN_TEXTFELDER, 'satzanfaenge', ...ROLLEN_OPTIONAL])
    for (const f of Object.keys(k)) if (!erlaubt.has(f)) fehler.push({ pfad: `${p}.${f}`, ist: 'unbekanntes Feld', soll: [...erlaubt].join(' · ') })
  })
  return fehler
}
