import type { ReactNode } from 'react'
import { A4Page, Badge, SectionHead, sitColors } from './chrome'
import type { KnJson, KnTyp, PrinzipJson, SetJson, SituationJson } from '../../../lib/einheiten/types'
import { skNameByNr } from '../../../lib/sk-labels'
import { knTypLabel } from '../../../lib/einheiten/kn-typ-labels'
import { lookupSprachmodus, unitSprachmodusIds, rezeptionFirst, kompetenzSprachmodusDetails, HOERVERSTAENDNIS_HINWEIS } from '../../../lib/einheiten/sprachfoerderung'
import { RUBRIK_PUNKTE_LABELS, RUBRIK_ANKREUZ_HINWEIS } from '../../../lib/einheiten/rubrik-skala'

export interface DocKnLpProps {
  kn: KnJson
  prinzip: PrinzipJson | null
  set: SetJson | null
  abteilung?: string
  sits?: (SituationJson | null)[]
}

function LpPage({ kn, abteilung, docCode, pageNum, pageTotal, docTitel, children }: { kn: KnJson; abteilung?: string; docCode: string; pageNum: number; pageTotal: number; docTitel?: string; children: ReactNode }) {
  return (
    <A4Page
      sit={null}
      abteilung={abteilung}
      docCode={docCode}
      docTitel={docTitel}
      pageNum={pageNum}
      pageTotal={pageTotal}
      kompetenzNr={kn.kompetenz_nr}
    >
      <div className="a4-page-body">{children}</div>
    </A4Page>
  )
}

function DocKnLpKontext({ kn, prinzip, set, abteilung, pageNum, pageTotal }: { kn: KnJson; prinzip: PrinzipJson | null; set: SetJson | null; abteilung?: string; pageNum: number; pageTotal: number }) {
  // v4.2 (zwei Hefte, gemeinsamer Auftrag): Wortlaut für zwei statt drei Herausforderungen.
  // Jede andere Einheit behält ihren Text Zeichen für Zeichen.
  const zwei = !!set?.gemeinsamer_auftrag
  return (
    <LpPage kn={kn} abteilung={abteilung} docCode="DOC-KN-LP · KONTEXT"
            docTitel={`KN ${kn.kompetenz_nr} ${kn.topic_slug}`}
            pageNum={pageNum} pageTotal={pageTotal}>
      <div className="badge-row" style={{ marginBottom: '4mm' }}>
        <Badge variant="outline">Lehrperson</Badge>
        <Badge>Kompetenznachweis {kn.kompetenz_nr}</Badge>
        <Badge variant="k-stufe">Dominanter Aspekt · {kn.dominanter_aspekt}</Badge>
      </div>
      <h1 className="cockpit-title" style={{ fontSize: '17pt' }}>
        {prinzip?.kern_kompetenzversprechen || kn.kern_kompetenzversprechen}
      </h1>
      <p className="cockpit-sub" style={{ fontStyle: 'italic', fontSize: '10pt', marginBottom: '5mm' }}>
        {kn.mehrdeutigkeits_pflicht}
      </p>
      <SectionHead num={zwei ? '01 · Herausforderungen A · B' : '01 · Herausforderungen A · B · C'}>{zwei ? 'Was die zwei Herausforderungen versprechen' : 'Was die drei Herausforderungen versprechen'}</SectionHead>
      {prinzip?.herausforderungen && (
        <div className="cockpit-grid" style={{ gridTemplateColumns: zwei ? '1fr 1fr' : '1fr 1fr 1fr', gap: '4mm 5mm' }}>
          {['A', 'B', 'C'].map((letter) => {
            const sf = prinzip.herausforderungen![letter]
            if (!sf) return null
            return (
              <div className="cockpit-card" key={letter} style={{ padding: '3mm 4mm' }}>
                <h4>Herausforderung {letter}</h4>
                <div className="big" style={{ fontSize: '10pt', marginBottom: '1.5mm', lineHeight: 1.2 }}>{sf.herausforderung}</div>
                <p style={{ fontSize: '8pt', color: 'var(--ink-soft)', margin: 0, lineHeight: 1.35 }}>
                  <strong>Konfliktart:</strong> {sf.konfliktart}
                </p>
              </div>
            )
          })}
        </div>
      )}
      {prinzip?.zirkularitaet && (
        <>
          <SectionHead num="02 · Zirkularität">R1 jetzt — Ausblick T4 / T7</SectionHead>
          <div className="cockpit-grid" style={{ gridTemplateColumns: '1fr 1fr 1fr', gap: '4mm 5mm' }}>
            <div className="cockpit-card" style={{ padding: '3mm 4mm' }}>
              <h4>R1 · Aktuell</h4>
              <div style={{ fontSize: '9pt', lineHeight: 1.4 }}>{prinzip.zirkularitaet.r1_aktuell}</div>
            </div>
            <div className="cockpit-card" style={{ padding: '3mm 4mm' }}>
              <h4>R2 · Voraussicht</h4>
              <div style={{ fontSize: '9pt', lineHeight: 1.4 }}>{prinzip.zirkularitaet.r2_voraussicht}</div>
            </div>
            <div className="cockpit-card" style={{ padding: '3mm 4mm' }}>
              <h4>R3 · Voraussicht</h4>
              <div style={{ fontSize: '9pt', lineHeight: 1.4 }}>{prinzip.zirkularitaet.r3_voraussicht}</div>
            </div>
          </div>
        </>
      )}
      {set?.konzept_progression && (
        <>
          <SectionHead num="03 · Konzeptbogen">{zwei ? 'Progression A → B' : 'Progression A → B → C'}</SectionHead>
          <table className="alignment-table">
            <thead>
              <tr>
                <th style={{ width: '10mm' }}>#</th>
                <th>Konzept</th>
              </tr>
            </thead>
            <tbody>
              {set.konzept_progression.map((kp, i) => (
                <tr key={i}>
                  <td className="letter">{kp.position}</td>
                  <td>{kp.konzept}</td>
                </tr>
              ))}
            </tbody>
          </table>
          <p style={{ fontSize: '9pt', color: 'var(--ink-soft)', marginTop: '2.5mm', maxWidth: '160mm', lineHeight: 1.4 }}>
            {zwei
              ? 'Der Bogen zeigt den inhaltlichen Aufbau A → B. Beide Hefte führen zum gemeinsamen Auftrag und zum KN; im KN wird nur geprüft, was tatsächlich geübt wurde.'
              : 'Der Bogen zeigt den inhaltlichen Aufbau A → B → C. Die Reihenfolge im Unterricht ist frei wählbar — du kannst Herausforderungen weglassen oder umstellen. Im KN wird nur geprüft, was tatsächlich geübt wurde.'}
          </p>
        </>
      )}
    </LpPage>
  )
}

