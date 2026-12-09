import * as T from 'three';
import type {Post} from './data';
import {marathonRanking,normalizeGoalHours} from './marathon';
import {clock} from './core';
import type {SiteSettings} from './operator';

export type FrontBoardContent={posts:Post[];nickname:string;seconds:number;goalHours:number;site?:SiteSettings;cohortTitle?:string};
function lines(c:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,lineHeight:number,max=2){
 let line='',row=0;for(const char of text.replace(/\s+/g,' ')){if(c.measureText(line+char).width>width){c.fillText(row===max-1?line.slice(0,-1)+'…':line,x,y+row*lineHeight);line='';row++;if(row>=max)return}line+=char}if(line)c.fillText(line,x,y+row*lineHeight);
}
export class FrontBoards{
 private surfaces:{canvas:HTMLCanvasElement;texture:T.CanvasTexture}[]=[];private keys:string[]=[];
 constructor(scene:T.Scene){for(const x of [-2.7,3]){const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=960;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const plane=new T.Mesh(new T.PlaneGeometry(5.25,3.15),new T.MeshBasicMaterial({map:texture,toneMapped:false}));plane.position.set(x,2.85,-7.26);scene.add(plane);this.surfaces.push({canvas,texture})}}
 update(content:FrontBoardContent){
 const fontReady=document.fonts?.check('400 16px Pretendard','도서관')&&document.fonts?.check('700 16px Pretendard','도서관');
 const keys=[JSON.stringify([fontReady,content.posts.map(p=>[p.id,p.title,p.body,p.week,p.type,p.createdAt]),content.site?.menus.board,content.cohortTitle]),JSON.stringify([fontReady,content.nickname,content.seconds,content.goalHours,content.site?.menus.marathon])];
 this.surfaces.forEach(({canvas,texture},i)=>{if(keys[i]===this.keys[i])return;this.keys[i]=keys[i];const c=canvas.getContext('2d')!;c.fillStyle=i?'#e9dfc3':'#3c5245';c.fillRect(0,0,1600,960);
 c.fillStyle=i?'#4a5843':'#e7d9b5';c.font='24px "Pretendard","Malgun Gothic",sans-serif';lines(c,i?'READING MARATHON':content.cohortTitle||'DASAN BOOKMATE',80,75,1440,28,1);c.font='bold 66px "Pretendard","Malgun Gothic",sans-serif';lines(c,i?content.site?.menus.marathon||'독서마라톤':content.site?.menus.board||'게시판',80,165,1440,70,1);
 if(!i){
 const posts=[...content.posts.filter(p=>p.type==='notice'),...content.posts.filter(p=>p.type!=='notice').sort((a,b)=>b.createdAt-a.createdAt)].slice(0,3);
 if(!posts.length){c.fillStyle='#eadcbb';c.font='36px "Pretendard","Malgun Gothic",sans-serif';c.fillText('아직 게시글이 없어요.',80,350)}
 for(const [index,p]of posts.entries()){const y=225+index*211;c.fillStyle='#f4ecd8';c.fillRect(65,y,1470,185);c.fillStyle='#916e46';c.font='24px "Pretendard","Malgun Gothic",sans-serif';c.fillText(p.type==='notice'||p.type==='prompt'?'공지':`${p.week}주차 · ${p.type==='mission'?'미션':'인증'}`,95,y+42);c.fillStyle='#384e3e';c.font='bold 38px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.title,95,y+100,1390,42,1);c.font='26px "Pretendard","Malgun Gothic",sans-serif';c.fillStyle='#69735c';lines(c,p.body,95,y+150,1390,30,1)}
 c.fillStyle='#decda7';c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 게시판 열기',80,925);
 }else{
 const goal=normalizeGoalHours(content.goalHours)*3600;const ratio=Math.min(1,content.seconds/goal);c.font='28px "Pretendard","Malgun Gothic",sans-serif';c.fillText(`나의 이번 주 · 목표 ${content.goalHours}시간`,80,235);c.font='bold 52px "Pretendard","Malgun Gothic",sans-serif';c.fillText(clock(content.seconds),80,300);
 c.fillStyle='#c4c9ab';c.fillRect(80,332,1440,12);c.fillStyle='#537451';c.fillRect(80,332,1440*ratio,12);
 c.fillStyle='#68705a';c.font='24px "Pretendard","Malgun Gothic",sans-serif';c.fillText('이번 주 독서 · 내 기록과 가상 예시',80,395);
 for(const [rank,row]of marathonRanking(content.nickname,content.seconds).entries()){const y=430+rank*112;c.fillStyle=row.example?'#f2ecd9':'#d3dfc4';c.fillRect(65,y,1470,100);c.fillStyle='#7d876c';c.font='28px "Pretendard","Malgun Gothic",sans-serif';c.fillText(String(rank+1),85,y+44);
 const faceX=157,faceY=y+35;c.fillStyle='#efd08b';for(const x of [-19,19]){c.beginPath();c.ellipse(faceX+x,faceY-17,8,14,x>0?.35:-.35,0,Math.PI*2);c.fill()}c.beginPath();c.ellipse(faceX,faceY,29,25,0,0,Math.PI*2);c.fill();c.fillStyle='#fff4df';c.beginPath();c.ellipse(faceX,faceY+10,27,15,0,0,Math.PI*2);c.fill();c.fillStyle='#5c4534';for(const x of [-10,10]){c.beginPath();c.arc(faceX+x,faceY-1,3,0,Math.PI*2);c.fill()}c.strokeStyle='#80583d';c.lineWidth=2;c.beginPath();c.arc(faceX,faceY+6,6,0,Math.PI);c.stroke();
 c.fillStyle='#3f543e';c.font='32px "Pretendard","Malgun Gothic",sans-serif';lines(c,`${row.nickname}${row.example?'  · 예시':'  · 나'}`,220,y+43,900,36,1);c.textAlign='right';c.fillText(clock(row.seconds),1485,y+43);c.textAlign='left';c.fillStyle='#d7ddca';c.fillRect(220,y+67,1265,9);c.fillStyle='#789263';c.fillRect(220,y+67,1265*Math.min(1,row.seconds/goal),9)}
 c.fillStyle='#68705a';c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 나의 마라톤 열기',80,925);
 }texture.needsUpdate=true});
 }
 invalidate(){this.keys=[]}
 dispose(){for(const {texture}of this.surfaces)texture.dispose()}
}
