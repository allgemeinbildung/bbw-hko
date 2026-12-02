import type { ComponentType, ReactNode } from 'react'
import { HandlungsFlaeche } from '../chrome'
import type { Leitfrage, Methode, SituationJson } from '../../../../lib/einheiten/types'
import { S12, ankerZu, beurteilenLeitfrage, kernLeitfragen, rasterLeitfrage, worte } from '../../../../lib/einheiten/v42-profil'
import { Kasten, SeitenKopf, type HeftSeiteProps } from './gemeinsam'
import { Denkhilfe, Feld, herausgeberDatum, inGuillemets, kompetenzen, Mini, pflichtQuelle, Quellenkarte, typEtikett, Vertiefung } from './seiten-1-4'
import { eingabe, FeedbackKriterien, schrittTeile, Zeile } from './seiten-5-8'
import { Begriffsnetz, ChecklisteZweispaltig, GlossarStreifen } from './begriffsnetz'
import { BeispielBand } from './produkt-bild'
import { fm, fmLf } from '../../../../lib/fork/feld'

/**
 * Heft 12 (`heft_form: "12"`) — Seitenplan Fassung 4, docs/heft-12/PROJEKT.md §1.
 *
 * Zwölf Seiten statt acht, Bausteine aus `seiten-1-4.tsx` und `seiten-5-8.tsx` wiederverwendet.
 * Das 8-Seiten-Heft bleibt unberührt: DocHeftV42 schaltet allein an `heft_form`.
 * Stil: src/styles/v42/heft-12.css (alles unter `.v42-h12`). Spiegel in Word:
 * src/lib/einheiten/docx-heft-12.ts.
 *
 * Seitenzahlen im Text: Fundstellen kommen aus den Daten (`schritte[].fundstelle`);
 * feste Verweise dieser Datei stehen in {@link S12}.
 */

/** Feste Seiten des 12-Seiten-Hefts: zentral in v42-profil (`S12`), hier weitergereicht. */
export { S12 }

/** Body-Klassen je Seite: die 8-Seiten-Klasse, deren Stil die Seite erbt, plus `v42-h12-sN`. */
export const KLASSEN_12 = ['v42-s1', 'v42-s1 v42-s5', 'v42-s2', 'v42-s2 v42-s6', 'v42-s3 v42-s6', 'v42-s3 v42-s6', 'v42-s4 v42-s6', 'v42-s5 v42-s6', 'v42-s7', 'v42-s5 v42-s8', 'v42-s8', 'v42-s8 v42-s4']

/** Kern-Eingaben (ohne Spur-Teil), wie `kernNs` in seiten-5-8. */
const kern = (sit: SituationJson) => `hf${sit.buchstabe || '?'}_`

/** Steht der letzte Schritt fürs Prüfen (nennt die Kriterien)? Dann gehört er auf S. 10. */
function istPruefSchritt(s?: { label?: string; hint?: string }): boolean {
  return !!s && /riteri/i.test(`${s.label ?? ''} ${s.hint ?? ''}`)
}

function schritteTeilen(sit: SituationJson) {
  const alle = (sit.handlungsprodukt?.schritte || []).filter((s) => s && (s.label || s.hint))
  const letzter = alle[alle.length - 1]
  return istPruefSchritt(letzter) ? { auftrag: alle.slice(0, -1), pruefen: letzter, nrPruefen: alle.length - 1 } : { auftrag: alle, pruefen: undefined, nrPruefen: -1 }
}

/** «Abschluss»-Gruppe der Checkliste steht auf S. 12, die übrigen auf S. 10. */
const istAbschluss = (produkt: string) => /abschluss/i.test(produkt || '')

// ── Bausteine ──────────────────────────────────────────────────────────────

