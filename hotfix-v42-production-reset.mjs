import fs from 'node:fs';
import crypto from 'node:crypto';
const [appPath, htmlPath] = process.argv.slice(2);
if(!appPath||!htmlPath) throw Error('Uso: node hotfix.mjs app-mobile.js index.html');
const sha = s => crypto.createHash('sha1').update(s).digest('hex');
let app=fs.readFileSync(appPath,'utf8'), html=fs.readFileSync(htmlPath,'utf8');
if(sha(app)!=='72e0d225ae787d3912360cf6b51f55a7298faac9'||sha(html)!=='cb0d98d3ea144e6d5cbc0fab0db07ddd89b20bd5')throw Error('Versão de produção não corresponde à base verificada.');
function replaceOne(s, from, to){if(s.split(from).length!==2)throw Error('Trecho não encontrado de forma única: '+from);return s.replace(from,to);}
app=replaceOne(app,'j("director-reset").hidden=!0)', 'j("director-reset").hidden=!ln||Yt!=="test",j("director-reset").disabled=!i.started_at)');
app=replaceOne(app,'Recolocar o ensaio na largada?', 'Reiniciar o rolê para todos na Beira-Mar Norte, sem apagar participantes?');
app=replaceOne(app,'Gt(ze),zn=Jn=nt,Zi=0),r1()', 'Gt(ze),zn=Jn=nt,Zi=0,!Or&&Ut&&Af()),r1()');
app=replaceOne(app,'Gi.set(S*8.9+A.dx*17*N,5.3,b*8.9+A.dz*17*N)', 'Gi.set(S*6.7+A.dx*12.5*N,4.4,b*6.7+A.dz*12.5*N)');
app=replaceOne(app,'Gi.set(S*.65-A.dx*5.2,2.7,b*.65-A.dz*5.2)', 'Gi.set(S*.65-A.dx*4.4,2.35,b*.65-A.dz*4.4)');
app=replaceOne(app,'Gi.set(S*9-A.dx*8,Math.max(3.2,7.2+lo),b*9-A.dz*8)', 'Gi.set(S*7-A.dx*6.4,Math.max(3.2,5.9+lo),b*7-A.dz*6.4)');
html=replaceOne(html,'<button id="director-reset" type="button" hidden>Reiniciar teste</button>','');
html=replaceOne(html,'<button id="director-start" type="button">START</button>','<button id="director-start" type="button">START</button><button id="director-reset" type="button" hidden disabled>Reiniciar</button>');
html=replaceOne(html,'app-mobile.js?v=convoy42-11200-softshadow','app-mobile.js?v=convoy42-11200-reset-20270101');
fs.writeFileSync(appPath,app);fs.writeFileSync(htmlPath,html);
console.log('Hotfix aplicado',sha(app),sha(html));
