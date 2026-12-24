// Racha: suma 1 cada día que practicas y se pierde si pasan 24 horas desde la última vez que practicaste.
// Cada documento dias/AAAA-MM-DD guarda «a» (primera práctica del día) y «z» (la última), en milisegundos.
// Los días anteriores a esta función no tienen «a» ni «z»: se usa «u» (cuándo se guardó) y que sean días seguidos.
const RACHA_MS = 24 * 60 * 60 * 1000;
function calculaRacha(M, ahora) {
  const D = Object.keys(M).filter(k => k.startsWith('dias/')).sort().reverse().map(k => ({ dia: Date.parse(k.slice(5) + 'T12:00:00Z') / 864e5, a: M[k].a, z: M[k].z || M[k].u || 0 }));
  if (!D.length || ahora - D[0].z >= RACHA_MS) return { n: 0, vence: 0 };
  let n = 1;
  for (; n < D.length; n++) { const x = D[n - 1], y = D[n]; if (x.a ? x.a - y.z >= RACHA_MS : x.dia - y.dia !== 1) break; }
  return { n, vence: D[0].z + RACHA_MS };
}
if (typeof module !== 'undefined') module.exports = { calculaRacha, RACHA_MS };
