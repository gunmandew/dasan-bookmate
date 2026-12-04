import {expect,it,vi} from 'vitest';
import * as T from 'three';
import {FrontBoards} from '../src/frontBoards';
it('releases both generated board textures on leaving the 3D world',()=>{
 vi.stubGlobal('document',{createElement:()=>({width:0,height:0})});
 try{const scene=new T.Scene();const displays=new FrontBoards(scene);let disposed=0;scene.traverse(o=>{if(o instanceof T.Mesh)(o.material as T.MeshBasicMaterial).map!.addEventListener('dispose',()=>disposed++)});displays.dispose();expect(disposed).toBe(2)}finally{vi.unstubAllGlobals()}
});
