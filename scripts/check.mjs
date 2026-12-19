// Sikkerhedsnet før udrulning: stopper en ødelagt version, så den gamle forbliver online.
// Kører i Netlify-build (netlify.toml) og kan køres lokalt: node scripts/check.mjs
import { readFileSync, readdirSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { writeFileSync } from 'node:fs';

const fails = [];
const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const scripts = [...html.matchAll(/<script(?![^>]*\bsrc=)[^>]*>([\s\S]*?)<\/script>/g)].map(m => m[1]).filter(s => s.trim().length > 500);
if (!scripts.length) fails.push('Fandt intet hovedscript i index.html');
const main = scripts.sort((a, b) => b.length - a.length)[0] || '';

// 1) Syntaks
const f = join(tmpdir(), 'unisjak-main-check.js'); writeFileSync(f, main);
try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); } catch (e) { fails.push('Syntaksfejl i hovedscriptet:\n' + String(e.stderr || e.message).split('\n').slice(0, 6).join('\n')); }

// 2) Samme funktionsnavn to gange (den senere vinder stille og roligt – gav driftstop 13/12)
const names = [...main.matchAll(/^(?:async\s+)?function\s+([A-Za-z0-9_$]+)\s*\(/gm)].map(m => m[1]);
const seen = new Map(); names.forEach(n => seen.set(n, (seen.get(n) || 0) + 1));
const dup = [...seen].filter(([, n]) => n > 1).map(([n]) => n);
if (dup.length) fails.push('Funktioner med samme navn flere gange: ' + dup.join(', '));

// 3) Handlinger i knapperne skal have en case (en knap uden case gør ingenting)
const cases = new Set([...main.matchAll(/case\s+'([a-z0-9_-]+)'\s*:/gi)].map(m => m[1]));
const acts = new Set([...html.matchAll(/data-act="([a-z0-9_-]+)"/gi)].map(m => m[1]));
const missing = [...acts].filter(a => !cases.has(a));
if (missing.length > 25) fails.push('Mange knapper mangler en handling: ' + missing.slice(0, 15).join(', ') + ' …');
else if (missing.length) console.warn('Bemærk, knapper uden case: ' + missing.join(', '));

// 4) Netlify-funktioner skal kunne læses som moduler
for (const fn of readdirSync(new URL('../netlify/functions', import.meta.url)).filter(n => n.endsWith('.mjs'))) {
  try { execFileSync(process.execPath, ['--check', new URL('../netlify/functions/' + fn, import.meta.url).pathname], { stdio: 'pipe' }); }
  catch (e) { fails.push('Syntaksfejl i netlify/functions/' + fn); }
}

if (fails.length) { console.error('\n✖ Tjekket fejlede – udrulningen stoppes, så den nuværende version bliver online:\n- ' + fails.join('\n- ')); process.exit(1); }
// knapper skal kunne nås: en "case 'x-…'" inde i en "if (act.startsWith('y-')) switch" med et andet præfiks bliver aldrig kørt
{
  const a = html.indexOf('async function handleAct(act, el) {'), b = html.indexOf('\n}\n', a);
  let cur = null; const lost = [];
  for (const line of html.slice(a, b).split('\n')) {
    const m = line.match(/^\s*if \(act\.startsWith\('([a-z]+-)'\)\) switch/); if (m) { cur = m[1]; continue; }
    if (cur && /^    \}/.test(line)) cur = null;
    for (const c of line.matchAll(/case '([a-z0-9-]+)'/g)) if (cur && !c[1].startsWith(cur)) lost.push(c[1] + ' (ligger under ' + cur + ')');
  }
  if (lost.length) { console.error('✖ Knapper der aldrig nås:', lost.join(', ')); process.exit(1); }
}
console.log('✔ Tjek bestået: syntaks, dubletter, knapper (' + acts.size + '), funktioner.');
