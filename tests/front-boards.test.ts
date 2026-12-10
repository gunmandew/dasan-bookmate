import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {FrontBoards} from '../src/frontBoards';
import type {Post} from '../src/data';
it('turns only the hall plaque toward the camera',()=>{
 vi.stubGlobal('document',{createElement:()=>({width:0,height:0})});
 try{const scene=new T.Scene(),boards=new FrontBoards(scene),camera=new T.PerspectiveCamera();const before=scene.children.map(o=>o.quaternion.clone());camera.rotation.set(-.3,.7,.1);boards.faceHall(camera);expect(scene.children[0].quaternion.equals(before[0])).toBe(true);expect(scene.children[1].quaternion.equals(before[1])).toBe(true);expect(scene.children[2].quaternion.equals(camera.quaternion)).toBe(true);boards.dispose()}finally{vi.unstubAllGlobals()}
});
it('releases all generated board textures on leaving the 3D world',()=>{
 vi.stubGlobal('document',{createElement:()=>({width:0,height:0})});
 try{const scene=new T.Scene();const displays=new FrontBoards(scene);let disposed=0;scene.traverse(o=>{if(o instanceof T.Mesh)(o.material as T.MeshBasicMaterial).map!.addEventListener('dispose',()=>disposed++)});displays.dispose();expect(disposed).toBe(3);expect(scene.children).toHaveLength(0)}finally{vi.unstubAllGlobals()}
});
it('refreshes the board label when only the post type changes',()=>{
 const contexts:Array<{fillText:ReturnType<typeof vi.fn>}>=[];
 vi.stubGlobal('document',{createElement:()=>{const context={fillText:vi.fn(),fillRect:vi.fn(),beginPath:vi.fn(),ellipse:vi.fn(),arc:vi.fn(),fill:vi.fn(),stroke:vi.fn(),measureText:(s:string)=>({width:s.length*10})};contexts.push(context);return{getContext:()=>context}}});
 try{const boards=new FrontBoards(new T.Scene());const post:Post={id:'test',type:'reading',owner:'local',author:'나',week:1,title:'실제 글',body:'본문',createdAt:1};const content={posts:[post],nickname:'나',seconds:0,goalHours:5};boards.update(content);contexts[0].fillText.mockClear();boards.update({...content,posts:[{...post,type:'mission'}]});expect(contexts[0].fillText.mock.calls.some(call=>call[0]==='1주차 · 미션')).toBe(true);boards.dispose()}finally{vi.unstubAllGlobals()}
});
