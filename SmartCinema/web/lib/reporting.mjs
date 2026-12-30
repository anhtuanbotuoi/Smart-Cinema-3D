import * as C from './cinema.mjs';
import {glassesFor,outstanding,lensSplit,threeD} from './policy.mjs';
export function summarize(d,day,range='day',samples=true){
 const prefix=day.slice(0,{day:10,month:7,year:4}[range]);
 const selected=t=>t.startsWith(prefix);
 const all=[...d.orders,...(d.snackOrders||[])].filter(o=>!o.canceled&&(samples||!o.demo)&&selected(o.snapshot?.day||o.day));
 const outlets=[0,1,2,3].map(n=>[n?'Tầng '+n:'Chưa ghi tầng',0,0,0,0,0,0]);
 const outlet=n=>outlets[n]||outlets[0];
 const gameRows=[['Mã','Ngày','Tầng','Trò chơi','Số tiền','Kết quả']];
 const totals={arcade:0,money:0,tickets:0,food:0,services:0,entered:0,count:0,share:0,samples:0};
 const filmMap=new Map(),periodMap=new Map(),sold=new Map();
 const detail=[['Mã','Ngày','Suất','Phòng','Phim / combo','Số vé','Tiền vé','Bắp nước','Dịch vụ','Tổng thu','Nhà phát hành','Tỷ lệ %','Chia sẻ','Đơn mẫu']];
 for(const o of all){
   const s=o.snapshot,date=s?.day||o.day,food=o.foodAmount||0,services=o.serviceAmount||0,tickets=o.amount-food-services,count=o.seats?.length||0;
   const desk=outlet(o.saleLevel);
   desk[1]+=count;desk[2]+=tickets;
   let remainingFood=food,remainingService=services;
   for(const entry of o.extrasByFloor||[]){
     const row=outlet(entry.level);
     row[3]+=entry.food;row[4]+=entry.services;
     remainingFood-=entry.food;remainingService-=entry.services;
   }
   desk[3]+=remainingFood;desk[4]+=remainingService;
   const period=range==='year'?date.slice(0,7):range==='month'?date:s?.time||'Đơn lẻ';
   if(!periodMap.has(period))periodMap.set(period,{label:period,food:0,services:0,tickets:0});
   const p=periodMap.get(period);
   for(const group of [totals,p]){group.food+=food;group.tickets+=tickets;group.services+=services;}
   totals.money+=o.amount;totals.count+=count;if(o.checked)totals.entered+=count;if(o.demo)totals.samples+=count;
   const f=s?C.filmBy(d,s.film):null,dist=s?.distributor??f?.distributor??'',rate=s?.share??f?.share??0;
   const part=Math.round(tickets*rate/100);totals.share+=part;
   if(f){
     const id=f.id;
     if(!filmMap.has(id))filmMap.set(id,{id,title:f.title,count:0,tickets:0,part:0});
     const movie=filmMap.get(id);movie.count+=count;movie.tickets+=tickets;movie.part+=part;
     sold.set(o.show,(sold.get(o.show)||0)+count);
   }
   detail.push([o.code,date,s?.time||'',s?C.titleRoom(s.room):'',f?.title||o.pack||'Đơn lẻ',count,tickets,food,services,o.amount,dist,rate,part,o.demo?'Có':'Không']);
 }
 for(const g of (d.games||[]).filter(g=>selected(g.day))){
   const period=range==='year'?g.day.slice(0,7):range==='month'?g.day:'Khu trò chơi';
   if(!periodMap.has(period))periodMap.set(period,{label:period,food:0,services:0,tickets:0});
   const p=periodMap.get(period);
   p.arcade=(p.arcade||0)+g.amount;totals.arcade+=g.amount;totals.money+=g.amount;
   outlet(g.level)[5]+=g.amount;
   gameRows.push([g.code,g.day,g.level,g.pack,g.amount,g.result||'Đang chơi']);
 }
 const films=[...filmMap.values()].sort((a,b)=>b.count-a.count||b.tickets-a.tickets);
 const periods=[...periodMap.values()].sort((a,b)=>a.label.localeCompare(b.label));
 const shows=d.shows.filter(s=>selected(s.day)&&!['draft','cancelled'].includes(s.status));
 const occupancy=[['Ngày','Giờ','Phòng','Phim','Vé bán','Ghế khả dụng','Lấp đầy (%)']];
 const lenses=[['Ngày','Giờ','Phòng','Phim','Kính một lần','Phát mượn','Trả tốt','Trả hỏng','Ở cổng','Trong phòng','Đang mượn','Mất','Hao hụt (%)']];
 let issued=0,lost=0,capacity=0;
 for(const s of shows){
   const f=C.filmBy(d,s.film),meta=[s.day,s.time,C.titleRoom(s.room),f?.title||''];
   const cap=C.seatsOf(s.room).length-C.availability(d,s.id).locked.length,count=sold.get(s.id)||0;
   occupancy.push([...meta,count,cap,cap?+(100*count/cap).toFixed(1):0]);capacity+=cap;
   if(threeD(f)||d.lenses?.[s.id]){
     const g=glassesFor(d,s.id);issued+=g.issued;lost+=g.lost;
     lenses.push([...meta,g.single,g.issued,g.returned,g.broken,lensSplit(d,s.id).gate,lensSplit(d,s.id).hall,outstanding(g),g.lost,g.issued?+(100*g.lost/g.issued).toFixed(1):0]);
   }
 }
 const distributors=new Map();
 for(const cells of detail.slice(1)){
   const [,date,,,film,count,tickets,,,,name,percent,share]=cells;
   if(!count)continue;
   const k=JSON.stringify([name,film,percent]);
   if(!distributors.has(k))distributors.set(k,[name||'Chưa khai báo',film,percent,0,0,0,0]);
   const row=distributors.get(k);
   row[3]+=count;row[4]+=tickets;row[5]+=share;row[6]+=tickets-share;
 }
 const settlement=[['Nhà phát hành','Phim','Tỷ lệ %','Số vé','Thu vé','Phải trả','Rạp giữ'],...Array.from(distributors.values()).sort((a,b)=>a[0].localeCompare(b[0],'vi')||b[5]-a[5])];
 for(const row of outlets)row[6]=row[2]+row[3]+row[4]+row[5];
 const floorSummary=[['Nơi bán','Số vé','Tiền vé','Bắp nước','Dịch vụ','Trò chơi','Tổng thu'],...outlets.slice(1)];
 if(outlets[0].slice(1).some(Boolean))floorSummary.push(outlets[0]);
 const overview=[['Kỳ','Tiền vé','Bắp nước','Dịch vụ','Trò chơi','Doanh thu','Chia phát hành','Còn lại'],[prefix,totals.tickets,totals.food,totals.services,totals.arcade,totals.money,totals.share,totals.money-totals.share]];
 return {prefix,periods,films,capacity,totals,issued,lost,shows:shows.length,tables:{'Tổng hợp':overview,'Theo kỳ':[['Kỳ','Vé','Bắp nước','Dịch vụ','Trò chơi'],...periods.map(p=>[p.label,p.tickets,p.food,p.services,p.arcade||0])],'Theo tầng bán':floorSummary,'Theo phim':[['Tên phim','Số vé','Tiền vé','Chia phát hành'],...films.map(f=>[f.title,f.count,f.tickets,f.part])],'Nhà phát hành':settlement,'Đối soát':detail,'Công suất':occupancy,'Kính 3D':lenses,'Khu trò chơi':gameRows}};
}
// Minimal OOXML workbook using inline text and numeric cells. User data is never a formula.
const xml=v=>String(v).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g,'').replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
const enc=new TextEncoder();
function zip(files){
 const parts=[],index=[];let offset=0,length=0;
 const le=(v,n=4)=>Uint8Array.from({length:n},(_,i)=>v>>>(i*8)&255),short=n=>le(n,2);
 for(const [key,source] of Object.entries(files)){
   const name=enc.encode(key),bytes=enc.encode(source);
   let crc=-1;
   for(const byte of bytes){crc^=byte;for(let i=0;i<8;i++)crc=(crc>>>1)^((crc&1)?0xedb88320:0);}
   const shared=[short(20),short(0),short(0),short(0),short(33),le(~crc),le(bytes.length),le(bytes.length),short(name.length),short(0)];
   parts.push(le(0x04034b50),...shared,name,bytes);
   index.push(le(0x02014b50),short(20),...shared,short(0),short(0),short(0),le(0),le(offset),name);
   offset+=30+name.length+bytes.length;length+=46+name.length;
 }
 const n=Object.keys(files).length;
 return new Blob([...parts,...index,le(0x06054b50),le(0),short(n),short(n),le(length),le(offset),short(0)],{type:'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'});
}
export function workbook(tables){
 const types='http://schemas.openxmlformats.org/package/2006',ns='http://schemas.openxmlformats.org/spreadsheetml/2006/main',rel='http://schemas.openxmlformats.org/officeDocument/2006/relationships',mime='application/vnd.openxmlformats-officedocument.spreadsheetml.';
 const entries=Object.entries(tables);
 const map=fn=>entries.map(([name,rows],i)=>fn(i+1,xml(name),rows)).join('');
 const files={
 '[Content_Types].xml':'<Types xmlns="'+types+'/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="'+mime+'sheet.main+xml"/>'+map(i=>'<Override PartName="/xl/worksheets/sheet'+i+'.xml" ContentType="'+mime+'worksheet+xml"/>')+'</Types>',
 '_rels/.rels':'<Relationships xmlns="'+types+'/relationships"><Relationship Id="rId1" Type="'+rel+'/officeDocument" Target="xl/workbook.xml"/></Relationships>',
 'xl/workbook.xml':'<workbook xmlns="'+ns+'" xmlns:r="'+rel+'"><sheets>'+map((i,name)=>'<sheet name="'+name+'" sheetId="'+i+'" r:id="rId'+i+'"/>')+'</sheets></workbook>',
 'xl/_rels/workbook.xml.rels':'<Relationships xmlns="'+types+'/relationships">'+map(i=>'<Relationship Id="rId'+i+'" Type="'+rel+'/worksheet" Target="worksheets/sheet'+i+'.xml"/>')+'</Relationships>'
 };
 entries.forEach(([,rows],i)=>{
   files['xl/worksheets/sheet'+(i+1)+'.xml']='<worksheet xmlns="'+ns+'"><sheetViews><sheetView workbookViewId="0"><pane ySplit="1" topLeftCell="A2" state="frozen"/></sheetView></sheetViews><cols>'+rows[0].map((_,j)=>'<col min="'+(j+1)+'" max="'+(j+1)+'" width="'+rows.reduce((n,row)=>Math.min(66,Math.max(n,String(row[j]).length+3)),16)+'" customWidth="1"/>').join('')+'</cols><sheetData>'+rows.map((row,n)=>'<row r="'+(n+1)+'">'+row.map(cell=>typeof cell==='number'?'<c><v>'+cell+'</v></c>':'<c t="inlineStr"><is><t>'+xml(cell)+'</t></is></c>').join('')+'</row>').join('')+'</sheetData></worksheet>';
 });
 return zip(files);
}
export function excel(file,tables){
 const a=document.createElement('a');a.download=file+'.xlsx';a.href=URL.createObjectURL(workbook(tables));a.click();setTimeout(()=>URL.revokeObjectURL(a.href),5000);
}
export function printReport(report,desk){
 const node=document.createElement('div');node.className='printSheet';
 node.innerHTML='<h1>Smart Cinema 3D · '+xml(report.prefix)+'</h1><p>Đối soát mô phỏng · Đơn vị VND · '+report.totals.samples+' vé mẫu</p>'+Object.entries(report.tables).map(([label,rows])=>'<h2>'+xml(label)+'</h2><table>'+rows.map((row,i)=>'<tr>'+row.map(v=>i?'<td>'+xml(v)+'</td>':'<th>'+xml(v)+'</th>').join('')+'</tr>').join('')+'</table>').join('');
 desk.querySelector('.printSheet')?.remove();desk.append(node);
 window.addEventListener('afterprint',()=>node.remove(),{once:true});window.print();
}
