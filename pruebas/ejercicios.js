// Compila con gcc los programas en C y ensamblador que se inventan los ejercicios y compara el resultado.
globalThis.IDIOMA = process.env.IDIOMA || 'es'; // IDIOMA=en para probar en inglés
const W = require('path').join(__dirname, '../app/src/main/assets/web/');
['en','idioma','shell','comandos','misiones','ejercicios'].forEach(f=>require(W+f+'.js'));
process.chdir(__dirname);
const fs=require('fs'),{execFileSync}=require('child_process');let mal=0,C=[],A=[];
for(const e of EJ)for(let s=1;s<=400;s++){let d;try{d=e.crea(azar(s*31+7));}catch(x){console.log(e.id,s,x.stack);mal++;break;}
 if(!corrige(d,d.ok)){console.log(e.id,s,'no acepta la buena',d.ok);mal++;break;}
 if(d.tipo==='op'&&(d.ops.length<2||new Set(d.ops).size!==d.ops.length||!d.ops.includes(d.ok))){console.log(e.id,'opciones',d.ops,d.ok);mal++;break;}
 if(d.tipo==='op'&&d.ops.length!==2&&d.ops.length!==4){console.log(e.id,'nº opciones',d.ops);mal++;break;}
 if(d.tipo!=='op'&&(corrige(d,'')||corrige(d,'zzz'))){console.log(e.id,'acepta basura');mal++;break;}
 if(/undefined|NaN/.test(JSON.stringify([d.q,d.ops,d.ok,d.sol]))||(/undefined/.test(d.cod||'')&&!/undefined1/.test(d.cod))){console.log(e.id,s,'texto raro',d);mal++;break;}
 if(d.prog&&s<=60)C.push([e.id,d]);if(d.asm&&s<=60)A.push([e.id,d]);}
// C: todo en un programa por ejercicio -> compilar por lotes
fs.rmSync('tmp',{recursive:true,force:true});fs.mkdirSync('tmp');
let src='#include <stdio.h>\n#include <string.h>\n',m='int main(void){\n';C.forEach(([id,d],i)=>{src+=d.prog.replace(/#include.*\n/g,'').replace('int main(void)',`int f${i}(void)`)+'\n';m+=`f${i}();puts("");\n`;});fs.writeFileSync('tmp/c.c',src+m+'return 0;}');execFileSync('gcc',['-w','-O0','-o','tmp/c','tmp/c.c']);
let o=execFileSync('tmp/c',{encoding:'utf8'}).split('\n');C.forEach(([id,d],i)=>{if(o[i]!==d.ok){mal++;console.log('C',id,o[i],d.ok,d.cod);}});
let as='.intel_syntax noprefix\n.text\n',mm='#include <stdio.h>\n';A.forEach(([id,d],i)=>{as+=`.globl g${i}\ng${i}:\npush rbx\n`+d.asm.replace(/\.(otro|fin|bucle|other|end|loop)/g,(_,x)=>`.L${x}${i}`)+'\npop rbx\nret\n';mm+=`int g${i}(void);\n`;});mm+='int main(void){'+A.map((_,i)=>`printf("%d\\n",g${i}());`).join('')+'}';fs.writeFileSync('tmp/a.s',as+'.section .note.GNU-stack,"",@progbits\n');fs.writeFileSync('tmp/m.c',mm);execFileSync('gcc',['-w','-o','tmp/a','tmp/m.c','tmp/a.s']);
o=execFileSync('tmp/a',{encoding:'utf8'}).split('\n');A.forEach(([id,d],i)=>{if(o[i]!==d.ok){mal++;console.log('ASM',id,o[i],d.ok,d.asm);}});
console.log(EJ.length,'tipos;',C.length,'programas C y',A.length,'de ensamblador ejecutados de verdad;',mal,'fallos');
process.exit(mal?1:0);
