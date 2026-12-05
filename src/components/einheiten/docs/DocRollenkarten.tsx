import type { CSSProperties } from 'react'
import { A4Page, SectionHead, sitColors } from './chrome'
import { ROLLEN_FELDER, ROLLEN_SATZANFAENGE, rollenSeiten, rollenVon } from '../../../lib/einheiten/rollen'
import type { Rollenkarte, SituationJson } from '../../../lib/einheiten/types'

/**
 * Rollenkarten (Entscheid Pietro 05.12.2026): Material für das Gegenüber bei interaktiven
 * Produkten — A4, zwei Karten je Seite zum Ausschneiden, je Heft ab einer neuen Seite. Gilt in
 * beiden Spuren. Spiegel in src/lib/einheiten/docx-rollenkarten-v42.ts (Word).
 *
 * Schnittlinie gestrichelt, Feldfragen fett — Kontur statt Farbe (Schwarz-Weiss-Kopie).
 * Alle Abstände inline: das Stylesheet der Hefte bleibt unberührt.
 */

export const ROLLEN_DOC_CODE = 'ROLLENKARTEN'

export interface DocRollenkartenProps {
  hefte: { buchstabe: 'A' | 'B'; sit: SituationJson | null | undefined }[]
  abteilung?: string
}

const KARTE: CSSProperties = {
  border: '1.2px dashed var(--ink, #222)', borderRadius: '3mm', padding: '5mm 6mm 4mm', height: '108mm', boxSizing: 'border-box',
  display: 'flex', flexDirection: 'column', gap: '2.2mm', position: 'relative', overflow: 'hidden',
}

function Karte({ karte, buchstabe, nr }: { karte: Rollenkarte; buchstabe: string; nr: number }) {
  const satz = (karte.satzanfaenge || []).filter(Boolean).slice(0, 2)
  return (
    <section className="v42-rollenkarte" style={KARTE}>
      <span aria-hidden="true" style={{ position: 'absolute', top: '-1mm', right: '4mm', fontSize: '11pt', background: 'var(--paper, #fff)', padding: '0 1mm' }}>✂</span>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1.5px solid var(--sit-akzent, #222)', paddingBottom: '1.5mm' }}>
        <strong style={{ fontSize: '15pt', lineHeight: 1.2 }}>{karte.rolle}</strong>
        <span style={{ fontSize: '8.5pt', fontFamily: 'Consolas, monospace', letterSpacing: '.04em' }}>HEFT {buchstabe} · KARTE {nr}</span>
      </div>
      {ROLLEN_FELDER.map((f) => (
        <div key={f.key} style={{ fontSize: '11pt', lineHeight: 1.38 }}>
          <div style={{ fontWeight: 700, fontSize: '10pt' }}>{f.frage}</div>
          <div>{karte[f.key]}</div>
        </div>
      ))}
      {satz.length > 0 && (
        <div style={{ marginTop: 'auto', borderTop: '0.8px solid var(--rule, #999)', paddingTop: '1.8mm', fontSize: '11pt' }}>
          <div style={{ fontWeight: 700, fontSize: '10pt' }}>{ROLLEN_SATZANFAENGE}</div>
          {satz.map((s, i) => <div key={i} style={{ fontStyle: 'italic' }}>«{s}»</div>)}
        </div>
      )}
    </section>
  )
}

export function DocRollenkarten({ hefte, abteilung }: DocRollenkartenProps) {
  const mit = hefte.map((h) => ({ ...h, karten: rollenVon(h.sit), titel: h.sit?.titel ?? '' })).filter((h) => h.karten.length)
  if (!mit.length) return null
  const seiten = rollenSeiten(mit)
  const sitVon = (L: string) => mit.find((h) => h.buchstabe === L)?.sit ?? null
  return (
    <div className="v42-rollenkarten">
      {seiten.map((s, i) => (
        <div key={i} style={sitColors(sitVon(s.buchstabe))}>
          <A4Page sit={s.buchstabe} abteilung={abteilung} docCode={ROLLEN_DOC_CODE} docTitel={`Rollenkarten · Heft ${s.buchstabe}`} sitLetter={s.buchstabe} pageNum={i + 1} pageTotal={seiten.length}>
            <div className="a4-page-body v42-rollen-seite">
              <SectionHead num={s.buchstabe}>Rollenkarten · {s.titel}</SectionHead>
              <p style={{ margin: '0 0 3mm', fontSize: '9.5pt' }}>
                Ausschneiden und verteilen. Lesen Sie nur Ihre eigene Karte. Verraten Sie Ihrem Gegenüber nicht, was darauf steht.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '5mm' }}>
                {s.karten.map(({ karte, nr }) => <Karte key={nr} karte={karte} buchstabe={s.buchstabe} nr={nr} />)}
              </div>
            </div>
          </A4Page>
        </div>
      ))}
    </div>
  )
}
