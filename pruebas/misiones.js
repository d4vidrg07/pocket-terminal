// Resuelve cada misión en 60 máquinas distintas y comprueba que se da por superada.
globalThis.IDIOMA = process.env.IDIOMA || 'es'; // IDIOMA=en para probar en inglés
const W = require('path').join(__dirname, '../app/src/main/assets/web/');
['en','idioma','shell','comandos','misiones'].forEach(f=>require(W+f+'.js'));
const sin=s=>s.replace(/<[^>]+>/g,'').replace(/&gt;/g,'>').replace(/&lt;/g,'<').replace(/&amp;/g,'&');let mal=0;
for(const x of MIS){for(let s=1;s<=60;s++){const p=new Partida(x.id,s*7919,1797960000000);p.mira();if(p.hecha){console.log(x.id,s,'YA HECHA AL EMPEZAR');mal++;break;}let o='';
 for(const l of p.d.sol){if(l.nano)p.guarda(l.nano,l.txt,$t('alumno'));else{p.escribe(l,(f,t)=>o+=t);}if(p.hecha&&l!==p.d.sol[p.d.sol.length-1]&&!p.d.resp&&x.id!=='l20')console.log(x.id,s,'hecha antes del final con',l);}
 if(p.d.resp!==undefined){if(!SH.limpia(p.m.salida).includes(p.d.resp)){console.log(x.id,s,'la respuesta no sale en pantalla',o.slice(0,300));mal++;break;}p.responde(p.d.resp);}
 if(!p.hecha){console.log(x.id,s,'NO SE SUPERA',o.slice(0,500));mal++;break;}
 // repetición
 if(s<4){const q=new Partida(x.id,s*7919,1797960000000);q.repite(p.pasos.filter(z=>typeof z!=='string'||z));if(!q.hecha&&p.d.resp===undefined){console.log(x.id,'no se reproduce');mal++;}}
}}
console.log(MIS.length,'misiones',mal,'fallos');
process.exit(mal?1:0);
