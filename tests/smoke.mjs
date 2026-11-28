// Dependency-free smoke test: every file the page loads exists, every script parses,
// every id the scripts look up with $('…') exists in index.html, and the service worker precaches the scripts.
import fs from 'node:fs';
import vm from 'node:vm';
const html = fs.readFileSync('index.html', 'utf8');
let failed = 0;
const fail = m => { console.error('✗', m); failed++; };
const ok = m => console.log('✓', m);

const scripts = [...html.matchAll(/<script[^>]+src="([^"]+)"/g)].map(m => m[1]).filter(s => !/^https?:/.test(s));
for (const s of scripts) { if (!fs.existsSync(s)) fail(`missing script ${s}`); else { try { new vm.Script(fs.readFileSync(s, 'utf8'), { filename: s }); } catch (e) { fail(`${s} does not parse: ${e.message}`); } } }
ok(`${scripts.length} scripts present and parse`);

const ids = new Set([...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]));
const dup = [...html.matchAll(/\sid="([^"]+)"/g)].map(m => m[1]).filter((x, i, a) => a.indexOf(x) !== i);
if (dup.length) fail(`duplicate ids: ${[...new Set(dup)].join(', ')}`); else ok('no duplicate ids');

/* ids that scripts need at load time, and are not created by other scripts' templates */
const dynamic = new Set();
for (const s of scripts) { const src = fs.readFileSync(s, 'utf8'); for (const m of src.matchAll(/\bid="([^"$]+)"/g)) dynamic.add(m[1]); for (const m of src.matchAll(/\.id\s*=\s*'([^']+)'/g)) dynamic.add(m[1]); }
for (const s of scripts) {
    const src = fs.readFileSync(s, 'utf8');
    for (const m of src.matchAll(/\$\('([a-z][\w-]*)'\)/g)) if (!ids.has(m[1]) && !dynamic.has(m[1])) fail(`${s} looks up #${m[1]} which is not in index.html`);
}
ok('every $(\'id\') lookup resolves');

const sw = fs.readFileSync('sw.js', 'utf8');
for (const s of scripts) if (!sw.includes(`'${s}'`)) fail(`sw.js does not precache ${s}`);
ok('service worker precaches every script');

for (const f of ['manifest.webmanifest']) JSON.parse(fs.readFileSync(f, 'utf8'));
const m = JSON.parse(fs.readFileSync('manifest.webmanifest', 'utf8'));
for (const i of m.icons || []) if (!fs.existsSync(i.src)) fail(`manifest icon missing: ${i.src}`);
ok('manifest and icons');

if (failed) { console.error(`\n${failed} problem(s)`); process.exit(1); }
console.log('\nAll smoke checks passed');
