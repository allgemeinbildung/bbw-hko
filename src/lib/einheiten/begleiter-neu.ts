// begleiter-neu.ts — welche Einheiten den neuen, kurzen Begleiter haben («Neu» an «Lies mich!»).
// Nur serverseitig importieren: didaktik.json ist für Lehrpersonen und gehört in kein Client-Bündel.
const didaktikDateien = Object.keys(import.meta.glob('../../data/einheiten/*/didaktik.json'))

export const hatNeuenBegleiter = (id: string) => didaktikDateien.some((p) => p.endsWith(`/${id}/didaktik.json`))
