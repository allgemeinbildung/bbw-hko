import type { Rollenkarte, SituationJson } from './types'

/**
 * Rollenkarten (Entscheid Pietro 05.12.2026) — eine Quelle für Dokument «Rollenkarten» (HTML und
 * Word), QR-Seite `/m/<ordner>`, Zeile im Auftrag (Heft 12 S. 8) und Folie «Rollen verteilen».
 * Daten: `handlungsprodukt.rollen[]` der Herausforderung, gilt für beide Spuren.
 */

/** Die vier Felder einer Karte in fester Folge, mit der Frage, die Lernende auf der Karte lesen. */
export const ROLLEN_FELDER: { key: keyof Pick<Rollenkarte, 'wer_bin_ich' | 'was_weiss_ich' | 'was_will_ich' | 'wann_gebe_ich_nach'>; frage: string }[] = [
  { key: 'wer_bin_ich', frage: 'Wer bin ich?' },
  { key: 'was_weiss_ich', frage: 'Was weiss ich?' },
  { key: 'was_will_ich', frage: 'Was will ich?' },
  { key: 'wann_gebe_ich_nach', frage: 'Wann gebe ich nach?' },
]

export const ROLLEN_SATZANFAENGE = 'So kann ich anfangen'

/** Überschrift des Spielhilfe-Blocks auf Karte und Rollenseite. */
export const ROLLEN_SPIELHILFE = 'So spielen Sie Ihre Rolle'

/** Allgemeine Spielregeln — gleich für jede Rolle (B1, Sie-Form). */
export const ROLLEN_REGELN: string[] = [
  'Bleiben Sie in Ihrer Rolle, auch wenn jemand lacht.',
  'Lesen Sie die Karte nicht vor. Sagen Sie es mit eigenen Worten.',
  'Fragen Sie nach, wenn Sie etwas nicht verstehen.',
  'Geben Sie nicht sofort nach. Nennen Sie zuerst Ihr Anliegen.',
  'Eine kurze Pause ist in Ordnung.',
  'Nach dem Tausch: Was war in dieser Rolle schwer?',
]

/** Rollenspezifische Spielhilfe der Karte (nur vorhandene optionale Felder). */
export function rollenHilfe(k: Rollenkarte): { haltung: string; start: string; stolpersteine: string[] } {
  const t = (s: unknown) => (typeof s === 'string' ? s.trim() : '')
  return {
    haltung: t(k.haltung),
    start: t(k.start_satz),
    stolpersteine: (Array.isArray(k.stolpersteine) ? k.stolpersteine : []).map(t).filter(Boolean).slice(0, 2),
  }
}

/** Adresse der Rollenseite: `/m/<ordner>/rolle/<heft>-<n>`, z. B. `b-1` (n ab 1). */
export const rolleSchluessel = (buchstabe: 'A' | 'B' | 'a' | 'b', nr: number) => `${buchstabe.toLowerCase()}-${nr}`
export function rollePfad(ordner: string, buchstabe: 'A' | 'B' | 'a' | 'b', nr: number): string {
  return `/m/${ordner}/rolle/${rolleSchluessel(buchstabe, nr)}`
}
/** `b-1` → `{ anker: 'b', index: 0 }`, sonst null. */
export function rolleAusSchluessel(s: string): { anker: 'a' | 'b'; index: number } | null {
  const m = /^([ab])-([1-4])$/.exec(s)
  return m ? { anker: m[1] as 'a' | 'b', index: +m[2] - 1 } : null
}

/** Vollständige Karten eines Hefts (Titel vorhanden), sonst leere Liste. */
export function rollenVon(sit: SituationJson | null | undefined): Rollenkarte[] {
  const r = sit?.handlungsprodukt?.rollen
  return Array.isArray(r) ? r.filter((k) => k && typeof k.rolle === 'string' && k.rolle.trim()) : []
}

/**
 * Zeile im Auftrag (Heft 12 S. 8): wo die Lernenden ihre Karte finden. Nur die Medien-Spur hat
 * einen QR-Code im Heft — die Spur ohne Medien verweist allein auf das Blatt der Lehrperson.
 */
export function rollenZeile(sit: SituationJson, qrSeite: number): string {
  return sit.spur === 'mit_medien'
    ? `Ihre Rollenkarte: QR-Code auf S. ${qrSeite} («Ihre Rolle») oder Blatt der Lehrperson.`
    : 'Ihre Rollenkarte: Blatt der Lehrperson.'
}

/** Seiten des Dokuments: je Heft die Karten zu zweit (je Karte eine halbe A4-Seite), jedes Heft beginnt auf einer neuen Seite. */
export function rollenSeiten(hefte: { buchstabe: 'A' | 'B'; titel: string; karten: Rollenkarte[] }[]): { buchstabe: 'A' | 'B'; titel: string; karten: { karte: Rollenkarte; nr: number }[] }[] {
  const out: { buchstabe: 'A' | 'B'; titel: string; karten: { karte: Rollenkarte; nr: number }[] }[] = []
  for (const h of hefte) {
    for (let i = 0; i < h.karten.length; i += 2) {
      out.push({ buchstabe: h.buchstabe, titel: h.titel, karten: h.karten.slice(i, i + 2).map((karte, j) => ({ karte, nr: i + j + 1 })) })
    }
  }
  return out
}
