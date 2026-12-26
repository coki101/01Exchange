import * as T from '/vendor/three.module.js';
const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
const palette={blue:0x21aaff,silver:0xc9d9ea,dark:0x111c2a};
const metal=(color=palette.silver,roughness=.23)=>new T.MeshStandardMaterial({color,metalness:.86,roughness});
const glow=(color=palette.blue,strength=1.5)=>new T.MeshStandardMaterial({color,emissive:color,emissiveIntensity:strength,metalness:.5,roughness:.27});
function mesh(geo,mat,parent,x=0,y=0,z=0){const m=new T.Mesh(geo,mat);m.position.set(x,y,z);parent.add(m);return m;}
function roundedRect(w,h,r){const p=new T.Shape();const x=-w/2,y=-h/2;p.moveTo(x+r,y);p.lineTo(x+w-r,y);p.quadraticCurveTo(x+w,y,x+w,y+r);p.lineTo(x+w,y+h-r);p.quadraticCurveTo(x+w,y+h,x+w-r,y+h);p.lineTo(x+r,y+h);p.quadraticCurveTo(x,y+h,x,y+h-r);p.lineTo(x,y+r);p.quadraticCurveTo(x,y,x+r,y);return p;}
function ring(w,h,inner,depth=.27){const s=roundedRect(w,h,.23);const hole=roundedRect(w-inner*2,h-inner*2,.12);s.holes.push(new T.Path(hole.getPoints(12).reverse()));const g=new T.ExtrudeGeometry(s,{depth,bevelEnabled:true,bevelThickness:.045,bevelSize:.045,bevelSegments:4,steps:1,curveSegments:18});g.translate(0,0,-depth/2);return g;}
function box(w,h,d,mat,parent,x,y,z){return mesh(new T.BoxGeometry(w,h,d),mat,parent,x,y,z);}
function line(points,color,opacity,parent){const g=new T.BufferGeometry().setFromPoints(points);const l=new T.Line(g,new T.LineBasicMaterial({color,transparent:true,opacity}));parent.add(l);return l;}
function circle(radius,color,opacity,parent,rx=0,ry=0,y=0){const points=Array.from({length:97},(_,i)=>new T.Vector3(Math.cos(i*Math.PI/48)*radius,0,Math.sin(i*Math.PI/48)*radius));const l=line(points,color,opacity,parent);l.rotation.set(rx,ry,0);l.position.y=y;return l;}
function envMap(renderer){
 const stage=new T.Scene();stage.background=new T.Color(0x151d27);
 const material=(c)=>new T.MeshBasicMaterial({color:c,side:T.DoubleSide});
 const panel=(w,h,x,y,z,rx,ry,c)=>{const p=mesh(new T.PlaneGeometry(w,h),material(c),stage,x,y,z);p.rotation.set(rx,ry,0);};
 panel(5,9,-4,4,0,0,Math.PI/2,0xf6fbff);panel(8,3,2,4,4,-.48,.3,0x9bdcff);panel(3,8,4,1,-1,0,-Math.PI/2,0x009dff);panel(8,5,0,-4,0,Math.PI/2,0,0x141c2c);panel(6,5,0,3,-4,.3,0,0x98b1c9);
 const pmrem=new T.PMREMGenerator(renderer);const env=pmrem.fromScene(stage,.06);pmrem.dispose();stage.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});return env;
}
function lights(scene){scene.add(new T.HemisphereLight(0xb9d7f0,0x152033,2.1));const key=new T.DirectionalLight(0xffffff,3.8);key.position.set(-5,7,5);scene.add(key);const rim=new T.PointLight(0x169fff,65,20,2);rim.position.set(3,1,3);scene.add(rim);const fill=new T.DirectionalLight(0x4470a9,2.6);fill.position.set(4,-3,-5);scene.add(fill);}
function hero(){
 const group=new T.Group(), chrome=metal(0xb7c9dc,.19), obsidian=metal(0x223447,.23), electric=glow(0x35b9ff,1.3);
 const logo=new T.Group();group.add(logo);
 const main=mesh(ring(2.55,2.55,.62,.47),chrome,logo,-.68,-.25,0);
 const accent=mesh(ring(2.27,2.27,.045,.02),electric,logo,-.68,-.25,.25);
 const back=mesh(ring(2.55,2.55,.38,.12),obsidian,logo,-.68,-.25,-.32);
 const one=new T.Group();logo.add(one);box(.78,2.98,.49,chrome,one,.98,.44,.03);box(.65,.53,.49,chrome,one,.37,1.28,.03);
 box(.045,2.78,.013,electric,one,1.36,.44,.285);box(.67,2.7,.11,obsidian,one,.98,.44,-.28);
 main.rotation.z=accent.rotation.z=back.rotation.z=.025;
 logo.rotation.set(.16,-.28,-.12);
 const orbital=new T.Group();group.add(orbital);
 for(let i=0;i<4;i++){const c=circle(2.2+i*.39,0x4ab6ff,.31-i*.045,orbital,.2,.3,-1.85+i*.025);c.scale.z=.62;}
 const platform=mesh(new T.CylinderGeometry(2.55,2.73,.11,96),metal(0x153049,.28),orbital,0,-1.98,0);platform.scale.z=.72;
 const ringLight=mesh(new T.TorusGeometry(2.48,.017,8,90),electric,orbital,0,-1.91,0);ringLight.rotation.x=Math.PI/2;ringLight.scale.y=.72;
 const pts=[],colors=[];let seed=42;const rand=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<140;i++){pts.push((rand()-.5)*8,rand()*4.7-2.1,(rand()-.5)*4);const b=.25+rand()*.65;colors.push(.1*b,.55*b,b);}
 const geometry=new T.BufferGeometry();geometry.setAttribute('position',new T.Float32BufferAttribute(pts,3));geometry.setAttribute('color',new T.Float32BufferAttribute(colors,3));const particles=new T.Points(geometry,new T.PointsMaterial({size:.026,vertexColors:true,transparent:true,opacity:.8,depthWrite:false}));group.add(particles);
 group.rotation.y=-.12;
 return {group,update(t,mx){logo.position.y=Math.sin(t*.85)*.10;logo.rotation.y=-.25+Math.sin(t*.4)*.11+mx*.12;logo.rotation.z=-.12+Math.sin(t*.36)*.04;particles.rotation.y=t*.025;}};
}
function website(){
 const group=new T.Group(), bright=metal(0x98b8d5,.2), emissive=glow(0x2cabff,.7);
 mesh(new T.SphereGeometry(1.02,36,22),new T.MeshStandardMaterial({color:0x102335,metalness:.72,roughness:.23,transparent:true,opacity:.87}),group);
 for(const r of [.22,.52,.78,1]){const y=Math.sqrt(1-r*r);circle(r,0x50c5ff,.8,group,0,0,y);if(y>.05)circle(r,0x50c5ff,.8,group,0,0,-y);}
 for(let i=0;i<6;i++)circle(1.02,0x9bd6f9,.8,group,Math.PI/2,i*Math.PI/6,0).rotation.z=i*Math.PI/6;
 const orbit=mesh(new T.TorusGeometry(1.35,.032,10,90),bright,group);orbit.rotation.set(.65,.2,-.4);const dot=mesh(new T.SphereGeometry(.09,16,12),emissive,group,1.1,.55,.3);
 group.rotation.x=.18;
 return {group,update(t){group.rotation.y=t*.32;dot.scale.setScalar(1+Math.sin(t*2)*.12);}};
}
function rocket(){
 const group=new T.Group(), body=new T.Group();group.add(body);const silver=metal(0xb8cde0,.25), dark=metal(0x213a50), light=glow(0x40b8ff,1);
 mesh(new T.CylinderGeometry(.28,.35,1.15,32),silver,body,0,0,0);
 mesh(new T.ConeGeometry(.28,.72,32),silver,body,0,.92,0);
 mesh(new T.CylinderGeometry(.33,.22,.21,24),dark,body,0,-.68,0);
 const window=mesh(new T.SphereGeometry(.16,24,16),light,body,0,.24,.255);window.scale.set(1,1,.28);
 for(let i=0;i<3;i++){const fin=new T.Group();fin.rotation.y=i*Math.PI*2/3;body.add(fin);const s=new T.Shape();s.moveTo(.23,-.33);s.lineTo(.65,-.75);s.lineTo(.3,-.88);s.closePath();mesh(new T.ExtrudeGeometry(s,{depth:.07,bevelEnabled:true,bevelSize:.025,bevelThickness:.025,bevelSegments:2}),dark,fin);}
 const flame=mesh(new T.ConeGeometry(.17,.57,24),new T.MeshBasicMaterial({color:0x49b8ff,transparent:true,opacity:.85}),body,0,-.99,0);flame.rotation.z=Math.PI;
 body.rotation.z=-.36;circle(1.28,0x329dff,.5,group,.05,.1,-1.13);circle(1.05,0x329dff,.3,group,.05,.1,-1.19);return{group,update(t){body.position.y=Math.sin(t*1.6)*.07;body.rotation.y=t*.45;flame.scale.y=.8+Math.sin(t*12)*.15;}};
}
function trading(){
 const group=new T.Group(), bars=new T.Group();group.add(bars);const silver=metal(0xa6cce9,.19),blue=glow(0x1db3ff,.5),dark=metal(0x214561,.26);
 const heights=[.46,.75,.53,1.02,.85,1.45,1.86],base=[-.72,-.65,-.6,-.4,-.25,-.1,.1];let points=[];
 for(let i=0;i<heights.length;i++){const x=i*.42-1.26,h=heights[i],y=base[i];box(.18,h,.22,i%3===2?dark:silver,bars,x,y+h/2,0);box(.025,h+.32,.025,blue,bars,x,y+h/2,0);points.push(new T.Vector3(x,y+h+.13,.25));}
 line(points,0x36b7ff,.95,bars);
 const floor=mesh(new T.BoxGeometry(3.35,.06,1.18),metal(0x263e55),group,0,-.85,0);floor.rotation.y=.02;
 group.rotation.set(.06,-.3,0);group.scale.setScalar(.91);return{group,update(t){group.rotation.y=-.3+Math.sin(t*.7)*.12;}};
}
function makeScene(host,type){
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,type==='hero'?1.75:1.35));renderer.setClearColor(0x000000,0);renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.outputColorSpace=T.SRGBColorSpace;
 const scene=new T.Scene();const env=envMap(renderer);scene.environment=env.texture;scene.environmentIntensity=1.4;lights(scene);
 const model=type==='hero'?hero():type==='website'?website():type==='launchpad'?rocket():type==='terminal'?trading():website();scene.add(model.group);
 const camera=new T.PerspectiveCamera(type==='hero'?37:34,1,.1,80);camera.position.set(type==='hero'?3.2:1.5,type==='hero'?2.15:1.05,type==='hero'?8.1:5.7);camera.lookAt(0,type==='hero'?-.18:0,0);
 let width=0,height=0,visible=true,active=type==='hero',mx=0,failed=false;
 function resize(){const b=host.getBoundingClientRect();width=Math.round(b.width);height=Math.round(b.height);if(!width||!height)return;renderer.setSize(width,height,false);camera.aspect=width/height;camera.updateProjectionMatrix();renderer.render(scene,camera);}
 host.append(renderer.domElement);host.classList.add('ready');
 new ResizeObserver(resize).observe(host);
 new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;}).observe(host);
 host.parentElement.addEventListener('pointerenter',()=>active=true);host.parentElement.addEventListener('pointerleave',()=>{active=type==='hero';mx=0;});host.parentElement.addEventListener('pointermove',e=>{const b=host.getBoundingClientRect();mx=((e.clientX-b.left)/b.width-.5);});
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();failed=true;host.classList.remove('ready');});
 resize();let previous=0;
 function draw(now){if(failed)return;if(!document.hidden&&visible&&width&&height&&now-previous>34){if(!reduced&&active){model.update(now/1000,mx);renderer.render(scene,camera);}previous=now;}requestAnimationFrame(draw);}
 if(!reduced)requestAnimationFrame(draw);
}
export function initScenes(){
 const heroHost=document.querySelector('#hero-scene');const scenes=[...(heroHost?[[heroHost,'hero']]:[]),...Array.from(document.querySelectorAll('[data-scene]')).slice(0,3).map(e=>[e,e.dataset.scene])];
 for(const [host,type] of scenes){try{makeScene(host,type);}catch(error){console.warn('3D fallback:',type,error.message);}}
}
