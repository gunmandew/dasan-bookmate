import * as T from 'three';
import {mergeGeometries} from 'three/addons/utils/BufferGeometryUtils.js';
import {buildMascot} from './mascot';
import {move,SEATS,TABLES,STATIONS,nearbyStation,DEFAULT_ORBIT,orbitCamera,cameraMovement,cameraPosition,type Point,type Seat,type Station} from './core';

export type SceneOptions={color:string;seat:Seat|null;reading:boolean;paused:boolean;shadows:boolean;reduced:boolean;nickname:string};
type Hooks={near:(seat:Seat|null)=>void;interact:(seat:Seat)=>void;station:(station:Station)=>void;nearStation:(station:Station|null)=>void;position:(p:Point)=>void;ready:()=>void;message:(text:string)=>void};
export class LibraryScene{
 private renderer:T.WebGLRenderer;private scene=new T.Scene();private camera:T.PerspectiveCamera;
 private root=new T.Group();private cat=new T.Group();private body=new T.Group();private legs:T.Mesh[]=[];private arms:T.Group[]=[];private fur:T.MeshStandardMaterial;private coat:T.MeshStandardMaterial;
 private keys=new Set<string>();private input:Point={x:0,z:0};private pos:Point={x:0,z:6.3};private frame=0;private last=0;private tick=0;
 private resize:ResizeObserver;private picks:T.Object3D[]=[];private ray=new T.Raycaster();private nearSeat:Seat|null=null;private book:T.Group;
 private orbit={...DEFAULT_ORBIT};private drag:{id:number;x:number;y:number;travel:number}|null=null;private dragged=false;private walls:{mesh:T.Mesh;side:string}[]=[];
 private options:SceneOptions;private zoom=1;private disposed=false;private activeStation:Station|null=null;
 constructor(private host:HTMLElement,options:SceneOptions,private hooks:Hooks){
  this.options=options;this.renderer=new T.WebGLRenderer({antialias:true,powerPreference:'high-performance'});
  this.renderer.setPixelRatio(Math.min(devicePixelRatio,1.7));this.renderer.shadowMap.enabled=options.shadows;this.renderer.shadowMap.type=T.PCFSoftShadowMap;
  this.renderer.outputColorSpace=T.SRGBColorSpace;this.renderer.toneMapping=T.ACESFilmicToneMapping;this.renderer.toneMappingExposure=1.1;
  this.renderer.domElement.setAttribute('aria-label','키보드 또는 터치로 이동하는 3D 도서관');this.renderer.domElement.tabIndex=0;
  host.append(this.renderer.domElement);this.scene.background=new T.Color('#403327');this.scene.fog=new T.Fog('#403327',30,65);this.scene.add(this.root);
  this.camera=new T.PerspectiveCamera(52,1,.1,100);this.camera.position.set(4.7,7.5,16.3);this.camera.lookAt(0,.9,5);
  this.scene.add(new T.HemisphereLight('#fff1d7','#74553b',2));
  const sun=new T.DirectionalLight('#ffe3ab',3);sun.position.set(-6,12,5);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-14;sun.shadow.camera.right=14;sun.shadow.camera.top=14;sun.shadow.camera.bottom=-14;sun.shadow.normalBias=.035;this.scene.add(sun);
  this.buildRoom();this.buildStations();this.mergeStatic();
  this.fur=new T.MeshStandardMaterial({color:'#f3d68d',roughness:.72});this.coat=new T.MeshStandardMaterial({color:options.color,roughness:.78});this.cat.add(this.body);const mascot=buildMascot(this.body,this.fur,this.coat);this.book=mascot.book;this.legs=mascot.legs;this.arms=mascot.arms;this.scene.add(this.cat);
  this.resize=new ResizeObserver(()=>this.size());this.resize.observe(host);this.size();
  window.addEventListener('keydown',this.keyDown);window.addEventListener('keyup',this.keyUp);window.addEventListener('blur',this.blur);
  this.renderer.domElement.addEventListener('pointerup',this.click);this.renderer.domElement.addEventListener('wheel',this.wheel,{passive:false});
  this.renderer.domElement.addEventListener('pointerdown',this.pointerDown);this.renderer.domElement.addEventListener('pointermove',this.pointerMove);this.renderer.domElement.addEventListener('pointercancel',this.endDrag);this.renderer.domElement.addEventListener('lostpointercapture',this.endDrag);this.renderer.domElement.addEventListener('contextmenu',this.contextMenu);this.renderer.domElement.style.touchAction='none';
  this.update(options);this.frame=requestAnimationFrame(this.animate);hooks.ready();
 }
 private mat(color:string){return new T.MeshStandardMaterial({color,roughness:.86,flatShading:true})}
 private materials=new Map<string,T.Material>();
 private material(c:string){if(!this.materials.has(c))this.materials.set(c,this.mat(c));return this.materials.get(c)!}
 private box(x:number,y:number,z:number,w:number,h:number,d:number,c:string,parent:T.Group=this.root){const m=new T.Mesh(new T.BoxGeometry(w,h,d),this.material(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 private cylinder(x:number,y:number,z:number,rt:number,rb:number,h:number,c:string,parent:T.Group=this.root,segments=12){const m=new T.Mesh(new T.CylinderGeometry(rt,rb,h,segments),this.material(c));m.position.set(x,y,z);m.castShadow=true;m.receiveShadow=true;parent.add(m);return m}
 private sphere(x:number,y:number,z:number,r:number,c:string,parent:T.Group=this.root){const m=new T.Mesh(new T.IcosahedronGeometry(r,1),this.material(c));m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m}
 private buildRoom(){
  const wood='#65412c',edge='#9d7143',gold='#bc985e';
  this.box(0,-.42,3,25,.65,24,'#493426');this.box(0,-.12,3,25,.1,24,edge);
  for(let row=0;row<48;row++)for(let col=0;col<13;col++){const x=-12.2+col*2.03+(row%2?.24:0);this.box(x,0,-8.7+row*.51,2.005,.1,.49,['#8d6542','#a1764e','#a98157','#b28b5f'][(row*3+col)%4])}
  this.box(0,.08,.2,2.65,.055,14.9,'#451723');this.box(0,.115,.2,2.42,.012,14.6,'#632533');
  for(const x of [-1.15,1.15])this.box(x,.13,.2,.035,.012,14.4,gold);
  for(let z=-6;z<7;z+=1.55){const m=this.cylinder(0,.14,z,.26,.26,.008,'#b47159');m.scale.z=1.5;for(const x of [-.62,.62])this.cylinder(x,.14,z,.06,.06,.008,gold)}
  this.box(0,2.6,-8.1,18.3,5.2,.25,'#79543a');this.box(-9.05,2.6,0,.25,5.2,16.4,'#79543a');
  const sideWall=new T.Mesh(new T.PlaneGeometry(24,6.5),this.material('#654a35'));sideWall.rotation.y=-Math.PI/2;sideWall.position.set(12.5,3.2,3);this.root.add(sideWall);
  this.box(0,.3,-7.86,18.4,.5,.27,wood);this.box(-8.84,.3,0,.27,.5,16.3,wood);
  const palette=['#374c48','#853e36','#bca274','#4a5c6c','#7b6146','#b57c4f','#65715a','#d1b889'];
  const shelf=(x:number,z:number,rotation:number)=>{
   const unit=new T.Group();unit.position.set(x,0,z);unit.rotation.y=rotation;this.root.add(unit);
   this.box(0,2.35,0,2.65,4.6,.48,'#3d3027',unit);
   for(const sx of [-1.35,1.35])this.box(sx,2.4,.12,.16,4.8,.76,edge,unit);
   for(let r=0;r<6;r++){
    this.box(0,.45+r*.77,.23,2.8,.12,.75,edge,unit);
    for(let b=0;b<12;b++){const h=.38+((b*7+r*3)%6)*.045;const bx=-1.17+b*.21;this.box(bx,.51+r*.77+h/2,.22,.16,h,.38,palette[(b+r*3+Math.round(x+10))%palette.length],unit);this.box(bx,.61+r*.77,.418,.13,.018,.008,gold,unit)}
   }
   this.box(0,4.85,.15,2.95,.22,.95,wood,unit);this.box(0,4.99,.15,3.03,.08,1.02,edge,unit);
  };
  for(const x of [-7.25,-4.3,4.3,7.25])shelf(x,-7.55,0);
  for(const z of [-5.85,-2.8,.25,3.3,6.25])shelf(-8.55,z,Math.PI/2);
  // A luminous arched window, made entirely from geometry.
  const shape=new T.Shape();shape.moveTo(-1.6,0);shape.lineTo(1.6,0);shape.lineTo(1.6,2.6);shape.absarc(0,2.6,1.6,0,Math.PI,false);shape.lineTo(-1.6,0);
  const win=new T.Mesh(new T.ShapeGeometry(shape),new T.MeshBasicMaterial({color:'#ffdeb0'}));win.position.set(0,1.1,-7.88);this.root.add(win);
  for(const x of [-1.65,0,1.65])this.box(x,2.6,-7.73,.10,3.2,.15,gold);
  for(const y of [1.15,2.4,3.7])this.box(0,y,-7.72,3.3,.08,.16,gold);
  const arc=new T.Mesh(new T.TorusGeometry(1.65,.07,6,32,Math.PI),this.material(gold));arc.position.set(0,3.7,-7.73);this.root.add(arc);
  this.box(0,1.1,-7.55,3.8,.16,.75,edge);
  // Decorative upper gallery; intentionally no second-floor navigation.
  this.box(0,5.2,-7.25,18.4,.24,1.7,wood);this.box(0,5.35,-6.45,18.4,.1,.18,gold);
  for(let x=-8.8;x<9;x+=.48){this.cylinder(x,5.74,-6.45,.045,.06,.75,edge);this.sphere(x,6.12,-6.45,.075,gold)}
  this.box(0,6.12,-6.45,18.4,.12,.16,edge);
  for(const t of TABLES){
   this.box(t.x,1.15,t.z,3.12,.20,1.7,wood);this.box(t.x,1.27,t.z,2.95,.06,1.55,'#b9874f');this.box(t.x,1.31,t.z,2.70,.025,1.32,'#bf975e');
   for(const dx of [-1.28,1.28])for(const dz of [-.56,.56])this.cylinder(t.x+dx,.56,t.z+dz,.07,.11,1.1,wood);
   this.lamp(t.x,1.33,t.z);this.box(t.x+.78,1.39,t.z+.22,.58,.09,.42,'#3f6155');this.box(t.x+.78,1.405,t.z+.23,.51,.04,.37,'#ead9b2');
   const paper=this.box(t.x-.68,1.36,t.z,.55,.015,.4,'#e9daba');paper.rotation.y=.14;
  }
  for(const s of SEATS){
   const chair=new T.Group();chair.position.set(s.x,0,s.z);chair.rotation.y=s.rotation;this.root.add(chair);
   this.box(0,.59,0,.7,.15,.7,wood,chair);this.box(0,.7,0,.59,.11,.58,'#843d37',chair);this.box(0,1.05,-.29,.66,.68,.11,wood,chair);this.box(0,1.08,-.22,.49,.43,.04,'#843d37',chair);
   for(const x of [-.27,.27])for(const z of [-.27,.27])this.box(x,.28,z,.075,.57,.075,wood,chair);
   for(const x of [-.28,.28])this.sphere(x,1.43,-.3,.07,gold,chair);
   const hit=new T.Mesh(new T.BoxGeometry(.9,1.6,.9),new T.MeshBasicMaterial({visible:false}));hit.position.set(s.x,.8,s.z);hit.userData.seat=s;this.scene.add(hit);this.picks.push(hit);
  }
  // Display plinth and an open book underneath the window.
  this.box(0,.53,-6.4,2.65,1.0,.85,wood);this.box(0,1.08,-6.4,2.85,.15,1.0,edge);
  for(const side of [-1,1]){const page=this.box(side*.29,1.22,-6.4,.58,.08,.70,'#f0dfb6');page.rotation.z=side*.14}
  const sign=this.textSprite('DASAN  ·  BOOKMATE',true);sign.position.set(0,5.05,-7.2);sign.scale.set(3.5,.5,1);this.scene.add(sign);
  this.plant(7.5,-6.5);this.plant(7.5,6.5);
  // Notice board at the right rear.
  this.box(6.85,1.3,-6.1,.12,2.5,.12,wood);this.box(6.85,2.8,-6.1,3.1,2.0,.16,edge);this.box(6.85,2.8,-5.99,2.85,1.73,.07,'#415b4e');
  for(const dx of [-.88,0,.88])this.box(6.85+dx,2.85,-5.92,.65,1.05,.02,'#e5d6b6');
  for(const x of [-6,-2.9,2.9,6]){
   this.box(x,3.15,-7.15,.11,.65,.1,gold);this.cylinder(x,3.5,-7.12,.16,.2,.39,'#ffd69a');
  }
 }
 private buildStations(){
  for(const s of STATIONS){
   if(s.id==='guest'||s.id==='records'){
    const group=new T.Group();group.position.set(s.x,0,s.z);group.rotation.y=-Math.PI/2;this.root.add(group);
    this.box(0,.64,0,1.3,1.2,.68,'#563b2b',group);this.box(0,1.28,0,1.45,.12,.85,'#a17a4e',group);
    for(const y of [.36,.76,1.06]){this.box(0,y,.37,1.1,.19,.04,'#795437',group);this.sphere(0,y,.41,.045,'#bda06b',group)}
    for(const side of [-1,1]){const p=this.box(side*.22,1.39,0,.44,.05,.52,'#ead9b4',group);p.rotation.z=side*.12}
    this.cylinder(.48,1.45,-.05,.035,.035,.42,'#d0ad69',group);
    this.lamp(s.x,1.35,s.z-.48);
   }
   const label=this.textSprite(s.label,true);label.position.set(s.x,s.id==='board'?4.15:2.65,s.z);label.scale.set(s.id==='board'?3.4:2.35,.43,1);this.scene.add(label);
   const hit=new T.Mesh(new T.BoxGeometry(s.id==='board'?3.3:1.5,s.id==='board'?3.9:2.5,1.0),new T.MeshBasicMaterial({visible:false}));hit.position.set(s.x,s.id==='board'?1.8:1.25,s.z);hit.userData.station=s;this.scene.add(hit);this.picks.push(hit);
   const ring=new T.Mesh(new T.RingGeometry(.38,.43,32),new T.MeshBasicMaterial({color:'#d8b779',transparent:true,opacity:.6,side:T.DoubleSide}));ring.rotation.x=-Math.PI/2;ring.position.set(s.approach.x,.15,s.approach.z);this.scene.add(ring);
  }
 }
 private lamp(x:number,y:number,z:number){
  this.cylinder(x,y+.04,z,.20,.24,.07,'#a77e41');this.cylinder(x,y+.34,z,.035,.045,.60,'#ac894c');
  this.cylinder(x,y+.72,z,.15,.43,.40,'#2e6252',this.root,12);this.cylinder(x,y+.52,z,.40,.40,.035,'#cfb875');this.sphere(x,y+.96,z,.06,'#cead67');
  const light=new T.PointLight('#ffd38a',2.5,4,2);light.position.set(x,y+.52,z);this.scene.add(light);
 }
 private plant(x:number,z:number){this.cylinder(x,.43,z,.36,.25,.75,'#9a6346');this.cylinder(x,.8,z,.39,.39,.11,'#b17d56');for(let i=0;i<8;i++){const a=i*2.4;const leaf=this.sphere(x+Math.cos(a)*.28,1.15+i*.13,z+Math.sin(a)*.26,.37,['#4f6546','#647951','#7d8958'][i%3]);leaf.scale.set(.6,1.5,.6)}}
 private mergeStatic(){
  this.root.updateMatrixWorld(true);const batches=new Map<string,{material:T.Material;side:string;geometries:T.BufferGeometry[]}>();const originals:T.Mesh[]=[];
  this.root.traverse(o=>{if(o instanceof T.Mesh){const m=o.material as T.Material;const g=o.geometry.clone().applyMatrix4(o.matrixWorld);g.computeBoundingBox();const center=g.boundingBox!.getCenter(new T.Vector3());const side=center.y>.15?(center.x< -7.8?'left':center.z< -7?'back':center.x>12.2?'right':''):'';const key=m.uuid+side;if(!batches.has(key))batches.set(key,{material:m,side,geometries:[]});batches.get(key)!.geometries.push(g);originals.push(o)}});
  this.scene.remove(this.root);
  for(const {material,side,geometries}of batches.values()){const g=mergeGeometries(geometries);if(g){const mesh=new T.Mesh(g,material);mesh.castShadow=true;mesh.receiveShadow=true;this.scene.add(mesh);if(side)this.walls.push({mesh,side})}for(const g of geometries)g.dispose()}
  for(const o of originals)o.geometry.dispose();
 }
 private textSprite(text:string,sign=false){const canvas=document.createElement('canvas');canvas.width=512;canvas.height=96;const c=canvas.getContext('2d')!;c.fillStyle=sign?'#503d2c':'#fffaed';c.beginPath();c.roundRect(0,0,512,96,sign?4:46);c.fill();c.fillStyle=sign?'#e4c58c':'#4b513d';c.font=sign?'32px sans-serif':'bold 34px sans-serif';c.textAlign='center';c.textBaseline='middle';c.fillText(text,256,48);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;const sprite=new T.Sprite(new T.SpriteMaterial({map:texture,depthTest:false,toneMapped:false}));sprite.scale.set(2.1,.4,1);return sprite}
 private size(){const w=this.host.clientWidth,h=this.host.clientHeight;if(!w||!h)return;this.renderer.setSize(w,h);this.camera.aspect=w/h;this.camera.fov=(w/h<.8?62:52)/this.zoom;this.camera.updateProjectionMatrix()}
 update(options:SceneOptions){const old=this.options;this.options=options;this.coat.color.set(options.color);this.renderer.shadowMap.enabled=options.shadows;this.book.visible=options.reading;
  this.legs.forEach(l=>l.rotation.x=options.seat?-1.1:0);this.arms.forEach(a=>a.rotation.x=options.reading?-1.05:0);
  if(options.seat){this.cat.position.set(options.seat.x,.24,options.seat.z);this.cat.rotation.y=options.seat.rotation;this.pos={...options.seat.exit}}else if(old.seat){this.pos={...old.seat.exit}}
  if(options.paused)this.keys.clear();
 }
 touch(x:number,z:number){this.input={x,z}}
 changeZoom(delta:number){this.zoom=T.MathUtils.clamp(this.zoom+delta,.8,1.5);this.size()}
 resetCamera(){this.orbit={...DEFAULT_ORBIT};this.zoom=1;this.size()}
 private contextMenu=(e:Event)=>e.preventDefault();
 private pointerDown=(e:PointerEvent)=>{if(this.options.paused||!(e.button===2||e.pointerType==='touch'))return;e.preventDefault();this.drag={id:e.pointerId,x:e.clientX,y:e.clientY,travel:0};this.dragged=false;this.renderer.domElement.setPointerCapture(e.pointerId);this.renderer.domElement.style.cursor='grabbing'};
 private pointerMove=(e:PointerEvent)=>{if(!this.drag||this.drag.id!==e.pointerId)return;const dx=e.clientX-this.drag.x,dy=e.clientY-this.drag.y;this.drag.travel+=Math.hypot(dx,dy);if(this.drag.travel>4)this.dragged=true;this.orbit=orbitCamera(this.orbit,dx,dy);this.drag.x=e.clientX;this.drag.y=e.clientY};
 private endDrag=()=>{this.drag=null;this.renderer.domElement.style.cursor=''};
 private wheel=(e:WheelEvent)=>{e.preventDefault();this.changeZoom(-Math.sign(e.deltaY)*.05)};
 private keyDown=(e:KeyboardEvent)=>{if(this.options.paused||e.target instanceof HTMLInputElement||e.target instanceof HTMLTextAreaElement||e.target instanceof HTMLSelectElement)return;if(['w','a','s','d','arrowup','arrowdown','arrowleft','arrowright','e'].includes(e.key.toLowerCase())){e.preventDefault();this.keys.add(e.key.toLowerCase());if(e.key.toLowerCase()==='e'&&!e.repeat&&!this.options.seat){if(this.activeStation)this.hooks.station(this.activeStation);else if(this.nearSeat)this.hooks.interact(this.nearSeat)}}};
 private keyUp=(e:KeyboardEvent)=>this.keys.delete(e.key.toLowerCase());private blur=()=>{this.keys.clear();this.input={x:0,z:0};this.endDrag()};
 private click=(e:PointerEvent)=>{const dragged=this.dragged;this.endDrag();this.dragged=false;if(e.button!==0||dragged||this.options.paused||this.options.seat)return;const rect=this.renderer.domElement.getBoundingClientRect();this.ray.setFromCamera(new T.Vector2((e.clientX-rect.left)/rect.width*2-1,-(e.clientY-rect.top)/rect.height*2+1),this.camera);const hit=this.ray.intersectObjects(this.picks)[0];if(hit?.object.userData.station){const s=hit.object.userData.station as Station;if(nearbyStation(this.pos)?.id===s.id)this.hooks.station(s);else this.hooks.message(`${s.label} 앞으로 이동해 주세요.`)}else if(hit?.object.userData.seat){const seat=hit.object.userData.seat as Seat;if(Math.hypot(seat.exit.x-this.pos.x,seat.exit.z-this.pos.z)<1.65)this.hooks.interact(seat);else this.hooks.message('의자 가까이 이동해 주세요.')}};
 private animate=(time:number)=>{
  if(this.disposed)return;const dt=this.last?(time-this.last)/1000:0;this.last=time;this.tick+=dt;
  if(!this.options.seat&&!this.options.paused){
   const sx=(this.keys.has('d')||this.keys.has('arrowright')?1:0)-(this.keys.has('a')||this.keys.has('arrowleft')?1:0)+this.input.x;
   const sy=(this.keys.has('s')||this.keys.has('arrowdown')?1:0)-(this.keys.has('w')||this.keys.has('arrowup')?1:0)+this.input.z;
   const actualYaw=Math.atan2(this.camera.position.x-this.cat.position.x,this.camera.position.z-this.cat.position.z);const {x:dx,z:dz}=cameraMovement({x:sx,z:sy},actualYaw);
   const next=move(this.pos,{x:dx,z:dz},dt);const moving=Math.hypot(next.x-this.pos.x,next.z-this.pos.z)>.0001;this.pos=next;this.cat.position.set(next.x,0,next.z);
   if(moving)this.cat.rotation.y=Math.atan2(dx,dz);
   this.body.position.y=moving&&!this.options.reduced?Math.sin(this.tick*14)*.055:0;
   this.legs.forEach((l,i)=>l.rotation.x=moving&&!this.options.reduced?Math.sin(this.tick*14+i*Math.PI)*.48:0);
  }
  if(this.options.reading&&!this.options.reduced)this.body.rotation.x=Math.sin(this.tick*1.7)*.025;else this.body.rotation.x=0;
  const focus=this.cat.position;const orbit=cameraPosition(focus,this.orbit);const desired=new T.Vector3(orbit.x,orbit.y,orbit.z);this.camera.position.lerp(desired,this.options.reduced?1:1-Math.exp(-dt*8));this.camera.lookAt(focus.x,1,focus.z);
  for(const {mesh,side}of this.walls)mesh.visible=!(side==='left'&&this.camera.position.x< -7.8||side==='back'&&this.camera.position.z< -7||side==='right'&&this.camera.position.x>12.2);
  if(Math.floor(time/160)!==Math.floor((time-dt*1000)/160)){
   const nearest=SEATS.reduce<Seat|null>((a,s)=>Math.hypot(s.exit.x-this.pos.x,s.exit.z-this.pos.z)<1.65&&(!a||Math.hypot(s.exit.x-this.pos.x,s.exit.z-this.pos.z)<Math.hypot(a.exit.x-this.pos.x,a.exit.z-this.pos.z))?s:a,null);
   if(nearest?.id!==this.nearSeat?.id){this.nearSeat=nearest;this.hooks.near(nearest)}this.hooks.position({...this.pos});
   const station=nearbyStation(this.pos);if(station?.id!==this.activeStation?.id){this.activeStation=station;this.hooks.nearStation(station)}
  }
  this.renderer.render(this.scene,this.camera);this.frame=requestAnimationFrame(this.animate);
 };
 dispose(){this.disposed=true;cancelAnimationFrame(this.frame);this.resize.disconnect();window.removeEventListener('keydown',this.keyDown);window.removeEventListener('keyup',this.keyUp);window.removeEventListener('blur',this.blur);this.renderer.domElement.removeEventListener('pointerup',this.click);this.renderer.domElement.removeEventListener('wheel',this.wheel);this.renderer.domElement.removeEventListener('pointerdown',this.pointerDown);this.renderer.domElement.removeEventListener('pointermove',this.pointerMove);this.renderer.domElement.removeEventListener('pointercancel',this.endDrag);this.renderer.domElement.removeEventListener('lostpointercapture',this.endDrag);this.renderer.domElement.removeEventListener('contextmenu',this.contextMenu);this.scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];for(const m of materials)m.dispose()}if(o instanceof T.Sprite){o.material.map?.dispose();o.material.dispose()}});this.fur.dispose();this.renderer.dispose();this.renderer.domElement.remove()}
}
