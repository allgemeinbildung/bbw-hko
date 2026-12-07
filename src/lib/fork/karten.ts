/**
 * «Meine Fassung» — Methodenkarten für den Server: was eine Karte auf ihrer Seite druckt,
 * und welche Karten zur Wahl stehen. Liest die Kartei.
 */
import { alleMethodenKarten, resolveMethoden } from '../einheiten/methoden'
import { karteInhalt } from '../einheiten/v42-profil'
import type { MethodeRef } from '../einheiten/types'

export interface KartenAnsicht { name: string; fuer?: string; schritte: string[]; kurz_beispiel?: string; fehler?: string; merk?: string; tun?: string; [k: string]: unknown }

/** `platz`: letzter Teil des Pfads (`lf1` … `produkt`) — bestimmt, wie viel die Seite druckt. */
export function kartenAnsicht(ref: MethodeRef, platz: string): KartenAnsicht | null {
  let [m] = resolveMethoden([ref])
  if (!m?.kurz) return null
  if (ref.kurz_beispiel) m = { ...m, kurz: { ...m.kurz, beispiel: ref.kurz_beispiel }, beispiel: [ref.kurz_beispiel] }
  const k = karteInhalt(m, platz === 'produkt' ? 'voll' : platz === 'lf2' ? 'mittel' : 'knapp')
  if (!k) return null
  return { name: k.name, fuer: k.fuer, schritte: k.schritte, kurz_beispiel: k.beispiel.join(' ') || undefined, fehler: k.fehler, merk: k.merk, tun: k.tun }
}

export const kartenWahl = (): { id: string; name: string; fuer?: string }[] =>
  alleMethodenKarten().filter((k) => k.kurz).map((k) => ({ id: k.id, name: k.name, fuer: k.fuer }))
export const kartenRefs = (): Set<string> => new Set(kartenWahl().map((k) => k.id))
