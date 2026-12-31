import fs from 'node:fs';
import path from 'node:path';
import {build} from 'esbuild';
fs.copyFileSync('src/entry.css','dist/entry.css');
let html=fs.readFileSync('dist/index.html','utf8');
html=html.replace('entry.css?v=compact6','entry.css?v=free5').replace('app-mobile.js?v=4','app-mobile.js?v=5');
fs.writeFileSync('dist/index.html',html);
await build({entryPoints:['src/app.js'],bundle:true,format:'iife',platform:'browser',target:['chrome80','safari13'],minify:true,legalComments:'eof',outfile:'dist/app-mobile.js',metafile:true,plugins:[{name:'local-imports',setup(b){b.onResolve({filter:/^\.\//},args=>{let p=args.path.split('?')[0];if(/^\.\/mesh-(?!catalog\.js)/.test(p))return {path:p,external:true};if(p!==args.path)return {path:path.resolve(args.resolveDir,p)};})}}]});
for(const f of fs.readdirSync('src').filter(f=>/^mesh-.*-new\.js$/.test(f)))fs.copyFileSync('src/'+f,'dist/'+f);
console.log('Bundle',fs.statSync('dist/app-mobile.js').size)
