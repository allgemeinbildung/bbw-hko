import { useEffect, useRef, type ComponentType, type ReactNode } from 'react'
import { HandlungsFlaeche } from '../chrome'
import type { Fundzeilen as FundzeilenSpec, Leitfrage, Methode, SituationJson } from '../../../../lib/einheiten/types'
import { rollenVon, rollenZeile } from '../../../../lib/einheiten/rollen'
import { arbeitsflaecheSatz, FERTIG_TITEL, FUNDZEILEN_HINWEIS, VERGLEICH_FRAGE, FUNDZEILE_MM, S12, SEPARAT_HINWEIS, SEPARAT_KOPF_LABEL, SEPARAT_LINIEN, SEPARAT_TITEL, STIMMEN_CHAT_NAME, STIMMEN_JA, STIMMEN_NEIN, STIMMEN_WEIL, ankerZu, beurteilenLeitfrage, fertigWennVon, frageFertigWenn, frageFundzeilen, frageHilfe, frageSeparat, frageStimmen, fundzeilenVon, karteInhalt, KARTE_UMFANG, kernLeitfragen, rasterLeitfrage, stimmenVon, worte } from '../../../../lib/einheiten/v42-profil'
import { Kasten, SeitenKopf, type HeftSeiteProps } from './gemeinsam'
import { Feld, Fundstelle, herausgeberDatum, inGuillemets, kompetenzen, Mini, pflichtQuelle, Quellenkarte, typEtikett, Vertiefung } from './seiten-1-4'
import { eingabe, FeedbackKriterien, Kaestchen, schrittTeile, Zeile } from './seiten-5-8'
import { Begriffsnetz, ChecklisteZweispaltig, GlossarStreifen } from './begriffsnetz'
import { BeispielBand } from './produkt-bild'
import { fm, fmLf, fmSpur } from '../../../../lib/fork/feld'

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
// Seit 05.12.2026 11 Seiten: `v42-h12-sN` behält die alte Nummer (S. 2 «Mein Ziel» entfällt), damit das CSS
// je Seite gleich bleibt — `v42-h12-s3` ist heute die gedruckte S. 2.
export const KLASSEN_12 = ['v42-s1 v42-h12-s1', 'v42-s2 v42-h12-s3', 'v42-s2 v42-s6 v42-h12-s4', 'v42-s3 v42-s6 v42-h12-s5', 'v42-s3 v42-s6 v42-h12-s6', 'v42-s4 v42-s6 v42-h12-s7', 'v42-s5 v42-s6 v42-h12-s8', 'v42-s7 v42-h12-s9', 'v42-s5 v42-s8 v42-h12-s10', 'v42-s8 v42-h12-s11', 'v42-s8 v42-s4 v42-h12-s12']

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

/**
 * Methodenkarte unter einer Leitfrage bzw. der Arbeitsfläche. Zeigt, was die Kartei hergibt
 * (Auswahl in `karteInhalt`, v42-profil): Schritte mit Erklärung, Beispiel, typischer Fehler,
 * Merksatz und die Übertragung auf diese Abgabe (`fuer` im Kopf, `tun` darunter).
 */