/** Kurzkarte unter einer Leitfrage bzw. der Arbeitsfläche (Kartei `kurz`, ≤ 50 Wörter). */
export function KarteKurz({ m }: { m?: Methode }) {
  if (!m?.kurz) return null
  const herkunft = m.quelle === 'lehrmittel' ? `▣ Lehrmittel ${[m.kap && `Kap. ${m.kap}`, m.seiten].filter(Boolean).join(' · ')}` : 'Methodenkarte'
  const schritte = m.kurz.schritte.filter(Boolean)
  return (
    <section className={`v42-k12${schritte.length > 3 ? ' v42-k12-viele' : ''}`}>
      <div className="v42-k12-kopf">
        <b>{m.name}</b>
        {m.fuer && <i>{m.fuer}</i>}
        <span>{herkunft}</span>
      </div>
      <ol>{schritte.map((s, i) => <li key={i}><b>{i + 1}</b> {s}</li>)}</ol>
      {m.kurz.beispiel && <div className="v42-k12-bsp">Beispiel: {m.kurz.beispiel}</div>}
    </section>
  )
}

function Woerter({ titel, liste }: { titel: string; liste?: { wort: string; erklaerung: string }[] }) {
  const w = (liste || []).filter((x) => x && x.wort)
  if (!w.length) return null
  return (
    <div>
      <Mini>{titel}</Mini>
      <dl className="v42-h12-woerter">
        {w.map((x, i) => <div key={i}><dt>{x.wort}:</dt> <dd>{x.erklaerung}</dd></div>)}
      </dl>
    </div>
  )
}

/**
 * Leitfrage im 12-Seiten-Heft: links Frage und Feld, rechts die Hilfen. Anders als im
 * 8-Seiten-Heft steuert die Seite, welche Hilfen stehen (`hilfen`), statt der festen
 * Reihe So gehen Sie vor · Satzanfänge · Ins Produkt.
 */
function Lf12({ lf, nrLabel, feldKey, minMm, props, vorFeld, hilfen, ohneMeta }: {
  lf: Leitfrage
  nrLabel?: string
  feldKey: string
  minMm: number
  props: HeftSeiteProps
  vorFeld?: ReactNode
  hilfen?: ReactNode
  ohneMeta?: boolean
}) {
  const w = worte(props.sit)
  return (
    <section className="v42-lf v42-lf-waechst">
      <div className="v42-lf-haupt">
        <div className="v42-lf-kopf">
          <span className="v42-lf-nr">{nrLabel ?? `LF${lf.nr}`}</span>
          <p className="v42-lf-text" {...fmLf(props.sit, lf, 'text')}>{lf.text}</p>
        </div>
        {!ohneMeta && (
          <div className="v42-lf-meta">
            {lf.knoten_ref && <span className="v42-ref">{w.fundstelle(lf.knoten_ref)}</span>}
            {lf.liefert && <span className="v42-liefert">{w.liefert} {lf.liefert}</span>}
          </div>
        )}
        {vorFeld}
        <Feld minMm={minMm} wert={props.edits[feldKey] || ''} onChange={(v) => props.onEdit(feldKey, v)} editierbar={props.mode === 'fill'} />
      </div>
      {hilfen && <aside className="v42-scaffold" {...fmLf(props.sit, lf, 'scaffolding')}>{hilfen}</aside>}
    </section>
  )
}

