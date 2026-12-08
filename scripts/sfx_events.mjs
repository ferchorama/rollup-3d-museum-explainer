// Build the film's sound-event list from its own timing: a whoosh on every camera cut, a tick on every label,
// the end-card whoosh, plus the film's SFX_EXTRA (plan.js). Output feeds real-sfx from_cues.py.
// usage: node sfx_events.mjs <hyperframes dir> <out events.json>
import fs from 'node:fs'; import os from 'node:os'; import path from 'node:path'; import { pathToFileURL } from 'node:url';
const [hf, out] = process.argv.slice(2);
const js = path.join(hf, 'assets', 'js');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'sfxev-'));
const three = pathToFileURL(path.resolve(hf, 'assets/lib/three/three.module.js')).href;
for (const f of ['plan.js', 'overlay.js', 'words.js']) {
  let s = fs.readFileSync(path.join(js, f), 'utf8');
  s = s.replace(/from ['"]three['"]/g, `from '${three}'`);  // node has no importmap
  fs.writeFileSync(path.join(tmp, f), s);
}
const { CUTS, END_AT, SFX_EXTRA = [] } = await import(pathToFileURL(path.join(tmp, 'plan.js')).href);
const { LABELS = [] } = await import(pathToFileURL(path.join(tmp, 'overlay.js')).href);
const r = (x) => +x.toFixed(3);
const ev = [
  ...CUTS.map((t) => ({ t: r(t - 0.18), type: 'whoosh', len: 0.45, g: 0.7 })),
  ...LABELS.map((l) => ({ t: r(l.a + 0.02), type: 'tick', g: 0.55 })),
  ...SFX_EXTRA.map((e) => ({ ...e, t: r(e.t) })),
  { t: r(END_AT - 0.1), type: 'whoosh', len: 0.6, g: 0.75 },
].sort((a, b) => a.t - b.t);
fs.writeFileSync(out, JSON.stringify(ev, null, 1));
fs.rmSync(tmp, { recursive: true, force: true });
console.log(`${ev.length} events -> ${out} (${CUTS.length} cuts, ${LABELS.length} labels, ${SFX_EXTRA.length} extra)`);