function DocKnLpHybrid({ kn, abteilung, pageNum, pageTotal }: { kn: KnJson; abteilung?: string; pageNum: number; pageTotal: number }) {
  const hs = kn.hybrid_situation
  return (
    <LpPage kn={kn} abteilung={abteilung} docCode="DOC-KN-LP · HYBRID"
            docTitel={hs?.titel}
            pageNum={pageNum} pageTotal={pageTotal}>
      <SectionHead num="04 · Hybrid-Herausforderung">{hs?.titel}</SectionHead>
      <p style={{ fontSize: '9pt', color: 'var(--ink-soft)', fontStyle: 'italic', margin: '0 0 3mm', maxWidth: '170mm' }}>
        {hs?.definition_lang
          || 'Die Hybrid-Herausforderung ist die Prüfungssituation des Kompetenznachweises: Sie führt die drei vorangehenden Herausforderungen (A, B, C) und die darin geübten Kompetenzen in einer neuen, zusammengesetzten Aufgabe zusammen und prüft so den Transfer.'}
      </p>
      <div className="sit-meta">
        <div className="item"><strong>Beruf</strong>{hs?.persona?.beruf}</div>
        <div className="item"><strong>Betrieb</strong>{hs?.persona?.betrieb}</div>
        <div className="item"><strong>Ort</strong>{hs?.persona?.ort}</div>
        <div className="item"><strong>Emotion</strong>{hs?.emotion_tag}</div>
      </div>
      <p className="sit-text">{hs?.text}</p>
      <div className="leitfrage-callout">{hs?.leitfrage}</div>
      {hs?.aktivierte_trade_offs && (
        <>
          <h4 style={{ fontSize: '8pt', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--sit-akzent)', marginTop: '5mm', marginBottom: '2mm' }}>
            Aktivierte Trade-offs
          </h4>
          <ul style={{ margin: 0, paddingLeft: '4mm', fontSize: '9.5pt', lineHeight: 1.45 }}>
            {hs.aktivierte_trade_offs.map((t, i) => <li key={i} style={{ marginBottom: '0.8mm' }}>{t}</li>)}
          </ul>
        </>
      )}
      <SectionHead num="05 · Alignment">Welche Herausforderung welches Szenen-Element aktiviert</SectionHead>
      <table className="alignment-table">
        <thead>
          <tr>
            <th style={{ width: '14mm' }}>Herausforderung</th>
            <th>Szenen-Element</th>
          </tr>
        </thead>
        <tbody>
          {hs?.alignment_note?.herausforderungen_mapping?.map((m, i) => (
            <tr key={i}>
              <td className="letter">{m.hf_letter}</td>
              <td>{m.scene_element}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </LpPage>
  )
}

function KnTypCardLP({ knTyp, lehrgang }: { knTyp: KnTyp; lehrgang?: string }) {
  return (
    <div className="kn-typ-card" style={{ marginTop: '4mm' }}>
      <div className="typ-head">
        <div className="typ-label">{knTypLabel(knTyp.typ, knTyp.label, lehrgang)}</div>
        <div className="typ-format">{knTyp.format}</div>
      </div>
      {knTyp.ablauf && (
        <ol className="ablauf">
          {knTyp.ablauf.map((a, i) => <li key={i}>{a}</li>)}
        </ol>
      )}
      {knTyp.fragestruktur && (
        <div style={{ marginTop: '3mm' }}>
          <h4 style={{ fontSize: '7.5pt', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--sit-akzent)', marginBottom: '2mm' }}>
            Fragestruktur
          </h4>
          {knTyp.fragestruktur.map((f, i) => (
            <div className="kn-q-item" key={i} style={{ marginTop: '2mm' }}>
              <div className="kn-q-head">
                <div className="kn-q-nr">F{f.nr}</div>
                <div className="kn-q-text">
                  <p style={{ margin: 0 }}>{f.frage}</p>
                  <div className="lf-meta">
                    <Badge variant="outline">{f.typ}</Badge>
                    <Badge variant="k-stufe">K{f.k_stufe}</Badge>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {knTyp.aufgaben && (
        <div style={{ marginTop: '3mm' }}>
          <h4 style={{ fontSize: '7.5pt', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--sit-akzent)', marginBottom: '2mm' }}>
            Aufgaben
          </h4>
          {knTyp.aufgaben.map((a, i) => (
            <div className="kn-q-item" key={i} style={{ marginTop: '2mm' }}>
              <div className="kn-q-head">
                <div className="kn-q-nr">A{a.nr}</div>
                <div className="kn-q-text">
                  <p style={{ margin: 0 }}>{a.aufgabe}</p>
                  <div className="lf-meta">
                    <Badge variant="outline">{a.typ}</Badge>
                    <Badge variant="k-stufe">K{a.k_stufe}</Badge>
                  </div>
                </div>
              </div>
            </div>
          ))}
        </div>
      )}
      {knTyp.reflexionsfragen && (
        <div style={{ marginTop: '3mm' }}>
          <h4 style={{ fontSize: '7.5pt', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--sit-akzent)', marginBottom: '2mm' }}>
            Reflexionsfragen
          </h4>
          <ol style={{ paddingLeft: '5mm', margin: 0, fontSize: '9.5pt', lineHeight: 1.5 }}>
            {knTyp.reflexionsfragen.map((f, i) => <li key={i} style={{ marginBottom: '1mm' }}>{f}</li>)}
          </ol>
        </div>
      )}
      {knTyp.optional_praesentation && (
        <p style={{ fontSize: '8.5pt', color: 'var(--ink-mute)', marginTop: '3mm', fontStyle: 'italic' }}>
          <strong>Optional:</strong> {knTyp.optional_praesentation}
        </p>
      )}
      <div className="tags" style={{ marginTop: '3mm' }}>
        {knTyp.sk && knTyp.sk.map((s, i) => <Badge key={`sk-${i}`} variant="outline">SK {s}</Badge>)}
        {knTyp.aspekte && knTyp.aspekte.map((a, i) => <Badge key={`a-${i}`}>{a}</Badge>)}
      </div>
    </div>
  )
}

function DocKnLpDurchfuehrungIntro({ kn, abteilung, pageNum, pageTotal }: { kn: KnJson; abteilung?: string; pageNum: number; pageTotal: number }) {
  return (
    <LpPage kn={kn} abteilung={abteilung} docCode="DOC-KN-LP · DURCHFÜHRUNG"
            docTitel={kn.hybrid_situation?.titel}
            pageNum={pageNum} pageTotal={pageTotal}>
      <SectionHead num="06 · Durchführung">Drei KN-Typen zur Auswahl</SectionHead>
      <p style={{ fontSize: '10pt', color: 'var(--ink-soft)', marginBottom: '3mm', maxWidth: '160mm' }}>
        Alle drei Typen prüfen denselben Kompetenznachweis auf der gleichen Hybrid-Herausforderung. Du wählst pro Klasse oder pro Lernende/r, welcher Typ zum Einsatz kommt. K-Stufen-Hinweise sind nur für dich, nicht für Lernende sichtbar.
      </p>
      {kn.kn_typen?.[0] && <KnTypCardLP knTyp={kn.kn_typen[0]} lehrgang={kn.lehrgang} />}
    </LpPage>
  )
}

function DocKnLpKnTyp({ kn, abteilung, knTyp, sectionNr, pageNum, pageTotal }: { kn: KnJson; abteilung?: string; knTyp: KnTyp; sectionNr: string; pageNum: number; pageTotal: number }) {
  return (
    <LpPage kn={kn} abteilung={abteilung} docCode="DOC-KN-LP · DURCHFÜHRUNG"
            docTitel={kn.hybrid_situation?.titel}
            pageNum={pageNum} pageTotal={pageTotal}>
      <SectionHead num={sectionNr}>{knTyp.label}</SectionHead>
      <KnTypCardLP knTyp={knTyp} lehrgang={kn.lehrgang} />
    </LpPage>
  )
}

function DocKnLpBewertung({ kn, abteilung, pageNum, pageTotal }: { kn: KnJson; abteilung?: string; pageNum: number; pageTotal: number }) {
  const rs = kn.rubrik_shared
  if (!rs) return null
  return (
    <LpPage kn={kn} abteilung={abteilung} docCode="DOC-KN-LP · BEWERTUNG"
            docTitel={kn.hybrid_situation?.titel}
            pageNum={pageNum} pageTotal={pageTotal}>
      <SectionHead num="09 · Bewertung">Bi-dimensionaler Rubrik-Grid</SectionHead>
      <p style={{ fontSize: '9.5pt', color: 'var(--ink-soft)', marginBottom: '3mm', maxWidth: '160mm' }}>
        {RUBRIK_ANKREUZ_HINWEIS}
      </p>
      <table className="rubrik-grid">
        <thead>
          <tr>
            <th style={{ width: '34mm' }}>Kriterium</th>
            <th className="dim-cell">Dim.</th>
            {RUBRIK_PUNKTE_LABELS.map((label, i) => (
              <th key={i} className="stufe-th">{label}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rs.kriterien?.map((k, i) => (
            <tr key={i}>
              <td className="kriterium-name">
                {k.name}
                {/* EBA: so heisst das Kriterium für die Lernenden (DOC-KN-S, Heft S. 7). */}
                {k.name_lernende && <div style={{ fontWeight: 400, fontSize: '7.5pt', color: 'var(--ink-soft)', marginTop: '0.8mm' }}>Lernende: «{k.name_lernende}»</div>}
              </td>
              <td className="dim-cell">
                <Badge variant={k.dimension === 'SuK' ? 'dim-suk' : 'dim-ges'}>{k.dimension}</Badge>
              </td>
              {k.stufen?.map((s, j) => (
                <td key={j} className="stufe-cell">
                  <div className="checkbox" />
                  {s}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      {rs.kriterien?.some((k) => k.stufen_lernende?.length) && (
        <p style={{ fontSize: '8.5pt', color: 'var(--ink-soft)', margin: '2mm 0 0', maxWidth: '170mm' }}>
          Die Lernenden lesen dieselben Stufen in der Ich-Form und in einfacher Sprache (DOC-KN-S, letzte Seite). Bewertet wird nach dem Wortlaut oben.
        </p>
      )}
      <h4 style={{ fontSize: '8pt', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--sit-akzent)', marginTop: '5mm', marginBottom: '2mm' }}>
        Niveaubänder
      </h4>
      <div className="niveau-legende">
        {rs.niveaubaender?.map((n, i) => (
          <div className="niv" key={i}>
            <div className="label">{n.label}</div>
            <div className="def">{n.definition}</div>
          </div>
        ))}
      </div>
      <h4 style={{ fontSize: '8pt', fontWeight: 600, letterSpacing: '0.06em', textTransform: 'uppercase', color: 'var(--sit-akzent)', marginTop: '6mm', marginBottom: '3mm' }}>
        Note pro Dimension (separat)
      </h4>
      <div className="noten-block">
        <div className="noten-cell">
          <div className="label">SuK · Sprache und Kommunikation</div>
          <div className="input"></div>
        </div>
        <div className="noten-cell">
          <div className="label">Ges · Gesellschaft</div>
          <div className="input"></div>
        </div>
      </div>
      <p style={{ fontSize: '8pt', color: 'var(--ink-mute)', marginTop: '3mm' }}>
        Aggregation: SuK-Note = Mittel der SuK-Kriterien · Ges-Note = Mittel der Ges-Kriterien. Beide Noten werden gleichgewichtet kommuniziert, aber nie zu einer Gesamtnote verschmolzen.
      </p>
    </LpPage>
  )
}

function MetaRow({ label, children }: { label: string; children: ReactNode }) {
  return (
    <tr>
      <td style={{ width: '34mm', fontWeight: 600, color: 'var(--sit-akzent)', verticalAlign: 'top' }}>{label}</td>
      <td>{children}</td>
    </tr>
  )
}

function DocKnLpMetadaten({ kn, prinzip, sits = [], abteilung, pageNum, pageTotal }: { kn: KnJson; prinzip: PrinzipJson | null; sits?: (SituationJson | null)[]; abteilung?: string; pageNum: number; pageTotal: number }) {
  const real = sits.filter((s): s is SituationJson => Boolean(s))
  const ref = real[0]?.nrlp
  const kompId = ref?.kompetenz_id || ref?.nr || kn.kompetenz_nr
  const kompText = ref?.kompetenz_text || prinzip?.kern_kompetenzversprechen || kn.kern_kompetenzversprechen
  const lbId = ref?.lebensbezug_id || ref?.lebensbezug
  const lbText = ref?.lebensbezug_text

  // Aspekte: prefer prinzip.aspekte (aspekt→iteration), else union of sit gesellschaft
  const aspekte: { aspekt: string; iteration?: string }[] = prinzip?.aspekte
    ? Object.entries(prinzip.aspekte).map(([aspekt, iteration]) => ({ aspekt, iteration: String(iteration) }))
    : Array.from(new Map(real.flatMap((s) => s.nrlp?.gesellschaft || []).map((g) => [g.aspekt, g])).values())

  // Sprachmodi (union, ordered) + SK (union)
  const smIds = unitSprachmodusIds(real)
  const lehrgang = real[0]?.lehrgang || prinzip?.lehrgang
  const smDetails = kompetenzSprachmodusDetails(kompId, lehrgang)
  const skSet = new Set<number>()
  real.forEach((s) => (s.nrlp?.sk || []).forEach((n) => skSet.add(n)))
  if (!skSet.size && prinzip?.sk_schnittmenge_kn?.primary) prinzip.sk_schnittmenge_kn.primary.forEach((n) => skSet.add(n))
  const skList = Array.from(skSet).sort((a, b) => a - b)

  return (
    <LpPage kn={kn} abteilung={abteilung} docCode="DOC-KN-LP · LEHRPLAN"
            docTitel={`KN ${kn.kompetenz_nr}`}
            pageNum={pageNum} pageTotal={pageTotal}>
      <div className="badge-row" style={{ marginBottom: '4mm' }}>
        <Badge variant="outline">Lehrperson</Badge>
        <Badge>Lehrplan-Bezug &amp; Sprachförderung</Badge>
      </div>
      <SectionHead num="00 · Lehrplan-Bezug">Vollständige Metadaten dieser Einheit</SectionHead>
      <table className="alignment-table" style={{ fontSize: '9.5pt' }}>
        <tbody>
          <MetaRow label={`Kompetenz ${kompId || ''}`}>{kompText}</MetaRow>
          <MetaRow label={`Lebensbezug ${lbId || ''}`}>{lbText || <span style={{ color: 'var(--ink-mute)' }}>—</span>}</MetaRow>
          <MetaRow label="Gesellschaftliche Aspekte">
            {aspekte.length
              ? aspekte.map((a, i) => (
                  <span key={i} style={{ marginRight: '2mm' }}>{a.aspekt}{a.iteration ? ` (${a.iteration})` : ''}{i < aspekte.length - 1 ? ' ·' : ''}</span>
                ))
              : '—'}
          </MetaRow>
          <MetaRow label="Sprachmodi">
            {smIds.length
              ? smIds.map((id) => {
                  const sm = lookupSprachmodus(id)
                  return <span key={id} style={{ marginRight: '2mm' }}><strong>{id}</strong> {sm?.bezeichnung}</span>
                })
              : '—'}
          </MetaRow>
          <MetaRow label="Schlüsselkompetenzen">
            {skList.length
              ? skList.map((n, i) => (
                  <span key={n}><strong>SK {n}</strong> {skNameByNr(n)}{i < skList.length - 1 ? ' · ' : ''}</span>
                ))
              : '—'}
          </MetaRow>
        </tbody>
      </table>

      <SectionHead num="00 · Sprachförderung">Welche Sprachmodi geübt werden — mit Methode</SectionHead>
      {smIds.length ? (
        // Ab drei Sprachmodi passen die Karten untereinander nicht mehr auf die Seite: zwei Spalten.
        <div style={smIds.length > 2 ? { display: 'grid', gridTemplateColumns: '1fr 1fr', columnGap: '3mm', alignItems: 'start' } : undefined}>
          {rezeptionFirst(smIds)
            .map((id) => lookupSprachmodus(id))
            .filter((sm): sm is NonNullable<typeof sm> => Boolean(sm))
            .map((sm) => {
              const detail = smDetails.get(sm.bezeichnung)
              return (
                <div className="cockpit-card" key={sm.id} style={smIds.length > 2 ? { padding: '1.8mm 3mm', marginBottom: '1.5mm' } : { padding: '3mm 4mm', marginBottom: '2.5mm' }}>
                  <h4>{sm.id} · {sm.bezeichnung}</h4>
                  <p style={{ fontSize: '9pt', margin: '1mm 0 0.5mm' }}><strong>Ziel:</strong> {sm.ziel}</p>
                  <p style={{ fontSize: '8.5pt', margin: '0 0 0.5mm', color: 'var(--ink-soft)' }}><strong>Vorgehen:</strong></p>
                  <ol style={{ fontSize: '8.5pt', lineHeight: smIds.length > 2 ? 1.2 : 1.4, margin: '0 0 1mm', paddingLeft: '4mm' }}>
                    {sm.schritte.map((s, i) => <li key={i}>{s}</li>)}
                  </ol>
                  <p style={{ fontSize: '8.5pt', margin: 0, color: 'var(--ink-soft)' }}>
                    <strong>Material:</strong> {sm.material.join(' · ')}
                  </p>
                  {detail && (
                    <p style={{ fontSize: '8.5pt', margin: '1mm 0 0', color: 'var(--sit-akzent)' }}>
                      <strong>In dieser Einheit konkret:</strong> {detail}
                    </p>
                  )}
                </div>
              )
            })}
        </div>
      ) : (
        <p style={{ fontSize: '9.5pt', color: 'var(--ink-mute)' }}>Keine Sprachmodi hinterlegt.</p>
      )}
      {(smIds.includes('SM1') || smIds.includes('SM2')) && (
        <p style={{
          fontSize: '8.5pt', color: 'var(--ink-soft)', marginTop: '3mm',
          padding: '2.5mm 3mm', borderLeft: '3px solid var(--sit-mid)', background: 'var(--sit-light)',
          lineHeight: 1.45,
        }}>
          {HOERVERSTAENDNIS_HINWEIS}
        </p>
      )}
    </LpPage>
  )
}

export function DocKnLp({ kn, prinzip, set, abteilung, sits }: DocKnLpProps) {
  const style = sitColors(null)
  const kt = kn.kn_typen || []
  const total = 4 + kt.length + 1
  return (
    <div style={style}>
      <DocKnLpMetadaten kn={kn} prinzip={prinzip} sits={sits} abteilung={abteilung} pageNum={1} pageTotal={total} />
      <DocKnLpKontext kn={kn} prinzip={prinzip} set={set} abteilung={abteilung} pageNum={2} pageTotal={total} />
      <DocKnLpHybrid kn={kn} abteilung={abteilung} pageNum={3} pageTotal={total} />
      <DocKnLpDurchfuehrungIntro kn={kn} abteilung={abteilung} pageNum={4} pageTotal={total} />
      {kt.slice(1).map((t, i) => (
        <DocKnLpKnTyp
          key={i}
          kn={kn}
          knTyp={t}
          sectionNr={`07 · ${knTypLabel(t.typ, t.label, kn.lehrgang)}`}
          abteilung={abteilung}
          pageNum={5 + i}
          pageTotal={total}
        />
      ))}
      <DocKnLpBewertung kn={kn} abteilung={abteilung} pageNum={total} pageTotal={total} />
    </div>
  )
}
