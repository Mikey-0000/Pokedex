// Production build for GitHub Pages: node tools/build.mjs [outDir]
// Concatenates the deferred scripts (in page order) into one app.bundle.js, rewrites index.html and the
// service worker's precache list, and copies the remaining static files. The repo itself stays unbundled.
import fs from 'node:fs';
import path from 'node:path';
const out = process.argv[2] || '_site';
fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out, { recursive: true });
let html = fs.readFileSync('index.html', 'utf8');
const re = /[ \t]*<script defer src="([\w.-]+\.js)"><\/script>\n/g;
const files = [...html.matchAll(re)].map(m => m[1]).filter(f => f !== 'sw.js');
let first = true;
html = html.replace(re, (m, f) => (f === 'sw.js' ? m : first ? ((first = false), '        <script defer src="app.bundle.js"></script>\n') : ''));
const code = files.map(f => `/* ${f} */\n` + fs.readFileSync(f, 'utf8').replace(/^'use strict';\n?/, '')).join('\n;\n');
fs.writeFileSync(path.join(out, 'app.bundle.js'), "'use strict';\n" + code);
fs.writeFileSync(path.join(out, 'index.html'), html);
let sw = fs.readFileSync('sw.js', 'utf8');
sw = sw.replace(/const ASSETS = \[([^\]]*)\];/, (m, list) => {
    const keep = list.split(',').map(s => s.trim().replace(/^'|'$/g, '')).filter(s => s && !files.includes(s));
    return `const ASSETS = [${[...keep, 'app.bundle.js'].map(s => `'${s}'`).join(', ')}];`;
});
fs.writeFileSync(path.join(out, 'sw.js'), sw);
for (const f of ['style.css', 'manifest.webmanifest', 'icon.svg']) fs.copyFileSync(f, path.join(out, f));
fs.cpSync('images', path.join(out, 'images'), { recursive: true });
console.log(`bundled ${files.length} scripts into app.bundle.js (${(fs.statSync(path.join(out, 'app.bundle.js')).size / 1024).toFixed(0)} KB)`);
