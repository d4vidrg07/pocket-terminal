// Comprueba que la racha cuenta 24 horas desde la última práctica, no días de calendario.
const { calculaRacha } = require('../app/src/main/assets/web/racha.js'), assert = require('assert');
const t = (d, h, m = 0) => Date.UTC(2027, 0, d, h, m), dia = (d, a, z = a) => ({ ['dias/2027-01-' + String(d).padStart(2, '0')]: { n: 1, a, z, u: z } });
const n = (M, x) => calculaRacha(M, x).n;
assert.equal(n({}, t(5, 10)), 0);
const M = { ...dia(1, t(1, 10)), ...dia(2, t(2, 9), t(2, 20)), ...dia(3, t(3, 19)) };
assert.equal(n(M, t(3, 19)), 3);                 // varias veces el mismo día suman uno
assert.equal(calculaRacha(M, t(3, 20)).vence, t(4, 19));
assert.equal(n(M, t(4, 18, 59)), 3);             // aún en plazo
assert.equal(n(M, t(4, 19)), 0);                 // 24 h justas: se pierde
assert.equal(n({ ...M, ...dia(4, t(4, 21)) }, t(4, 21)), 1);  // tarde: empieza de cero
assert.equal(n({ ...M, ...dia(4, t(4, 18)) }, t(5, 17)), 4);  // el plazo se mueve con la última
const viejo = { 'dias/2027-01-01': { n: 3, u: t(1, 9) }, 'dias/2027-01-02': { n: 2, u: t(2, 22) } };
assert.equal(n(viejo, t(3, 8)), 2);              // días de antes de esta función
console.log('racha: bien');
