// Deterministic material library for the exterior. Made once per page, with
// one draw batch for the district in both the WebGL and software renderers.
const size=256, gutter=2, width=size*6,height=size*7+48;
export function materialLibrary(){
 const canvas=document.createElement('canvas');canvas.width=width;canvas.height=height;
 const g=canvas.getContext('2d',{willReadFrequently:true});
 let seed=1942;
 const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
 const slots={},fill=(x,y,w,h,c)=>{g.fillStyle=c;g.fillRect(x,y,w,h);};
 function circle(x,y,r,c){g.beginPath();g.arc(x,y,r,0,Math.PI*2);g.fillStyle=c;g.fill();}
 function gradient(x,y,w,h,tints,horizontal=false){
   const paint=g.createLinearGradient(x,y,x+(horizontal?w:0),y+(horizontal?0:h));
   tints.forEach((t,i)=>paint.addColorStop(i/(tints.length-1),t));
   fill(x,y,w,h,paint);
 }
 function pool(x,y,r,c){
   const l=g.createRadialGradient(x,y,0,x,y,r);l.addColorStop(0,c);l.addColorStop(1,'rgba(255,175,78,0)');fill(x-r,y-r,r*2,r*2,l);
 }
 function tile(name,draw,grain=7){
   const index=Object.keys(slots).length,x=index%6*size,y=Math.floor(index/6)*size;
   if(y+size>height*.983)throw Error('Exterior atlas full');
   slots[name]=[x+gutter,y+gutter,size-gutter*2];
   g.save();g.translate(x,y);g.beginPath();g.rect(0,0,size,size);g.clip();draw();g.restore();
   if(grain){
     const p=g.getImageData(x,y,size,size),a=p.data;
     for(let i=0;i<a.length;i+=4){
       const v=(rand()+rand()-1)*grain;
       a[i]+=v;a[i+1]+=v;a[i+2]+=v;
     }
     g.putImageData(p,x,y);
   }
 }
 const shade=(a=1)=>'rgba(9,17,29,'+a+')';
 const bevel=()=>{gradient(0,0,256,45,[shade(.64),shade(0)]);gradient(0,0,256,256,[shade(.35),shade(0),shade(0),shade(0),shade(.35)],true);};
 // Block walls receive a dark reveal below the overhang and a wet plinth.
 for(const [i,c] of ['#b4aca0','#9ca8ad','#b08a70','#7b9196'].entries())tile('render'+i,()=>{
   fill(0,0,256,256,c);
   for(let j=0;j<135;j++)fill(rand()*256,rand()*242,rand()*14,rand()*56,shade(rand()*.035));
   for(let j=0;j<6;j++)fill(j*51,0,.7,256,shade(.18));
   bevel();gradient(0,191,256,65,[shade(0),shade(.41)]);
 },15);
 tile('brick',()=>{
   fill(0,0,256,256,'#a88d7a');
   for(let j=0;j<32;j++)for(let k=-1;k<11;k++){
     fill(k*25.6+(j%2)*12.8,j*8,24.7,7.2,['#8a584a','#895649','#985e4b','#865349','#7d5449'][Math.floor(rand()*5)]);
     fill(k*25.6+(j%2)*12.8,j*8,24.6,1,'#dfb5a24d');
   }
   bevel();
 },19);
 for(const [i,c] of ['#965146','#48596c','#726259'].entries())tile('roof'+i,()=>{
   fill(0,0,256,256,c);
   for(let row=0;row<20;row++){
     const y=row*12.8;
     gradient(0,y,256,12.8,[shade(.65),shade(.05),shade(0),shade(.25)]);
     for(let k=-1;k<19;k++){
        const x=(k+row%2*.5)*15.06;
        fill(x,y,14.8,12.8,shade(rand()*.17));
        fill(x,y,2.7,12.8,'#ffede929');fill(x+3,y,1.8,12.8,shade(.33));
     }
   }
 },13);
 tile('terrace',()=>{
   fill(0,0,256,256,'#596371');
   for(let j=0;j<=256;j+=32){fill(j,0,1,256,shade(.23));fill(0,j,256,1,shade(.3));}
   bevel();gradient(0,224,256,32,[shade(0),shade(.35)]);
 },17);
 tile('solar',()=>{
   gradient(0,0,256,256,['#435a77','#1a324e','#253952']);
   for(let x=0;x<256;x+=8)fill(x,0,1,256,'#adc2d444');
   for(let y=0;y<256;y+=32)fill(0,y,256,1.3,'#99a8ac');
   for(let x=0;x<256;x+=64)fill(x,0,2,256,'#9eaab4');
   for(let y=0;y<256;y+=128)fill(0,y,256,3,'#c5cecf');
   g.strokeStyle='#c6c7c7';g.lineWidth=7;g.strokeRect(2,2,252,252);
 });
 tile('fan',()=>{
   gradient(0,0,256,256,['#8b9399','#596978']);
   circle(128,128,117,'#35414e');circle(128,128,110,'#1e2b37');
   g.save();g.translate(128,128);
   for(let i=0;i<9;i++){
     g.rotate(Math.PI*2/9);g.beginPath();g.ellipse(0,58,15,49,.22,0,2*Math.PI);g.fillStyle='#4a5c69';g.fill();
     fill(0,0,2,107,'#829299');
   }
   g.restore();circle(128,128,22,'#74808b');g.strokeStyle='#74909e99';g.lineWidth=2;
   for(let i=31;i<110;i+=9){g.beginPath();g.arc(128,128,i,0,Math.PI*2);g.stroke();}
 });
 function reflection(light){
   // Offset fragments of the skyline, visible in the glass.
   for(let j=-1;j<9;j++){
     const v=80+rand()*103,x=j*33;
     fill(x,v,34,260-v,shade(light?.089:.23));
     for(let k=0;k<5;k++)if(rand()<.36)fill(x+5,v+6+12*k,18,3,'#f2c48642');
   }
   g.save();g.transform(1,0,-.38,1,0,0);
   fill(104,-5,63,294,'#c6f1ff11');fill(168,-5,4,294,'#c1e6f321');
   g.restore();
 }
 for(let i=0;i<6;i++)tile('window'+i,()=>{
   const lit=i<3;
   gradient(0,0,256,256,lit?['#725543','#ffcd83','#875a3b']:['#7599b5','#40546f','#212b3c']);
   if(lit){
     fill(20,47,207,177,'#f9c3796b');
     fill(128,11,3,47,'#3d3430');circle(129,62,10,'#fffada');
     pool(129,64,94,'#fff4c5f2');
     fill(43,185,161,47,'#4e3a3d');fill(49,176,91,10,'#715144');
     for(let j=0;j<5;j++)fill(56+j*12,149+rand()*15,10,28,shade(.45));
   }
   const span=26+(i%3)*18;
   for(const d of [0,256-span])for(let k=0;k<span;k+=9)gradient(d+k,0,9,227,lit?['#a97650','#d7a774','#9d6a48']:['#3e485c','#586983','#374457'],true);
   reflection(lit);bevel();
   for(const [x,w] of [[0,9],[123,8],[247,9]])fill(x,0,w,256,'#1c2733');
   for(const [y,h] of [[0,10],[55,6],[244,12]])fill(0,y,256,h,'#253343');
   fill(0,237,256,3,'#c4b39791');
 });
 for(const [j,label] of ['MÂY  •  COFFEE','TIỆM SÁCH','BÁNH MÌ','HOA TƯƠI'].entries())tile('shop'+j,()=>{
   gradient(0,0,256,256,['#342a24','#b97c45','#463028']);
   fill(0,45,256,180,shade(.25));
   for(let k=0;k<3;k++){
     for(let n=0;n<35;n++){
       const x=n*7,y=99+k*39;
       const h=9+rand()*21;
       fill(x,y-h,5,h,['#94734f','#c28766','#634043','#364246','#e8ab6a'][Math.floor(rand()*5)]);
     }
     fill(0,100+k*39,256,5,'#382b2e');fill(0,105+k*39,256,2,'#c58a5c');
   }
   for(const x of [40,126,212]){
     fill(x,38,1,29,'#231d21');pool(x,70,51,'#ffe29fde');circle(x,69,5,'#fffac8');
   }
   reflection(true);
   for(let k=0;k<5;k++)fill(k*63,42,4,215,'#141e24');
   fill(0,195,256,7,'#c3996d');fill(0,202,256,54,'#493c31');
   fill(0,0,256,46,['#194341','#623936','#5a3426','#654554'][j]);
   g.fillStyle='#fff2ca';g.textAlign='center';g.font='bold 21px sans-serif';g.fillText(label,128,32,221);
 });
 for(let i=0;i<3;i++)tile('glazing'+i,()=>{
   gradient(0,0,256,256,[i===2?'#6d7887':'#8eacbf',i===1?'#576a7e':'#385673','#202c3c']);
   for(let k=0;k<5;k++){
     const c=k*52+24;
     fill(c-16,18,32,3,'#d7d9ca');fill(c-24,30,48,1,'#dbeeff52');
     if((i+k)%3!==0){
       fill(c,29,1,58,shade(.68));fill(c-9,85,18,6,'#ffedc0');pool(c,90,55,'#ffc476ae');
     }
     const h=38+rand()*36;
     fill(c-24,250-h,39,h,'#1f2b36');
     fill(c-19,249-h,32,3,'#cd9963');
     for(let j=0;j<7;j++)fill(c-14+rand()*29,231-h,2+rand()*3,18,'#223c40');
   }
   reflection(false);bevel();
   for(let k=0;k<6;k++)fill(50.5*k,0,3.5,256,'#1f2d3c');
   for(const y of [0,38,172,248])fill(0,y,256,4,'#263345');
   fill(0,43,256,2,'#c0e4eb88');fill(0,252,256,2,'#deb07b');
 });
 tile('bronze',()=>{
   for(let i=0;i<256;i+=16)gradient(i,0,16,256,['#3c2c2b','#b67c51','#815239','#29232c','#1f2330'],true);
   gradient(0,0,256,256,[shade(.25),shade(.63),shade(.02),shade(.47)]);
 });
 tile('cladding',()=>{
   for(let j=0;j<4;j++)for(let i=0;i<3;i++){
     const x=i*85.34,y=j*64;
     gradient(x,y,86,65,['#49566b','#384356','#354156']);
     fill(x,y,2,65,'#182331');fill(x,y,86,2,'#172231');
     fill(x+2,y+2,1.2,63,'#67778a');
     fill(x+3,y+2,83,1,'#738193');
   }
   bevel();
 },10);
 tile('louver',()=>{
   for(let j=0;j<256;j+=9)gradient(0,j,256,9,['#77838c','#4a5562','#192534','#101b26']);
   for(let j=0;j<=256;j+=64)fill(j,0,4,256,'#2c3949');
   bevel();
 });
 tile('firedoor',()=>{
   fill(0,0,256,256,'#2d3843');
   for(const x of [7,130]){
     gradient(x,15,118,238,['#48505a','#653d3b','#59332e']);
     fill(x+42,52,31,56,'#202830');fill(x+48,57,20,46,'#99c0c2');
     fill(x+14,142,89,10,'#b2986c');fill(x+14,143,89,3,'#fbdd9d');
     fill(x,231,118,20,'#8a9098');
   }
   bevel();
 });
 for(const [key,label] of [['name','SMART CINEMA'],['format','REALD  3D'],['sound','DOLBY ATMOS'],['exit','LỐI THOÁT']])tile(key,()=>{
   gradient(0,0,256,256,['#2b3442','#131b27','#1d2432']);
   pool(128,125,154,key==='exit'?'#166e54':'#8f263146');
   fill(0,3,256,5,'#d8a96d');fill(0,246,256,5,'#d8a96d');
   g.fillStyle='#fff2da';g.textAlign='center';g.font='bold 67px sans-serif';g.fillText(label,128,154,226);
 });
 tile('stone',()=>{
   gradient(0,0,256,256,['#574b44','#716760','#413b3b']);
   for(let j=-1;j<=6;j++)for(let k=-1;k<5;k++){
     const x=k*64+j%2*32,y=j*42;
     fill(x,y,64,42,shade(rand()*.16));fill(x,y,1.1,42,'#252e39');fill(x,y,64,1.1,'#242c36');
   }
 },19);
 tile('terraceWalk',()=>{
   for(let j=0;j<8;j++)for(let k=0;k<10;k++){
     const x=k*25.6,y=j*32;
     fill(x,y,26,33,'#3f485a');fill(x+1,y+1,24.6,31,'#5c6470');fill(x+1,y+1,24.6,31,shade(rand()*.2));
   }
   gradient(0,0,256,150,[shade(.65),shade(0)]);
   for(const x of [46,206])pool(x,7,123,'#ffb8665c');
   gradient(0,172,256,84,[shade(0),shade(.23)]);
 },10);
 tile('asphalt',()=>{fill(0,0,256,256,'#354052');gradient(0,0,256,256,[shade(.46),shade(.1),shade(.28),shade(.04),shade(.19)]);},24);
 tile('canopy',()=>{
   for(let i=0;i<256;i+=8)gradient(i,0,8,256,['#7b533a','#a16442','#7a4730','#442b25'],true);
   for(let i=26;i<256;i+=52)for(const y of [57,203]){pool(i,y,44,'#ffe497d4');circle(i,y,7,'#fffadf');}
 });
 tile('lobby',()=>{
   gradient(0,0,256,256,['#bf8654','#885738','#28475a','#222937']);
   for(let j=0;j<15;j++)fill(j*18,12,4,200,'#52363057');
   for(const x of [34,105,181,240]){
     fill(x,0,2,49,'#293041');pool(x,48,64,'#ffd189');fill(x-8,49,17,6,'#fff7d9');
   }
   for(let j=0;j<4;j++){
     const a=j*64;
     fill(a+2,98,58,39,'#2a3544');fill(a+5,102,51,30,'#a06a44');
     for(let u=0;u<5;u++)fill(a+10,107+u*5,31+rand()*11,2,'#fff1cd');
   }
   fill(0,170,256,9,'#dfbd88');fill(0,178,256,42,'#6d493a');
   reflection(false);fill(0,0,256,256,'#15446939');bevel();
   for(const x of [0,124,248])fill(x,0,8,256,'#192736');
   for(const y of [0,59,248])fill(0,y,256,5,'#24323b');
 });
 return {slots,canvas,rev:1};
}
