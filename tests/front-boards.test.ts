import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {FrontBoards} from '../src/frontBoards';
import type {Post} from '../src/data';
it('shows the reader’s own words on the memo wall when a quotation also exists',()=>{
 const fillText=vi.fn();
 vi.stubGlobal('document',{createElement:()=>({getContext:()=>({fillText,fillRect:vi.fn(),beginPath:vi.fn(),arc:vi.fn(),fill:vi.fn(),measureText:(s:string)=>({width:s.length*10})})})});
 try{
  const boards=new FrontBoards(new T.Scene());
  const memo:Post={id:'memo',type:'memo',owner:'local',author:'나',week:1,title:'',bookTitle:'함께 읽는 책',quote:'책에서 인용한 문장',body:'내가 직접 남긴 메모',createdAt:1};
  boards.update({posts:[],memoPosts:[memo],nickname:'나',seconds:0,goalHours:1});
  const words=fillText.mock.calls.map(call=>call[0]);
  expect(words).toContain(memo.body);
  expect(words).not.toContain(memo.quote);
  boards.dispose();
 }finally{vi.unstubAllGlobals()}
});
it('renders loaded real top five rows independently of the personal goal',()=>{
 const contexts:Array<{fillText:ReturnType<typeof vi.fn>;fillRect:ReturnType<typeof vi.fn>}>=[];
 vi.stubGlobal('document',{createElement:()=>{const context={fillText:vi.fn(),fillRect:vi.fn(),beginPath:vi.fn(),arc:vi.fn(),fill:vi.fn(),measureText:(s:string)=>({width:s.length*10})};contexts.push(context);return{getContext:()=>context}}});
 try{const boards=new FrontBoards(new T.Scene()),content={posts:[],nickname:'나의 닉네임',seconds:1800,goalHours:1};boards.update(content);const hall=contexts[2];expect(hall.fillText.mock.calls.some(call=>call[0]==='가까이에서 순위를 확인해 주세요.')).toBe(true);hall.fillText.mockClear();hall.fillRect.mockClear();boards.update({...content,rankingLoaded:true,rankingRows:Array.from({length:6},(_,i)=>({id:String(i),nickname:`실제 독자 ${i}`,seconds:i*3600,isMe:false}))});const text=hall.fillText.mock.calls.map(call=>call[0]);expect(text).toContain('실제 독자 5');expect(text).toContain('실제 독자 1');expect(text).not.toContain('실제 독자 0');expect(text).toContain('00:30:00');expect(hall.fillRect.mock.calls).toContainEqual([50,365,400,18]);expect(text).not.toContain('가까이에서 순위를 확인해 주세요.');boards.dispose()}finally{vi.unstubAllGlobals()}
});
it('keeps the narrow hall panel fixed and depth tested beside the posts board',()=>{
 vi.stubGlobal('document',{createElement:()=>({width:0,height:0})});
 try{const scene=new T.Scene(),boards=new FrontBoards(scene),camera=new T.PerspectiveCamera();const hall=scene.children[2] as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>,board=scene.children[0] as T.Mesh<T.PlaneGeometry>;const before=hall.quaternion.clone();camera.rotation.set(-.3,.7,.1);scene.updateMatrixWorld();expect(hall.quaternion.equals(before)).toBe(true);expect(hall.rotation.y).toBe(0);expect(hall.material.depthTest).toBe(true);expect(hall.renderOrder).toBe(0);expect(board.geometry.parameters.width).toBeGreaterThan(hall.geometry.parameters.width);expect((hall.material.map!.image as HTMLCanvasElement).width).toBe(900);expect((hall.material.map!.image as HTMLCanvasElement).height).toBe(1180);boards.dispose()}finally{vi.unstubAllGlobals()}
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
