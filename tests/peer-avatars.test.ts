import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {PeerAvatars} from '../src/peer-avatars';
import {SEATS,BEANBAGS} from '../src/core';
import {BEANBAG_POSE} from '../src/beanbag-pose';
import type {Peer} from '../src/presence';

class FakeElement{className='';hidden=false;textContent='';title='';style:Record<string,string>={};dataset:Record<string,string>={};children:FakeElement[]=[];parent:FakeElement|null=null;setAttribute=vi.fn();append(...children:FakeElement[]){for(const child of children){child.parent=this;this.children.push(child)}}remove(){if(this.parent)this.parent.children=this.parent.children.filter(child=>child!==this)}getContext(){return{clearRect:vi.fn(),fillText:vi.fn()}}}
function element(){return new FakeElement()}
const peer=(id:string,seatId:string|null=null):Peer=>({id,nickname:`독자 ${id}`,x:2,z:3,yaw:.8,color:'#42624e',seatId,reading:true,bookTitle:'함께 읽는 책'});
it('animates a remote step across several frames before reaching the new position',()=>{
 vi.stubGlobal('document',{createElement:element});
 try {
  const scene=new T.Scene(),camera=new T.PerspectiveCamera();
  const peers=new PeerAvatars(scene,element() as unknown as HTMLElement);
  peers.update([peer('walking')]);
  peers.update([{...peer('walking'),x:6,reading:false}]);
  const avatar=scene.children[0],leg=avatar.getObjectByName('peer-leg-0')!;
  peers.render(camera,1/60,false);
  expect(avatar.position.x).toBeGreaterThan(2);
  expect(avatar.position.x).toBeLessThan(2.5);
  expect(leg.rotation.x).not.toBe(0);
  for(let frame=0;frame<120;frame++)peers.render(camera,1/60,false);
  expect(avatar.position.x).toBe(6);
  expect(leg.rotation.x).toBe(0);
  peers.dispose();
 }finally{vi.unstubAllGlobals()}
});
it('renders peer names/books and shares geometry while disposing departed visitors',()=>{
 vi.stubGlobal('document',{createElement:element});try{const scene=new T.Scene(),host=element(),peers=new PeerAvatars(scene,host as unknown as HTMLElement);peers.update([peer('a'),peer('b')]);expect(scene.children).toHaveLength(2);expect(host.children[0].children[0].textContent).toBe('독자 a');expect(host.children[0].children[1].textContent).toBe('📖 함께 읽는 책');const first=scene.children[0].getObjectByName('peer-leg-0') as T.Mesh,second=scene.children[1].getObjectByName('peer-leg-0') as T.Mesh;expect(first.geometry).toBe(second.geometry);let geometryDisposed=0,coatsDisposed=0;first.geometry.addEventListener('dispose',()=>geometryDisposed++);scene.children[0].traverse(o=>{if(o instanceof T.Mesh&&o.material instanceof T.MeshPhysicalMaterial&&o.material.color.getHexString()==='42624e')o.material.addEventListener('dispose',()=>coatsDisposed++)});peers.update([peer('b')]);expect(scene.children).toHaveLength(1);expect(host.children).toHaveLength(1);expect(coatsDisposed).toBeGreaterThan(0);expect(geometryDisposed).toBe(0);peers.dispose();expect(scene.children).toHaveLength(0);expect(host.children).toHaveLength(0);expect(geometryDisposed).toBe(1)}finally{vi.unstubAllGlobals()}
});
it('uses the real chair and reclining beanbag poses and clears the book when reading ends',()=>{
 vi.stubGlobal('document',{createElement:element});try{const scene=new T.Scene(),host=element(),peers=new PeerAvatars(scene,host as unknown as HTMLElement);peers.update([peer('chair',SEATS[0].id),peer('bag',BEANBAGS[0].id)]);const chair=scene.children[0],bag=scene.children[1];expect(chair.position.x).toBe(SEATS[0].x);expect(chair.position.y).toBe(.24);expect(chair.rotation.y).toBe(SEATS[0].rotation);expect(bag.position.x).toBe(BEANBAGS[0].x);expect(bag.getObjectByName('peer-body')!.rotation.x).toBe(BEANBAG_POSE.bodyRotationX);expect(bag.getObjectByName('peer-book')!.rotation.x).toBe(BEANBAG_POSE.bookRotationX);peers.update([{...peer('bag',BEANBAGS[0].id),reading:false}]);expect(scene.children[0].getObjectByName('peer-book')!.visible).toBe(false);expect(host.children[0].children[1].hidden).toBe(true);peers.dispose()}finally{vi.unstubAllGlobals()}
});