export function KarteKurz({ m, seite, marke }: { m?: Methode; seite: keyof typeof KARTE_UMFANG; marke?: { 'data-feld'?: string } }) {
  const k = karteInhalt(m, KARTE_UMFANG[seite])
  if (!k) return null
  return (
    <section className="v42-k12" {...marke}>
      <div className="v42-k12-kopf">
        <b>{k.name}</b>
        {k.fuer && <i>{k.fuer}</i>}
        <span>{k.lehrmittel ? '▣ ' : ''}{k.herkunft}</span>
      </div>
      <div className="v42-k12-raster">
        <div className="v42-k12-links">
          <div className="v42-k12-mini">Schritte</div>
          <ol>{k.schritte.map((s, i) => <li key={i}><b>{i + 1}</b> <span>{s}</span></li>)}</ol>
          {k.lesen && <p className="v42-k12-lesen"><b>Im Lehrmittel:</b> {k.lesen}</p>}
        </div>
        <div className="v42-k12-rechts">
          <div className="v42-k12-bsp">
            <div className="v42-k12-mini">Beispiel</div>
            {k.beispiel.map((x, i) => <p key={i}>{x}</p>)}
          </div>
          {k.fehler && <div className="v42-k12-fehler"><div className="v42-k12-mini">Typischer Fehler</div><p>{k.fehler}</p></div>}
        </div>
      </div>
      {k.tun && <p className="v42-k12-tun"><b>Bei dieser Abgabe:</b> {k.tun}</p>}
      {k.merk && <p className="v42-k12-merk"><b>Merke:</b> {k.merk}</p>}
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
 * Leitfrage im 12-Seiten-Heft (Entscheid Pietro 03.12.2026): oben die Frage über die volle Breite,
 * darunter eine Zeile mit zwei Spalten — links das Schreibfeld, rechts das Hilfen-Panel (neutrale
 * helle Fläche, kein Karo). Beide Spalten sind gleich hoch; das Feld hat seine Mindesthöhe, das Panel
 * seinen Inhalt, und die Zeile wächst in den freien Platz der Seite. Anders als im 8-Seiten-Heft
 * steuert die Seite, welche Hilfen stehen (`hilfen`).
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
    <section className="v42-lf v42-lf12 v42-lf-waechst">
      <div className="v42-lf-kopf">
        <span className="v42-lf-nr">{nrLabel ?? `LF${lf.nr}`}</span>
        <p className="v42-lf-text" {...fmLf(props.sit, lf, 'text')}>{lf.text}</p>
      </div>
      {!ohneMeta && (
        <div className="v42-lf-meta">
          {lf.knoten_ref && <span className="v42-ref"><Fundstelle text={w.fundstelle(lf.knoten_ref)} /></span>}
          {lf.liefert && <span className="v42-liefert"><span className="v42-tag">➜ {w.liefert}</span> {lf.liefert}</span>}
        </div>
      )}
      <div className="v42-lf12-reihe">
        <div className="v42-lf12-feld">
          {vorFeld}
          <Feld minMm={minMm} wert={props.edits[feldKey] || ''} onChange={(v) => props.onEdit(feldKey, v)} editierbar={props.mode === 'fill'} />
        </div>
        {hilfen && <aside className="v42-scaffold v42-lf12-hilfen" {...fmLf(props.sit, lf, 'scaffolding')}>{hilfen}</aside>}
      </div>
    </section>
  )
}

/** «So gehen Sie vor»: die Strategien der Leitfrage, oder eine eigene Liste (Hilfe einer Frage). */
function Strategien({ lf, liste }: { lf?: Leitfrage; liste?: string[] }) {
  const s = (liste ?? lf?.scaffolding?.strategien)?.filter(Boolean) ?? []
  if (!s.length) return null
  return <div><Mini>So gehen Sie vor</Mini><ul>{s.map((x, i) => <li key={i}>{x}</li>)}</ul></div>
}

/**
 * Kasten «Klassenchat» (`Leitfrage.stimmen`): unter den Hilfen der Hilfespalte, als Smartphone-Chat.
 * Je Aussage eine Nachricht (links) und mit Daumen hoch und runter darin,
 * darunter die eigene Antwort (rechts): «weil …» auf zwei Linien, auf drei, wenn im Panel Platz bleibt
 * ({@link DRITTE_LINIE}). Der Kasten wird nie auf die Höhe des Panels gestreckt. Beide Formen (`chat`, `sprechblasen`) sehen gleich aus. Die Lösung steht nie hier.
 * `feldKey` ist der Eingabename der Leitfrage; die Antworten hängen sich mit `_stimme_n_…` an.
 * Prototyp 08.12.2026: nur HTML, Word zeigt noch die Fassung mit Ankreuzkästchen.
 */
