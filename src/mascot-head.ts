import * as T from 'three';

// Rounded volumes throughout: the white face is vertex color on the same curved
// surface, rather than an extruded plate or a separate flat mask.
export function buildRoundedHead(root:T.Group,fur:T.Material){
 const gold=new T.Color('#f3d68d'),white=new T.Color('#fff6e8');
 const faceMaterial=new T.MeshStandardMaterial({vertexColors:true,roughness:.72});
 const ink=new T.MeshStandardMaterial({color:'#513729',roughness:.8});
 const blush=new T.MeshStandardMaterial({color:'#eaa38c',roughness:.8});
 const cream=new T.MeshStandardMaterial({color:'#fff6e8',roughness:.8});
 const mesh=(g:T.BufferGeometry,x:number,y:number,z:number,m:T.Material=fur)=>{const o=new T.Mesh(g,m);o.position.set(x,y,z);o.castShadow=true;root.add(o);return o};
 const ball=(x:number,y:number,z:number,r:number,m:T.Material=fur)=>mesh(new T.SphereGeometry(r,48,32),x,y,z,m);
 function faceColors(g:T.SphereGeometry,threshold:number){const p=g.getAttribute('position');const colors=new Float32Array(p.count*3);for(let i=0;i<p.count;i++){const x=p.getX(i),y=p.getY(i),z=p.getZ(i);const line=threshold+.32*Math.abs(x);const lower=1-T.MathUtils.smoothstep(y,line-.035,line+.035);const front=T.MathUtils.smoothstep(z,-.1,.30);const c=gold.clone().lerp(white,lower*front);colors.set([c.r,c.g,c.b],i*3)}g.setAttribute('color',new T.BufferAttribute(colors,3));return g}
 const head=mesh(faceColors(new T.SphereGeometry(1,64,48),-.14),0,1.63,0,faceMaterial);head.scale.set(.72,.55,.50);
 const profile=new T.CatmullRomCurve3([new T.Vector3(0,-.05,0),new T.Vector3(.15,-.05,0),new T.Vector3(.19,.02,0),new T.Vector3(.16,.15,0),new T.Vector3(.09,.28,0),new T.Vector3(0,.37,0)]);
 const earGeometry=new T.LatheGeometry(profile.getPoints(30).map(p=>new T.Vector2(Math.max(0,p.x),p.y)),40);
 for(const side of [-1,1]){
  const ear=mesh(earGeometry.clone(),side*.46,1.98,-.06);ear.rotation.z=side*-.19;
  const flare=mesh(faceColors(new T.SphereGeometry(1,32,24),0),side*.63,1.58,-.025,faceMaterial);flare.scale.set(.23,.115,.14);flare.rotation.z=side*.2;
  const cheek=ball(side*.46,1.47,.365,.13,blush);cheek.scale.set(1,1,.33);cheek.rotation.y=side*.6;
  const eye=ball(side*.25,1.65,.48,.052,ink);eye.scale.set(.86,1.07,.48);eye.rotation.y=side*.3;
  const brow=mesh(new T.CapsuleGeometry(.014,.08,5,10),side*.25,1.81,.453,ink);brow.rotation.z=side*-1.22;
 }
 earGeometry.dispose();
 const mouth=ball(0,1.38,.459,.14,ink);mouth.scale.set(1,.72,.23);
 const tongue=ball(0,1.365,.493,.107,new T.MeshStandardMaterial({color:'#dc8f7c',roughness:.8}));tongue.scale.set(1,.62,.20);
 const lip=new T.CatmullRomCurve3([new T.Vector3(-.14,1.43,.49),new T.Vector3(-.085,1.408,.511),new T.Vector3(0,1.43,.516),new T.Vector3(.085,1.408,.511),new T.Vector3(.14,1.43,.49)]);mesh(new T.TubeGeometry(lip,24,.013,10,false),0,0,0,ink);
 for(const x of [-.077,.077]){const tooth=mesh(new T.ConeGeometry(.023,.052,16),x,1.395,.518,cream);tooth.rotation.z=Math.PI}
}
