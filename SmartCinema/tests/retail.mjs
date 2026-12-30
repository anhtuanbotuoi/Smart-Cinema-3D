import assert from 'node:assert/strict';
import {shopMesh,shopsAt} from '../web/lib/retail.mjs';
import {newData,dateKey} from '../web/lib/cinema.mjs';
import {counterContent} from '../web/lib/retailAtlas.mjs';
import {counterCamera} from '../web/engine.mjs';

// Keep CI independent of the browser. Texture artwork is checked in the 3D view.
const sheet={canvas:{width:2048,height:2048},update(){},
 slots:new Proxy({}, {get:(_,k)=>String(k).startsWith('#')?undefined:[12,12,256,128]})};
let maxTriangles=0;
for(const level of [1,2,3]){
 for(const mode of [[false,false,false],[true,false,false],[false,true,false],[false,false,true]]){
   const mesh=shopMesh(sheet,level,...mode);
   assert.deepEqual(mesh.faces.map(s=>s.key).sort(),['food','kiosk']);
   assert.equal(mesh.positions.length,3*mesh.vCount);
   assert.equal(mesh.colors.length,3*mesh.vCount);
   assert.equal(mesh.uv.length,2*mesh.vCount);
   assert(mesh.positions.every(Number.isFinite));
   assert(mesh.idx.every(n=>n<mesh.vCount));
   assert.equal(mesh.idx.length%3,0);
   assert(mesh.faces.every(s=>s.count>0&&s.first+s.count<=mesh.idx.length));
   assert(mesh.idx.length/3<20000);
   maxTriangles=Math.max(maxTriangles,mesh.idx.length/3);
 }
 const store=n=>shopsAt(n,false,false,null,null,sheet,true);
 assert.equal(store(level),store(level));
 assert.notEqual(store(level),store(level%3+1));
 for(const yaw of [0,Math.PI,Math.PI*.18]){
   const c=counterCamera(1080,580,{x:-19,y:2.27,z:6.9,yaw,pitch:-.022,scale:1080/23.9,distance:10.45,cx:510,cy:285});
   assert(c.matrix.every(Number.isFinite));
   assert.deepEqual(c.origin,[510,285]);
   assert(Math.abs(c.focal-1080*10.45/23.9)<.001);
 }
}
const data=newData(),day=dateKey(),boards={list:data.films.slice(0,4)};
const display=()=>counterContent(data,day,boards);
const before=display();
assert.equal(before.films.length,4);
assert.deepEqual(before.menu.map(s=>s.id),['combo','duo','movie','matcha']);
data.inventory={...data.inventory,combo:{price:73000,stock:20}};
assert.equal(display().menu[0].price,73000);
assert.notEqual(display().key,before.key);
assert(display().menu[0].available);
data.inventory.combo.paused=true;
assert(!display().menu[0].available);
data.inventory.combo.paused=false;
data.inventory.combo.stock=0;
assert(!display().menu[0].available);
data.inventory.combo.stock=1;
data.materials={...data.materials,corn:59};
assert(!display().menu[0].available);
data.materials.corn=60;
assert(display().menu[0].available);
const film=boards.list[0],times=()=>display().films.find(f=>f.title===film.title).times;
const s=data.shows.find(s=>s.day===day&&s.film===film.id);
assert(s);
data.shows=[{...s,status:'published'},{...s,status:'published'},{...s,day:dateKey(1),time:'06:00'}];
assert.deepEqual(times(),[s.time]);
for(const status of ['cancelled','draft','soldout']){
  data.shows.forEach(s=>s.status=status);
  assert.deepEqual(times(),[]);
}
console.log('Both stores, 3 floors, 4 camera modes, menu prices, inventory and showtime filters passed.',maxTriangles,'triangles max.');