function Daumen({ runter, an, onToggle, label }: { runter?: boolean; an: boolean; onToggle?: () => void; label: string }) {
  const bild = (
    <svg viewBox="0 0 24 24" aria-hidden="true" className={runter ? 'runter' : undefined}>
      <path d="M2 10h4v11H2zM8 21V10l4.5-8c1.7 0 2.7 1.3 2.4 3L14 9h6c1.4 0 2.3 1.2 2 2.5l-1.8 8c-.2.9-1 1.5-2 1.5z" />
    </svg>
  )
  if (!onToggle) return <span className="v42-st-daumen">{bild}</span>
  return (
    <button type="button" className={an ? 'v42-st-daumen an' : 'v42-st-daumen'} role="checkbox" aria-checked={an} aria-label={label} onClick={onToggle}>
      {bild}
    </button>
  )
}

/**
 * Dritte Schreiblinie, nur wenn sie für alle Antworten des Kastens ins Panel passt. Als Text, weil
 * dasselbe in der Vorschau (React) und im exportierten, statischen HTML laufen muss.
 */
const DRITTE_LINIE = `function (handy) {
  var panel = handy && handy.parentElement
  if (!panel) return
  handy.classList.remove('drei')
  var letztes = panel.lastElementChild
  while (letztes && letztes.tagName === 'SCRIPT') letztes = letztes.previousElementSibling
  var p = panel.getBoundingClientRect()
  if (!letztes || !panel.offsetHeight || !p.height) return
  var massstab = p.height / panel.offsetHeight
  var stil = getComputedStyle(panel)
  var frei = (p.bottom - letztes.getBoundingClientRect().bottom) / massstab - parseFloat(stil.paddingBottom) - parseFloat(stil.borderBottomWidth)
  var noetig = handy.querySelectorAll('.v42-st-antwort').length * 4.5 * 96 / 25.4
  if (frei >= noetig + 1) handy.classList.add('drei')
}`

function Stimmen({ st, feldKey, props }: { st: ReturnType<typeof stimmenVon>; feldKey: string; props: HeftSeiteProps }) {
  const handy = useRef<HTMLElement>(null)
  useEffect(() => {
    const messen = new Function(`return ${DRITTE_LINIE}`)() as (el: HTMLElement | null) => void
    void document.fonts.ready.then(() => messen(handy.current))
  })
  if (!st) return null
  const fill = props.mode === 'fill'
  return (
    <section className="v42-stimmen v42-handy" ref={handy}>
      <div className="v42-st-kopf">{(st.form === 'chat' && st.titel) || STIMMEN_CHAT_NAME}</div>
      <p className="v42-st-anweisung">Stimmt das? Daumen wählen und begründen.</p>
      {st.aussagen.map((a, i) => {
        const k = `${feldKey}_stimme_${i + 1}`
        const wahl = props.edits[`${k}_wahl`] || ''
        const setzeWahl = (w: string) => props.onEdit(`${k}_wahl`, wahl === w ? '' : w)
        return (
          <div className="v42-st-eintrag" key={i}>
            <div className="v42-st-blase">
              <div className="v42-st-oben">
                <span className="v42-st-wer">{a.wer}</span>
                <span className="v42-st-wahl">
                  <Daumen an={wahl === 'ja'} onToggle={fill ? () => setzeWahl('ja') : undefined} label={`${a.wer}: ${STIMMEN_JA}`} />
                  <Daumen runter an={wahl === 'nein'} onToggle={fill ? () => setzeWahl('nein') : undefined} label={`${a.wer}: ${STIMMEN_NEIN}`} />
                </span>
              </div>
              {a.text}
            </div>
            <div className="v42-st-antwort">
              <div className="v42-h12-zeile v42-st-weil">
                <span className="v42-h12-zeile-label">{STIMMEN_WEIL}</span>
                <Zeile value={props.edits[`${k}_weil`] || ''} onChange={fill ? (v) => props.onEdit(`${k}_weil`, v) : undefined} />
              </div>
            </div>
          </div>
        )
      })}
      <script dangerouslySetInnerHTML={{ __html: `(function (s) { addEventListener('load', function () { document.fonts.ready.then(function () { (${DRITTE_LINIE})(s) }) }) })(document.currentScript.parentElement)` }} />
    </section>
  )
}

