// Wörterspiel (/m/<ordner>/woerter): bereitet set.glossar einer Einheit für das
// Lernkarten-Spiel auf. Reine Server-Funktion, liest nur, schreibt nichts.
// Doku: docs/woerter-spiel.md
import { einheitById, loadEinheit } from './einheiten'

export type SpielSpur = 'ohne_medien' | 'mit_medien'

export type SpielBegriff = {
  id: string
  begriff: string
  definition: string
  /** null = Kern (gilt in beiden Spuren) */
  spur: SpielSpur | null
  /** Lückensätze (Lücke = Begriff): `glossar[].beispielsatz`, falls vorhanden (Vorrang, dann nur
   *  dieser), sonst Sätze aus dem Heft, in denen der Begriff vorkommt. */
  saetze: string[]
}

export type SpielDaten = {
  slug: string
  titel: string
  thema_nr: number | null
  spuren: SpielSpur[]
  begriffe: SpielBegriff[]
}

type GlossarRoh = { begriff?: string; definition?: string; spur?: string; heft?: string; beispielsatz?: string }

/**
 * Teilbäume, die keine Satzquelle sind: das Glossar selbst (sonst wäre die Lücke = Definition) und
 * Aufgaben, die Aussagen auf richtig/falsch prüfen (`stimmen`, `fragen_stimmen`, `aussagen`) — dort
 * stehen absichtlich Fehlvorstellungen («Ich sehe: Sie findet mich lästig.»).
 */
const KEINE_SATZQUELLE = new Set(['glossar', 'stimmen', 'fragen_stimmen', 'aussagen'])

/** Alle Texte eines geladenen Hefts einsammeln (rekursiv, nur Strings). */
function texte(x: unknown, out: string[] = []): string[] {
  if (typeof x === 'string') out.push(x)
  else if (Array.isArray(x)) x.forEach((v) => texte(v, out))
  else if (x && typeof x === 'object') {
    // Eine als falsch markierte Aussage («stimmt: false») ist nie ein Lückensatz.
    if ((x as any).stimmt === false || (x as any).loesung?.stimmt === false) return out
    for (const [k, v] of Object.entries(x)) {
      if (KEINE_SATZQUELLE.has(k)) continue
      texte(v, out)
    }
  }
  return out
}

function escapeRe(s: string) {
  return s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
}

/** Begriff als ganzes Wort (Unicode-Buchstabengrenzen, ohne Gross/Klein). */
function ganzesWort(begriff: string): RegExp {
  return new RegExp(`(^|[^\\p{L}])${escapeRe(begriff)}(?=[^\\p{L}]|$)`, 'iu')
}

function saetzeFuer(begriff: string, pool: string[], andere: string[]): string[] {
  const b = escapeRe(begriff)
  const re = ganzesWort(begriff)
  // Verneinter Begriff, auch mit bis zu fünf Wörtern dazwischen («keinen Anspruch auf Umtausch»,
  // «statt einer Rückfrage», «Deutung ist nicht …»):
  // als Lückensatz irreführend — das gesuchte Wort wäre gerade das Gegenbeispiel.
  const verneint = new RegExp(
    `(^|[^\\p{L}])(kein\\p{L}*|nicht|statt|anstatt|ohne|nie|niemals|weder)(\\s+[\\p{L}-]+,?){0,4}\\s+${b}(?=[^\\p{L}]|$)` +
      `|${b}\\s+(ist|sind|war|wäre)\\s+(nicht|kein\\p{L}*)(?=[^\\p{L}]|$)`,
    'iu',
  )
  const gefunden = new Set<string>()
  for (const t of pool) {
    const clean = t.replace(/[*_#>`]/g, '').replace(/\s+/g, ' ').trim()
    for (const s of clean.split(/(?<=[.!?])\s+/)) {
      if (s.length < 40 || s.length > 200) continue
      if (!/^[A-ZÄÖÜ«]/.test(s) || !/[.!?»]$/.test(s)) continue
      if (s.split(' ').length < 6) continue
      // Verweise, Abkürzungen, Klammern: kein guter Lückensatz
      if (/http|\(|\bLF\d|\bKN\b|\b(S|Abs|Nr|vgl|Kap|z\. B)\.$|\?|\bBild \d|…/.test(s)) continue
      if (!re.test(s)) continue
      if (verneint.test(s)) continue
      // Direkte Rede einer Figur kann eine Fehlvorstellung sein
      if (s.startsWith('«')) continue
      // «Begriff: …», «Ratgeber: …» — Etikette in einer Liste, kein Satz über den Begriff;
      // «a)», «b)» — Verweis auf eine Teilaufgabe
      if (/^[\p{L}-]+:/u.test(s) || /(^|\s)[a-e]\)/.test(s)) continue
      // Ein zweiter Glossarbegriff im Satz macht die Lücke mehrdeutig
      if (andere.some((a) => a.toLowerCase() !== begriff.toLowerCase() && s.toLowerCase().includes(a.toLowerCase()))) continue
      gefunden.add(s)
    }
  }
  return [...gefunden].slice(0, 4)
}

export function woerterSpielDaten(slug: string): SpielDaten | null {
  const entry = einheitById(slug)
  if (!entry) return null
  const basis = loadEinheit(slug)
  if (!basis) return null
  const glossar: GlossarRoh[] = Array.isArray((basis.set as any)?.glossar) ? (basis.set as any).glossar : []
  if (!glossar.length) return null

  // Satzquellen je Spur (Status wird bewusst nicht geprüft, wie die QR-Seite).
  const pools: Record<string, string[]> = {}
  for (const sp of ['ohne_medien', 'mit_medien'] as SpielSpur[]) {
    const e = loadEinheit(slug, { spur: sp })
    pools[sp] = e ? texte([e.hf_A, e.hf_B]) : []
  }
  const alle = [...pools.ohne_medien, ...pools.mit_medien]

  const alleBegriffe = glossar.map((g) => (g.begriff ?? '').trim()).filter(Boolean)
  const begriffe: SpielBegriff[] = []
  const gesehen = new Set<string>()
  glossar.forEach((g, i) => {
    const begriff = (g.begriff ?? '').trim()
    const definition = (g.definition ?? '').trim()
    if (!begriff || !definition) return
    const spur = g.spur === 'ohne_medien' || g.spur === 'mit_medien' ? g.spur : null
    const key = `${begriff.toLowerCase()}|${spur ?? ''}`
    if (gesehen.has(key)) return
    gesehen.add(key)
    // `beispielsatz` (optional, set.glossar) hat Vorrang vor der Suche im Heft — nur, wenn der
    // Begriff darin als ganzes Wort vorkommt (sonst gäbe es keine Lücke).
    const beispiel = (g.beispielsatz ?? '').trim()
    const beispielOk = !!beispiel && ganzesWort(begriff).test(beispiel)
    begriffe.push({
      id: `b${i}`,
      begriff,
      definition,
      spur,
      saetze: beispielOk ? [beispiel] : saetzeFuer(begriff, spur ? pools[spur] : alle, alleBegriffe),
    })
  })

  const spuren = (['ohne_medien', 'mit_medien'] as SpielSpur[]).filter((s) => begriffe.some((b) => b.spur === s))
  const set = basis.set as any
  return {
    slug,
    titel: set?.einheit_titel ?? (entry as any).titel ?? slug,
    thema_nr: typeof (entry as any).thema_nr === 'number' ? (entry as any).thema_nr : null,
    spuren,
    begriffe,
  }
}
