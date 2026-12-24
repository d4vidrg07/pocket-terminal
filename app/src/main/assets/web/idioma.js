// Idioma de la app. En el código los textos se escriben en español dentro de $t(…); en.js trae los ingleses.
{
const guardado = k => { try { return JSON.parse(localStorage.getItem('bol.' + k)); } catch (e) { return null; } };
// La primera vez: español si el dispositivo está en español o si ya había progreso guardado; si no, inglés.
const elige = () => { const g = guardado('idioma'); if (g === 'es' || g === 'en') return g; return guardado('datos') || /^es\b/i.test(navigator.language) ? 'es' : 'en'; };
const enPagina = typeof document !== 'undefined', IDIOMA = globalThis.IDIOMA || (enPagina ? elige() : 'es');
const ponIdioma = i => { try { localStorage.setItem('bol.idioma', JSON.stringify(i)); } catch (e) { } };

// $t('texto') o $t`texto con ${datos}`. La clave del segundo es «texto con {0}».
const $t = (s, ...v) => {
  if (IDIOMA === 'es') return typeof s === 'string' ? s : s.reduce((a, x, i) => a + v[i - 1] + x);
  if (typeof s === 'string') return EN[s] ?? s;
  const k = s.reduce((a, x, i) => a + '{' + (i - 1) + '}' + x);
  return (EN[k] ?? k).replace(/\{(\d+)\}/g, (_, i) => v[i]);
};
const [OTRO, NOMBRE] = IDIOMA === 'es' ? ['en', 'English'] : ['es', 'Español'];
const botonIdioma = `<button type="button" data-idioma="${OTRO}" lang="${OTRO}">${NOMBRE}</button>`;
Object.assign(globalThis, { IDIOMA, $t, botonIdioma });

if (enPagina) {
  ponIdioma(IDIOMA);
  document.documentElement.lang = IDIOMA; document.title = $t(document.title);
  document.querySelectorAll('[data-t]').forEach(e => { if (e.dataset.t) e.setAttribute(e.dataset.t, $t(e.getAttribute(e.dataset.t))); else e.textContent = $t(e.textContent); });
  document.addEventListener('click', ev => { const b = ev.target.closest('[data-idioma]'); if (b) { ponIdioma(b.dataset.idioma); location.reload(); } });
}
}