/**
 * Panel-Baustein «Fertig, wenn …» (`Leitfrage.fertig_wenn`, `fragen_fertig_wenn`): zwei bis drei prüfbare
 * Häkchen-Punkte zur Antwort, ganz unten im Hilfen-Panel. Kontur wie die übrigen Kästen, kein Karo.
 */
function FertigWenn({ punkte, feldKey, props }: { punkte: string[]; feldKey: string; props: HeftSeiteProps }) {
  if (!punkte.length) return null
  const fill = props.mode === 'fill'
  return (
    <section className="v42-fertig">
      <div className="v42-fertig-titel">{FERTIG_TITEL}</div>
      <ul>
        {punkte.map((x, i) => {
          const k = `${feldKey}_fertig_${i + 1}`
          const an = !!props.edits[k]
          return <li key={i}><Kaestchen an={an} onToggle={fill ? () => props.onEdit(k, an ? '' : 'x') : undefined} label={x} /> <span>{x}</span></li>
        })}
      </ul>
    </section>
  )
}

/**
 * «Fundzeilen» statt Tabelle (Entscheid Pietro 03.12.2026): je Fund ein nummerierter Block in voller Breite
 * des Schreibfelds, darin je Etikett eine Zeile mit Linie dahinter. Mindesthöhe {@link FUNDZEILE_MM} mm je
 * Block; die Blöcke wachsen mit dem Feld. Die Eingaben heissen `<keyPrefix>_<Block>_<Etikett>`.
 */
function Fundzeilen({ f, keyPrefix, props, marke }: { f: FundzeilenSpec; keyPrefix: string; props: HeftSeiteProps; marke?: Record<string, string | undefined> }) {
  const fill = props.mode === 'fill'
  return (
    <div className="v42-fz-liste" {...marke}>
      {Array.from({ length: f.zeilen }, (_, n) => (
        <div className="v42-fz" key={n} style={{ minHeight: `${Math.max(FUNDZEILE_MM, Math.ceil(f.etiketten.length / (f.etiketten.length >= 4 ? 2 : 1)) * 7.3)}mm` }}>
          <span className="v42-fz-nr">{n + 1}</span>
          <div className={f.etiketten.length >= 4 ? 'v42-fz-felder zwei' : 'v42-fz-felder'}>
            {f.etiketten.map((e, j) => {
              const k = `${keyPrefix}_${n + 1}_${j + 1}`
              return (
                <div className="v42-fz-feld" key={j}>
                  <span className="v42-fz-etikett">{e}:</span>
                  <Zeile value={props.edits[k] || ''} onChange={fill ? (v) => props.onEdit(k, v) : undefined} />
                </div>
              )
            })}
          </div>
        </div>
      ))}
    </div>
  )
}

/** Denkhilfe (S. 7, Spur ohne Medien) im Heft 12: keine Tabelle, die Spaltenköpfe werden zu Etiketten von drei Fundzeilen. */
function DenkhilfeFund({ k, props }: { k: NonNullable<SituationJson['kasten_s4']>; props: HeftSeiteProps }) {
  const f = fundzeilenVon({ etiketten: k.spalten ?? [] }, 3)
  return (
    <Kasten label={k.titel} className="v42-denkhilfe v42-h12-denk">
      {f && <Fundzeilen f={f} keyPrefix={`${props.ns}denkhilfe`} props={props} />}
      {k.hinweis && <p className="v42-hinweis">{k.hinweis}</p>}
    </Kasten>
  )
}

/**
 * Baustein «Auf einem separaten Blatt» (Entscheid Pietro 03.12.2026): kompakter Kasten in voller Breite unter der Frage —
 * Titel mit Symbol, Anweisung, die Form als EINE Kopfzeile (nur Namen, nichts zum Ausfüllen), Hinweis zur Abgabe.
 */