function Strategien({ lf }: { lf: Leitfrage }) {
  const s = lf.scaffolding?.strategien?.filter(Boolean) ?? []
  if (!s.length) return null
  return <div><Mini>So gehen Sie vor</Mini><ul>{s.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
}

function Saetze({ titel, saetze }: { titel: string; saetze?: string[] }) {
  const s = saetze?.filter(Boolean) ?? []
  if (!s.length) return null
  return <div><Mini>{titel}</Mini>{s.map((x, i) => <p key={i} className="v42-satz">{inGuillemets(x)}</p>)}</div>
}

function InsProdukt({ lf, titel }: { lf: Leitfrage; titel: string }) {
  const p = lf.scaffolding?.produkt?.trim()
  return p ? <div><Mini>{titel}</Mini><p>{p}</p></div> : null
}

function Schreibkasten({ label, text, feldKey, mm, props }: { label: string; text: string; feldKey: string; mm: number; props: HeftSeiteProps }) {
  return (
    <Kasten label={label} className="v42-h12-kasten">
      <p>{text}</p>
      <Feld hoeheMm={mm} className="feld v42-feld" wert={props.edits[feldKey] || ''} onChange={(v) => props.onEdit(feldKey, v)} editierbar={props.mode === 'fill'} />
    </Kasten>
  )
}

function Zeilen({ label, zeilen, keyBasis, props }: { label: string; zeilen: string[]; keyBasis: string; props: HeftSeiteProps }) {
  return (
    <Kasten label={label} className="v42-h12-kasten">
      {zeilen.map((z, i) => {
        const [wert, setze] = eingabe(props, `${keyBasis}_${i}`)
        return (
          <div className="v42-h12-zeile" key={i}>
            {z && <span className="v42-h12-zeile-label">{z}</span>}
            <Zeile value={wert} onChange={setze} />
          </div>
        )
      })}
    </Kasten>
  )
}

// ── Seite 1 · Situation ───────────────────────────────────────────────────

function S1(props: HeftSeiteProps) {
  const { sit } = props
  const p = sit.persona
  const zahlen = sit.zahlen_tabelle ?? []
  const paare: (typeof zahlen)[] = []
  for (let i = 0; i < zahlen.length; i += 2) paare.push(zahlen.slice(i, i + 2))
  return (
    <>
      <header className="v42-s1-kopf">
        <SeitenKopf nr={S12.situation} titel="Situation" />
        <h1 className="v42-titel" {...fm(sit, 'titel')}>{sit.titel}</h1>
        {/* Abstand zum Titel: ohne ihn klebt die Persona-Zeile an der Unterlänge des h1 (Pietro 02.12.2026). */}
        <div className="v42-s1-meta" style={{ marginTop: '3mm' }}>
          <Mini>Persona</Mini>
          <p className="v42-persona" {...fm(sit, 'persona')}>
            <strong>{p?.beruf}</strong>
            {(p?.betrieb || p?.ort) && <> · {[p?.betrieb, p?.ort].filter(Boolean).join(', ')}</>}
          </p>
        </div>
      </header>
      <section className="v42-s1-situation">
        <p className="v42-situation-text" {...fm(sit, 'situation_text')}>{sit.situation_text}</p>
        {paare.length > 0 && (
          <table className="v42-zahlen" {...fm(sit, 'zahlen_tabelle')}>
            <tbody>
              {paare.map((paar, i) => (
                <tr key={i}>{paar.map((z, j) => [<td key={`l${j}`} className="v42-zahlen-label">{z.label}</td>, <td key={`w${j}`} className="v42-zahlen-wert">{z.wert}</td>])}</tr>
              ))}
            </tbody>
          </table>
        )}
      </section>
      <div className="v42-s1-fragen">
        <div className="leitfrage-callout v42-leitfrage" {...fm(sit, 'leitfrage')}>{sit.leitfrage}</div>
        {sit.mehrdeutigkeit?.trade_off && (
          <div className="v42-spannung">
            <Mini>{worte(sit).spannungsfeld}</Mini>
            <p className="v42-spannung-titel">{sit.mehrdeutigkeit.trade_off}</p>
            {sit.mehrdeutigkeit.hint && <p className="v42-spannung-hint" {...fm(sit, 'mehrdeutigkeit.hint')}>{sit.mehrdeutigkeit.hint}</p>}
          </div>
        )}
      </div>
      <Schreibkasten
        label="Meine erste Antwort"
        text={`Beantworten Sie die Leitfrage spontan in zwei Sätzen. Auf S. ${S12.rueckblick} kommen Sie darauf zurück.`}
        feldKey={`${kern(sit)}erste_antwort`}
        mm={27}
        props={props}
      />
      <p className="v42-anweisung">
        <strong>So starten Sie:</strong> {worte(sit).soStarten}
      </p>
    </>
  )
}

// ── Seite 2 · Mein Ziel ───────────────────────────────────────────────────

function S2({ sit }: HeftSeiteProps) {
  const hp = sit.handlungsprodukt
  const pflicht = pflichtQuelle(sit)
  const komp = kompetenzen(sit)
  const modi = sit.nrlp?.sprachmodi ?? []
  const w = worte(sit)
  return (
    <>
      <SeitenKopf nr={S12.ziel} titel="Mein Ziel" />
      <Kasten label="Ihr Produkt" className="v42-produkt">
        {hp?.titel && <div className="v42-produkt-titel" {...fm(sit, 'handlungsprodukt.titel')}>{hp.titel}</div>}
        {hp?.beschreibung && <p className="v42-produkt-text" {...fm(sit, 'handlungsprodukt.beschreibung')}>{hp.beschreibung}</p>}
      </Kasten>
      {sit.leitfragen_intro && (
        <section className="v42-intro">
          <Mini>Ihr Weg durch die Leitfragen</Mini>
          <p {...fm(sit, 'leitfragen_intro')}>{sit.leitfragen_intro}</p>
        </section>
      )}
      {(sit.wochen_plan?.length ?? 0) > 0 && (
        <section className="v42-s1-woche">
          <Mini>{w.uebersicht}</Mini>
          <table className="v42-woche" {...fm(sit, 'wochen_plan')}>
            <tbody>{sit.wochen_plan!.map((x, i) => <tr key={i}><td className="v42-woche-label">{x.label}</td><td>{x.text}</td></tr>)}</tbody>
          </table>
        </section>
      )}
      {(sit.quellen_anker?.length ?? 0) > 0 && (
        <section className="v42-s1-ressourcen">
          <Mini>{w.imLehrmittel}</Mini>
          <ul {...fm(sit, 'quellen_anker')}>
            {sit.quellen_anker!.map((a, i) => (
              <li key={i}><strong>{a.titel}</strong>{[a.unterueberschrift, a.ref, a.seiten].filter(Boolean).map((t, j) => <span key={j}> · {t}</span>)}</li>
            ))}
          </ul>
        </section>
      )}
      {pflicht && (
        <Kasten className="v42-s1-quelle">
          <Mini>{`Quelle für Seite ${S12.quelle} · ${typEtikett(pflicht)}`}</Mini>
          <div className="v42-s1-quelle-zeile">
            <p><strong>{pflicht.titel}</strong> · {herausgeberDatum(pflicht)}</p>
            <p className="v42-s1-quelle-verweis">→ QR-Code auf Seite {S12.quelle}</p>
          </div>
        </Kasten>
      )}
      <div className="v42-s1-meta">
        {komp.length > 0 && (
          <>
            <Mini>{komp.length > 1 ? 'Kompetenzen' : 'Kompetenz'}</Mini>
            <div>{komp.map((k, i) => <p key={i} className="v42-kompetenz">{k.nr && <strong>{k.nr} </strong>}{k.text}</p>)}</div>
          </>
        )}
        {modi.length > 0 && (
          <>
            <Mini>{modi.length > 1 ? 'Sprachmodi' : 'Sprachmodus'}</Mini>
            <p className="v42-kompetenz">{modi.join(' · ')}</p>
          </>
        )}
      </div>
    </>
  )
}

// ── Seiten 3 und 4 · LF1, LF2 ─────────────────────────────────────────────

function S3(props: HeftSeiteProps) {
  const { sit } = props
  const lf = kernLeitfragen(sit)[0]
  return (
    <>
      <SeitenKopf nr={S12.lf1} titel="Verstehen" />
      {lf && (
        <Lf12
          lf={lf}
          feldKey={`${kern(sit)}lf_${lf.nr}`}
          minMm={60}
          props={props}
          hilfen={<><Strategien lf={lf} /><Saetze titel="Satzanfänge" saetze={lf.scaffolding?.satzanfaenge} /><Woerter titel="Wörter für diese Seite" liste={sit.woerter_lf1} /></>}
        />
      )}
      <KarteKurz m={sit.karten?.lf1} />
    </>
  )
}

function S4(props: HeftSeiteProps) {
  const { sit } = props
  const lf = kernLeitfragen(sit)[1]
  const w = worte(sit)
  return (
    <>
      <SeitenKopf nr={S12.lf2} titel="Anwenden" />
      {lf && (
        <Lf12
          lf={lf}
          feldKey={`${kern(sit)}lf_${lf.nr}`}
          minMm={60}
          props={props}
          hilfen={<><Strategien lf={lf} /><Saetze titel="Satzanfänge" saetze={lf.scaffolding?.satzanfaenge} /><InsProdukt lf={lf} titel={w.insProdukt} /></>}
        />
      )}
      <KarteKurz m={sit.karten?.lf2} />
    </>
  )
}

// ── Seiten 5 und 6 · LF3 in Fragenform ────────────────────────────────────

function Frage({ lf, i, props }: { lf: Leitfrage; i: number; props: HeftSeiteProps }) {
  const k = `${props.ns}lf_${lf.nr}_frage_${i + 1}`
  return (
    <section className="v42-lf3-frage v42-lf-waechst">
      <div className="v42-lf-haupt">
        <div className="v42-lf-kopf">
          <span className="v42-lf-nr">{'abcdef'[i]})</span>
          <p className="v42-lf-text" {...fmLf(props.sit, lf, 'fragen')}>{lf.fragen![i]}</p>
        </div>
        <Feld minMm={30} wert={props.edits[k] || ''} onChange={(v) => props.onEdit(k, v)} editierbar={props.mode === 'fill'} />
      </div>
    </section>
  )
}

