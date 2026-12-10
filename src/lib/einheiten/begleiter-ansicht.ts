// begleiter-ansicht.ts — die HTML-Seite des kurzen Begleiters: «In 5 Minuten» offen, alles
// andere eingeklappt, je Abschnitt ein Häkchen für den Druck. Eine Quelle für die Webseite
// (/einheiten/<id>/begleiter) und die lokale Vorschau (scripts/check-begleiter.mjs).
import { Marked } from 'marked'
import type { Abschnitt } from './begleiter-gen'

const marked = new Marked({ gfm: true })
// Callouts der Handschicht (`> [!typ] Titel`) als fette Titelzeile im Zitat.
const html = (md: string) => marked.parse(md.replace(/^> \[!\w+\]\s*(.*)$/gm, '> **$1**\n>')) as string
const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')

const CSS = `
body{font:15px/1.5 Arial,sans-serif;color:#111;max-width:820px;margin:0 auto;padding:16px}
h1{font-size:22px;border-bottom:4px solid #0E6E3A;padding-bottom:8px}h3{font-size:15px;color:#094d28;margin:18px 0 6px}
table{border-collapse:collapse;width:100%;font-size:13px;margin:8px 0}td,th{border:1px solid #cbd5d0;padding:4px 6px;text-align:left;vertical-align:top}th{background:#e8f3ec}
blockquote{margin:8px 0;padding:4px 12px;border-left:4px solid #0E6E3A;background:#f6faf7}
a{color:#094d28}
section{border:1px solid #cbd5d0;border-radius:6px;margin:8px 0;display:flex;align-items:flex-start}
section>label{padding:11px 4px 0 12px}details{flex:1;min-width:0;padding:0 12px}summary{cursor:pointer;font-weight:bold;padding:10px 0;color:#094d28}
.leiste{position:sticky;top:0;background:#fff;padding:8px 0;border-bottom:1px solid #cbd5d0;display:flex;gap:8px;flex-wrap:wrap;align-items:center;z-index:1}
button,.knopf{font:inherit;padding:6px 12px;border:1px solid #0E6E3A;border-radius:6px;background:#fff;color:#094d28;cursor:pointer;text-decoration:none}button.haupt{background:#0E6E3A;color:#fff}
@media (max-width:600px){table{display:block;overflow-x:auto}}
@page{margin:11mm}
@media print{body{max-width:none;padding:0;font-size:10pt}h1{font-size:15pt;margin:0 0 4px}h3{margin:8px 0 3px}p,ul,ol{margin:4px 0}table{display:table;font-size:8.5pt}.leiste,section>label,.hinweis,.zurueck{display:none}section{border:0;display:block;margin:0 0 6mm}section.aus{display:none}details{padding:0}tr,blockquote{break-inside:avoid}h3,summary{break-after:avoid}}
`

const SKRIPT = `
const secs=[...document.querySelectorAll('section')]
const stand=()=>{let n=0;for(const s of secs){const an=s.querySelector('input').checked;s.classList.toggle('aus',!an);if(an)n++}document.getElementById('zahl').textContent=n+' von '+secs.length+' gewählt'}
function waehle(alle){secs.forEach((s,i)=>s.querySelector('input').checked=alle||i===0);stand()}
let vorher
addEventListener('beforeprint',()=>{vorher=secs.map(s=>s.querySelector('details').open);secs.forEach(s=>{if(!s.classList.contains('aus'))s.querySelector('details').open=true})})
addEventListener('afterprint',()=>secs.forEach((s,i)=>s.querySelector('details').open=vorher[i]))
addEventListener('change',stand);stand()
`

export function begleiterSeite(o: {
  titel: string
  abschnitte: Abschnitt[]
  zurueck?: string
  word?: string
}): string {
  const teile = o.abschnitte.map((a) =>
    `<section id="${a.id}"${a.offen ? '' : ' class="aus"'}><label><input type="checkbox" aria-label="${esc(a.titel)} drucken"${a.offen ? ' checked' : ''}></label><details${a.offen ? ' open' : ''}><summary>${esc(a.titel)}</summary>${html(a.md)}</details></section>`)
  return `<!doctype html>
<html lang="de-CH"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>Begleiter ${esc(o.titel)}</title>
<style>${CSS}</style></head><body>
${o.zurueck ? `<a class="zurueck" href="${esc(o.zurueck)}">← Workbench</a>` : ''}
<h1>Begleiter · ${esc(o.titel)}</h1>
<p class="hinweis">Häkchen wählen, was gedruckt wird. Nur für Lehrpersonen: Die Seite enthält Lösungen.</p>
<div class="leiste"><button class="haupt" onclick="print()">Ausgewähltes drucken</button><button onclick="waehle(true)">Alles wählen</button><button onclick="waehle(false)">Nur 5 Minuten</button>${o.word ? `<a class="knopf" href="${esc(o.word)}">Ausführliche Fassung als Word</a>` : ''}<span id="zahl"></span></div>
${teile.join('\n')}
<script>${SKRIPT}</script>
</body></html>`
}
