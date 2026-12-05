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

/** Seiten des Dokuments: je Heft die Karten zu zweit, jedes Heft beginnt auf einer neuen Seite. */
export function rollenSeiten(hefte: { buchstabe: 'A' | 'B'; titel: string; karten: Rollenkarte[] }[]): { buchstabe: 'A' | 'B'; titel: string; karten: { karte: Rollenkarte; nr: number }[] }[] {
  const out: { buchstabe: 'A' | 'B'; titel: string; karten: { karte: Rollenkarte; nr: number }[] }[] = []
  for (const h of hefte) {
    for (let i = 0; i < h.karten.length; i += 2) {
      out.push({ buchstabe: h.buchstabe, titel: h.titel, karten: h.karten.slice(i, i + 2).map((karte, j) => ({ karte, nr: i + j + 1 })) })
    }
  }
  return out
}
