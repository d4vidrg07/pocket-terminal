// Comprueba los textos en inglés: que no falte ni sobre ninguno, que tengan los mismos huecos y que no se cuele español.
globalThis.IDIOMA = 'en';
const fs = require('fs'), W = require('path').join(__dirname, '../app/src/main/assets/web/'); let mal = 0; const fallo = (...x) => { mal++; console.log(...x); };
['en', 'idioma', 'shell', 'comandos', 'misiones', 'ejercicios', 'preguntas'].forEach(f => require(W + f + '.js'));

// Lee una cadena o plantilla a partir de su comilla y devuelve [texto con huecos {0}, {1}…, posición final]
function texto(s, i, dentro) {
  const c = s[i++]; let t = '', n = 0;
  for (; s[i] !== c; i++) {
    if (s[i] === '\\') { const m = /^\\(x[0-9a-f]{2}|u[0-9a-f]{4}|[^])/i.exec(s.slice(i, i + 6))[0]; t += Function('return "' + (m === '\\`' ? '`' : m) + '"')(); i += m.length - 1; }
    else if (c === '`' && s[i] === '$' && s[i + 1] === '{') { t += `{${n++}}`; i = codigo(s, i + 2, dentro); }
    else t += s[i];
  }
  return [t, i + 1];
}
// Recorre código hasta la llave que cierra y apunta cada $t que encuentra
function codigo(s, i, ve) {
  for (let hondo = 0; i < s.length; i++) {
    if (s[i] === '/' && s[i + 1] === '/' && /\s/.test(s[i - 1] ?? '\n')) i = s.indexOf('\n', i);
    else if (s[i] === '/' && /[(,=:!&|?{};\s]\s*$/.test(s.slice(i - 2, i)) && s[i + 1] !== ' ' && s[i + 1] !== '*') { for (let c = false, j = i + 1; ; j++) { if (s[j] === '\\') j++; else if (s[j] === '[') c = true; else if (s[j] === ']') c = false; else if (s[j] === '/' && !c) { i = j; break; } } }
    else if ('\'"`'.includes(s[i])) { const es = s.slice(i - 3, i) === '$t(' || s.slice(i - 2, i) === '$t', [t, fin] = texto(s, i, ve); if (es) ve(t); i = fin - 1; }
    else if (s[i] === '{') hondo++;
    else if (s[i] === '}' && !hondo--) return i;
  }
}
const usados = new Set(), huecos = t => [...new Set(t.match(/\{\d+\}/g))].sort().join('');
for (const f of ['shell', 'comandos', 'misiones', 'ejercicios', 'app']) codigo(fs.readFileSync(W + f + '.js', 'utf8'), 0, t => { usados.add(t); if (!(t in EN)) fallo(f, 'sin inglés:', t); });
for (const l of fs.readFileSync(W + 'index.html', 'utf8').matchAll(/<title>([^<]+)|data-t>([^<]+)|"([^"]+)" data-t="/g)) { const t = l[1] || l[2] || l[3]; usados.add(t); if (!(t in EN)) fallo('index', 'sin inglés:', t); }
{ // las preguntas se traducen al cargarlas: se cargan otra vez con un $t que apunta
  const buena = globalThis.$t; globalThis.$t = t => { usados.add(t); if (!(t in EN)) fallo('preguntas', 'sin inglés:', t); return t; };
  delete require.cache[require.resolve(W + 'preguntas.js')]; const q = globalThis.PREG; require(W + 'preguntas.js'); globalThis.$t = buena; globalThis.PREG = q;
}
for (const [es, en] of Object.entries(EN)) { if (!usados.has(es)) fallo('sobra:', es); if (huecos(es) !== huecos(en)) fallo('huecos distintos:', es, '→', en); }

// Lo que se ve de verdad, ya montado
const RE = /[áéíóúñ¿¡«»]|\b(el|los|las|una|que|para|con|tu|por|archivo|usuario|alumno|clave|carpeta|hola|cada|sin|datos|bucle|labo|nombre|puerto|máquina|orden|opciones|ruta|nada|texto|crear|filtro|pasa|salen|queda)\b|(^|[\s>])y(?=[\s<])/i;
const limpio = (d, t) => { const m = RE.exec(String(t).replace(/<[^>]+>/g, '').replace(/Gáldar|Agüimes/g, '')); if (m) fallo(d, 'español:', String(t).slice(Math.max(0, m.index - 40), m.index + 60)); };
for (const en of Object.values(EN)) limpio('en.js', en);
for (const x of MIS) for (let s = 1; s <= 5; s++) { const p = new Partida(x.id, s * 7919, 1797960000000); let o = ''; for (const l of p.d.sol) if (l.nano) p.guarda(l.nano, l.txt, $t('alumno')); else p.escribe(l, (f, t) => { o += t; }); [x.t, x.teoria, x.porque, p.d.meta, ...p.d.pistas, ...p.d.sol.map(l => l.txt ?? l), ...(p.d.extra || []), o].forEach(t => limpio(x.id, t)); }
for (const e of EJ) for (let s = 1; s <= 40; s++) { const d = e.crea(azar(s * 31 + 7)); [e.t, d.q, d.ok, d.sol, d.cod ?? '', ...(d.ops || [])].forEach(t => limpio(e.id, t)); }
for (const c in SH.MAN) limpio('man ' + c, SH.manual(c));
for (const m of MODS) limpio('módulo', JSON.stringify(m));
for (const p of PREG) [p.q, p.ok, ...p.mal, p.sol].forEach(t => limpio(p.id, t));
console.log(Object.keys(EN).length, 'textos en inglés;', mal, 'fallos');
process.exit(mal ? 1 : 0);
