import type { CSSProperties } from 'react'
import { A4Page, sitColors } from './chrome'
import { ROLLEN_FELDER, ROLLEN_REGELN, ROLLEN_SATZANFAENGE, ROLLEN_SPIELHILFE, rollenHilfe, rollenSeiten, rollenVon } from '../../../lib/einheiten/rollen'
import type { Rollenkarte, SituationJson } from '../../../lib/einheiten/types'

/**
 * Rollenkarten (Entscheid Pietro 05.12.2026): Material für das Gegenüber bei interaktiven
 * Produkten — A4, jede Karte auf einer eigenen halben Seite zum Ausschneiden, je Heft ab einer
 * neuen Seite. Gilt in beiden Spuren. Spiegel in src/lib/einheiten/docx-rollenkarten-v42.ts (Word).
 *
 * Jede Karte trägt links die vier Felder, rechts «So spielen Sie Ihre Rolle» (Haltung, erster Satz,
 * Satzanfänge, Stolpersteine) und unten die allgemeinen Spielregeln — die Lernenden halten nur
 * ihre eigene Hälfte in der Hand.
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
  border: '1.2px dashed var(--ink, #222)', borderRadius: '3mm', padding: '4mm 5mm 3.5mm', flex: '1 1 0', minHeight: 0, boxSizing: 'border-box',
  display: 'flex', flexDirection: 'column', gap: '2mm', position: 'relative', overflow: 'hidden',
}
const ETIKETT: CSSProperties = { fontWeight: 700, fontSize: '9pt' }

function Karte({ karte, buchstabe, nr }: { karte: Rollenkarte; buchstabe: string; nr: number }) {
  const satz = (karte.satzanfaenge || []).filter(Boolean).slice(0, 2)
  const hilfe = rollenHilfe(karte)
  return (
    <section className="v42-rollenkarte" style={KARTE}>
      <span aria-hidden="true" style={{ position: 'absolute', top: '-1mm', right: '4mm', fontSize: '11pt', background: 'var(--paper, #fff)', padding: '0 1mm' }}>✂</span>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', borderBottom: '1.5px solid var(--sit-akzent, #222)', paddingBottom: '1.2mm' }}>
        <strong style={{ fontSize: '14pt', lineHeight: 1.2 }}>{karte.rolle}</strong>
        <span style={{ fontSize: '8pt', fontFamily: 'Consolas, monospace', letterSpacing: '.04em' }}>HEFT {buchstabe} · KARTE {nr}</span>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1.15fr 1fr', gap: '5mm', flex: '1 1 auto', minHeight: 0 }}>
        <div style={{ display: 'flex', flexDirection: 'column', gap: '1.6mm' }}>
          {ROLLEN_FELDER.map((f) => (
            <div key={f.key} style={{ fontSize: '10pt', lineHeight: 1.32 }}>
              <div style={ETIKETT}>{f.frage}</div>
              <div>{karte[f.key]}</div>
            </div>
          ))}
        </div>
        <div style={{ borderLeft: '0.8px solid var(--rule, #999)', paddingLeft: '4mm', display: 'flex', flexDirection: 'column', gap: '1.6mm', fontSize: '9.5pt', lineHeight: 1.3 }}>
          <div style={{ fontWeight: 700, fontSize: '10pt' }}>{ROLLEN_SPIELHILFE}</div>
          {hilfe.haltung && <div><span style={ETIKETT}>So trete ich auf: </span>{hilfe.haltung}</div>}
          {hilfe.start && <div><div style={ETIKETT}>Mein erster Satz</div><div style={{ fontStyle: 'italic' }}>«{hilfe.start}»</div></div>}
          {satz.length > 0 && (
            <div>
              <div style={ETIKETT}>{ROLLEN_SATZANFAENGE}</div>
              {satz.map((s, i) => <div key={i} style={{ fontStyle: 'italic' }}>«{s}»</div>)}
            </div>
          )}
          {hilfe.stolpersteine.length > 0 && (
            <div>
              <div style={ETIKETT}>Passen Sie auf</div>
              {hilfe.stolpersteine.map((s, i) => <div key={i}>– {s}</div>)}
            </div>
          )}
        </div>
      </div>
      <div style={{ borderTop: '0.8px solid var(--rule, #999)', paddingTop: '1.4mm', fontSize: '8.5pt', lineHeight: 1.3 }}>
        <span style={{ fontWeight: 700 }}>Immer gilt: </span>
        {ROLLEN_REGELN.join(' · ')}
      </div>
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
            <div className="a4-page-body v42-rollen-seite" style={{ display: 'flex', flexDirection: 'column' }}>
              <p style={{ margin: '0 0 2.5mm', fontSize: '9pt' }}>
                <strong>Rollenkarten Heft {s.buchstabe} · {s.titel}.</strong> Entlang der Linie ausschneiden. Jede Person bekommt nur ihre eigene Hälfte und verrät nicht, was darauf steht.
              </p>
              <div style={{ display: 'flex', flexDirection: 'column', gap: '6mm', flex: '1 1 auto', minHeight: 0 }}>
                {s.karten.map(({ karte, nr }) => <Karte key={nr} karte={karte} buchstabe={s.buchstabe} nr={nr} />)}
                {s.karten.length === 1 && <div style={{ flex: '1 1 0' }} />}
              </div>
            </div>
          </A4Page>
        </div>
      ))}
    </div>
  )
}
