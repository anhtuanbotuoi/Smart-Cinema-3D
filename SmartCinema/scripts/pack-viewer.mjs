import {rolldown} from 'rolldown';
import {readFileSync,writeFileSync} from 'node:fs';
import {gzipSync} from 'node:zlib';

// Hosted builds load one entry instead of asking the network for each module.
// Keep the dedicated admin auditorium viewer lazy and at its original URL.
// The downloadable web/ directory remains runnable without this build step.
export async function packViewer(){
 const bundle=await rolldown({
   input:'web/viewer.mjs',platform:'browser',external:id=>id==='./hall-view.js'
 });
 try{
   await bundle.write({format:'es',dir:'public',entryFileNames:'cinema-entry.js',
     minify:true,paths:{'./hall-view.js':'./lib/hall-view.js'}});
 }finally{await bundle.close();}
 const model=readFileSync('web/assets/cinema.glb');
 writeFileSync('public/assets/cinema.bin',gzipSync(model,{level:6}));
 const html=readFileSync('web/index.html','utf8');
 const sheets=[...html.matchAll(/<link rel="stylesheet" href="([a-z-]+\.css)">/g)];
 if(!sheets.length)throw Error('Missing cinema styles');
 writeFileSync('public/cinema-all.css',sheets.map(([,p])=>readFileSync('web/'+p,'utf8')).join('\n'));
}
