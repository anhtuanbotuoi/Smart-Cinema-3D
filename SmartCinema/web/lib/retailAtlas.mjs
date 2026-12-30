// All signs, finishes, appliances and screens share one texture and one draw.
// Menu changes repaint just their LCDs. The GLB is never baked again for a price change.
import {product,capacity} from './menu.mjs';
import {salePause} from './cinema.mjs';
import {formatName} from './policy.mjs';
const W=2048,H=2048;
const articles=['combo','duo','movie','matcha'];
export function counterContent(data,day,boards){
 const menu=articles.map(id=>{
   const v=product(data,id);
   return {id,title:v.label,price:v.price,available:capacity(data,id)>0};
 });
 const films=(boards?.list||[]).map((film,index)=>{
    const times=[...new Set(data.shows.filter(s=>s.day===day&&s.film===film.id&&!salePause(data,s)).map(s=>s.time))].sort();
    return {index,title:film.title,format:formatName(film),age:film.age,duration:film.duration,times:times.slice(0,3)};
 }).sort((a,b)=>Number(!!b.times.length)-Number(!!a.times.length)).slice(0,4);
 return {boards,menu,films,key:JSON.stringify([menu,films,day])};
}
export function shopAtlas(redraw,base='./assets/'){
 const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;
 const g=canvas.getContext('2d',{willReadFrequently:true}),slots={};
 const sheet={canvas,slots,rev:0,levels:null,image:null};
 let seed=5367,menuArt,info,prev='',source,posterRev=-1;
 function noise(){seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;}
 const rect=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 function blend(x,y,w,h,colors,side=false){
   const l=g.createLinearGradient(x,y,x+(side?w:0),y+(side?0:h));
   colors.forEach((c,i)=>l.addColorStop(i/(colors.length-1),c));rect(x,y,w,h,l);
 }
 function dot(x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();}
 function glow(x,y,rx,ry,c){
   g.save();g.translate(x,y);g.scale(rx,ry);
   const l=g.createRadialGradient(0,0,0,0,0,1);l.addColorStop(0,c);l.addColorStop(1,'rgba(255,160,66,0)');rect(-1,-1,2,2,l);g.restore();
 }
 function text(value,x,y,size,tint,max,align='center',weight=800){
   g.textAlign=align;g.textBaseline='middle';g.font=weight+' '+size+'px Inter, "DejaVu Sans", Arial, sans-serif';
   g.fillStyle=tint;g.fillText(value,x,y,max);
 }
 function slot(id,x,y,w,h,fn,grain=0){
   if(y+h>H*.983||x+w>W)throw Error('Retail texture overflow');
   slots[id]=[x+2,y+2,w-4,h-4];
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,w,h);g.clip();fn(w,h);g.restore();
   if(grain){
     const pix=g.getImageData(x,y,w,h),a=pix.data;
     for(let j=0;j<a.length;j+=4){
       const v=(noise()+noise()-1)*grain;a[j]+=v;a[j+1]+=v;a[j+2]+=v;
     }
     g.putImageData(pix,x,y);
   }
 }
 function dirty(){sheet.rev++;sheet.image=null;sheet.levels=null;redraw?.();}
 const ink='#111116',edge='#edbe76',milk='#fff5d2',blush='#ff6349';
 // Pressed brass letters with warm pin lamps, individual sockets and reflected glow.
 function header(food){
   slot(food?'snacks':'tickets',0,food?176:0,1536,176,(w,h)=>{
     blend(0,0,w,h,['#0f1012','#3a2a24','#241d1b','#171414','#18151a']);
     for(let x=0;x<w;x+=9){rect(x,0,2,h,'#0002');rect(x+2,0,1,h,'#ffffff0a');}
     const label=food?'BẮP & NƯỚC':'QUẦY VÉ';
     const cx=w/2,cy=100,max=food?820:665;
     g.shadowBlur=28;g.shadowColor=food?'#ffaa37':'#f42824';
     text(label,cx,cy,122,food?'#ffa827':'#ff3e30',max);
     g.shadowBlur=6;text(label,cx,cy,122,food?'#ffdc88':'#ff795a',max);
     g.shadowBlur=0;text(label,cx,cy,122,food?'#804020':'#a21612',max);
     const tmp=document.createElement('canvas');tmp.width=w;tmp.height=h;
     const mask=tmp.getContext('2d');mask.font=g.font;mask.textAlign='center';mask.textBaseline='middle';mask.fillStyle='#fff';mask.fillText(label,cx,cy, max);
     const a=mask.getImageData(0,0,w,h).data;
     for(let i=16;i<h-6;i+=9)for(let j=264;j<w-254;j+=9)if(a[(i*w+j)*4+3]>170){
       dot(j,i,4.2,food?'#f8a94e':'#fe4e32');dot(j,i,2.92,food?'#fffbe3':'#fff0cb');
     }
     for(const k of [-1,1]){
       const x=cx+k*594;
       for(const dy of [-29,29]){
         rect(x-104,88+dy,208,2,'#c38d52');
         rect(x-77,88+dy*1.22,154,1,'#966033');
       }
       text(k<0?(food?'POPCORN':'TICKETS'):(food?'DRINKS':'BOX OFFICE'),x,90,31,milk,212);
     }
     for(const x of [29,w-29])for(const y of [27,88,149]){
       glow(x,y,36,36,'#ffac45da');dot(x,y,7.5,'#ffdf96');dot(x,y,5.8,'#fff9de');
     }
   },7);
 }
 header(false);header(true);
 for(let i=1;i<=3;i++)slot('floor'+i,1536+168*(i-1),0,168,176,(w,h)=>{
   blend(0,0,w,h,['#372528','#140f12']);
   g.lineWidth=3;g.strokeStyle=edge;g.beginPath();g.arc(84,88,74,0,2*Math.PI);g.stroke();
   text('TẦNG',84,55,21,edge,101);text('0'+i,84,108,71,milk,116);
 });
 slot('roundel',1536,176,168,176,(w,h)=>{
   blend(0,0,w,h,['#392725','#190f13']);
   dot(84,88,71,edge);dot(84,88,65,'#9d221e');dot(84,88,59,'#f4c478');
   for(let j=0;j<5;j++)dot(84+36*Math.sin(j*Math.PI*.4),88-36*Math.cos(j*Math.PI*.4),14.8,'#801d1d');
   dot(84,88,8,'#88201b');
 });
 for(let i=0;i<2;i++)slot('lane'+i,1704+168*i,176,168,176,(w,h)=>{
   blend(0,0,w,h,['#362322','#130f10']);glow(84,65,95,94,'#fb8c3f4f');
   text('0'+(i+1),84,75,86,milk,126);text(i?'NHẬN ĐỒ':'GỌI MÓN',84,138,23,edge,148);
 });
 function drinks(){
   const copy=[['BẮP','& NƯỚC'],['COMBO','ĐÔI'],['COMBO','NO BỤNG'],['MATCHA','LATTE']];
   const shade=['#8b0f1d','#f48818','#064a46','#c6e7ae'];
   for(let i=0;i<4;i++)slot('menu'+i,i*512,352,512,256,(w,h)=>{
     const item=info?.menu[i],dark=i===3||i===1,c=dark?'#351e19':'#fff8d8';
     rect(0,0,w,h,shade[i]);
     if(menuArt){
       const k=menuArt.width/2;
       g.drawImage(menuArt,k*(i%2)+2,k*(i>>1)+2,k-4,k-4,249,-3,264,264);
       blend(245,0,58,256,[shade[i],shade[i]+'00'],true);
     }
     text('S M A R T   C I N E M A',24,29,15,c,208,'left');
     text(copy[i][0],22,90,49,c,215,'left',900);text(copy[i][1],22,137,46,c,211,'left',900);
     rect(24,176,195,60,dark?'#222420':'#ffe29e');
     const price=item?.available?item.price.toLocaleString('vi-VN')+' đ':'HẾT MÓN';
     text(item?price:'TẠI QUẦY',121,207,33,dark?'#fff8ec':'#491310',173);
     blend(0,0,w,20,['#ffffff1e','#ffffff00']);
   });
 }
 function cinema(){
   for(let i=0;i<4;i++)slot('show'+i,i*512,608,512,256,(w,h)=>{
     const entry=info?.films?.[i];
     blend(0,0,w,h,['#24272e','#0c1116','#10151d']);
     if(!entry){
       text('SMART CINEMA',256,119,40,milk,420);text('LỊCH CHIẾU TẠI QUẦY',256,173,28,edge,420);return;
     }
     const j=entry.index;
     if(info.boards?.canvas)g.drawImage(info.boards.canvas,(j%4)*256+4,Math.floor(j/4)*440+4,248,324,2,2,183,252);
     const x=205;
     rect(x,21,64,33,'#d33636');text(entry.age,x+32,39,21,'white',60);
     text(entry.duration+' PHÚT',x+82,38,22,edge,193,'left');
     const words=entry.title.toLocaleUpperCase('vi').split(' '),lines=[''];let k=0;
     for(const word of words){
       if(k===0&&lines[0].length>0&&(lines[0]+' '+word).length>14){k++;lines.push('');}
       lines[k]+=(lines[k]?' ':'')+word;
     }
     lines.forEach((line,n)=>text(line,x,lines.length===1?101:84+35*n,33,'#f8fcff',287,'left'));
     text(entry.format,x,159,22,'#c4d7e3',280,'left',600);
     rect(x,184,281,2,'#ac88547f');
     text(entry.times.length?entry.times.join('  '):'SẮP CHIẾU',x,219,32,'#ffce79',287,'left');
   });
 }
 const machineNames=['popper','cold','sweets','fountain'];
 function equipment(img){
   machineNames.forEach((key,i)=>slot(key,i*384,864,384,384,(w,h)=>{
     blend(0,0,w,h,i===0?['#48331d','#f59e25','#ffe78f']:['#282021','#695041','#212028']);
     if(img){
       const k=img.width*.5;
       g.drawImage(img,k*(i%2)+2,k*(i>>1)+2,k-4,k-4,0,0,w,h);
     }else{
       for(let j=0;j<6;j++)for(let n=0;n<4;n++){
         rect(j*64+9,n*94+21,47,74,['#b52422','#14849b','#d88623'][(j+n)%3]);
         rect(j*64+9,n*94+48,47,23,milk);
       }
     }
   }));
 }
 for(const i of [0,1])slot('pos'+i,1536,864+i*192,320,192,(w,h)=>{
    blend(0,0,w,h,['#263043','#111925']);rect(0,0,320,37,'#bc3234');
    text('SMART  CINEMA',13,21,18,'white',205,'left');
    if(i){
      for(let j=0;j<5;j++)for(let k=0;k<10;k++)rect(35+k*25,66+j*19,19,14,(j+k)%4?'#4daaac':'#465067');
      rect(80,48,160,5,'#fff4bd');
    }else{
      for(let j=0;j<2;j++)for(let k=0;k<4;k++)rect(12+k*75,51+j*56,69,49,['#347988','#c4683b','#bf4046','#856692'][(j+k)%4]);
      rect(211,166,95,17,'#bcd3d3');
    }
 });
 for(let i=0;i<3;i++)slot('station'+i,1856,864+128*i,192,128,(w,h)=>{
   blend(0,0,w,h,['#362526','#161519']);text('0'+(i+1),96,50,66,milk,105);
   text(i===2?'NHÂN VIÊN':'TỰ PHỤC VỤ',96,101,22,edge,176);
 });

 // Baked wall washers and the occlusion around the ledges and corners.
 for(let k=0;k<2;k++)slot(k?'subway':'brick',k*384,1248,384,384,(w,h)=>{
   const bw=k?48:50,bh=k?24:17;
   rect(0,0,w,h,k?'#968677':'#9f826a');
   for(let y=0;y<h;y+=bh)for(let x=(y/bh)%2?-bw*.5:0;x<w;x+=bw){
     rect(x,y,bw-1.5,bh-1.7,k?'#e8d8b9':['#8c3b2b','#8d543b','#98543a','#98553e','#794136'][Math.floor(noise()*5)]);
     rect(x,y,bw-1.5,bh-1.7,'rgba(14,12,12,'+noise()*(k?.09:.25)+')');
     rect(x,y,bw-1.3,1,'#fff2c156');rect(x,y+bh-2,bw-1.5,1,'#321e1e72');
     if(k)rect(x+2,y+2,bw-5,bh-5,'#fff8ec39');
   }
   blend(0,0,w,h,['#211713cc','#4029205c','#281a1686','#171114dc']);
   for(const x of [90,294]){glow(x,103,131,246,'#ffdd9685');glow(x,35,51,78,'#fff0bf65');}
   blend(0,0,w,h,['#100f125c','#100f1200','#100f1200','#100f125c'],true);
 },k?10:28);
 slot('oak',768,1248,384,384,(w,h)=>{
   rect(0,0,w,h,'#291a15');
   for(let x=0;x<384;x+=24){
     blend(x,0,21,h,['#583c2a','#c68751','#855736','#714028','#45271c'],true);
     for(let j=0;j<120;j++)rect(x+2+noise()*17,noise()*h,.95,noise()*105,'#2c1c162f');
   }
   blend(0,0,w,h,['#fff0adbd','#e88e3635','#36150c21','#0f0c107a','#0c0b0dcd']);
 },11);
 slot('terrazzo',1152,1248,384,384,(w,h)=>{
   rect(0,0,w,h,'#655b53');
   for(let i=0;i<13000;i++)rect(noise()*w,noise()*h,1+noise()*2,1.4,i%2?'#241c2125':'#ffdeb625');
   for(let j=0;j<4;j++)for(let k=0;k<4;k++){
     const x=j*96,y=k*96;
     rect(x,y,96,96,'rgba(249,191,146,'+noise()*.095+')');
     rect(x,y,96,1,'#281d20a3');rect(x,y,1,96,'#281d20a3');rect(x+1,y+1,95,1,'#ffeddc58');
   }
   blend(0,0,w,h,['#201b22d9','#fdb16552','#89694442','#1b1b2391']);
   for(const x of [56,216,362])glow(x,67,74,229,'#ffdd964f');
 },17);
 slot('light',1536,1248,512,384,(w,h)=>{
   blend(0,0,w,h,['#151316','#231e1d','#161419']);
   for(let u=4;u<w;u+=12)for(let v=4;v<h;v+=12)rect(u,v,7,7,'#131113');
   for(const x of [86,256,426]){
     glow(x,193,123,175,'#ff9d4b8b');glow(x,193,70,90,'#ffd17285');
     dot(x,193,20,'#371f16');dot(x,193,16,'#ffe6a9');dot(x,193,13,'#fffcea');
   }
 },6);
 const swatch=(label,j,fn,grain)=>slot(label,j*256,1632,256,368,fn,grain);
 swatch('marble',0,(w,h)=>{
   blend(0,0,w,h,['#292528','#1e1e21','#353134','#191b1e']);
   for(let i=0;i<880;i++)rect(w*noise(),h*noise(),1.1+noise()*2,1.2,'#d3d1bd49');
   for(let i=0;i<16;i++){
     let x=w*noise(),y=h*noise();g.beginPath();g.moveTo(x,y);
     for(let n=0;n<26;n++){x+=noise()*13-10;y+=noise()*12-3;g.lineTo(x,y);}
     g.strokeStyle='#fff0c132';g.lineWidth=.8;g.stroke();
   }
 },13);
 swatch('brass',1,(w,h)=>{
   blend(0,0,w,h,['#452715','#804b26','#fff2ba','#b6783a','#754326','#eab163','#8f5229','#311e18'],true);
   for(let i=0;i<h;i++)rect(0,i,w,1,'rgba(74,31,18,'+noise()*.16+')');
 },8);
 swatch('steel',2,(w,h)=>{
   blend(0,0,w,h,['#46454b','#bfc0bd','#6e6966','#faf4dd','#ada295','#545355','#28272e'],true);
   for(let y=0;y<h;y++)rect(0,y,w,1,'rgba(6,5,8,'+noise()*.17+')');
 },6);
 swatch('tube',3,(w,h)=>{
   blend(0,0,w,h,['#211918','#432820','#201818']);
   for(let i=6;i<h;i+=14)rect(0,i,w,3,'#141313aa');
   for(let j=0;j<3;j++){
     const x=44+j*84;
     glow(x,h*.5,59,185,'#ff962cc5');glow(x,h*.5,36,134,'#ffb4398a');dot(x,h*.5,19,'#a04e18');
     dot(x,h*.5,16,'#ffd18b');dot(x,h*.5,13.5,'#fff9dd');
   }
 });
 swatch('copper',4,(w,h)=>{
   blend(0,0,w,h,['#391712','#762822','#db5631','#872324','#61181b'],true);
   rect(0,19,w,5,'#e0a25e');rect(0,h-20,w,5,'#e0a25e');
   dot(128,184,78,'#f9d38d');dot(128,184,71,'#962721');dot(128,184,66,'#f9d38d');
   for(let i=0;i<5;i++)dot(128+40*Math.sin(i*Math.PI*.4),184-40*Math.cos(i*Math.PI*.4),18,'#8e1f1d');
   dot(128,184,10,'#8e1f1d');
 },7);
 swatch('walnut',5,(w,h)=>{
   blend(0,0,w,h,['#af7650','#63412f','#76452d','#925b34','#7e5035','#4b342c'],true);
   for(let i=0;i<1700;i++)rect(noise()*w,noise()*h,1.4,noise()*120,'#1b101126');
   blend(0,0,w,h,['#1b111697','#ffaf532d','#2d17148d']);
 },13);
 const [sideX,sideY,sideW]=slots.walnut;
 slots.walnut=[sideX,sideY,sideW,231];
 let lastCall='-';
 function orderDisplay(signal){
   const key=signal?signal.no+'-'+Number(signal.ready):'';
   if(key===lastCall)return false;
   lastCall=key;
   slot('call',1280,1870,256,130,(w,h)=>{
     const accent=signal?.ready?'#74ffd6':edge;
     blend(0,0,w,h,['#142727','#11141b']);
     rect(4,4,w-8,7,accent);
     text(signal?(signal.ready?'MỜI NHẬN':'ĐANG LÀM'):'SMART CINEMA',w/2,39,22,accent,211);
     text(signal?'SỐ '+String(signal.no).padStart(3,'0'):'XIN CHÀO',w/2,87,signal?55:39,milk,220);
   });
   return true;
 }
 orderDisplay(null);
 swatch('touch',6,(w,h)=>{
   blend(0,0,w,h,['#192a38','#252332','#101726']);
   rect(0,0,w,54,'#b22126');text('SMART CINEMA',128,30,23,milk,218);
   text('CHỌN GHẾ',128,83,20,edge,212);
   rect(31,117,194,4,'#96d6fe');
   for(let j=0;j<6;j++)for(let k=0;k<9;k++)rect(20+k*24,140+j*22,19,16,(j+k)%4?(j===4?'#f8ad45':'#50a8b4'):'#515465');
   rect(23,303,210,39,'#ad1c2c');text('ĐẶT VÉ',128,324,20,milk,180);
 });
 swatch('panel',7,(w,h)=>{
   blend(0,0,w,h,['#2a2320','#16161a','#281f1f'],true);
   for(let j=10;j<w;j+=13)rect(j,0,5,h,'#111013a4');
   glow(128,153,129,214,'#f7a35a48');
 },12);
 // Small hanging sign uses the lower part of the ceiling panel's spare slot.
 const [panelX,panelY,panelW]=slots.panel;
 slots.panel=[panelX,panelY,panelW,124];
 for(let n=1;n<=3;n++)slot('hall'+n,1792,1760+(n-1)*80,256,80,(w,h)=>{
   blend(0,0,w,h,['#261f1c','#141317']);
   text('TẦNG '+n,128,22,15,edge,178);
   text('PHÒNG CHIẾU',128,51,24,milk,221);
 });
 equipment();drinks();cinema();
 for(const key of ['concession','menu']){
   const image=new Image();image.onload=()=>{
     if(key==='menu'){menuArt=image;drinks();}else equipment(image);
     dirty();
   };
   image.src=base+key+'.webp';
 }
 sheet.update=(next,signal)=>{
   const changed=orderDisplay(signal);
   if(!next||prev===next.key&&source===next.boards&&posterRev===next.boards?.rev){
     if(changed)dirty();
     return;
   }
   const need=next.key!==prev;
   info=next;source=info.boards;prev=info.key;posterRev=source?.rev;
   if(need)drinks();
   cinema();dirty();
 };
 return sheet;
}
