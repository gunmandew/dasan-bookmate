import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {STATIONS,SPAWN,canMove,nearbyStation} from '../src/core';
import {FrontBoards} from '../src/frontBoards';
import type {Post} from '../src/data';

it('places the narrow hall beside the front board and keeps memos on the side wall',()=>{
 const memo=STATIONS.find(s=>s.id==='memos')!,hall=STATIONS.find(s=>s.id==='marathon')!;
 expect(memo.x).toBeLessThan(-7);expect(memo.rotation).toBe(Math.PI/2);expect(hall.x).toBe(4.8);expect(hall.z).toBeLessThan(-7);expect(hall.rotation).toBe(0);const board=STATIONS.find(s=>s.id==='board')!;expect(hall.x-hall.width/2).toBeGreaterThan(board.x+board.width/2);
 for(const station of STATIONS){expect(canMove(station.approach),station.id).toBe(true);expect(nearbyStation(station.approach)?.id).toBe(station.id)}
 for(const station of [memo,hall]){expect(canMove({x:station.x,z:station.z})).toBe(false);expect(canMove({x:station.approach.x,z:station.approach.z+.1})).toBe(true)}
});

it('connects every station approach to spawn through walkable space',()=>{
 const step=.2,key=(x:number,z:number)=>`${x},${z}`;const start={x:Math.round(SPAWN.x/step),z:Math.round(SPAWN.z/step)};
 const queue=[start],visited=new Set([key(start.x,start.z)]);let cursor=0;
 while(cursor<queue.length){const p=queue[cursor++];for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1]]){const x=p.x+dx,z=p.z+dz,k=key(x,z);if(!visited.has(k)&&canMove({x:x*step,z:z*step})){visited.add(k);queue.push({x,z})}}}
 for(const station of STATIONS)expect(visited.has(key(Math.round(station.approach.x/step),Math.round(station.approach.z/step))),station.id).toBe(true);
});

it('orients the three physical displays and renders only authored memo content',()=>{
 const texts:string[][]=[];vi.stubGlobal('document',{createElement:()=>{const written:string[]=[];texts.push(written);const context={fillText:(s:string)=>written.push(s),fillRect:vi.fn(),measureText:(s:string)=>({width:s.length*10})};return{getContext:()=>context}}});
 try{const scene=new T.Scene(),boards=new FrontBoards(scene);const memo:Post={id:'memo',type:'memo',owner:'local',author:'책친구',week:0,title:'메모 제목',bookTitle:'실제 책',body:'실제 생각',createdAt:1};
 boards.update({posts:[memo],memoPosts:[memo,{...memo,id:'sample',owner:'sample',body:'보여서는 안 되는 샘플'}],nickname:'실제 독자',seconds:123,goalHours:5});
 expect(scene.children.map(o=>o.rotation.y)).toEqual([0,Math.PI/2,0]);expect(texts[0]).not.toContain('메모 제목');expect(texts[1]).toContain('실제 책');expect(texts[1]).toContain('실제 생각');expect(texts[1].join(' ')).not.toContain('샘플');expect(texts[2]).toContain('명예의 전당');expect(texts[2]).toContain('실제 독자 · 나의 이번 주');expect(texts[2].join(' ')).not.toContain('예시');expect(texts[2]).toContain('가까이에서 순위를 확인해 주세요.');
 texts[1].length=0;boards.update({posts:[],memoPosts:[],nickname:'실제 독자',seconds:123,goalHours:5});expect(texts[1]).toContain('책에서 만난 생각을');boards.dispose();
 }finally{vi.unstubAllGlobals()}
});
