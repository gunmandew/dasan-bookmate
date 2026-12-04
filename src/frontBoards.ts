import * as T from 'three';
import type {Post} from './data';
import {marathonRanking,normalizeGoalHours} from './marathon';

export type FrontBoardContent={posts:Post[];nickname:string;seconds:number;goalHours:number};
const minutes=(seconds:number)=>seconds>0&&seconds<60?'1분 미만':`${Math.floor(seconds/3600)}시간 ${Math.floor(seconds%3600/60)}분`;
function lines(c:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,lineHeight:number,max=2){
 let line='',row=0;for(const char of text.replace(/\s+/g,' ')){if(c.measureText(line+char).width>width){c.fillText(row===max-1?line.slice(0,-1)+'…':line,x,y+row*lineHeight);line='';row++;if(row>=max)return}line+=char}if(line)c.fillText(line,x,y+row*lineHeight);
}
export class FrontBoards{
 private surfaces:{canvas:HTMLCanvasElement;texture:T.CanvasTexture}[]=[];private key='';
 constructor(scene:T.Scene){for(const x of [-2.7,3]){const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=960;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const plane=new T.Mesh(new T.PlaneGeometry(5.25,3.15),new T.MeshBasicMaterial({map:texture,toneMapped:false}));plane.position.set(x,2.85,-7.26);scene.add(plane);this.surfaces.push({canvas,texture})}}
 update(content:FrontBoardContent){
 const key=JSON.stringify([content.posts.map(p=>[p.id,p.title,p.body,p.week]),content.nickname,Math.floor(content.seconds/60),content.seconds>0,content.goalHours]);if(key===this.key)return;this.key=key;
 this.surfaces.forEach(({canvas,texture},i)=>{const c=canvas.getContext('2d')!;c.fillStyle=i?'#e9dfc3':'#3c5245';c.fillRect(0,0,1600,960);
 c.fillStyle=i?'#4a5843':'#e7d9b5';c.font='24px "Malgun Gothic",sans-serif';c.fillText(i?'READING MARATHON':'DASAN BOOKMATE',80,75);c.font='bold 66px "Malgun Gothic",sans-serif';c.fillText(i?'독서마라톤':'게시판',80,165);
 if(!i){
 const posts=[...content.posts.filter(p=>p.type==='notice'),...content.posts.filter(p=>p.type!=='notice').sort((a,b)=>b.createdAt-a.createdAt)].slice(0,3);
 if(!posts.length){c.fillStyle='#eadcbb';c.font='36px "Malgun Gothic",sans-serif';c.fillText('아직 게시글이 없어요.',80,350)}
 for(const [index,p]of posts.entries()){const y=225+index*211;c.fillStyle='#f4ecd8';c.fillRect(65,y,1470,185);c.fillStyle='#916e46';c.font='24px "Malgun Gothic",sans-serif';c.fillText(p.type==='notice'?'공지':`${p.week}주차 · ${p.type==='mission'?'미션':'독서 기록'}`,95,y+42);c.fillStyle='#384e3e';c.font='bold 38px "Malgun Gothic",sans-serif';lines(c,p.title,95,y+100,1390,42,1);c.font='26px "Malgun Gothic",sans-serif';c.fillStyle='#69735c';lines(c,p.body,95,y+150,1390,30,1)}
 c.fillStyle='#decda7';c.font='27px "Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 게시판 열기',80,925);
 }else{
 const goal=normalizeGoalHours(content.goalHours)*3600;const ratio=Math.min(1,content.seconds/goal);c.font='30px "Malgun Gothic",sans-serif';c.fillText(`이번 주 나의 목표 · ${content.goalHours}시간`,80,240);c.font='bold 57px "Malgun Gothic",sans-serif';c.fillText(minutes(content.seconds),80,320);
 c.fillStyle='#c4c9ab';c.fillRect(85,365,1425,16);c.fillStyle='#537451';c.fillRect(85,365,1425*ratio,16);c.beginPath();c.arc(85+1425*ratio,373,23,0,Math.PI*2);c.fillStyle='#b9874f';c.fill();
 c.fillStyle='#68705a';c.font='25px "Malgun Gothic",sans-serif';c.fillText('주간 리더보드 · 가상 참가자 포함 예시',80,465);
 for(const [rank,row]of marathonRanking(content.nickname,content.seconds).entries()){const y=520+rank*81;c.fillStyle=row.example?'#f2ecd9':'#d3dfc4';c.fillRect(65,y,1470,66);c.fillStyle='#3f543e';c.font='30px "Malgun Gothic",sans-serif';lines(c,`${rank+1}   ${row.nickname}${row.example?'  · 예시':'  · 나'}`,92,y+44,930,36,1);c.textAlign='right';c.fillText(minutes(row.seconds),1485,y+44);c.textAlign='left'}
 c.fillStyle='#68705a';c.font='27px "Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 나의 마라톤 열기',80,925);
 }texture.needsUpdate=true});
 }
 dispose(){for(const {texture}of this.surfaces)texture.dispose()}
}
