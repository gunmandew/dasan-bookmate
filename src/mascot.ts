import * as T from 'three';
import {TessellateModifier} from 'three/addons/modifiers/TessellateModifier.js';
import {mergeVertices} from 'three/addons/utils/BufferGeometryUtils.js';
// Rebuilt from the supplied front/side/back plush reference. Skin and wings stay fixed.
export function buildMascot(root:T.Group,fur:T.Material,coat:T.Material){
 const cream=new T.MeshStandardMaterial({color:'#fff6e8',roughness:.78});const ink=new T.MeshStandardMaterial({color:'#513729',roughness:.8});const blush=new T.MeshStandardMaterial({color:'#eaa38c',roughness:.8});
 const mesh=(geometry:T.BufferGeometry,x:number,y:number,z:number,material:T.Material=fur,parent:T.Group=root)=>{const m=new T.Mesh(geometry,material);m.position.set(x,y,z);m.castShadow=true;parent.add(m);return m};
 const ball=(x:number,y:number,z:number,r:number,mat:T.Material=fur,parent:T.Group=root)=>mesh(new T.SphereGeometry(r,32,24),x,y,z,mat,parent);
 const roundedShape=(shape:T.Shape,depth:number,bevel:number)=>new T.ExtrudeGeometry(shape,{depth,bevelEnabled:true,bevelSegments:5,steps:1,bevelSize:bevel,bevelThickness:bevel,curveSegments:16});
 const jacket=new T.LatheGeometry([new T.Vector2(0,.38),new T.Vector2(.34,.38),new T.Vector2(.42,.43),new T.Vector2(.43,.58),new T.Vector2(.38,.92),new T.Vector2(.30,1.08),new T.Vector2(0,1.08)],40);mesh(jacket,0,0,0,coat);
 const head=new T.Shape();head.moveTo(-.40,1.14);head.quadraticCurveTo(-.62,1.2,-.65,1.53);head.quadraticCurveTo(-.81,1.64,-.83,1.72);head.quadraticCurveTo(-.86,1.78,-.61,1.76);head.lineTo(-.54,2.09);head.quadraticCurveTo(-.52,2.19,-.44,2.14);head.lineTo(-.24,1.99);head.quadraticCurveTo(0,2.04,.24,1.99);head.lineTo(.44,2.14);head.quadraticCurveTo(.52,2.19,.54,2.09);head.lineTo(.61,1.76);head.quadraticCurveTo(.86,1.78,.83,1.72);head.quadraticCurveTo(.81,1.64,.65,1.53);head.quadraticCurveTo(.62,1.2,.40,1.14);head.quadraticCurveTo(0,1.02,-.40,1.14);
 const headBase=roundedShape(head,.42,.095);headBase.translate(0,0,-.21);const headDense=new TessellateModifier(.16,5).modify(headBase);headBase.dispose();const positions=headDense.getAttribute('position');
 for(let i=0;i<positions.count;i++){const x=positions.getX(i),y=positions.getY(i),z=positions.getZ(i);const bulge=.12*Math.max(0,1-(x/.9)**2)*Math.max(0,1-((y-1.6)/.7)**2);positions.setZ(i,z+(z>.2?bulge:z<-.2?-bulge:0))}headDense.deleteAttribute('normal');const smoothHead=mergeVertices(headDense);smoothHead.computeVertexNormals();headDense.dispose();mesh(smoothHead,0,0,0);
 const back=ball(0,1.62,-.13,.55);back.scale.set(1.18,.89,.6);
 const jaw=ball(0,1.32,.27,.39,cream);jaw.scale.set(1.42,.65,.48);
 const face=new T.Shape();face.moveTo(-.76,1.68);face.quadraticCurveTo(-.66,1.51,-.55,1.47);face.quadraticCurveTo(0,1.33,.55,1.47);face.quadraticCurveTo(.66,1.51,.76,1.68);face.quadraticCurveTo(.67,1.48,.59,1.28);face.quadraticCurveTo(.50,1.10,0,1.10);face.quadraticCurveTo(-.50,1.10,-.59,1.28);face.quadraticCurveTo(-.67,1.48,-.76,1.68);
 mesh(roundedShape(face,.035,.045),0,0,.40,cream);
 for(const side of [-1,1]){
  const cheek=ball(side*.46,1.43,.505,.125,blush);cheek.scale.set(1,1.05,.42);
  const eye=ball(side*.25,1.64,.46,.052,ink);eye.scale.set(.85,1.05,.5);
  const brow=mesh(new T.CapsuleGeometry(.014,.075,4,8),side*.25,1.78,.455,ink);brow.rotation.z=side*-1.22;
 }
 const mouth=ball(0,1.39,.51,.145,ink);mouth.scale.set(1,.72,.25);
 const tongue=ball(0,1.375,.545,.113,new T.MeshStandardMaterial({color:'#dc8f7c',roughness:.9}));tongue.scale.set(1,.65,.22);
 const smileCurve=new T.CatmullRomCurve3([new T.Vector3(-.145,1.43,.547),new T.Vector3(-.09,1.405,.562),new T.Vector3(0,1.43,.564),new T.Vector3(.09,1.405,.562),new T.Vector3(.145,1.43,.547)]);mesh(new T.TubeGeometry(smileCurve,24,.014,8,false),0,0,0,ink);
 for(const x of [-.085,.085]){const tooth=mesh(new T.ConeGeometry(.025,.058,12),x,1.395,.566,cream);tooth.rotation.z=Math.PI}
 const band=(y:number,r:number,thickness:number,mat:T.Material)=>{const m=mesh(new T.TorusGeometry(r,thickness,8,40),0,y,0,mat);m.rotation.x=Math.PI/2;return m};
 band(1.035,.29,.035,cream);band(1.005,.30,.017,coat);band(.422,.396,.022,cream);band(.465,.409,.014,cream);
 mesh(new T.BoxGeometry(.022,.51,.02),-.035,.72,.404,cream);
 for(const y of [.52,.72,.92]){const button=ball(.015,y,.423,.037,cream);button.scale.z=.4}
 const canvas=document.createElement('canvas');canvas.width=256;canvas.height=256;const ctx=canvas.getContext('2d')!;ctx.fillStyle='#fff8eb';ctx.font='bold 200px sans-serif';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('K',128,140);const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;
 mesh(new T.PlaneGeometry(.24,.29),.23,.82,.37,new T.MeshBasicMaterial({map:texture,transparent:true,depthWrite:false,side:T.DoubleSide}));
 const arms:T.Group[]=[];
 for(const side of [-1,1]){const arm=new T.Group();arm.position.set(side*.34,.96,0);arm.rotation.z=side*.65;root.add(arm);arms.push(arm);mesh(new T.CapsuleGeometry(.145,.20,6,16),0,-.13,0,cream,arm);for(const y of [-.285,-.325]){const cuff=mesh(new T.TorusGeometry(.135,.018,8,24),0,y,0,coat,arm);cuff.rotation.x=Math.PI/2}const hand=ball(0,-.385,.015,.145,fur,arm);hand.scale.y=1.1}
 const legs:T.Mesh[]=[];for(const side of [-1,1]){const leg=mesh(new T.CapsuleGeometry(.16,.19,6,20),side*.20,.19,.015);legs.push(leg)}
 const wing=new T.Shape();wing.moveTo(.25,.98);wing.quadraticCurveTo(.42,1.18,.57,1.00);wing.quadraticCurveTo(.74,.84,.81,.63);wing.quadraticCurveTo(.63,.75,.58,.57);wing.quadraticCurveTo(.46,.70,.36,.54);wing.quadraticCurveTo(.37,.82,.25,.98);
 const wingGeo=roundedShape(wing,.06,.035);for(const side of [-1,1]){const m=mesh(wingGeo.clone(),0,0,-.35);m.scale.x=side;m.rotation.y=side*.12}wingGeo.dispose();
 const tailCurve=new T.CatmullRomCurve3([new T.Vector3(0,.47,-.24),new T.Vector3(0,.34,-.52),new T.Vector3(.04,.36,-.80)]);mesh(new T.TubeGeometry(tailCurve,24,.11,16,false),0,0,0);
 const tip=mesh(new T.ConeGeometry(.12,.30,24),.075,.41,-.87);tip.rotation.x=-Math.PI*.63;
 for(const z of [-.48,-.66])mesh(new T.ConeGeometry(.045,.12,12),0,.46,z);
 const bookCover=new T.MeshStandardMaterial({color:'#7f3a32',roughness:1});const book=new T.Group();book.position.set(0,.82,.48);for(const side of [-1,1]){const cover=mesh(new T.BoxGeometry(.32,.04,.41),side*.15,-.03,0,bookCover,book);cover.rotation.z=side*.2;const page=mesh(new T.BoxGeometry(.29,.04,.38),side*.15,.005,0,cream,book);page.rotation.z=side*.2}root.add(book);book.visible=false;
 return {book,legs,arms};
}

