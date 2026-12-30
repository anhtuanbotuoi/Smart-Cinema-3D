import {templates,DOOR} from './lib/layout.mjs';
import {auditoriumChairs} from './lib/seating.mjs';
import {rooms,roomX,templateRoom,rowPitch} from './lib/cinema.mjs';
// Fixed lighting in the GLB lets both the WebGL and CPU renderers show the same model.
const stride={SCALAR:1,VEC2:2,VEC3:3,VEC4:4};
export function readCinema(buffer) {
  const view=new DataView(buffer);
  if(view.getUint32(0,true)!==0x46546c67 || view.getUint32(4,true)!==2 || view.getUint32(8,true)!==buffer.byteLength)throw new Error('Tệp mô hình chưa tải đủ.');
  const n=view.getUint32(12,true),offset=28+n;
  const json=JSON.parse(new TextDecoder().decode(new Uint8Array(buffer,20,n)));
  const dataAt=(id)=>{
    const a=json.accessors[id],b=json.bufferViews[a.bufferView];
    const C=a.componentType===5126?Float32Array:a.componentType===5123?Uint16Array:Uint32Array;
    return new C(buffer,offset+(b.byteOffset||0)+(a.byteOffset||0),a.count*stride[a.type]);
  };
  const image=json.bufferViews[json.images[0].bufferView];
  const texture=new Uint8Array(buffer,offset+image.byteOffset,image.byteLength);
  // A floor shares six reusable GLB shells. The room signs and guests are
  // dynamic. Upload the heavy seat and auditorium meshes only once.
  const grouped={base:[],facade:[],original:[],film:[],street:[],building:[]},groups=[];
  const gamma=new Uint8Array(65536);
  for(let i=0;i<65536;i++)gamma[i]=Math.round(Math.pow(i/65535,1/2.2)*255);
  let vCount=0,iCount=0;
  function part(layer,name,hall,geometry,raw=false){
    grouped[layer].push({...geometry,name,hall,raw});
    vCount+=geometry.xyz.length/3;iCount+=geometry.tri.length;
  }
  for(const node of json.nodes){
    const name=node.name,hall=Number(/^(?:Cinema 0|Projector )([1-7])/.exec(name)?.[1]||0);
    if(hall&&(hall===2||name.includes('– Seat ')||name.includes('| CINEMA 0')||name.includes(' /  ')))continue;
    const p=json.meshes[node.mesh].primitives[0],a=p.attributes;
    const {min,max}=json.accessors[a.POSITION];
    const geo={xyz:dataAt(a.POSITION),rgb:dataAt(a.COLOR_0),st:dataAt(a.TEXCOORD_0),tri:dataAt(p.indices),min,max};
    part(node.extras.layer,name,hall,geo);
  }
  for(const id of templates)part('base','Furniture '+id,id,auditoriumChairs(id),true);
  const positions=new Float32Array(vCount*3),colors=new Uint8Array(vCount*3),uv=new Uint16Array(vCount*2),idx=new Uint32Array(iCount);
  let k=0,l=0;
  for(const [name,nodes] of Object.entries(grouped)){
    const start=l,parts=[];
    for(const node of nodes){
      const {xyz,rgb,tri,st,min,max,hall}=node;
      const extend=hall&&!node.raw&&/Carpet|Step nosing|LED warm| \| [A-G]$/.test(node.name);
      const rear=node.name.startsWith('Base')||node.name.startsWith('Building');
      const dz=z=>hall?DOOR:rear?DOOR*Math.max(0,Math.min(1,-z/10)):0;
      parts.push({hall,oldCounters:/^(?:Ticketing|Concessions) /.test(node.name),balustrade:node.name.startsWith('Terrace '),furniture:node.raw,start:l,end:l+tri.length,first:k,last:k+xyz.length/3,
        min:[min[0],min[1],min[2]+dz(min[2])-(extend?1.98:0)],max:[max[0],max[1],max[2]+dz(max[2])]});
      positions.set(xyz,3*k);uv.set(st,2*k);
      if(hall&&!node.raw&&/Wall trim|LED cool/.test(node.name)){
        const center=roomX(hall);
        for(let i=0;i<xyz.length;i+=3){
          const dx=xyz[i]-center;
          if(xyz[i+2]>.08&&Math.abs(dx)<1.44){
            positions[3*k+i]+=Math.sign(dx)*.493;
            positions[3*k+i+1]=.22+(xyz[i+1]-.22)*1.93;
          }
        }
      }
      if(extend)for(let i=2;i<xyz.length;i+=3){
         const z=xyz[i],shift=.04+(rowPitch-1.2)*Math.max(0,(-z-1)/1.2);
         positions[3*k+i]-=shift*Math.max(0,Math.min(1,(z+11.86)/2.94));
      }
      if((hall&&!node.raw)||rear)for(let i=2;i<xyz.length;i+=3)positions[3*k+i]+=dz(xyz[i]);
      if(/^Lobby – (Furniture wood|Soil|Green)$/.test(node.name)){
        for(let i=0;i<xyz.length;i+=3)if(xyz[i+2]>7.05&&xyz[i+2]<8.38&&xyz[i]>6.3&&xyz[i]<7.68)positions[3*k+i]=7.63+.75*(xyz[i]-7);
      }
      // The two self-service terminals remain. Retire the third terminal
      // in place to make room for a staffed booth without rebaking the GLB.
      if(node.name==='Street – Green'){
        // The old conical crowns are separate islands. Keep the low hedges
        // and trunks, but collapse only those islands under the paving.
        for(let i=0;i<xyz.length;i+=3)if(xyz[i+1]>2)positions[3*k+i+1]=-.41;
      }
      if(node.name.startsWith('Ticketing –')||node.name==='Ticketing | AI'){
        for(let i=0;i<xyz.length;i+=3)if(xyz[i]>-11.45)positions[3*k+i+1]=-2;
      }
      if(node.raw)colors.set(rgb,3*k);
      else for(let i=0;i<rgb.length;i++)colors[3*k+i]=gamma[rgb[i]];
      for(let i=0;i<tri.length;i++)idx[l++]=tri[i]+k;
      k+=xyz.length/3;
    }
    groups.push({name,start,end:l,parts});
  }
  return {positions,colors,uv,idx,groups,texture,vCount};
}
function visible(name,opts){return (name==='building'&&opts.building)||(name==='street'&&opts.street)||name==='base'||(name==='facade'&&opts.facade!==false)||(name==='original'&&!opts.film)||(name==='film'&&opts.film);}
// Reject meshes beyond a screen edge. Contiguous visible batches share one draw.
function onScreen(m,{min:lo,max:hi}){
  if(!lo||!hi)return true;
  for(let i=0;i<2;i++)for(let sign=-1;sign<=1;sign+=2){
    const a=m[3]+sign*m[i],b=m[7]+sign*m[4+i],c=m[11]+sign*m[8+i];
    const bound=m[15]+sign*m[12+i]+a*(a<0?lo:hi)[0]+b*(b<0?lo:hi)[1]+c*(c<0?lo:hi)[2];
    if(bound<-.001)return false;
  }
  return true;
}
function batches(scene,cam,opts,skipScreen=false){
  const result=[],section=opts.actors?.section;
  if(section?.ride)return result;
  for(const group of scene.groups){
    if(section?.streetOnly&&group.name!=='building'&&group.name!=='street')continue;
    const screen=group.name==='film'||group.name==='original';
    if((!screen&&!visible(group.name,opts))||(skipScreen&&group.name==='film'))continue;
    for(const mesh of group.parts){
      if(mesh.oldCounters&&opts.actors?.retail||mesh.balustrade&&opts.shopCut)continue;
      if(mesh.furniture&&opts.actors?.replaced?.has(mesh.hall))continue;
      if(screen){
        const power=opts.film&&(opts.actors?.projectors?.[mesh.hall]!==false||!!opts.intro);
        if((group.name==='film')!==!!power)continue;
      }
      if(section&&mesh.hall&&mesh.hall!==templateRoom(section.hall))continue;
      if(section?.insideOnly&&!mesh.hall)continue;
      if(opts.upper&&!mesh.hall)continue;
      if(!onScreen(cam.matrix,mesh))continue;
      const prev=result[result.length-1];
      if(prev&&prev.end===mesh.start){prev.end=mesh.end;prev.last=mesh.last;}
      else result.push({start:mesh.start,end:mesh.end,first:mesh.first,last:mesh.last});
    }
  }
  return result;
}
// Camera space: screen x and y are measured in pixels, depth increases towards the eye.
export function camera(w,h,c) {
  const a=Math.sin(c.yaw),b=Math.cos(c.yaw),p=Math.sin(c.pitch),q=Math.cos(c.pitch),s=c.scale;
  const x=[s*b,0,-s*a],y=[s*p*a,-s*q,s*p*b],z=[a*q,p,b*q];
  const centerX=c.cx??w/2, centerY=c.cy??h/2;
  const origin=[centerX-x[0]*c.x-x[2]*c.z,centerY-y[0]*c.x-y[1]*c.y-y[2]*c.z];
  const at=(X,Y,Z)=>[origin[0]+x[0]*X+x[2]*Z,origin[1]+y[0]*X+y[1]*Y+y[2]*Z];
  const matrix=new Float32Array([2*x[0]/w,-2*y[0]/h,-z[0]/140,0,0,-2*y[1]/h,-z[1]/140,0,2*x[2]/w,-2*y[2]/h,-z[2]/140,0,2*origin[0]/w-1,1-2*origin[1]/h,0,1]);
  // Cut away the roof behind the viewer on a reverse street view.
  const cutDepth=c.street?z[0]*c.x+z[1]*(c.y+1.65)+z[2]*c.z+1.3:Infinity;
  if(Number.isFinite(cutDepth))matrix[14]=cutDepth/140-1;
  return {w,h,x,y,z,origin,at,matrix,cutDepth};
}
// Perspective camera at the eye height of the chosen seat, looking towards the screen.
export function seatCamera(w,h,eye,target,turn=0,tilt=0,zoom=1,options={}){
 const dx=eye[0]-target[0],dz=eye[2]-target[2],d=Math.hypot(dx,dz);
 const yaw=Math.atan2(dx,dz)+turn,pitch=Math.atan2(eye[1]-target[1],d)+tilt;
 const c=Math.cos(yaw),s=Math.sin(yaw),v=Math.sin(pitch),r=Math.cos(pitch);
 const x=[c,0,-s],y=[v*s,-r,v*c],z=[-s*r,-v,-c*r];
 const dot=a=>a[0]*eye[0]+a[1]*eye[1]+a[2]*eye[2];
 const f=options.focal??Math.max(.53*w,Math.min(.85*w,.97*h,w*d/13.7))*zoom;
 const near=options.near??.052,far=options.far??165,A=(far+near)/(far-near),B=-2*far*near/(far-near);
 const m=[];
 for(let i=0;i<3;i++)m.push(2*f*x[i]/w,-2*f*y[i]/h,A*z[i],z[i]);
 m.push(-2*f*dot(x)/w,2*f*dot(y)/h,B-A*dot(z),-dot(z));
 // Shift the optical centre without tilting the projected lines. The viewer
 // can fit a storefront between the title and the gallery on narrow screens.
 const cx=options.cx??w/2,cy=options.cy??h/2;
 for(let i=0;i<16;i+=4){
   m[i]+=(2*cx/w-1)*m[i+3];m[i+1]+=(1-2*cy/h)*m[i+3];
 }
 return {w,h,x,y,z,origin:[cx,cy],focal:f,near,eye,matrix:new Float32Array(m)};
}
export function counterCamera(w,h,pose){
 const {x,y,z,yaw,pitch,scale,cx,cy}=pose;
 const d=pose.distance||7.62,a=d*Math.cos(pitch);
 return seatCamera(w,h,[x+a*Math.sin(yaw),y+d*Math.sin(pitch),z+a*Math.cos(yaw)],[x,y,z],0,0,1,{cx,cy,focal:scale*d,near:.14,far:d+160});
}
export function gpuRenderer(gl,scene,image){
  const {positions,colors,uv,idx,groups}=scene;
  const program=gl.createProgram();
  function shader(type,source){
    const s=gl.createShader(type);gl.shaderSource(s,source);gl.compileShader(s);
    if(!gl.getShaderParameter(s,gl.COMPILE_STATUS))throw new Error(gl.getShaderInfoLog(s));
    gl.attachShader(program,s);
  }
  shader(gl.VERTEX_SHADER,`#version 300 es
    layout(location=0)in vec3 position;
    layout(location=1)in vec3 color;
    layout(location=2)in vec2 coords;
    uniform mat4 viewProjection;
    out vec3 tint;
    out vec2 st;
    void main(){gl_Position=viewProjection*vec4(position,1.);tint=color;st=coords;}`);
  shader(gl.FRAGMENT_SHADER,`#version 300 es
    precision highp float;
    in vec3 tint;
    in vec2 st;
    uniform sampler2D atlas;
    out vec4 pixel;
    void main(){
      vec3 color=st.y>0.983? tint : tint*texture(atlas,st).rgb;
      pixel=vec4(color,1.);
    }`);
  gl.linkProgram(program);
  if(!gl.getProgramParameter(program,gl.LINK_STATUS))throw new Error(gl.getProgramInfoLog(program));
  gl.useProgram(program);
  const vp=gl.getUniformLocation(program,'viewProjection');
  const vao=gl.createVertexArray();gl.bindVertexArray(vao);
  function setBuffer(loc,vals,size,type,normalized){
    const b=gl.createBuffer();gl.bindBuffer(gl.ARRAY_BUFFER,b);gl.bufferData(gl.ARRAY_BUFFER,vals,gl.STATIC_DRAW);
    gl.enableVertexAttribArray(loc);gl.vertexAttribPointer(loc,size,type,normalized,0,0);
  }
  setBuffer(0,positions,3,gl.FLOAT,false);setBuffer(1,colors,3,gl.UNSIGNED_BYTE,true);setBuffer(2,uv,2,gl.UNSIGNED_SHORT,true);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,idx,gl.STATIC_DRAW);
  const tex=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,tex);gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL,false);
  gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
  gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
  gl.generateMipmap(gl.TEXTURE_2D);
  gl.enable(gl.DEPTH_TEST);gl.depthFunc(gl.LEQUAL);gl.clearColor(0,0,0,0);
  const actors=gl.createVertexArray();
  gl.bindVertexArray(actors);
  const joints=gl.createBuffer(),costume=gl.createBuffer(),faces=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,joints);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,3,gl.FLOAT,false,0,0);
  gl.bindBuffer(gl.ARRAY_BUFFER,costume);gl.enableVertexAttribArray(1);gl.vertexAttribPointer(1,3,gl.UNSIGNED_BYTE,true,0,0);
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,faces);
  gl.vertexAttrib2f(2,.5,.995);
  function createSurface(){
  const ads=gl.createVertexArray(),adTex=gl.createTexture();
  gl.bindVertexArray(ads);
  const buffers=[0,1,2,3].map(()=>gl.createBuffer());
  for(let i=0;i<3;i++){
    gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.enableVertexAttribArray(i);
    gl.vertexAttribPointer(i,i===2?2:3,[gl.FLOAT,gl.UNSIGNED_BYTE,gl.UNSIGNED_SHORT][i],i>0,0,0);
  }
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER,buffers[3]);
  let lastBoards=null,adRev=-1;
  return b=>{
    gl.bindVertexArray(ads);gl.bindTexture(gl.TEXTURE_2D,adTex);
    if(b!==lastBoards){
      [b.positions,b.colors,b.uv].forEach((arr,i)=>{
         gl.bindBuffer(gl.ARRAY_BUFFER,buffers[i]);gl.bufferData(gl.ARRAY_BUFFER,arr,gl.STATIC_DRAW);
      });
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,b.idx,gl.STATIC_DRAW);
    }
    if(b.sheet!==lastBoards?.sheet||adRev!==b.sheet.rev){
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,b.sheet.canvas);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MAG_FILTER,gl.LINEAR);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
      gl.generateMipmap(gl.TEXTURE_2D);adRev=b.sheet.rev;
    }
    lastBoards=b;
    gl.drawElements(gl.TRIANGLES,b.idx.length,gl.UNSIGNED_INT,0);
    gl.bindTexture(gl.TEXTURE_2D,tex);
  };
  }
  const buildingSkin=createSurface(),posters=createSurface(),shops=createSurface();
  let playing=0;
  return function draw(cam,opts){
    if(opts.intro){
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
      playing=templateRoom(opts.intro.room);
      gl.texSubImage2D(gl.TEXTURE_2D,0,0,768+256*(playing-1),gl.RGBA,gl.UNSIGNED_BYTE,opts.intro.canvas);
    }else if(playing){
      playing=0;
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,image);
      gl.generateMipmap(gl.TEXTURE_2D);
      gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR_MIPMAP_LINEAR);
    }
    gl.bindVertexArray(vao);
    gl.viewport(0,0,cam.w,cam.h);gl.clear(gl.COLOR_BUFFER_BIT|gl.DEPTH_BUFFER_BIT);
    gl.uniformMatrix4fv(vp,false,cam.matrix);
    for(const group of batches(scene,cam,opts))gl.drawElements(gl.TRIANGLES,group.end-group.start,gl.UNSIGNED_INT,group.start*4);
    const a=opts.actors;
    if(a?.exterior)buildingSkin(a.exterior);
    if(a?.boards)posters(a.boards);
    if(a?.retail)shops(a.retail);
    if(a?.n){
      gl.bindVertexArray(actors);
      gl.bindBuffer(gl.ARRAY_BUFFER,joints);gl.bufferData(gl.ARRAY_BUFFER,a.positions.subarray(0,a.vCount*3),gl.DYNAMIC_DRAW);
      gl.bindBuffer(gl.ARRAY_BUFFER,costume);gl.bufferData(gl.ARRAY_BUFFER,a.colors.subarray(0,a.vCount*3),gl.DYNAMIC_DRAW);
      gl.bufferData(gl.ELEMENT_ARRAY_BUFFER,a.idx.subarray(0,a.n),gl.DYNAMIC_DRAW);
      gl.drawElements(gl.TRIANGLES,a.n,gl.UNSIGNED_INT,0);
    }
  }
}
// Interactive z-buffer fallback on browsers with hardware acceleration turned off.
export function cpuRenderer(scene,tex){

  let rgba,depth,savedColor,savedDepth,stamp='',sx,sy,sz;
  // Keep the walls, seats and environment cached while the projected image changes.
  const f=scene.groups.find(g=>g.name==='film');
  const screens={positions:[],colors:[],uv:[],idx:[],groups:[{name:'film',start:0,end:f.end-f.start}],vCount:f.end-f.start};
  for(let i=f.start;i<f.end;i++){
    const a=scene.idx[i];
    screens.positions.push(...scene.positions.subarray(3*a,3*a+3));
    screens.colors.push(...scene.colors.subarray(3*a,3*a+3));
    screens.uv.push(...scene.uv.subarray(2*a,2*a+2));
    screens.idx.push(i-f.start);
  }
  function paint(source,cam,opts,range=null){
    const {positions:P,colors:C,uv:UV,idx:I,groups,vCount}=source;
    const ad=source.sheet;
    const baseTex=ad?(ad.image??=ad.canvas.getContext('2d').getImageData(0,0,ad.canvas.width,ad.canvas.height)):tex;
    if(ad?.slots&&!ad.levels){
      ad.levels=[];
      let prev=ad.canvas;
      for(let i=0;i<4;i++){
        const next=document.createElement('canvas');next.width=prev.width>>1;next.height=prev.height>>1;
        const ctx=next.getContext('2d');
        ctx.drawImage(prev,0,0,next.width,next.height);
        ad.levels.push(ctx.getImageData(0,0,next.width,next.height));
        prev=next;
      }
    }
    const mip=ad?.levels;
    const {x,y,z,origin,w,h,focal,near,eye}=cam;
    const active=source===screens&&opts.intro;
    const filmPixels=active?active.canvas.getContext('2d').getImageData(0,0,1152,256).data:null;
    const yStart=active?768+(templateRoom(active.room)-1)*256:0;
    if(!sx||sx.length<vCount+5){
      sx=new Float32Array(vCount+5);sy=new Float32Array(vCount+5);sz=new Float32Array(vCount+5);
    }
    const selected=range?[range]:source===scene?batches(scene,cam,opts,!!opts.intro):groups;
    for(const group of selected)for(let i=group.first??0,count=group.last??vCount;i<count;i++){
      const j=i*3,X=P[j],Y=P[j+1],Z=P[j+2];
      if(focal){
        const a=X-eye[0],b=Y-eye[1],c=Z-eye[2],d=z[0]*a+z[1]*b+z[2]*c;
        sz[i]=d;
        const s=focal/Math.max(near,d);
        sx[i]=origin[0]+s*(x[0]*a+x[2]*c)-.5;
        sy[i]=origin[1]+s*(y[0]*a+y[1]*b+y[2]*c)-.5;
      }else{
        sx[i]=origin[0]+x[0]*X+x[2]*Z-.5;sy[i]=origin[1]+y[0]*X+y[1]*Y+y[2]*Z-.5;sz[i]=z[0]*X+z[1]*Y+z[2]*Z;
      }
    }
    function triangle(a,b,c,ia,ib,ic){
      const ax=sx[a],ay=sy[a],bx=sx[b],by=sy[b],cx=sx[c],cy=sy[c];
      const loX=Math.max(0,Math.ceil(Math.min(ax,bx,cx))),hiX=Math.min(w-1,Math.floor(Math.max(ax,bx,cx)));
      if(loX>hiX)return;
      const loY=Math.max(0,Math.ceil(Math.min(ay,by,cy))),hiY=Math.min(h-1,Math.floor(Math.max(ay,by,cy)));
      if(loY>hiY)return;
      const den=(by-cy)*(ax-cx)+(cx-bx)*(ay-cy);if(Math.abs(den)<.00001)return;
      const da=(by-cy)/den,db=(cy-ay)/den,ea=(cx-bx)/den,eb=(ax-cx)/den;
      const A=focal?1/sz[a]:sz[a],B=focal?1/sz[b]:sz[b],D=focal?1/sz[c]:sz[c];
      const za=A-D,zb=B-D,ai=ia*3,bi=ib*3,ci=ic*3;
      // Same .983 cutoff as the WebGL shader, including the last projector.
      const useTex=UV[ia*2+1]<=.983*65535;
      // Match the GPU's minification filter on roofs and distant windows.
      let sample=baseTex;
      if(mip){
        const scale=Math.abs(den);
        sample=scale<54?mip[3]:scale<320?mip[2]:scale<1550?mip[1]:scale<6400?mip[0]:baseTex;
      }
      const {data:texels,width:tw,height:th}=sample;
      const r=C[ci],g=C[ci+1],bl=C[ci+2],ar=C[ai]-r,ag=C[ai+1]-g,ab=C[ai+2]-bl,br=C[bi]-r,bg=C[bi+1]-g,bb=C[bi+2]-bl;
      for(let sy0=loY;sy0<=hiY;sy0++){
        let u=da*(loX-cx)+ea*(sy0-cy),v=db*(loX-cx)+eb*(sy0-cy),off=sy0*w+loX;
        for(let tx=loX;tx<=hiX;tx++,u+=da,v+=db,off++){
          if(u<-.000001||v<-.000001||u+v>1.000001)continue;
          const d=D+u*za+v*zb;if(d<depth[off]||d>cam.cutDepth)continue;depth[off]=d;
          const U=focal?u*A/d:u,V=focal?v*B/d:v;
          let R=r+U*ar+V*br,G=g+U*ag+V*bg,Blu=bl+U*ab+V*bb;
          if(useTex){
            const tx0=(UV[ia*2]*U+UV[ib*2]*V+UV[ic*2]*(1-U-V))*tw/65536|0;
            const ty0=(UV[ia*2+1]*U+UV[ib*2+1]*V+UV[ic*2+1]*(1-U-V))*th/65536|0;
            const custom=filmPixels&&ty0>=yStart&&ty0<yStart+256;
            const j=((custom?ty0-yStart:ty0)*tw+tx0)*4,pixels=custom?filmPixels:texels;
            R*=pixels[j]/255;G*=pixels[j+1]/255;Blu*=pixels[j+2]/255;
          }
          const j=off*4;rgba[j]=R;rgba[j+1]=G;rgba[j+2]=Blu;rgba[j+3]=255;
        }
      }
    }
    function cut(a,b,c){
      const ids=[a,b,c],out=[],attr=[];
      for(let i=0;i<3;i++){
        const u=ids[i],v=ids[(i+1)%3],du=sz[u],dv=sz[v];
        if(du>=near){out.push(u);attr.push(u);}
        if((du<near)===(dv<near))continue;
        const k=(near-du)/(dv-du),m=vCount+i;
        const left=Math.max(near,du)*(1-k),right=Math.max(near,dv)*k;
        sx[m]=origin[0]-.5+((sx[u]-origin[0]+.5)*left+(sx[v]-origin[0]+.5)*right)/near;
        sy[m]=origin[1]-.5+((sy[u]-origin[1]+.5)*left+(sy[v]-origin[1]+.5)*right)/near;
        sz[m]=near;out.push(m);attr.push(k<.5?u:v);
      }
      for(let j=2;j<out.length;j++)triangle(out[0],out[j-1],out[j],attr[0],attr[j-1],attr[j]);
    }
    for(const group of selected){
      if(source!==scene&&!visible(group.name,opts))continue;
      for(let k=group.start;k<group.end;k+=3){
        const a=I[k],b=I[k+1],c=I[k+2];
        if(focal&&(sz[a]<near||sz[b]<near||sz[c]<near)){
          if(sz[a]>=near||sz[b]>=near||sz[c]>=near)cut(a,b,c);continue;
        }
        triangle(a,b,c,a,b,c);
      }
    }
  }
  return function draw(cam,opts){
    const {w,h}=cam;
    const layer=opts.actors?.fixed;
    const section=opts.actors?.section;
    const next=[w,h,section?.ride,opts.shopCut,section?.hall,section?.streetOnly,section?.insideOnly,layer?.signature,opts.film,opts.facade,!!opts.intro,opts.building,opts.street,opts.upper,opts.lower,...cam.matrix].join('/');
    if(!depth||depth.length!==w*h){
      depth=new Float32Array(w*h);rgba=new Uint8ClampedArray(w*h*4);
      savedDepth=new Float32Array(w*h);savedColor=new Uint8ClampedArray(w*h*4);
    }
    if(stamp!==next){
      stamp=next;depth.fill(-1e6);rgba.fill(0);paint(scene,cam,opts);
      if(layer?.end)paint(opts.actors,cam,opts,layer);
      if(opts.actors?.exterior)paint(opts.actors.exterior,cam,opts);
      if(opts.actors?.boards)paint(opts.actors.boards,cam,opts);
      if(opts.actors?.retail)paint(opts.actors.retail,cam,opts);
      savedDepth.set(depth);savedColor.set(rgba);
    }else{depth.set(savedDepth);rgba.set(savedColor);}
    if(opts.intro)paint(screens,cam,opts);
    if(opts.actors?.n)paint(opts.actors,cam,opts,layer?{name:'base',first:layer.last,start:layer.end,end:opts.actors.n}:null);
    return rgba;
  }
}
