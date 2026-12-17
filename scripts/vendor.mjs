// Kopierer bibliotekerne fra node_modules til /vendor ved udgivelse (Netlify: npm install && node scripts/vendor.mjs).
// Mangler en fil, springes den over med en advarsel; appen falder så tilbage til den eksterne adresse og virker stadig.
import { cpSync, existsSync, mkdirSync } from 'node:fs';
const J = [
  ['leaflet/dist/leaflet.js', 'vendor/leaflet/leaflet.js'], ['leaflet/dist/leaflet.css', 'vendor/leaflet/leaflet.css'], ['leaflet/dist/images', 'vendor/leaflet/images'],
  ['@supabase/supabase-js/dist/umd/supabase.js', 'vendor/supabase/supabase.js'],
  ['@fortawesome/fontawesome-free/css/all.min.css', 'vendor/fontawesome/css/all.min.css'], ['@fortawesome/fontawesome-free/webfonts', 'vendor/fontawesome/webfonts'],
  ['shpjs/dist/shp.min.js', 'vendor/shpjs/shp.min.js'],
  ['three/build/three.module.min.js', 'vendor/three/three.module.min.js'], ['delaunator/delaunator.min.js', 'vendor/delaunator/delaunator.min.js'],
  ['pdfjs-dist/build/pdf.min.js', 'vendor/pdfjs/pdf.min.js'], ['pdfjs-dist/build/pdf.worker.min.js', 'vendor/pdfjs/pdf.worker.min.js'],
];
let ok = 0;
for (const [from, to] of J) {
  const src = 'node_modules/' + from;
  if (!existsSync(src)) { console.warn('MANGLER ' + src + ' (falder tilbage til ekstern adresse)'); continue; }
  mkdirSync(to.replace(/\/[^/]+$/, ''), { recursive: true }); cpSync(src, to, { recursive: true }); ok++;
}
console.log('vendor: ' + ok + ' af ' + J.length + ' kopieret');
