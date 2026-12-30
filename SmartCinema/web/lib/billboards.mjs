import {solids} from './architecture.mjs';
import {decks,DOOR,roomX} from './layout.mjs';
import {formatName} from './policy.mjs';
import {salePause,filmBy} from './cinema.mjs';
const width=1024,height=896,w=256,h=440;
export function boardDesign(d,day,redraw,last){
 const shown=d.shows.filter(s=>s.day===day&&!salePause(d,s));
 const ids=[...new Set([...d.films.filter(f=>f.featured&&!f.archived).map(f=>f.id),...shown.map(a=>a.film),...d.films.filter(f=>!f.archived).map(f=>f.id)])];
 const list=ids.map(id=>filmBy(d,id)).filter(f=>f&&(f.poster||f.art)&&!f.hideAd).slice(0,8);
 if(!list.length)return;
 const data=list.map(f=>({name:f.title,url:f.poster||f.art,times:shown.filter(s=>s.film===f.id).slice(0,3).map(s=>s.time).join('   ')||'SẮP CHIẾU',tag:f.age+'  /  '+formatName(f)}));
 const key=JSON.stringify(data);
 if(last?.key===key)return last;
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 const sheet={key,canvas,rev:0,list,positions:{},image:null};
 function draw(i,photo){
  const f=data[i],x=i%4*w,y=Math.floor(i/4)*h;
  g.fillStyle='#0b1021';g.fillRect(x,y,w,h);
  const tone=g.createLinearGradient(0,y,0,y+328);tone.addColorStop(0,'#522535');tone.addColorStop(1,'#101733');
  g.fillStyle=tone;g.fillRect(x+4,y+4,w-8,324);g.fillStyle='#ffd79f';g.textAlign='center';g.font='bold 16px sans-serif';g.fillText('SMART CINEMA',x+w/2,y+166);
  if(photo){
    const ratio=Math.min((w-8)/photo.width,324/photo.height);
    g.fillStyle='#1c263b';g.fillRect(x+4,y+4,w-8,324);
    g.drawImage(photo,x+(w-photo.width*ratio)*.5,y+4+(324-photo.height*ratio)*.5,photo.width*ratio,photo.height*ratio);
    if(photo.width/photo.height>.92){
      g.fillStyle='#ffda99';g.font='bold 16px sans-serif';
      g.fillText('S M A R T   C I N E M A',x+w/2,y+29,w-20);
      g.fillText(f.times==='SẮP CHIẾU'?'SẮP CHIẾU':'ĐANG CHIẾU',x+w/2,y+315);
    }
  }
  g.textAlign='center';g.fillStyle='#ffbc6d';g.font='bold 15px Inter, sans-serif';g.fillText(f.tag,x+w/2,y+348,w-20);
  g.fillStyle='#fff';g.font='bold 23px Inter, sans-serif';
  const words=f.name.split(' '),mid=f.name.length>20?Math.ceil(words.length*.5):words.length;
  g.fillText(words.slice(0,mid).join(' '),x+w/2,y+(mid===words.length?386:374),w-16);
  if(mid!==words.length)g.fillText(words.slice(mid).join(' '),x+w/2,y+397,w-16);
  g.fillStyle='#62ebc5';g.font='bold 18px Inter, sans-serif';g.fillText(f.times,x+w/2,y+426,w-20);
  sheet.rev++;sheet.image=null;
 }
 data.forEach((f,i)=>{
   draw(i);const img=new Image();img.crossOrigin='anonymous';img.referrerPolicy='no-referrer';
   img.onload=()=>{draw(i,img);redraw();};
   if(f.url!==list[i].art&&list[i].art)img.onerror=()=>{img.onerror=null;img.src=list[i].art;};
   img.src=f.url;
 });
 return sheet;
}
export function attachBoards(batch,sheet,outside,level,room){
 if(!sheet||room&&!outside)return;
 const {box}=solids(batch),base=outside?'street':level||1;
 const locations=outside?[...[-5.55,5.55].map(x=>[x,2.58,10.66,2.12,3.65]),...[-24.8,-21.2,-17.6,17.6,21.2,24.8].map(x=>[x,13.89,10.92,2.62,4.49])]:
   decks[level-1||0].map(id=>[roomX(id)-3.33,2.78,DOOR+.69,1.94,3.31]);
 for(const [x,y,z,a,b] of locations){
   box(x,y,z,a+.17,b+.17,.16,'#171b29');
   box(x,y+b/2+.046,z+.052,a+.09,.042,.08,'#ffca87');
   box(x,y-b/2-.046,z+.052,a+.09,.042,.08,'#fa4f6c');
 }
 if(!sheet.positions[base]){
   const positions=[],uv=[],idx=[];
   locations.forEach(([x,y,z,a,b],i)=>{
     const k=(i+(outside?0:Math.max(0,level-1)*2))%sheet.list.length;
     for(const [sx,sy] of [[0,0],[1,0],[1,1],[0,1]]){
       positions.push(x+(sx-.5)*a,y+(.5-sy)*b,z+.085);
       uv.push((k%4*w+2+sx*(w-4))*65535/width,(Math.floor(k/4)*h+2+sy*(h-4))*65535/height);
     }
     for(const j of [0,1,2,0,2,3])idx.push(i*4+j);
   });
   sheet.positions[base]={positions:new Float32Array(positions),uv:new Uint16Array(uv),colors:new Uint8Array(positions.length).fill(255),idx:new Uint32Array(idx),vCount:positions.length/3,groups:[{name:'base',start:0,end:idx.length}],sheet};
 }
 batch.boards=sheet.positions[base];
}
