import * as T from 'three';
import {ALL_SEATS} from './core';
import {BEANBAG_POSE} from './beanbag-pose';
import {buildMascot} from './mascot';
import type {Peer} from './presence';

type Avatar={root:T.Group;body:T.Group;book:T.Group;legs:T.Mesh[];arms:T.Group[];coat:T.MeshPhysicalMaterial;label:HTMLDivElement;name:HTMLElement;title:HTMLElement;peer:Peer;stride:number;sampleAt:number;duration:number;elapsed:number;fromX:number;fromZ:number};

/** Geometry and fixed materials are shared; each visitor owns only a coat and DOM label. */
export class PeerAvatars{
 private avatars=new Map<string,Avatar>();private template:T.Group|null=null;private templateCoat:T.MeshPhysicalMaterial|null=null;private anchor=new T.Vector3();
 constructor(private scene:T.Scene,private host:HTMLElement){}
 private makeTemplate(){
  if(this.template)return this.template;
  const root=new T.Group(),body=new T.Group();root.add(body);body.name='peer-body';
  const fur=new T.MeshPhysicalMaterial({color:'#f3d68d',roughness:.48,clearcoat:.18,clearcoatRoughness:.65});
  this.templateCoat=new T.MeshPhysicalMaterial({color:'#344d81',roughness:.6,clearcoat:.12,clearcoatRoughness:.65});
  const mascot=buildMascot(body,fur,this.templateCoat);mascot.book.name='peer-book';mascot.legs.forEach((leg,i)=>leg.name=`peer-leg-${i}`);mascot.arms.forEach((arm,i)=>arm.name=`peer-arm-${i}`);
  this.template=root;return root;
 }
 private create(peer:Peer){
  const root=this.makeTemplate().clone(true),coat=this.templateCoat!.clone();root.traverse(o=>{if(o instanceof T.Mesh&&o.material===this.templateCoat)o.material=coat});
  const label=document.createElement('div');label.className='world-book-label peer-label';label.setAttribute('role','note');label.dataset.peerId=peer.id;label.hidden=true;
  const name=document.createElement('strong'),title=document.createElement('span');name.style.display=title.style.display='block';title.style.overflow='hidden';title.style.textOverflow='ellipsis';title.style.maxWidth='250px';label.append(name,title);this.host.append(label);this.scene.add(root);
  const avatar:Avatar={root,body:root.getObjectByName('peer-body') as T.Group,book:root.getObjectByName('peer-book') as T.Group,legs:[0,1].map(i=>root.getObjectByName(`peer-leg-${i}`) as T.Mesh),arms:[0,1].map(i=>root.getObjectByName(`peer-arm-${i}`) as T.Group),coat,label,name,title,peer,stride:0,sampleAt:performance.now(),duration:0,elapsed:0,fromX:peer.x,fromZ:peer.z};
  const seat=ALL_SEATS.find(seat=>seat.id===peer.seatId);root.position.set(seat?.x??peer.x,seat&&seat.kind!=='beanbag'?.24:0,seat?.z??peer.z);root.rotation.y=seat?.rotation??peer.yaw;this.avatars.set(peer.id,avatar);return avatar;
 }
 update(peers:Peer[]){
  const ids=new Set(peers.map(peer=>peer.id));for(const [id,avatar]of this.avatars)if(!ids.has(id)){this.remove(avatar);this.avatars.delete(id)}
  for(const peer of peers){if(!Number.isFinite(peer.x)||!Number.isFinite(peer.z)||!Number.isFinite(peer.yaw))continue;const avatar=this.avatars.get(peer.id)??this.create(peer);const previous=avatar.peer, received=performance.now();
   if(previous.x!==peer.x||previous.z!==peer.z||previous.seatId!==peer.seatId){
    avatar.duration=Math.max(.35,Math.min(1.3,(received-avatar.sampleAt)/1000));
    avatar.elapsed=0;
    avatar.fromX=avatar.root.position.x;
    avatar.fromZ=avatar.root.position.z;
   }
   avatar.sampleAt=received;
   avatar.peer=peer;avatar.coat.color.set(peer.color);avatar.name.textContent=peer.nickname;if(peer.waving)avatar.label.dataset.waving="true";else delete avatar.label.dataset.waving;avatar.title.textContent=peer.reading&&peer.bookTitle?`📖 ${peer.bookTitle}`:'';avatar.title.hidden=!avatar.title.textContent;avatar.label.title=[peer.nickname,avatar.title.textContent].filter(Boolean).join(' · ');avatar.label.setAttribute('aria-label',avatar.label.title);
   const seat=ALL_SEATS.find(seat=>seat.id===peer.seatId),reclining=seat?.kind==='beanbag';avatar.body.position.set(0,reclining?BEANBAG_POSE.bodyY:0,reclining?BEANBAG_POSE.bodyZ:0);avatar.body.rotation.x=reclining?BEANBAG_POSE.bodyRotationX:0;avatar.book.visible=peer.reading;avatar.book.rotation.x=reclining?BEANBAG_POSE.bookRotationX:0;avatar.legs.forEach(leg=>{leg.position.z=reclining?BEANBAG_POSE.legZ:.015;leg.rotation.x=reclining?BEANBAG_POSE.legRotationX:seat?-1.1:0});avatar.arms.forEach(arm=>arm.rotation.x=peer.reading?-1.05:0);
   if(seat){avatar.root.position.set(seat.x,reclining?0:.24,seat.z);avatar.root.rotation.y=seat.rotation}
  }
 }
 render(camera:T.Camera,dt:number,reduced:boolean){
  const frameSeconds=Math.max(0,Math.min(dt,.1));
  const smoothing=reduced?1:1-Math.exp(-frameSeconds*9);
  const labels:{x:number;y:number}[]=[];
  for(const avatar of this.avatars.values()){
   const peer=avatar.peer;
   if(!peer.seatId){
    avatar.elapsed+=frameSeconds;
    const progress=avatar.duration===0?1:Math.min(avatar.elapsed/avatar.duration,1);
    const x=T.MathUtils.lerp(avatar.fromX,peer.x,progress),z=T.MathUtils.lerp(avatar.fromZ,peer.z,progress);
    const dx=x-avatar.root.position.x,dz=z-avatar.root.position.z;
    const distance=Math.hypot(dx,dz);
    avatar.root.position.x=x;
    avatar.root.position.z=z;
    avatar.root.position.y=0;
    const targetYaw=distance>.0001?Math.atan2(dx,dz):peer.yaw;
    const offset=targetYaw-avatar.root.rotation.y;
    const delta=Math.atan2(Math.sin(offset),Math.cos(offset));
    avatar.root.rotation.y+=delta*smoothing;
    const walking=!reduced&&distance>.0001;
    if(walking){
     const speed=distance/Math.max(.001,frameSeconds);
     avatar.stride=(avatar.stride+frameSeconds*T.MathUtils.clamp(speed*6,8,14))%(2*Math.PI);
    }
    const step=walking?Math.sin(avatar.stride):0;
    avatar.body.position.y=step*.035;
    avatar.legs.forEach((leg,i)=>{
     const swing=step*(i===0?1:-1);
     leg.rotation.x=swing*.48;
     leg.position.z=.015+swing*.085;
    });
    avatar.arms.forEach((arm,i)=>{arm.rotation.x=peer.reading?-1.05:step*(i===0?-.32:.32)});
   }
   avatar.body.updateWorldMatrix(true,false);this.anchor.set(0,2.42,0);avatar.body.localToWorld(this.anchor);this.anchor.project(camera);const visible=this.anchor.z>-1&&this.anchor.z<1&&Math.abs(this.anchor.x)<1&&Math.abs(this.anchor.y)<1;avatar.label.hidden=!visible;if(visible){const x=(this.anchor.x+1)*this.host.clientWidth/2;let y=(-this.anchor.y+1)*this.host.clientHeight/2;for(let tries=0;tries<labels.length&&labels.some(label=>Math.abs(label.x-x)<180&&Math.abs(label.y-y)<55);tries++)y-=58;labels.push({x,y});avatar.label.style.left=x+'px';avatar.label.style.top=y+'px'}
  }
 }
 private remove(avatar:Avatar){avatar.root.removeFromParent();avatar.coat.dispose();avatar.label.remove()}
 dispose(){for(const avatar of this.avatars.values())this.remove(avatar);this.avatars.clear();if(this.template){const geometries=new Set<T.BufferGeometry>(),materials=new Set<T.Material>(),textures=new Set<T.Texture>();this.template.traverse(o=>{if(o instanceof T.Mesh){geometries.add(o.geometry);for(const material of Array.isArray(o.material)?o.material:[o.material])materials.add(material)}});for(const geometry of geometries)geometry.dispose();for(const material of materials){for(const value of Object.values(material))if(value instanceof T.Texture)textures.add(value);material.dispose()}for(const texture of textures)texture.dispose();this.template=null;this.templateCoat=null}}
}