function SeparatKasten({ s, marke }: { s: { anweisung: string; kopf: string[] }; marke?: Record<string, string | undefined> }) {
  return (
    <section className="v42-sep" {...marke}>
      <div className="v42-sep-titel"><span className="v42-sep-symbol" aria-hidden="true">▤</span>{SEPARAT_TITEL}</div>
      <p className="v42-sep-text">{s.anweisung}</p>
      <p className="v42-sep-kopf"><span className="v42-sep-kopf-label">{SEPARAT_KOPF_LABEL}</span>{s.kopf.join(' · ')}</p>
      <p className="v42-sep-hinweis">{SEPARAT_HINWEIS}</p>
    </section>
  )
}

/** Kurzes Feld «Das Wichtigste daraus»: {@link SEPARAT_LINIEN} Linien, die sich auf die Höhe des Panels verteilen. */
function WichtigstesFeld({ titel, keyPrefix, props }: { titel: string; keyPrefix: string; props: HeftSeiteProps }) {
  const fill = props.mode === 'fill'
  return (
    <div className="v42-wichtig">
      <div className="v42-wichtig-titel">{titel}</div>
      <div className="v42-wichtig-linien">
        {Array.from({ length: SEPARAT_LINIEN }, (_, n) => {
          const k = `${keyPrefix}_${n + 1}`
          return <div className="v42-wichtig-zeile" key={n}><Zeile value={props.edits[k] || ''} onChange={fill ? (v) => props.onEdit(k, v) : undefined} /></div>
        })}
      </div>
    </div>
  )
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

// ── Seite 1 · Situation und Ziel ──────────────────────────────────────────
// Seit 05.12.2026 (Entscheid Pietro) trägt S. 1 auch das frühere «Mein Ziel»: ohne Persona, ohne Übersicht
// Teil 1–3 und ohne Quellenhinweis (der QR-Code steht auf der Quellenseite). Kompetenz und Sprachmodi unter
// der Situation, «Ihr Weg» und «Ihr Produkt» in einem Kasten, Lehrmittel als Fliesstext. Das Heft hat 11 Seiten.

function S1(props: HeftSeiteProps) {
  const { sit } = props
  const hp = sit.handlungsprodukt
  const komp = kompetenzen(sit)
  const modi = sit.nrlp?.sprachmodi ?? []
  const w = worte(sit)
  const zahlen = sit.zahlen_tabelle ?? []
  const paare: (typeof zahlen)[] = []
  for (let i = 0; i < zahlen.length; i += 2) paare.push(zahlen.slice(i, i + 2))
  return (
    <>
      <header className="v42-s1-kopf">
        <SeitenKopf nr={S12.situation} titel="Situation" />
        <h1 className="v42-titel" {...fm(sit, 'titel')}>{sit.titel}</h1>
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
      {(komp.length > 0 || modi.length > 0) && (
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
      )}
      <div className="v42-s1-fragen">
        <div className="leitfrage-callout v42-leitfrage" {...fm(sit, 'leitfrage')}>{sit.leitfrage}</div>
        {sit.mehrdeutigkeit?.trade_off && (
          <div className="v42-spannung">
            <Mini>{w.spannungsfeld}</Mini>
            <p className="v42-spannung-titel">{sit.mehrdeutigkeit.trade_off}</p>
            {sit.mehrdeutigkeit.hint && <p className="v42-spannung-hint" {...fm(sit, 'mehrdeutigkeit.hint')}>{sit.mehrdeutigkeit.hint}</p>}
          </div>
        )}
      </div>
      <Schreibkasten
        label="Meine erste Antwort"
        text={`Beantworten Sie die Leitfrage spontan in zwei Sätzen. Auf S. ${S12.rueckblick} kommen Sie darauf zurück.`}
        feldKey={`${kern(sit)}erste_antwort`}
        mm={16}
        props={props}
      />
      <p className="v42-anweisung">
        <strong>So starten Sie:</strong> {w.soStarten}
      </p>
      {(sit.leitfragen_intro || hp?.titel || hp?.beschreibung) && (
        <Kasten className="v42-ziel">
          {sit.leitfragen_intro && (
            <div className="v42-intro">
              <Mini>Ihr Weg durch die Leitfragen</Mini>
              <p {...fm(sit, 'leitfragen_intro')}>{sit.leitfragen_intro}</p>
            </div>
          )}
          {(hp?.titel || hp?.beschreibung) && (
            <div className="v42-produkt">
              <Mini>Ihr Produkt</Mini>
              {hp?.titel && <div className="v42-produkt-titel" {...fm(sit, 'handlungsprodukt.titel')}>{hp.titel}</div>}
              {hp?.beschreibung && <p className="v42-produkt-text" {...fm(sit, 'handlungsprodukt.beschreibung')}>{hp.beschreibung}</p>}
            </div>
          )}
        </Kasten>
      )}
      {(sit.quellen_anker?.length ?? 0) > 0 && (
        <div className="v42-s1-ressourcen" {...fm(sit, 'quellen_anker')}>
          <Mini>{w.imLehrmittel}</Mini>
          {sit.quellen_anker!.map((a, i) => (
            <span key={i}>{i > 0 && ' · '}<strong>{a.titel}</strong>{[a.unterueberschrift, a.ref, a.seiten].filter(Boolean).map((t, j) => <span key={j} className="v42-ressource-detail"> · {t}</span>)}</span>
          ))}
        </div>
      )}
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
          hilfen={<><Strategien lf={lf} /><Saetze titel="Satzanfänge" saetze={lf.scaffolding?.satzanfaenge} /><Woerter titel="Wörter für diese Seite" liste={sit.woerter_lf1} /><Stimmen st={stimmenVon(lf)} feldKey={`${kern(sit)}lf_${lf.nr}`} props={props} /><FertigWenn punkte={fertigWennVon(lf.fertig_wenn)} feldKey={`${kern(sit)}lf_${lf.nr}`} props={props} /></>}
        />
      )}
      <KarteKurz m={sit.karten?.lf1} seite={3} marke={fm(sit, 'karten.lf1')} />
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
          hilfen={<><Strategien lf={lf} /><Saetze titel="Satzanfänge" saetze={lf.scaffolding?.satzanfaenge} /><InsProdukt lf={lf} titel={w.insProdukt} /><Stimmen st={stimmenVon(lf)} feldKey={`${kern(sit)}lf_${lf.nr}`} props={props} /><FertigWenn punkte={fertigWennVon(lf.fertig_wenn)} feldKey={`${kern(sit)}lf_${lf.nr}`} props={props} /></>}
        />
      )}
      <KarteKurz m={sit.karten?.lf2} seite={4} marke={fm(sit, 'karten.lf2')} />
    </>
  )
}