function S5(props: HeftSeiteProps) {
  const { sit } = props
  const lf = rasterLeitfrage(sit)
  const pflicht = pflichtQuelle(sit)
  const auftrag = pflicht ? pflicht.auftrag : lf?.auftrag
  const ab = lf?.abschnitt
  const anker = pflicht ? undefined : ankerZu(sit, lf?.knoten_ref)
  return (
    <>
      <SeitenKopf nr={S12.quelle} titel="Analysieren I" />
      {pflicht ? (
        <Quellenkarte q={pflicht} sit={sit} />
      ) : ab ? (
        <Kasten label={worte(sit).abschnitt} className="v42-quellenkarte">
          <p className="v42-q-titel" {...fmLf(sit, lf, 'abschnitt')}>Kap. {ab.kap} · {ab.seiten}</p>
          <p className="v42-q-herkunft">{[...new Set([ab.thema, anker?.titel].filter(Boolean))].join(" · ")}</p>
        </Kasten>
      ) : null}
      {auftrag && (
        <section className="v42-auftrag">
          <Mini>Auftrag</Mini>
          <p {...(pflicht ? {} : fmLf(sit, lf, 'auftrag'))}>{auftrag}</p>
        </section>
      )}
      {lf?.anlass && (
        <section className="v42-lf3-anlass">
          <span className="v42-lf-nr">LF{lf.nr}</span>
          <p {...fmLf(sit, lf, 'anlass')}>{lf.anlass}</p>
        </section>
      )}
      {pflicht && (sit.woerter_quelle?.length ?? 0) > 0 && (
        <Kasten label="Wörter zur Quelle" className="v42-h12-kasten v42-h12-wq">
          <dl className="v42-h12-woerter">{sit.woerter_quelle!.map((x, i) => <div key={i}><dt>{x.wort}:</dt> <dd>{x.erklaerung}</dd></div>)}</dl>
        </Kasten>
      )}
      {lf?.fragen?.[0] && <Frage lf={lf} i={0} props={props} />}
      <KarteKurz m={sit.karten?.lf3} />
    </>
  )
}

