import source from '../web/index.html?raw'
export const dynamic='force-dynamic'
// Only this hosted entry uses the compact resources written by packViewer.
const html=source
  .replace(/(?:<link rel="stylesheet" href="[a-z-]+\.css">\s*)+/,
    '<link rel="stylesheet" href="./cinema-all.css">\n')
  .replace('<script type="module" src="viewer.mjs"></script>',
    '<link id="packedScene" rel="preload" as="fetch" href="./assets/cinema.bin" crossorigin>\n'+
    '<script type="module" src="./cinema-entry.js"></script>')
export function GET(){
  return new Response(html,{headers:{'content-type':'text/html; charset=utf-8','Cache-Control':'no-cache'}})
}
