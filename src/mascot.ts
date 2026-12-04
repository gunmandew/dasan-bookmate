import * as T from 'three';
// User-provided mascot: fixed golden body, white muzzle, blush and small wings.
// Only this jacket material is recolored by the profile controls.
export function buildMascot(root:T.Group,fur:T.Material,coat:T.Material){
 const cream=new T.MeshStandardMaterial({color:'#fff0d9',roughness:.9});const ink=new T.MeshStandardMaterial({color:'#3b322f',roughness:1});const blush=new T.MeshStandardMaterial({color:'#f49c7c',roughness:1});
 const mesh=(geometry:T.BufferGeometry,x:number,y:number,z:number,material:T.Material=fur,parent:T.Group=root)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m};
 const ball=(x:number,y:number,z:number,r:number,mat:T.Material=fur,parent:T.Group=root)=>mesh(new T.SphereGeometry(r,16,12),x,y,z,mat,parent);
 const torso=ball(0,.68,0,.39,coat);torso.scale.set(1.05,1.15,.85);
 const head=ball(0,1.43,0,.52);head.scale.set(1.22,.94,.85);
 const jaw=ball(0,1.25,.20,.43,cream);jaw.scale.set(1.34,.56,.72);
 for(const side of [-1,1]){
  const ear=mesh(new T.ConeGeometry(.235,.43,3),side*.39,1.91,-.015);ear.rotation.z=side*-.14;ear.rotation.y=Math.PI;
  const cheek=ball(side*.49,1.28,.32,.13,blush);cheek.scale.set(1,.96,.38);
  const sideFluff=mesh(new T.ConeGeometry(.18,.33,3),side*.61,1.43,0,cream);sideFluff.rotation.z=side*-1.3;
  ball(side*.235,1.48,.417,.046,ink);const brow=mesh(new T.CapsuleGeometry(.014,.07,2,5),side*.23,1.63,.408,ink);brow.rotation.z=side*1.2;
 }
 ball(0,1.34,.49,.035,ink);
 const smile=mesh(new T.TorusGeometry(.07,.012,5,12,Math.PI),0,1.28,.491,ink);smile.rotation.z=Math.PI;
 for(const x of [-.052,.052]){const tooth=mesh(new T.ConeGeometry(.028,.058,3),x,1.25,.5,cream);tooth.rotation.z=Math.PI}
 // Ribbed collar, placket, waistband and the letter patch on the varsity jacket.
 const collar=mesh(new T.TorusGeometry(.27,.05,6,20),0,1.03,0,cream);collar.rotation.x=Math.PI/2;
 const waist=mesh(new T.TorusGeometry(.325,.035,6,20),0,.38,0,cream);waist.rotation.x=Math.PI/2;waist.scale.y=.9;
 mesh(new T.BoxGeometry(.025,.53,.025),-.035,.70,.347,cream);
 for(const y of [.49,.66,.83,.96])ball(.04,y,.356,.023,cream);
 const canvas=document.createElement('canvas');canvas.width=128;canvas.height=128;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff8e8';ctx.font='bold 100px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('K',64,70);
 const texture=new T.CanvasTexture(canvas);const patch=mesh(new T.PlaneGeometry(.18,.21),.22,.83,.345,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false}));patch.material.side=T.DoubleSide;
 const arms:T.Group[]=[];
 for(const side of [-1,1]){
  const arm=new T.Group();arm.position.set(side*.37,.91,0);arm.rotation.z=side*.18;root.add(arm);arms.push(arm);
  mesh(new T.CapsuleGeometry(.135,.24,4,8),side*.07,-.17,0,cream,arm);
  const cuff=mesh(new T.TorusGeometry(.12,.03,5,12),side*.07,-.34,0,coat,arm);cuff.rotation.x=Math.PI/2;
  ball(side*.07,-.42,.015,.14,fur,arm);
 }
 const legs:T.Mesh[]=[];for(const side of [-1,1]){const leg=mesh(new T.CapsuleGeometry(.15,.20,4,8),side*.19,.20,.025);legs.push(leg)}
 const wingShape=new T.Shape();wingShape.moveTo(.32,.91);wingShape.quadraticCurveTo(.73,1.1,.96,.73);wingShape.quadraticCurveTo(.72,.80,.70,.58);wingShape.quadraticCurveTo(.53,.73,.43,.52);wingShape.lineTo(.31,.65);wingShape.closePath();
 const wingGeo=new T.ExtrudeGeometry(wingShape,{depth:.055,bevelEnabled:false,curveSegments:5});for(const side of [-1,1]){const wing=mesh(wingGeo.clone(),0,0,-.28,fur);wing.scale.x=side}wingGeo.dispose();
 const tail=mesh(new T.TorusGeometry(.25,.105,6,14,Math.PI*1.25),.35,.47,-.38);tail.rotation.y=.9;tail.rotation.z=-.4;
 const bookCover=new T.MeshStandardMaterial({color:'#7f3a32',roughness:1});const book=new T.Group();book.position.set(0,.82,.48);for(const side of [-1,1]){const cover=mesh(new T.BoxGeometry(.32,.04,.41),side*.15,-.03,0,bookCover,book);cover.rotation.z=side*.2;const page=mesh(new T.BoxGeometry(.29,.04,.38),side*.15,.005,0,cream,book);page.rotation.z=side*.2}root.add(book);book.visible=false;
 return {book,legs,arms};
}
