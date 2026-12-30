import React,{useEffect,useRef,useState} from 'react';
import {createRoot} from 'react-dom/client';
import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';

const colors={'Trống':'#47d7b7','Đã đặt':'#fa5577','Khóa':'#f9af3f'};
function SoftwareHall({info}){
  const [label,show]=useState('Chọn ghế để xem hạng và tình trạng');
  const [t,at]=useState(Date.now);
  useEffect(()=>{const timer=setInterval(()=>at(Date.now()),12000);return ()=>clearInterval(timer)},[]);
  const on=info.power&&t>=info.start&&t<info.end;
  const uv='Tủ UV · '+info.uv+' kính đang khử khuẩn · '+info.clean+' kính sạch';
  return <div className="softHall">
   <div className="softScreen">MÀN CHIẾU</div>
   <div className="softSeats" style={{gridTemplateColumns:'repeat('+info.cols+', 1fr)',gridTemplateRows:'repeat('+info.rows+', 1fr)'}}>
    {info.seats.map(s=>{const x=+s.q.slice(1),y=s.q.charCodeAt(0)-65,title=s.q+' · '+s.type+' · '+s.status;
      return <button key={s.q} title={title} onMouseEnter={()=>show(title)} onFocus={()=>show(title)} onClick={()=>show(title)} style={{background:colors[s.status],gridColumn:x,gridRow:info.rows-y,marginRight:x===info.cols/2?'22%':0,marginLeft:x===info.cols/2+1?'22%':0}}>{s.q}</button>})}
   </div>
   {on&&<div className="softBeam"/>}
   <div className="line between"><button className="soft" onMouseEnter={()=>show(uv)} onClick={()=>show(uv)}>Tủ UV · {info.uv}</button><b>{on?'Đang chiếu':info.power?'Chờ suất':'Máy chiếu tắt'}</b></div>
   <div role="status">{label}</div>
  </div>
}
function Hall({info}){
 const ref=useRef(),current=useRef(info),sync=useRef(null);
 const shape=info.id+':'+info.seats.map(s=>s.q).join(',');
 useEffect(()=>{current.current=info;sync.current?.(info)},[info]);
 const [tip,setTip]=useState('Đang dựng phòng chiếu…'),[fallback,fail]=useState(false);
 const [live,setLive]=useState(info.power&&Date.now()>=info.start&&Date.now()<info.end);
 useEffect(()=>{
   const box=ref.current;let disposed=false,renderer;
   try{renderer=new T.WebGLRenderer({antialias:true,alpha:true,powerPreference:'low-power'});}catch(e){fail(true);return;}
   const canvas=renderer.domElement;box.appendChild(canvas);
   canvas.setAttribute('aria-label','Mô hình ghế và màn chiếu 3D');
   renderer.setPixelRatio(Math.min(1.5,window.devicePixelRatio||1));
   const scene=new T.Scene(),cam=new T.PerspectiveCamera(36,1,.1,100),controls=new OrbitControls(cam,canvas);
   cam.position.set(12,13,15);controls.target.set(0,1.6,0);
   controls.maxPolarAngle=1.45;controls.minDistance=6;controls.maxDistance=46;controls.update();
   scene.add(new T.HemisphereLight(0xfff5e6,0x66718e,2.35));
   const sun=new T.DirectionalLight(0xffdcb9,2.15);sun.position.set(4,9,1);scene.add(sun);
   const render=()=>{if(!disposed)renderer.render(scene,cam)};
   const watch=new ResizeObserver(()=>{
     if(!box.clientWidth||!box.clientHeight)return;
     const aspect=box.clientWidth/box.clientHeight;
     cam.aspect=aspect;cam.fov=aspect<1?53:38;cam.updateProjectionMatrix();
     renderer.setSize(box.clientWidth,box.clientHeight,false);render();
   });watch.observe(box);controls.addEventListener('change',render);
   const ray=new T.Raycaster(),mouse=new T.Vector2(),targets=[];
   const hit=ev=>{
     const b=canvas.getBoundingClientRect();
     mouse.set(2*(ev.clientX-b.left)/b.width-1,1-2*(ev.clientY-b.top)/b.height);
     ray.setFromCamera(mouse,cam);const h=ray.intersectObjects(targets,false)[0];
     if(!h)return;
     const info=current.current,seat=info.seats[h.instanceId];
     setTip(h.object.userData.uv?'Tủ UV · '+info.uv+' kính đang khử khuẩn · '+info.clean+' kính sạch':seat?seat.q+' · '+seat.type+' · '+seat.status:'Máy chiếu');
   };
   canvas.addEventListener('pointermove',hit);canvas.addEventListener('pointerdown',hit);
   const loader=new GLTFLoader(),group=[],trash=new Set();
   const clear=node=>node.traverse(o=>{o.geometry?.dispose();[o.material].flat().forEach(m=>m?.dispose());if(o.isInstancedMesh)o.dispose();});
   const beam=new T.Mesh(new T.CylinderGeometry(.045,2.5,10.65,24,1,true),new T.MeshBasicMaterial({transparent:true,opacity:.105,depthWrite:false,side:T.DoubleSide,color:0xc4e8ff}));
   beam.position.set(0,3.35,0);beam.rotation.x=Math.PI/2-.086;scene.add(beam);
   const tick=()=>{
     const info=current.current;
     const on=info.power&&Date.now()>=info.start&&Date.now()<info.end;
     if(beam.visible!==on){beam.visible=on;render();}
     setLive(on);
   };tick();
   const timer=setInterval(tick,1500);
   const load=async key=>{
     const root=(await loader.loadAsync('./studio/'+key+'.glb')).scene;
     if(disposed){clear(root);return null;}
     trash.add(root);return root;
   };
   Promise.all(['hall','recliner','projector','uv'].map(load)).then(([hall,seat,projector,uv])=>{
      if(disposed)return;
      scene.add(hall);projector.position.set(-.16,3.82,5.56);uv.position.set(5.45,.02,-4.108);scene.add(projector,uv);
      uv.traverse(o=>{if(o.isMesh){o.userData.uv=true;targets.push(o);}});
      const glow=new T.PointLight(0x259cff,info.uv?11:2,4);glow.position.set(5.4,1.25,-3.34);scene.add(glow);
      const tmp=new T.Object3D(),tint=new T.Color();
      seat.updateMatrixWorld(true);
      seat.traverse(o=>{
        if(!o.isMesh)return;
        const batch=new T.InstancedMesh(o.geometry,new T.MeshStandardMaterial({color:0xffffff,roughness:.68}),info.seats.length);
        info.seats.forEach(({q,status},idx)=>{
          const i=q.charCodeAt(0)-65,j=Number(q.slice(1))-1,n=info.cols;
          const z=4.28-i*7.55/(info.rows-1),y=.18*(5-Math.floor((4.28-z+.75)/1.51))+.15;
          tmp.position.set((j-(n-1)/2)*9.76/n+(j<n/2?-.69:.69),y,z);
          tmp.scale.set(8/n,1,6/info.rows);tmp.updateMatrix();
          batch.setMatrixAt(idx,tmp.matrix.clone().multiply(o.matrixWorld));
          batch.setColorAt(idx,tint.set(colors[status]));
        });
        group.push(batch);targets.push(batch);scene.add(batch);
      });
      sync.current=next=>{
        if(disposed||next.seats.length!==info.seats.length)return;
        for(const batch of group){
          next.seats.forEach((s,i)=>batch.setColorAt(i,tint.set(colors[s.status])));
          if(batch.instanceColor)batch.instanceColor.needsUpdate=true;
        }
        glow.intensity=next.uv?11:2;
        setTip('Chọn ghế hoặc tủ kính màu xanh để xem chi tiết');
        tick();render();
      };sync.current(current.current);
   }).catch(()=>{if(!disposed)fail(true);});
   return ()=>{disposed=true;sync.current=null;clearInterval(timer);watch.disconnect();canvas.removeEventListener('pointermove',hit);canvas.removeEventListener('pointerdown',hit);controls.dispose();trash.forEach(clear);clear(scene);renderer.dispose();renderer.forceContextLoss();canvas.remove();};
 },[shape]);
 return <><div className="line">{Object.entries(colors).map(([k,v])=><React.Fragment key={k}><i style={{background:v}}/>{k} · {info.seats.filter(s=>s.status===k).length}</React.Fragment>)}<b>{live?'Đang chiếu':info.power?'Chờ suất':'Máy chiếu tắt'}</b></div>
 <div ref={ref} className="hallStage">{fallback?<SoftwareHall info={info}/>:<div className="tip">{tip}</div>}</div>
 {fallback&&<p>Chế độ đồ họa nhẹ · Ghế theo suất và tủ UV vẫn hoạt động khi WebGL không khả dụng.</p>}
 <details><summary>Trạng thái từng ghế · UV {info.uv} kính</summary><div className="line">{info.seats.map(s=><span key={s.q} style={{background:colors[s.status],padding:6,borderRadius:6,color:'#142335'}} title={s.type+' · '+s.status}>{s.q}</span>)}</div></details></>;
}
export function mount(el,info){
  const root=createRoot(el),dispose=()=>root.unmount();
  dispose.update=next=>root.render(<Hall info={next}/>);
  dispose.update(info);return dispose;
}