function S6(props: HeftSeiteProps) {
  const { sit, ns } = props
  const lf = rasterLeitfrage(sit)
  const n = lf?.fragen?.length ?? 0
  return (
    <>
      <SeitenKopf nr={S12.lf3b} titel="Analysieren II" />
      {lf && lf.fragen?.slice(1).map((_, j) => <Frage key={j} lf={lf} i={j + 1} props={props} />)}
      {lf && (
        <Lf12
          lf={lf}
          nrLabel={`${'abcdef'[n]})`}
          feldKey={`${ns}lf_${lf.nr}`}
          minMm={lf.feld_hoehe_mm || 25}
          props={props}
          hilfen={<><Strategien lf={lf} /><Saetze titel="Von der Quelle zu mir" saetze={sit.bruecke ?? lf.scaffolding?.satzanfaenge} /><InsProdukt lf={lf} titel={worte(sit).insProdukt} /></>}
        />
      )}
    </>
  )
}

// ── Seite 7 · LF4 ─────────────────────────────────────────────────────────

function S7(props: HeftSeiteProps) {
  const { sit, ns } = props
  const lf = beurteilenLeitfrage(sit)
  const k = sit.kasten_s4
  const w = worte(sit)
  return (
    <>
      <SeitenKopf nr={S12.lf4} titel="Beurteilen" />
      {lf && (
        <Lf12
          lf={lf}
          feldKey={`${ns}lf_${lf.nr}`}
          minMm={lf.feld_hoehe_mm || 45}
          props={props}
          vorFeld={k?.typ === 'denkhilfe' ? <Denkhilfe k={k} props={props} /> : undefined}
          hilfen={<><Strategien lf={lf} /><Saetze titel="Satzanfänge" saetze={lf.scaffolding?.satzanfaenge} /><InsProdukt lf={lf} titel={w.insProdukt} /></>}
        />
      )}
      <KarteKurz m={sit.karten?.lf4} />
    </>
  )
}