// ── Seiten 5 und 6 · LF3 in Fragenform ────────────────────────────────────

function Frage({ lf, i, props, woerter }: { lf: Leitfrage; i: number; props: HeftSeiteProps; woerter?: { titel: string; liste?: { wort: string; erklaerung: string }[] } }) {
  const k = `${props.ns}lf_${lf.nr}_frage_${i + 1}`
  const hilfe = frageHilfe(lf, i)
  const separat = frageSeparat(lf, i)
  const fund = separat ? undefined : frageFundzeilen(lf, i)
  const stimmen = frageStimmen(lf, i)
  const fertig = frageFertigWenn(lf, i)
  return (
    <section className="v42-lf v42-lf12 v42-lf3-frage v42-lf-waechst">
      <div className="v42-lf-kopf">
        <span className="v42-lf-nr">{'abcdef'[i]})</span>
        <p className="v42-lf-text" {...fmLf(props.sit, lf, 'fragen')}>{lf.fragen![i]}</p>
      </div>
      {separat && <SeparatKasten s={separat} marke={fmLf(props.sit, lf, 'fragen_separat')} />}
      <div className={separat ? 'v42-lf12-reihe v42-sep-reihe' : 'v42-lf12-reihe'}>
        <div className="v42-lf12-feld">
          {separat ? (
            <WichtigstesFeld titel={separat.wichtigstes} keyPrefix={`${k}_wichtig`} props={props} />
          ) : fund ? (
            // Fundzeilen statt Tabelle: wächst in die Höhe des Felds, das sie ersetzt.
            <Fundzeilen f={fund} keyPrefix={`${k}_fund`} props={props} marke={fmLf(props.sit, lf, 'fragen_fundzeilen')} />
          ) : (
            <Feld minMm={30} wert={props.edits[k] || ''} onChange={(v) => props.onEdit(k, v)} editierbar={props.mode === 'fill'} />
          )}
        </div>
        {(hilfe || fund || separat || stimmen || fertig.length > 0 || woerter?.liste?.length) && (
          <aside className="v42-scaffold v42-lf12-hilfen" {...fmLf(props.sit, lf, 'fragen_hilfen')}>
            <Strategien liste={hilfe?.strategien} />
            <Saetze titel="Satzanfänge" saetze={hilfe?.satzanfaenge} />
            {woerter && <Woerter titel={woerter.titel} liste={woerter.liste} />}
            {fund && <p className="v42-fz-hinweis">{FUNDZEILEN_HINWEIS}</p>}
            <Stimmen st={stimmen} feldKey={k} props={props} />
            <FertigWenn punkte={fertig} feldKey={k} props={props} />
          </aside>
        )}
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
      {/* «Wörter zur Quelle» stehen im Hilfen-Panel von Frage a): spart eine Kastenhöhe auf der Seite und füllt das Panel. */}
      {lf?.fragen?.[0] && <Frage lf={lf} i={0} props={props} woerter={pflicht && (sit.woerter_quelle?.length ?? 0) > 0 ? { titel: 'Wörter zur Quelle', liste: sit.woerter_quelle } : undefined} />}
      <KarteKurz m={sit.karten?.lf3} seite={5} marke={fmSpur(sit, 'karten.lf3')} />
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
          hilfen={<><Strategien lf={lf} /><Saetze titel="Von der Quelle zu mir" saetze={sit.bruecke ?? lf.scaffolding?.satzanfaenge} /><InsProdukt lf={lf} titel={worte(sit).insProdukt} /><Stimmen st={stimmenVon(lf)} feldKey={`${ns}lf_${lf.nr}`} props={props} /><FertigWenn punkte={fertigWennVon(lf.fertig_wenn)} feldKey={`${ns}lf_${lf.nr}`} props={props} /></>}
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
          vorFeld={k?.typ === 'denkhilfe' ? <DenkhilfeFund k={k} props={props} /> : undefined}
          hilfen={<><Strategien lf={lf} /><Saetze titel="Satzanfänge" saetze={lf.scaffolding?.satzanfaenge} /><InsProdukt lf={lf} titel={w.insProdukt} />{k?.typ === 'denkhilfe' && <p className="v42-fz-hinweis">{FUNDZEILEN_HINWEIS}</p>}<Stimmen st={stimmenVon(lf)} feldKey={`${ns}lf_${lf.nr}`} props={props} /><FertigWenn punkte={fertigWennVon(lf.fertig_wenn)} feldKey={`${ns}lf_${lf.nr}`} props={props} /></>}
        />
      )}
      <KarteKurz m={sit.karten?.lf4} seite={7} marke={fmSpur(sit, 'karten.lf4')} />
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
          {rollenVon(sit).length > 0 && <p className="v42-h12-rollen" style={{ margin: '1mm 0 0', fontWeight: 600 }}>{rollenZeile(sit, S12.quelle)}</p>}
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
      <p className="methoden-intro">{arbeitsflaecheSatz(props.sit.handlungsprodukt?.schritte)}</p>
      {setze ? (
        <HandlungsFlaeche label={label} value={wert} onChange={setze} />
      ) : (
        <div className="hp-flaeche-wrap" style={{ position: 'relative' }}>
          <div className="hp-flaeche" />
          <div className="hp-flaeche-label">{label}</div>
        </div>
      )}
      <KarteKurz m={props.sit.karten?.produkt} seite={9} marke={fm(props.sit, 'karten.produkt')} />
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
        text={VERGLEICH_FRAGE(S12.situation)}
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
export const SEITEN_12: ComponentType<HeftSeiteProps>[] = [S1, S3, S4, S5, S6, S7, S8, S9, S10, S11, S12Rueckblick]
