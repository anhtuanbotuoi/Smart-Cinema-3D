import {PDFDocument,rgb} from 'pdf-lib';
import fontkit from '@pdf-lib/fontkit';
import regular from '../web/assets/regular.woff';
const navy=rgb(.07,.11,.19),gray=rgb(.30,.36,.43),teal=rgb(.01,.46,.45),light=rgb(.93,.96,.97),white=rgb(1,1,1);
export async function pdf(report){
 const doc=await PDFDocument.create();doc.registerFontkit(fontkit);
 const font=await doc.embedFont(regular,{subset:true});
 const width=842,height=595,left=28,w=width-2*left;
 doc.setTitle('Smart Cinema 3D • Đối soát '+report.prefix);
 let page,y,index=0;
 const draw=(text,x,y,size,color=navy)=>page.drawText(String(text),{x,y,font,size,color});
 const rect=(x,y,width,height,color)=>page.drawRectangle({x,y,width,height,color});
 const measure=(s,n)=>font.widthOfTextAtSize(s,n);
 function next(){
   page=doc.addPage([width,height]);index++;
   rect(0,536,width,59,navy);
   draw('SMART CINEMA   /   3D',left,558,17,white);
   draw('ĐỐI SOÁT DOANH THU     •     '+report.prefix,592,559,11,white);
   draw('Rạp mô phỏng     /     Đơn vị tiền tệ VND     /     Giờ Việt Nam',left,18,9,gray);
   draw('Trang '+index,width-83,18,9,gray);y=507;
 }
 function lines(value,max,size){
   const text=String(value??'').replace(/[\u0000-\u001f]/g,' ').normalize('NFC');
   let line='',out=[];
   for(const part of text.split(/(\s+)/)){
     if(measure(line+part,size)<=max){line+=part;continue;}
     if(line.trim())out.push(line.trim());
     line='';
     for(const ch of part){if(line&&measure(line+ch,size)>max){out.push(line);line='';}line+=ch;}
   }
   out.push(line.trim());return out;
 }
 next();
 draw('Tổng thu',left,y,11,gray);
 draw(report.totals.money.toLocaleString('vi-VN')+' ₫',left,y-28,24,teal);y-=62;
 for(const [name,rows] of Object.entries(report.tables)){
   const n=rows[0].length,size=n>9?7.6:9.5;
   const weights=rows[0].map((col,i)=>Math.max(44,Math.min(150,...rows.slice(0,45).map(r=>measure(String(r[i]??''),size)+14))));
   const widths=weights.map(k=>k*w/weights.reduce((a,b)=>a+b,0));
   const row=(cells,i)=>{
     const values=cells.map((v,j)=>lines(typeof v==='number'?v.toLocaleString('vi-VN'):v,widths[j]-8,size));
     const h=Math.max(...values.map(v=>v.length))*(size+2)+10;
     if(i&&y-h<36){next();head();}
     const color=!i?navy:i%2?light:white;
     rect(left,y-h,w,h,color);
     let x=left;
     for(const [j,ls] of values.entries()){
       for(const [b,text] of ls.entries())draw(text,x+4,y-size-4-b*(size+2),size,i?navy:white);
       x+=widths[j];
     }
     y-=h;
   };
   const head=()=>{draw(name,left,y,13,teal);y-=11;row(rows[0],0);};
   if(y<154)next();head();
   for(let i=1;i<rows.length;i++)row(rows[i],i);
   if(rows.length===1)row(['Chưa có dữ liệu'],1);
   y-=30;
 }
 return doc.save({useObjectStreams:false});
}