// ── Seite 8 · Auftrag ─────────────────────────────────────────────────────

function S8({ sit }: HeftSeiteProps) {
  const hp = sit.handlungsprodukt
  const { auftrag } = schritteTeilen(sit)
  const abgaben = (hp?.abgaben || []).filter(Boolean)
  const krit = (sit.feedback_kriterien || []).filter((k) => k && k.indikator_produkt)
  return (
    <>
      <SeitenKopf nr={S12.auftrag} titel="Auftrag" />
      {auftrag.length > 0 && (
        <ol className="v42-schritte" {...fm(sit, 'handlungsprodukt.schritte')}>
          {auftrag.map((s, i) => {
            const { nr, text } = schrittTeile(s.label, i)
            return (
              <li key={i}>
                <span className="v42-schritt-nr">{nr}</span>
                <span className="v42-schritt-label">{text}{s.fundstelle && <span className="v42-h12-fund">→ {s.fundstelle}</span>}</span>
                <span className="v42-schritt-hint">{s.hint}</span>
              </li>
            )
          })}
        </ol>
      )}
      {abgaben.length > 0 && (
        <Kasten label="Das geben Sie ab" className="v42-abgaben">
          <ul {...fm(sit, 'handlungsprodukt.abgaben')}>{abgaben.map((a, i) => <li key={i}>{a}</li>)}</ul>
        </Kasten>
      )}
      {krit.length > 0 && (
        <Kasten label="Woran sehe ich das in meinem Produkt?" className="v42-h12-kasten v42-h12-woran">
          {krit.map((k, i) => <p key={i}><strong>{k.kn_kriterium}:</strong> {k.indikator_produkt}</p>)}
        </Kasten>
      )}
      {hp?.beispielbild && <BeispielBand bild={hp.beispielbild} marke={fm(sit, 'handlungsprodukt.beispielbild')} fuellen />}
    </>
  )
}

// ── Seite 9 · Arbeitsfläche ───────────────────────────────────────────────

function S9(props: HeftSeiteProps) {
  const label = props.sit.handlungsprodukt?.titel || 'Hier erarbeiten'
  const [wert, setze] = eingabe(props, 'produkt')
  return (
    <>
      <SeitenKopf nr={S12.flaeche} titel="Arbeitsfläche" />
      <p className="methoden-intro">{worte(props.sit).arbeitsflaeche}</p>
      {setze ? (
        <HandlungsFlaeche label={label} value={wert} onChange={setze} />
      ) : (
        <div className="hp-flaeche-wrap" style={{ position: 'relative' }}>
          <div className="hp-flaeche" />
          <div className="hp-flaeche-label">{label}</div>
        </div>
      )}
      <KarteKurz m={props.sit.karten?.produkt} />
    </>
  )
}

// ── Seite 10 · Prüfen und überarbeiten ────────────────────────────────────

