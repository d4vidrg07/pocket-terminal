// Terminal de Linux simulada: sistema de archivos, permisos, tuberías, scripts y red de mentira. No sale nada de esta página.
{
const ENO = 'No such file or directory', EAC = 'Permission denied', EDIR = 'Is a directory', ENOTD = 'Not a directory';
class Fallo extends Error { }
class Falta extends Error { } // la orden no está terminada (comillas o bloque abierto)
const dic = o => Object.assign(Object.create(null), o);
const bytes = s => { let n = 0; for (const c of s) { const p = c.codePointAt(0); n += p < 128 ? 1 : p < 2048 ? 2 : p < 65536 ? 3 : 4; } return n; };
const lineas = s => { if (s === '') return []; const l = s.split('\n'); if (l[l.length - 1] === '') l.pop(); return l; };
const limpia = s => s.replace(/\x1b\[[\d;]*m/g, '');
const pinta = (s, c, si) => si ? `\x1b[${c}m${s}\x1b[0m` : s;

// ---- Expresiones regulares de grep y sed -> JavaScript ----
const CLASES = { alpha: 'a-zA-Z', digit: '0-9', alnum: 'a-zA-Z0-9', upper: 'A-Z', lower: 'a-z', space: '\\s', punct: '!-\\/:-@\\[-`{-~', xdigit: '0-9A-Fa-f', blank: ' \\t' };
function regex(p, ext, fl = '') {
  let r = '';
  for (let i = 0; i < p.length; i++) {
    const c = p[i];
    if (c === '\\') {
      const d = p[++i]; if (d === undefined) throw new Fallo('Trailing backslash');
      if (!ext && '(){}|+?'.includes(d)) r += d; else if (d === '<' || d === '>') r += '\\b'; else if (/[a-zA-Z0-9]/.test(d)) r += '\\' + d; else r += '\\' + d;
    } else if (c === '[') {
      let j = i + 1, t = '['; if (p[j] === '^') { t += '^'; j++; } if (p[j] === ']') { t += '\\]'; j++; }
      for (; j < p.length && p[j] !== ']'; j++) { const m = /^\[:(\w+):\]/.exec(p.slice(j)); if (m && CLASES[m[1]]) { t += CLASES[m[1]]; j += m[0].length - 1; } else t += p[j] === '\\' || p[j] === '[' ? '\\' + p[j] : p[j]; }
      if (j >= p.length) throw new Fallo('Unmatched [, [^, [:, [., or [='); r += t + ']'; i = j;
    } else if (!ext && '(){}|+?'.includes(c)) r += '\\' + c; else if (!ext && c === '*' && (r === '' || r === '^')) r += '\\*'; else r += c;
  }
  try { return new RegExp(r, fl); } catch (e) { throw new Fallo('Invalid regular expression'); }
}
const globo = (g, fl = '') => { let r = '^'; for (let i = 0; i < g.length; i++) { const c = g[i]; if (c === '*') r += '[^]*'; else if (c === '?') r += '[^]'; else if (c === '[' && g.indexOf(']', i + 2) > 0) { const j = g.indexOf(']', i + 2); r += '[' + g.slice(i + 1, j).replace(/^!/, '^').replace(/\\/g, '\\\\') + ']'; i = j; } else if (c === '\\' && i + 1 < g.length) r += '\\' + g[++i].replace(/[a-z0-9]/i, x => 'x' + x.charCodeAt(0).toString(16)); else r += c.replace(/[.+^${}()|\\\]\[\/]/g, '\\$&'); } return new RegExp(r + '$', fl); };

// ---- Expresiones de awk y de $(( )) ----
function lexe(s) {
  const t = []; let i = 0;
  while (i < s.length) {
    const c = s[i], ant = t[t.length - 1]; let m;
    if (/\s/.test(c)) { if (c === '\n') t.push({ o: ';' }); i++; continue; }
    if ((m = /^(0x[0-9a-f]+|\d+(\.\d+)?|\.\d+)/i.exec(s.slice(i)))) { t.push({ n: Number(m[0]) }); i += m[0].length; continue; }
    if ((m = /^[A-Za-z_]\w*/.exec(s.slice(i)))) { t.push({ i: m[0] }); i += m[0].length; continue; }
    if (c === '"') { let r = ''; i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\') { i++; r += { n: '\n', t: '\t' }[s[i]] ?? s[i]; } else r += s[i]; i++; } i++; t.push({ s: r }); continue; }
    if (c === '/' && (!ant || (ant.o && ![')', ']', '$'].includes(ant.o)))) { let r = ''; i++; while (i < s.length && s[i] !== '/') { if (s[i] === '\\' && s[i + 1] === '/') i++; else if (s[i] === '\\') r += s[i++]; r += s[i++]; } if (i >= s.length) throw new Fallo('syntax error'); i++; t.push({ r }); continue; }
    m = /^(\*\*|\+\+|--|\+=|-=|\*=|==|!=|<=|>=|&&|\|\||!~|[-+*\/%<>=!~$(){}\[\],;?:&|^])/.exec(s.slice(i)); if (!m) throw new Fallo('syntax error near ' + c); t.push({ o: m[0] }); i += m[0].length;
  }
  return t;
}
const PRE = { '=': 1, '+=': 1, '-=': 1, '*=': 1, '||': 3, '&&': 4, '~': 5, '!~': 5, '<': 6, '<=': 6, '==': 6, '!=': 6, '>': 6, '>=': 6, '|': 6.2, '&': 6.4, cat: 7, '+': 8, '-': 8, '*': 9, '/': 9, '%': 9, '**': 11, '^': 11 };
function analiza(t, awk) { // devuelve un lector de expresiones (Pratt)
  const e = { p: 0, ve: () => t[e.p], es: o => t[e.p] && t[e.p].o === o, come(o) { if (!e.es(o)) throw new Fallo('syntax error'); e.p++; } };
  const pri = () => {
    const x = t[e.p++]; if (!x) throw new Fallo('syntax error: unexpected end'); let r;
    if ('n' in x) r = { k: 'n', v: x.n }; else if ('s' in x) r = { k: 's', v: x.s }; else if ('r' in x) r = { k: 're', v: regex(x.r, true) };
    else if (x.i) { if (awk && e.es('(')) { e.p++; const a = []; while (!e.es(')')) { a.push(e.exp(0)); if (e.es(',')) e.p++; } e.come(')'); r = { k: 'f', f: x.i, a }; } else if (awk && e.es('[')) { e.p++; const a = e.exp(0); e.come(']'); r = { k: 'ix', i: x.i, a }; } else r = { k: 'v', i: x.i }; }
    else if (x.o === '(') { r = e.exp(0); e.come(')'); r = { k: 'par', a: r }; } else if (x.o === '$') r = { k: 'c', a: awk ? pri() : pri() };
    else if (x.o === '!' || x.o === '-' || x.o === '+') r = { k: 'u', o: x.o, a: e.exp(10) }; else if (x.o === '++' || x.o === '--') { const a = pri(); r = { k: 'inc', a, d: x.o === '++' ? 1 : -1, pre: 1 }; }
    else throw new Fallo('syntax error near ' + x.o);
    if (e.es('++') || e.es('--')) r = { k: 'inc', a: r, d: t[e.p++].o === '++' ? 1 : -1 };
    return r;
  };
  e.exp = min => {
    let a = pri();
    for (; ;) {
      const x = t[e.p]; if (!x) break; let o = x.o;
      if (awk && (o === undefined ? !(x.i === 'in') : o === '$' || o === '(')) o = 'cat'; // en awk, dos valores seguidos se pegan
      if (o === undefined || !(o in PRE) || PRE[o] < min) break; if (o !== 'cat') e.p++;
      const b = e.exp(PRE[o] === 1 || o === '^' ? PRE[o] : PRE[o] + .1); a = { k: 'b', o, a, b };
    }
    return a;
  };
  return e;
}
const num = v => { if (typeof v === 'number') return v; const m = /^\s*[-+]?(\d+\.?\d*|\.\d+)(e[-+]?\d+)?/i.exec(String(v)); return m ? Number(m[0]) : 0; };
const esnum = v => typeof v === 'number' || /^\s*[-+]?(\d+\.?\d*|\.\d+)\s*$/.test(v), cad = v => typeof v === 'number' ? (Number.isInteger(v) ? String(v) : String(Number(v.toPrecision(6)))) : v;
function eva(x, E) {
  const pon = (d, v) => { if (d.k === 'v') E.pon(d.i, v); else if (d.k === 'ix') E.arr(d.i)[cad(eva(d.a, E))] = v; else if (d.k === 'c') E.ponc(num(eva(d.a, E)), v); else throw new Fallo('syntax error'); return v; };
  switch (x.k) {
    case 'n': case 's': return x.v; case 'par': return eva(x.a, E); case 're': return x.v.test(E.campo(0)) ? 1 : 0; case 'v': return E.lee(x.i); case 'c': return E.campo(num(eva(x.a, E))); case 'ix': return E.arr(x.i)[cad(eva(x.a, E))] ?? '';
    case 'u': { const v = eva(x.a, E); return x.o === '!' ? (v && v !== '0' ? 0 : 1) : x.o === '-' ? -num(v) : num(v); } case 'inc': { const v = num(eva(x.a, E)); pon(x.a, v + x.d); return x.pre ? v + x.d : v; }
    case 'f': { const a = x.a.map(y => y.k === 're' ? y.v : eva(y, E)); if (x.f === 'length') return a.length ? cad(a[0]).length : E.campo(0).length; if (x.f === 'substr') return cad(a[0]).substr(num(a[1]) - 1, a[2] === undefined ? undefined : num(a[2])); if (x.f === 'toupper') return cad(a[0]).toUpperCase(); if (x.f === 'tolower') return cad(a[0]).toLowerCase(); if (x.f === 'int') return Math.trunc(num(a[0])); throw new Fallo('function ' + x.f + ' not defined'); }
    case 'b': {
      const { o } = x; if (PRE[o] === 1) { const b = eva(x.b, E); return pon(x.a, o === '=' ? b : o === '+=' ? num(eva(x.a, E)) + num(b) : o === '-=' ? num(eva(x.a, E)) - num(b) : num(eva(x.a, E)) * num(b)); }
      const ver = v => v && !(typeof v === 'string' && esnum(v) && num(v) === 0); if (o === '&&') return ver(eva(x.a, E)) && ver(eva(x.b, E)) ? 1 : 0; if (o === '||') return ver(eva(x.a, E)) || ver(eva(x.b, E)) ? 1 : 0;
      const a = eva(x.a, E); if (o === '~' || o === '!~') { const r = x.b.k === 're' ? x.b.v : regex(cad(eva(x.b, E)), true); return r.test(cad(a)) === (o === '~') ? 1 : 0; } const b = eva(x.b, E);
      if (o === 'cat') return cad(a) + cad(b);
      if (PRE[o] === 6) { const n = (esnum(a) || a === undefined) && (esnum(b) || b === undefined), p = n ? num(a) : cad(a), q = n ? num(b) : cad(b); return (o === '<' ? p < q : o === '<=' ? p <= q : o === '>' ? p > q : o === '>=' ? p >= q : o === '==' ? p === q : p !== q) ? 1 : 0; }
      const p = num(a), q = num(b); if ((o === '/' || o === '%') && !q) throw new Fallo('division by 0'); if (o === '/' && E.ent) return Math.trunc(p / q); return o === '+' ? p + q : o === '-' ? p - q : o === '*' ? p * q : o === '/' ? p / q : o === '%' ? p % q : o === '&' ? p & q : o === '|' ? p | q : p ** q;
    }
  }
}

// ---- De texto a órdenes ----
function lex(s) {
  const T = []; let i = 0, w = null; const fin = () => { if (w) { T.push({ w: w.p, r: w.r }); w = null; } }, mete = (k, v, q) => { w = w || { p: [], r: '' }; const u = w.p[w.p.length - 1]; if (k === 't' && u && u.k === 't' && u.q === q) u.s += v; else w.p.push(k === 't' ? { k, s: v, q } : { k, ...v, q }); };
  const cierra = (j, a, b) => { let n = 1; for (; j < s.length; j++) { if (s[j] === '\\') { j++; continue; } if (s[j] === "'" && a === '(') { j = s.indexOf("'", j + 1); if (j < 0) throw new Falta(); continue; } if (s[j] === a) n++; else if (s[j] === b && --n === 0) return j; } throw new Falta(); };
  const dolar = q => { // s[i] === '$'
    if (!q && s[i + 1] === "'") { let j = i + 2, v = ''; while (j < s.length && s[j] !== "'") { if (s[j] === '\\') { j++; v += { n: '\n', t: '\t', '\\': '\\', "'": "'" }[s[j]] ?? '\\' + s[j]; } else v += s[j]; j++; } if (j >= s.length) throw new Falta(); mete('t', v, 2); i = j + 1; return; } if (s.startsWith('$((', i)) { const j = s.indexOf('))', i + 3); if (j < 0) throw new Falta(); mete('a', { e: s.slice(i + 3, j) }, q); i = j + 2; } else if (s[i + 1] === '(') { const j = cierra(i + 2, '(', ')'); mete('c', { l: parse(s.slice(i + 2, j)) }, q); i = j + 1; }
    else if (s[i + 1] === '{') { const j = s.indexOf('}', i); if (j < 0) throw new Falta(); mete('v', { n: s.slice(i + 2, j) }, q); i = j + 1; }
    else { const m = /^\$([A-Za-z_]\w*|[0-9?#@*$!])/.exec(s.slice(i)); if (m) { mete('v', { n: m[1] }, q); i += m[0].length; } else { mete('t', '$', q); i++; } }
  };
  while (i < s.length) {
    const c = s[i], i0 = i;
    if (c === ' ' || c === '\t') { fin(); i++; continue; } if (c === '\n') { fin(); T.push({ o: '\n' }); i++; continue; }
    if (c === '#' && !w) { while (i < s.length && s[i] !== '\n') i++; continue; }
    if (c === "'") { const j = s.indexOf("'", i + 1); if (j < 0) throw new Falta(); mete('t', s.slice(i + 1, j), 2); i = j + 1; }
    else if (c === '"') { mete('t', '', 1); i++; while (i < s.length && s[i] !== '"') { if (s[i] === '\\' && '$`"\\\n'.includes(s[i + 1])) { if (s[i + 1] !== '\n') mete('t', s[i + 1], 2); i += 2; } else if (s[i] === '$') dolar(1); else if (s[i] === '`') { const j = s.indexOf('`', i + 1); if (j < 0) throw new Falta(); mete('c', { l: parse(s.slice(i + 1, j)) }, 1); i = j + 1; } else mete('t', s[i++], 1); } if (i >= s.length) throw new Falta(); i++; }
    else if (c === '\\') { if (i + 1 >= s.length) throw new Falta(); if (s[i + 1] !== '\n') mete('t', s[i + 1], 2); i += 2; }
    else if (c === '$') dolar(0); else if (c === '`') { const j = s.indexOf('`', i + 1); if (j < 0) throw new Falta(); mete('c', { l: parse(s.slice(i + 1, j)) }, 0); i = j + 1; }
    else {
      const m = /^(&>>|&>|\d?>&\d|\d?>>|\d?>|<<<|<<|<|&&|\|\||\||;;|;|&|\(|\))/.exec(s.slice(i));
      if (m && !(/^\d/.test(m[0]) && w)) { if (m[0] === '<<') throw new Fallo($t('aquí no hay heredocs (<<): crea el archivo con nano')); fin(); T.push({ o: m[0] }); i += m[0].length; } else { mete('t', c, 0); i++; }
    }
    if (w) w.r += s.slice(i0, i);
  }
  fin(); return T;
}
function parse(src) {
  const T = lex(src); let p = 0; const RES = ['then', 'else', 'elif', 'fi', 'do', 'done', '}'];
  const ve = o => T[p] && T[p].o === o, pal = x => T[p] && T[p].w && T[p].r === x, salta = () => { while (ve('\n') || ve(';')) p++; }, pide = x => { if (!T[p]) throw new Falta(); if (!pal(x)) throw new Fallo(`syntax error near unexpected token \`${T[p].o === '\n' ? 'newline' : T[p].o || T[p].r}'`); p++; };
  const redirs = (r) => { while (T[p] && T[p].o && /^(\d?>|\d?>>|<|<<<|&>|&>>|\d?>&\d)$/.test(T[p].o)) { const o = T[p++].o; if (/&\d$/.test(o)) { r.push({ o, d: null }); continue; } if (!T[p] || !T[p].w) throw new Fallo("syntax error near unexpected token `" + (T[p] ? T[p].o : 'newline').replace('\n', 'newline') + "'"); r.push({ o, d: T[p++].w }); } };
  const cmd = () => {
    if (ve('(')) { p++; const l = lista(')'); if (!ve(')')) throw new Falta(); p++; const r = []; redirs(r); return { k: 'sub', l, r }; }
    if (pal('{')) { p++; const l = lista(); pide('}'); const r = []; redirs(r); return { k: 'grp', l, r }; }
    if (pal('for')) { p++; if (!T[p] || !T[p].w) throw new Falta(); const v = T[p++].r; let ws = null; if (pal('in')) { p++; ws = []; while (T[p] && T[p].w) ws.push(T[p++].w); } salta(); pide('do'); const l = lista(); pide('done'); const r = []; redirs(r); return { k: 'for', v, ws, l, r }; }
    if (pal('while') || pal('until')) { const no = T[p++].r === 'until', c = lista(); pide('do'); const l = lista(); pide('done'); const r = []; redirs(r); return { k: 'while', c, l, no, r }; }
    if (pal('if')) { p++; const ramas = []; let si = lista(); pide('then'); ramas.push([si, lista()]); let otro = null; for (; ;) { if (pal('elif')) { p++; si = lista(); pide('then'); ramas.push([si, lista()]); } else if (pal('else')) { p++; otro = lista(); pide('fi'); break; } else { pide('fi'); break; } } const r = []; redirs(r); return { k: 'if', ramas, otro, r }; }
    const c = { k: 's', as: [], w: [], r: [] };
    for (; ;) { redirs(c.r); if (!T[p] || !T[p].w) break; const m = !c.w.length && /^([A-Za-z_]\w*)=/.exec(T[p].r); if (m) { const ps = T[p].w.map(x => ({ ...x })); ps[0].s = ps[0].s.slice(m[0].length); c.as.push([m[1], ps]); } else c.w.push(T[p].w); p++; }
    if (!c.w.length && !c.as.length && !c.r.length) { if (!T[p]) throw new Falta(); throw new Fallo(`syntax error near unexpected token \`${T[p].o === '\n' ? 'newline' : T[p].o}'`); }
    return c;
  };
  const lista = fin => {
    const L = []; salta();
    while (T[p] && !(fin && ve(fin)) && !(T[p].w && RES.includes(T[p].r))) {
      let no = false; if (pal('!')) { no = true; p++; } const cs = [cmd()]; while (ve('|')) { p++; while (ve('\n')) p++; if (!T[p]) throw new Falta(); cs.push(cmd()); }
      const e = { cs, no, op: ';' }; L.push(e); if (ve('&&') || ve('||')) { e.op = T[p++].o; while (ve('\n')) p++; if (!T[p]) throw new Falta(); } else if (ve(';') || ve('\n') || ve('&')) { p++; salta(); } else if (T[p] && !(fin && ve(fin)) && !(T[p].w && RES.includes(T[p].r))) throw new Fallo(`syntax error near unexpected token \`${T[p].o || T[p].r}'`);
    }
    return L;
  };
  const L = lista(); if (T[p]) throw new Fallo(`syntax error near unexpected token \`${T[p].o || T[p].r}'`); return L;
}

// ---- La máquina ----
const CMD = dic({}), MAN = dic({});
const modo = s => typeof s === 'number' ? s : parseInt(s, 8);
class Maquina {
  constructor(o = {}) {
    this.o = o; this.ahora = o.t0 ? new Date(o.t0) : new Date(); this.host = o.host || $t('labo'); this.red = o.red || {}; this.sudoers = o.sudo || {}; this.hist = []; this.pide = null; this.eventos = [];
    this.us = dic({ root: { uid: 0, g: 'root', gs: ['root'], casa: '/root', sh: '/bin/bash' } }); let id = 1000; const us = { [$t('alumno')]: {}, ...(o.users || {}) };
    for (const n in us) this.us[n] = { uid: us[n].uid ?? id, g: us[n].g || n, gs: [us[n].g || n, ...(us[n].gs || [])], casa: us[n].casa || '/home/' + n, sh: us[n].sh || '/bin/bash', pass: us[n].pass }, id++;
    this.gr = dic({ root: 0 }); let g = 1000; for (const n in this.us) for (const x of this.us[n].gs) if (!(x in this.gr)) this.gr[x] = x === n ? this.us[n].uid : g++ + 100;
    this.raiz = this.nodo('d', '755', 'root:root');
    for (const d of ['/bin', '/usr/bin', '/usr/local/bin', '/etc', '/home', '/var/log', '/var/backups', '/opt', '/dev', '/srv']) this.crea('d', d, '755');
    this.crea('d', '/root', '700'); this.crea('d', '/tmp', '1777');
    for (const c in CMD) if (!CMD[c].interno) this.crea('f', '/usr/bin/' + c, '\x7fELF\x02\x01\x01 ' + c, ['sudo', 'su'].includes(c) ? '4755' : '755', 'root:root', { cmd: c, viejo: 1 });
    this.crea('f', '/usr/bin/passwd', '\x7fELF\x02\x01\x01 passwd', '4755', 'root:root', { viejo: 1, prog: c => (c.err($t('passwd: aquí no hace falta cambiar contraseñas\n')), 1) });
    this.crea('f', '/dev/null', '', '666'); this.crea('f', '/etc/hostname', this.host + '\n'); this.crea('f', '/etc/hosts', '127.0.0.1\tlocalhost\n127.0.1.1\t' + this.host + '\n' + (o.hosts || '')); this.crea('f', '/etc/os-release', 'PRETTY_NAME="Ubuntu 24.04 LTS ' + $t('(simulado)') + '"\nNAME="Ubuntu"\nID=ubuntu\n');
    for (const n in this.us) if (n !== 'root') this.crea('d', this.us[n].casa, '750', n + ':' + this.us[n].g);
    this.crea('f', '/etc/passwd', Object.entries(this.us).map(([n, u]) => `${n}:x:${u.uid}:${this.gr[u.g]}:${n}:${u.casa}:${u.sh}`).join('\n') + '\n');
    this.crea('f', '/etc/group', Object.entries(this.gr).map(([n, i]) => `${n}:x:${i}:${Object.keys(this.us).filter(u => this.us[u].gs.includes(n) && this.us[u].g !== n).join(',')}`).join('\n') + '\n');
    this.crea('f', '/etc/shadow', Object.keys(this.us).map(n => n + ':$y$j9T$' + $t('oculto') + '$:20000:0:99999:7:::').join('\n') + '\n', '640');
    for (const f of o.fs || []) this.crea(...f);
    const u = o.user || $t('alumno'); this.ses = []; this.entra(u); if (o.cwd) this.s.cwd = o.cwd; Object.assign(this.s.env, o.env || {});
    this.pr = [[1, 'root', 0, 0.1, '/sbin/init'], [212, 'root', 0, 0.2, '/usr/sbin/cron -f'], [388, 'root', 0, 0.3, 'sshd: /usr/sbin/sshd -D'], ...(o.procs || []), [1204, u, 0, 0.2, '-bash']].map(([pid, us, cpu, mem, c, x]) => ({ pid, us, cpu, mem, c, ...x }));
  }
  get s() { return this.ses[this.ses.length - 1]; }
  entra(u, casa = true) { const U = this.us[u]; this.ses.push({ u, cwd: casa ? U.casa : this.s.cwd, env: { HOME: U.casa, USER: u, LOGNAME: u, SHELL: '/bin/bash', PATH: '/usr/local/bin:/usr/bin:/bin', PWD: '', LANG: 'C.UTF-8' }, exp: new Set(['HOME', 'USER', 'LOGNAME', 'SHELL', 'PATH', 'PWD', 'LANG']), ult: 0, arg: [] }); }
  nodo(t, m, du, x) { const [u, g] = (du || 'root:root').split(':'); return { t, m: modo(m), u, g: g || u, mt: new Date(this.ahora), ...(t === 'd' ? { k: Object.create(null) } : { c: '' }), ...x }; }
  crea(t, ruta, a, b, c, d) { // ('d', ruta, modo, dueño) ('f', ruta, texto, modo, dueño, extra) ('l', ruta, destino)
    const ps = ruta.split('/').filter(Boolean); let n = this.raiz, du = 'root:root';
    ps.slice(0, -1).forEach(p => { if (!n.k[p]) n.k[p] = this.nodo('d', '755', n.u + ':' + n.g); n = n.k[p]; if (n.t === 'l') n = this.mira(n.c, 'root'); });
    const casa = Object.values(this.us || {}).length && Object.keys(this.us).find(u => u !== 'root' && (ruta + '/').startsWith(this.us[u].casa + '/')); if (casa) du = casa + ':' + this.us[casa].g;
    const nom = ps[ps.length - 1]; if (t === 'd' && n.k[nom]) { n.k[nom].m = modo(a); if (b) [n.k[nom].u, n.k[nom].g] = b.split(':'); return n.k[nom]; }
    const x = t === 'd' ? this.nodo('d', a || '755', b || du) : t === 'l' ? this.nodo('l', '777', du, { c: a }) : this.nodo('f', b || '644', c || du, { c: a, ...(d || {}) });
    if (x.dias) x.mt = new Date(this.ahora - x.dias * 864e5); if (x.viejo) x.mt = new Date(this.ahora - 250 * 864e5); n.k[nom] = x; return x;
  }
  puede(n, q, u) { u = u || this.eu || this.s.u; if (u === 'root') return q !== 'x' || n.t === 'd' || !!(n.m & 0o111); const b = { r: 4, w: 2, x: 1 }[q], U = this.us[u]; return !!((n.u === u ? n.m >> 6 : U.gs.includes(n.g) ? n.m >> 3 : n.m) & b); }
  abs(r, cwd) { if (r === '') return ''; const o = []; for (const p of (r[0] === '/' ? r : (cwd || this.s.cwd) + '/' + r).split('/')) { if (p === '..') o.pop(); else if (p && p !== '.') o.push(p); } return '/' + o.join('/'); }
  mira(r, u, sigue = true, d = 0) { // nodo de una ruta absoluta, comprobando los permisos del camino
    if (r === '') throw new Fallo(ENO); if (d > 9) throw new Fallo('Too many levels of symbolic links'); const ps = r.split('/').filter(Boolean); let n = this.raiz, ruta = '';
    for (let i = 0; i < ps.length; i++) {
      if (n.t !== 'd') throw new Fallo(ENOTD); if (!this.puede(n, 'x', u)) throw new Fallo(EAC); const h = n.k[ps[i]]; if (!h) throw new Fallo(ENO); 
      if (h.t === 'l' && (sigue || i < ps.length - 1)) return this.mira(this.abs(h.c, ruta || '/') + (i < ps.length - 1 ? '/' + ps.slice(i + 1).join('/') : ''), u, sigue, d + 1); n = h; ruta += '/' + ps[i];
    } return n;
  }
  hay(r, u, sg) { try { return this.mira(this.abs(r), u, sg); } catch (e) { return null; } }
  lee(r) { const n = this.mira(this.abs(r)); if (n.t === 'd') throw new Fallo(EDIR); if (!this.puede(n, 'r')) throw new Fallo(EAC); if (/\/$/.test(r)) throw new Fallo(ENOTD); return n.c; }
  padre(r) { const a = this.abs(r), i = a.lastIndexOf('/'); return [this.mira(a.slice(0, i) || '/'), a.slice(i + 1), a]; }
  escribe(r, txt, mas) {
    if (this.abs(r) === '/dev/null') return; let n = this.hay(r); if (!n) { let [p, nom] = this.padre(r); if (p.t !== 'd') throw new Fallo(ENOTD); if (!this.puede(p, 'x') || !this.puede(p, 'w')) throw new Fallo(EAC); const u = this.eu || this.s.u; if (p.k[nom]) return this.escribe(p.k[nom].c, txt, mas); n = p.k[nom] = this.nodo('f', '644', u + ':' + this.us[u].g); p.mt = this.reloj(); }
    if (n.t === 'd') throw new Fallo(EDIR); if (!this.puede(n, 'w')) throw new Fallo(EAC); n.c = mas ? n.c + txt : txt; n.mt = this.reloj(); if (!mas) { delete n.prog; delete n.cmd; } return n;
  }
  reloj() { return new Date(this.ahora.getTime() + this.hist.length * 1000); }
  quita(r, dir) { const [p, nom] = this.padre(r), n = p.k[nom], u = this.eu || this.s.u; if (!n) throw new Fallo(ENO); if (!this.puede(p, 'w') || !this.puede(p, 'x')) throw new Fallo(EAC); if ((p.m & 0o1000) && u !== 'root' && n.u !== u && p.u !== u) throw new Fallo('Operation not permitted'); delete p.k[nom]; p.mt = this.reloj(); return n; }

  // ---- Expansión de palabras: variables, $(...), comodines ----
  valor(n) {
    const s = this.s; let m; if (n === '?') return String(s.ult); if (n === '#') return String(s.arg.length); if (n === '@' || n === '*') return s.arg.join(' '); if (n === '$') return '1204'; if (n === '0') return s.arg0 || 'bash'; if (/^\d+$/.test(n)) return s.arg[n - 1] ?? '';
    if (n[0] === '#') return String(this.valor(n.slice(1)).length); if ((m = /^(\w+):-(.*)$/.exec(n))) return this.valor(m[1]) || m[2]; if ((m = /^(\w+)(##?|%%?)(.*)$/.exec(n))) { const v = this.valor(m[1]), g = globo(m[3]), ks = [...Array(v.length + 1).keys()], c = m[2][0] === '#' ? ks.map(i => [v.slice(0, i), v.slice(i)]) : ks.map(i => [v.slice(v.length - i), v.slice(0, v.length - i)]); if (m[2].length > 1) c.reverse(); const h = c.find(x => g.test(x[0])); return h ? h[1] : v; }
    if (n === 'PWD') return s.cwd; if (n === 'RANDOM') return String(this.hist.length * 7919 % 32768); return s.env[n] ?? '';
  }
  aritm(e) { e = e.replace(/\$\{?(\w+)\}?/g, (_, n) => this.valor(n) || '0'); const t = lexe(e), a = analiza(t, false), x = a.exp(0); if (a.p < t.length) throw new Fallo('syntax error in expression'); const E = { ent: 1, lee: n => num(this.valor(n)), pon: (n, v) => { this.s.env[n] = String(v); }, campo: () => 0 }; return String(eva(x, E)); }
  llaves(ps) { // {a,b} y {1..5} en palabras sin comillas
    if (ps.length !== 1 || ps[0].k !== 't' || ps[0].q) return [ps]; const m = /^(.*?)\{([^{}]*(?:,|\.\.)[^{}]*)\}(.*)$/.exec(ps[0].s); if (!m) return [ps]; let v = m[2].split(','); const r = /^(-?\d+)\.\.(-?\d+)$/.exec(m[2]), l = /^([a-z])\.\.([a-z])$/i.exec(m[2]);
    if (r) { v = []; const a = +r[1], b = +r[2], w = /^0\d/.test(r[1]) ? r[1].length : 0; for (let i = a; a <= b ? i <= b : i >= b; i += a <= b ? 1 : -1) { v.push(String(i).padStart(w, '0')); if (v.length > 2000) break; } } else if (l) { v = []; for (let i = l[1].charCodeAt(0); i <= l[2].charCodeAt(0); i++) v.push(String.fromCharCode(i)); } else if (v.length < 2) return [ps];
    return v.flatMap(x => this.llaves([{ k: 't', q: 0, s: m[1] + x + m[3] }]));
  }
  expande(ps0, glob = true) {
    return this.llaves(ps0).flatMap(ps => {
      let F = [[]]; const add = (s, q) => F[F.length - 1].push({ s, q });
      ps.forEach((x, i) => {
        if (x.k === 't') { let s = x.s; if (i === 0 && !x.q && /^~(\/|$)/.test(s)) { add(this.s.env.HOME, 1); s = s.slice(1); } else if (i === 0 && !x.q) { const m = /^~(\w+)/.exec(s); if (m && this.us[m[1]]) { add(this.us[m[1]].casa, 1); s = s.slice(m[0].length); } } if (s || x.q) add(s, x.q); return; }
        if (x.k === 'v' && (x.n === '@') && x.q) { this.s.arg.forEach((a, j) => { if (j) F.push([]); add(a, 1); }); return; }
        const v = x.k === 'v' ? this.valor(x.n) : x.k === 'a' ? this.aritm(x.e) : this.captura(x.l); if (x.q || !glob) return add(v, x.q || 1);
        const t = v.split(/[ \t\n]+/); t.forEach((y, j) => { if (j) F.push([]); if (y) add(y, 0); });
      });
      F = F.filter(f => f.length); if (!glob) return [F.map(f => f.map(y => y.s).join('')).join(' ')];
      return F.flatMap(f => { const lit = f.map(y => y.s).join(''); if (!f.some(y => !y.q && /[*?[]/.test(y.s))) return [lit]; const r = this.busca(f.map(y => y.q ? y.s.replace(/[*?[\]\\]/g, '\\$&') : y.s).join('')); return r.length ? r : [lit]; });
    });
  }
  busca(g) {
    const abs = g[0] === '/', ps = g.split('/').filter((x, i) => x || i); let R = [abs ? '/' : '']; if (abs) ps.splice(0, ps[0] === '' ? 1 : 0); const dirs = g.endsWith('/'); if (dirs) ps.pop();
    ps.forEach((p, i) => { const N = []; for (const b of R) { const pre = b === '' || b.endsWith('/') ? b : b + '/'; if (!/[*?[]/.test(p.replace(/\\./g, ''))) { const l = p.replace(/\\(.)/g, '$1'); if (this.hay(pre + l || '.', null, false) || l === '.' || l === '..') N.push(pre + l); continue; } const d = this.hay(b || '.'); if (!d || d.t !== 'd' || !this.puede(d, 'r')) continue; const re = globo(p); for (const k of Object.keys(d.k).sort(orden)) if (re.test(k) && (k[0] !== '.' || p[0] === '.') && (i === ps.length - 1 && !dirs || (this.hay(pre + k) || {}).t === 'd')) N.push(pre + k); } R = N; });
    return dirs ? R.map(x => x + '/') : R;
  }
  captura(l) { let r = ''; const s = this.s, cop = { ...s, env: { ...s.env }, exp: new Set(s.exp) }; this.ses.push(cop); try { const c = this.corre(l, { in: null, out: x => { r += x; }, err: this.terr, tty: false }); s.ult = c; } finally { this.ses.splice(this.ses.indexOf(cop), 1); } return limpia(r).replace(/\n+$/, ''); }

  // ---- Ejecución ----
  ejecuta(src, sal) { // sal(fd, texto)
    if (this.pide) { const p = this.pide; this.pide = null; const r = p.fn(src, x => sal(1, x)); if (r) this.pide = r; return this.s.ult; }
    const l0 = src.trim(); if (l0) this.hist.push(l0); this.terr = x => sal(2, x); this.pasos = 0;
    let l; try { l = parse(src); } catch (e) { if (e instanceof Falta) { this.hist.pop(); throw e; } if (e instanceof Fallo) { sal(2, 'bash: ' + e.message + '\n'); return this.s.ult = 2; } throw e; }
    try { return this.s.ult = this.corre(l, { in: null, out: x => sal(1, x), err: this.terr, tty: true }); } catch (e) { if (e.sale !== undefined) return this.fuera(e.sale, sal); if (e instanceof Fallo) { sal(2, 'bash: ' + e.message + '\n'); return this.s.ult = 1; } if (e.corta) { sal(2, $t('^C (parado: llevaba demasiado rato)\n')); return this.s.ult = 130; } throw e; }
  }
  fuera(c, sal) { if (this.ses.length > 1) { sal(1, 'logout\n'); this.ses.pop(); this.s.ult = c; } else sal(1, $t('(esta es tu sesión principal: no hace falta salir)\n')); return c; }
  corre(L, io) { let c = 0, salta = false; for (let i = 0; i < L.length; i++) { const e = L[i], ant = i ? L[i - 1].op : ';'; if ((ant === '&&' && c !== 0) || (ant === '||' && c === 0)) { if (e.op === ';') { } continue; } c = this.tubo(e.cs, io); if (e.no) c = c ? 0 : 1; this.s.ult = c; } return c; }
  tubo(cs, io) {
    if (cs.length === 1) return this.orden(cs[0], io); let ent = io.in, c = 0;
    cs.forEach((x, i) => { const ult = i === cs.length - 1; let b = ''; const s = this.s, cop = { ...s, env: { ...s.env }, exp: new Set(s.exp) }; this.ses.push(cop); const h = this.ses.length; try { c = this.orden(x, { in: ent, out: ult ? io.out : y => { b += y; if (b.length > 4e6) throw { corta: 1 }; }, err: io.err, tty: ult && io.tty, tubo: true }); } finally { const k = this.ses.indexOf(cop); if (k >= 0 && this.ses.length === h) this.ses.splice(k, 1); } ent = ult ? null : limpia(b); }); return c;
  }
  redir(rs, io) {
    const o = { ...io }, abre = (d, mas) => { const f = this.expande(d); if (f.length !== 1) throw new Fallo('ambiguous redirect'); const r = f[0]; try { if (!mas || !this.hay(r)) this.escribe(r, '', mas); else if (this.mira(this.abs(r)).t === 'd') throw new Fallo(EDIR); else if (!this.puede(this.mira(this.abs(r)), 'w')) throw new Fallo(EAC); } catch (e) { if (e instanceof Fallo) throw new Fallo(r + ': ' + e.message); throw e; } return x => { this.escribe(r, limpia(x), true); }; };
    for (const { o: t, d } of rs) {
      if (t === '<') { const f = this.expande(d)[0]; try { o.in = this.lee(f); } catch (e) { throw e instanceof Fallo ? new Fallo(f + ': ' + e.message) : e; } } else if (t === '<<<') o.in = this.expande(d, false)[0] + '\n';
      else if (t === '2>&1') o.err = o.out; else if (t === '1>&2' || t === '>&2') o.out = o.err; else if (/^&>/.test(t)) { o.out = o.err = abre(d, t === '&>>'); o.tty = false; } else if (t[0] === '2') o.err = abre(d, t === '2>>'); else { o.out = abre(d, /^1?>>$/.test(t)); o.tty = false; }
    } return o;
  }
  orden(c, io) {
    if (++this.pasos > 20000) throw { corta: 1 }; let o; try { o = c.r.length ? this.redir(c.r, io) : io; } catch (e) { if (e instanceof Fallo) { io.err('bash: ' + e.message + '\n'); return 1; } throw e; }
    if (c.k === 'sub') { const s = this.s, cop = { ...s, env: { ...s.env }, exp: new Set(s.exp) }; this.ses.push(cop); try { return this.corre(c.l, o); } finally { this.ses.splice(this.ses.indexOf(cop), 1); } } if (c.k === 'grp') return this.corre(c.l, o);
    if (c.k === 'for') { let r = 0; for (const v of c.ws ? c.ws.flatMap(w => this.expande(w)) : this.s.arg) { this.s.env[c.v] = v; r = this.corre(c.l, o); } return r; }
    if (c.k === 'while') { let r = 0; const io2 = o.in === null ? o : { ...o, ent: { q: lineas(o.in) } }; while ((this.corre(c.c, io2) === 0) !== c.no) r = this.corre(c.l, io2); return r; }
    if (c.k === 'if') { for (const [si, l] of c.ramas) if (this.corre(si, o) === 0) return this.corre(l, o); return c.otro ? this.corre(c.otro, o) : 0; }
    let a; try { a = c.w.flatMap(w => this.expande(w)); const vs = c.as.map(([n, w]) => [n, this.expande(w, false)[0] ?? '']); if (!a.length) { for (const [n, v] of vs) this.s.env[n] = v; return c.w.length ? 0 : this.s.ult && c.as.some(x => x[1].some(y => y.k === 'c')) ? this.s.ult : 0; } if (vs.length) { const s = this.s, ant = { ...s.env }, ex = new Set(s.exp); vs.forEach(([n, v]) => { s.env[n] = v; s.exp.add(n); }); try { return this.lanza(a, o); } finally { s.exp = ex; vs.forEach(([n]) => { if (n in ant) s.env[n] = ant[n]; else delete s.env[n]; }); } } } catch (e) { if (e instanceof Fallo) { o.err('bash: ' + e.message + '\n'); return 1; } throw e; }
    return this.lanza(a, o);
  }
  donde(nom) { for (const d of (this.s.env.PATH || '').split(':')) { const r = (d || '.') + '/' + nom, n = this.hay(r); if (n && n.t === 'f' && this.puede(n, 'x')) return this.abs(r); } return null; }
  lanza(a, io) {
    const nom = a[0]; if (nom === '') { io.err("bash: : command not found\n"); return 127; } const C = CMD[nom];
    if (C && C.interno) return this.llama(C, a, io); let ruta = nom;
    if (!nom.includes('/')) { ruta = this.donde(nom); if (!ruta) { const p = ['.' + '/' + nom].find(x => { const n = this.hay(x); return n && n.t === 'f'; }); io.err(`${nom}: command not found\n`); if (p && io.tty) io.err($t`(existe un archivo «${nom}» aquí: para ejecutarlo escribe ./${nom})\n`); return 127; } }
    let n; try { n = this.mira(this.abs(ruta)); } catch (e) { io.err(`bash: ${nom}: ${e.message}\n`); return e.message === ENO ? 127 : 126; }
    if (n.t === 'd') { io.err(`bash: ${nom}: ${EDIR}\n`); return 126; } if (!this.puede(n, 'x')) { io.err(`bash: ${nom}: ${EAC}\n`); return 126; }
    const eu = this.eu; if (n.m & 0o4000) this.eu = n.u; try { if (n.cmd) return this.llama(CMD[n.cmd], a, io); if (n.prog) return this.llama({ fn: n.prog }, a, io); if (/^\x7fELF/.test(n.c)) { io.err(`bash: ${nom}: cannot execute binary file\n`); return 126; } this.eu = eu; if (!this.puede(n, 'r')) { io.err(`bash: ${nom}: ${EAC}\n`); return 126; } return this.guion(n.c, nom, a.slice(1), io); } finally { this.eu = eu; }
  }
  guion(txt, nom, arg, io) { if ((this.prof = (this.prof || 0) + 1) > 20) { this.prof = 0; throw { corta: 1 }; } const s = this.s, cop = { ...s, env: Object.fromEntries(Object.entries(s.env).filter(([k]) => s.exp.has(k))), exp: new Set(s.exp), arg, arg0: nom }; this.ses.push(cop); try { return this.corre(parse(txt), io); } catch (e) { if (e.sale !== undefined) return e.sale; if (e instanceof Falta || e instanceof Fallo) { io.err(`${nom}: ${e instanceof Falta ? 'syntax error: unexpected end of file' : e.message}\n`); return 2; } throw e; } finally { this.prof--; this.ses.splice(this.ses.indexOf(cop), 1); } }
  llama(C, a, io) {
    const c = { m: this, s: this.s, nom: a[0].split('/').pop(), a: a.slice(1), in: io.in ?? null, out: io.out, err: io.err, tty: io.tty, ent: io.ent, io };
    if (c.a[0] === '--help' && MAN[c.nom]) { c.out(manual(c.nom)); return 0; }
    try { return C.fn(c) || 0; } catch (e) { if (e instanceof Fallo) { c.err(`${c.nom}: ${e.message}\n`); return 1; } if (e instanceof RangeError) throw { corta: 1 }; throw e; }
  }
  indicador() { const s = this.s, h = this.us[s.u].casa, d = s.cwd === h ? '~' : s.cwd.startsWith(h + '/') ? '~' + s.cwd.slice(h.length) : s.cwd; return { u: s.u + '@' + (s.host || this.host), d, f: s.u === 'root' ? '#' : '$' }; }
}
const orden = (a, b) => { const l = x => x.replace(/^\.+/, '').toLowerCase(), p = l(a), q = l(b); return p < q ? -1 : p > q ? 1 : a < b ? -1 : a > b ? 1 : 0; };
const manual = n => { const m = MAN[n]; return $t`${n.toUpperCase()}(1)\n\n${m.d}\n\nUso:  ${m.u}\n${m.o ? '\n' + Object.entries(m.o).map(([k, v]) => '  ' + k.padEnd(14) + v).join('\n') + '\n' : ''}${m.e ? $t('\nEjemplos:\n') + m.e.map(x => '  ' + x).join('\n') + '\n' : ''}`; };
Object.assign(globalThis, { SH: { Maquina, CMD, MAN, Fallo, Falta, parse, regex, globo, bytes, lineas, limpia, pinta, orden, analiza, lexe, eva, num, cad, manual, ENO, EAC, EDIR, ENOTD, modo } });
}