function S10(props: HeftSeiteProps) {
  const { sit } = props
  const { pruefen, nrPruefen } = schritteTeilen(sit)
  const plus = sit.lernfortschritt?.scaffold_100
  const t = pruefen ? schrittTeile(pruefen.label, nrPruefen) : null
  return (
    <>
      <SeitenKopf nr={S12.pruefen} titel="Prüfen und überarbeiten" />
      {pruefen && t && (
        <ol className="v42-schritte">
          <li>
            <span className="v42-schritt-nr">{t.nr}</span>
            <span className="v42-schritt-label">{t.text}</span>
            <span className="v42-schritt-hint">{pruefen.hint}</span>
          </li>
        </ol>
      )}
      <FeedbackKriterien {...props} ohneIndikator />
      <Zeilen label="Meine Überarbeitung" zeilen={['Um einen Punkt mehr zu erreichen, ändere ich …', '']} keyBasis="ueberarbeitung" props={props} />
      <Zeilen label="Rückmeldung von jemand anderem" zeilen={['Das gelingt schon:', 'Das fehlt noch:', 'Das habe ich danach geändert:']} keyBasis="rueckmeldung" props={props} />
      <ChecklisteZweispaltig sit={sit} filter={(p) => !istAbschluss(p)} />
      {plus && (
        <Kasten label={worte(sit).plus} className="v42-plus">
          <p {...fm(sit, 'lernfortschritt.scaffold_100')}>{plus}</p>
        </Kasten>
      )}
    </>
  )
}

// ── Seite 11 · Begriffe vernetzen ─────────────────────────────────────────

function S11({ sit }: HeftSeiteProps) {
  const transferTitel = sit.mindmap_aeste?.find((a) => a.transfer)?.titel || 'gilt auch bei …'
  return (
    <>
      <SeitenKopf nr={S12.netz} titel="Begriffe vernetzen" />
      <p className="v42-arbeitsanweisung">
        {worte(sit).netzAnweisung(transferTitel)}
      </p>
      {(sit.glossar?.length ?? 0) > 0 && <Begriffsnetz sit={sit} />}
      <GlossarStreifen sit={sit} />
    </>
  )
}

// ── Seite 12 · Rückblick ──────────────────────────────────────────────────

function S12Rueckblick(props: HeftSeiteProps) {
  const { sit } = props
  const quercheck = (sit.abschluss?.quercheck || []).filter(Boolean)
  const mitnahme = (sit.abschluss?.mitnahme || []).filter(Boolean)
  const k = sit.kasten_s4
  return (
    <>
      <SeitenKopf nr={S12.rueckblick} titel="Rückblick" />
      {quercheck.length > 0 && (
        <section className="v42-quercheck" {...fm(sit, 'abschluss')}>
          <div className="v42-kasten-label">{worte(sit).quercheck}</div>
          <ul>
            {quercheck.map((q, i) => {
              const [wert, setze] = eingabe(props, `quercheck_${i}`)
              return (
                <li key={i}>
                  {setze ? (
                    <button type="button" className={wert ? 'v42-box an' : 'v42-box'} role="checkbox" aria-checked={!!wert} aria-label={q} onClick={() => setze(wert ? '' : 'x')}>{wert ? '☒' : '☐'}</button>
                  ) : (
                    <span className="v42-box" aria-hidden="true">☐</span>
                  )}
                  <span>{q}</span>
                </li>
              )
            })}
          </ul>
        </section>
      )}
      <Schreibkasten
        label="Meine erste Antwort im Vergleich"
        text={`Lesen Sie Ihre Antwort auf S. ${S12.situation}. Was sehen Sie heute anders, und warum?`}
        feldKey={`${kern(sit)}erste_antwort_vergleich`}
        mm={22}
        props={props}
      />
      {mitnahme.length > 0 && (
        <section className="v42-mitnahme" {...fm(sit, 'abschluss')}>
          <div className="v42-kasten-label">Das nehme ich mit</div>
          {mitnahme.map((m, i) => {
            const [wert, setze] = eingabe(props, `mitnahme_${i}`)
            return (
              <div className="v42-mitnahme-zeile" key={i}>
                <span className="v42-mitnahme-label">{m}</span>
                <Zeile value={wert} onChange={setze} />
              </div>
            )
          })}
        </section>
      )}
      <ChecklisteZweispaltig sit={sit} filter={istAbschluss} label="Checkliste «Abschluss»" />
      {k?.typ === 'vertiefung' && <Vertiefung k={k} props={props} />}
    </>
  )
}

/** Feste Seitenfolge des 12-Seiten-Hefts, Index + 1 = Seitenzahl. */
export const SEITEN_12: ComponentType<HeftSeiteProps>[] = [S1, S2, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12Rueckblick]
