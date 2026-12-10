import * as T from 'three';
import type {Post} from './data';
import {normalizeGoalHours} from './marathon';
import {clock,STATIONS} from './core';
import type {SiteSettings} from './operator';

export type FrontBoardContent={posts:Post[];memoPosts?:Post[];nickname:string;seconds:number;goalHours:number;site?:SiteSettings;cohortTitle?:string};
function lines(c:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,lineHeight:number,max=2){
 let line='',row=0;for(const char of text.replace(/\s+/g,' ')){if(c.measureText(line+char).width>width){c.fillText(row===max-1?line.slice(0,-1)+'…':line,x,y+row*lineHeight);line='';row++;if(row>=max)return}line+=char}if(line)c.fillText(line,x,y+row*lineHeight);
}
export class FrontBoards{
 private surfaces:{id:string;canvas:HTMLCanvasElement;texture:T.CanvasTexture;plane:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>}[]=[];private keys:string[]=[];
 constructor(scene:T.Scene){for(const id of ['board','memos','marathon']){const station=STATIONS.find(s=>s.id===id)!;const canvas=document.createElement('canvas');canvas.width=1600;canvas.height=960;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const width=id==='board'?5.25:id==='memos'?4.3:2.65,height=id==='marathon'?1.6:3.15;
 const plane=new T.Mesh(new T.PlaneGeometry(width,height),new T.MeshBasicMaterial({map:texture,toneMapped:false,depthTest:id!=='marathon'}));plane.renderOrder=id==='marathon'?2:0;plane.rotation.y=station.rotation;plane.position.set(station.x+Math.sin(station.rotation)*.18,id==='marathon'?3.55:2.85,station.z+Math.cos(station.rotation)*.18);scene.add(plane);this.surfaces.push({id,canvas,texture,plane})}}
 update(content:FrontBoardContent){
 const fontReady=document.fonts?.check('400 16px Pretendard','도서관')&&document.fonts?.check('700 16px Pretendard','도서관');
 const memos=(content.memoPosts??content.posts).filter(p=>p.type==='memo'&&p.owner!=='sample').sort((a,b)=>b.createdAt-a.createdAt).slice(0,4);
 const keys=[JSON.stringify([fontReady,content.posts,content.site?.menus.board,content.cohortTitle]),JSON.stringify([fontReady,memos,content.site?.menus.memos]),JSON.stringify([fontReady,content.nickname,content.seconds,content.goalHours,content.site?.menus.marathon])];
 this.surfaces.forEach(({id,canvas,texture},i)=>{if(keys[i]===this.keys[i])return;this.keys[i]=keys[i];const c=canvas.getContext('2d')!;c.fillStyle=id==='board'?'#3c5245':id==='memos'?'#b48b59':'#e9dfc3';c.fillRect(0,0,1600,960);
 c.fillStyle=id==='board'?'#e7d9b5':'#493f2f';c.font='24px "Pretendard","Malgun Gothic",sans-serif';lines(c,id==='board'?content.cohortTitle||'DASAN BOOKMATE':id==='memos'?'NOTES FROM OUR BOOKS':'READING MARATHON',80,75,1440,28,1);c.font='bold 66px "Pretendard","Malgun Gothic",sans-serif';
 const hallLabel=content.site?.menus.marathon;lines(c,id==='board'?content.site?.menus.board||'게시판':id==='memos'?content.site?.menus.memos||'책 속 메모':hallLabel&&hallLabel!=='독서마라톤'?hallLabel:'명예의 전당',80,165,1440,70,1);
 if(id==='board'){
 const posts=[...content.posts.filter(p=>p.type==='notice'),...content.posts.filter(p=>p.type!=='notice'&&p.type!=='memo').sort((a,b)=>b.createdAt-a.createdAt)].filter(p=>p.owner!=='sample').slice(0,3);
 if(!posts.length){c.fillStyle='#eadcbb';c.font='36px "Pretendard","Malgun Gothic",sans-serif';c.fillText('아직 게시글이 없어요.',80,350)}
 for(const [index,p]of posts.entries()){const y=225+index*211;c.fillStyle='#f4ecd8';c.fillRect(65,y,1470,185);c.fillStyle='#916e46';c.font='24px "Pretendard","Malgun Gothic",sans-serif';c.fillText(p.type==='notice'||p.type==='prompt'?'공지':`${p.week}주차 · ${p.type==='mission'?'미션':'인증'}`,95,y+42);c.fillStyle='#384e3e';c.font='bold 38px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.title,95,y+100,1390,42,1);c.font='26px "Pretendard","Malgun Gothic",sans-serif';c.fillStyle='#69735c';lines(c,p.body,95,y+150,1390,30,1)}
 c.fillStyle='#decda7';c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 게시판 열기',80,925);
 }else if(id==='memos'){
 if(!memos.length){c.fillStyle='#f5e8b7';c.fillRect(390,290,820,430);c.fillStyle='#65583b';c.font='38px "Pretendard","Malgun Gothic",sans-serif';c.fillText('책에서 만난 생각을',470,430);c.fillText('이곳에 모아 보세요.',470,490);c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('책상 위 메모지를 눌러 남길 수 있어요.',470,600)}
 for(const [index,p]of memos.entries()){const x=70+index%2*750,y=225+Math.floor(index/2)*320;c.fillStyle=['#f5e7a5','#e7e8c3','#edcfaf','#e5dfb4'][index];c.fillRect(x,y,710,292);c.fillStyle='#9c684e';c.fillRect(x+337,y+14,36,12);c.fillStyle='#524d36';c.font='bold 32px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.bookTitle||p.title,x+30,y+62,650,38,1);c.font='28px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.quote||p.body,x+30,y+116,650,36,3);c.fillStyle='#7b7051';c.font='24px "Pretendard","Malgun Gothic",sans-serif';lines(c,`${p.author}${p.pageNumber!==undefined?` · ${p.pageNumber}쪽`:''}`,x+30,y+263,650,28,1)}
 c.fillStyle='#493f2f';c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 책 속 메모 열기',80,925);
 }else{
 const goalHours=normalizeGoalHours(content.goalHours),goal=goalHours*3600;const ratio=Math.min(1,Math.max(0,content.seconds)/goal);c.font='34px "Pretendard","Malgun Gothic",sans-serif';lines(c,`${content.nickname} · 나의 이번 주`,80,290,1440,40,1);c.font='bold 100px "Pretendard","Malgun Gothic",sans-serif';c.fillText(clock(content.seconds),80,430);c.font='32px "Pretendard","Malgun Gothic",sans-serif';c.fillText(`목표 ${goalHours}시간`,80,515);
 c.fillStyle='#c4c9ab';c.fillRect(80,565,1440,34);c.fillStyle='#537451';c.fillRect(80,565,1440*ratio,34);c.fillStyle='#68705a';c.font='32px "Pretendard","Malgun Gothic",sans-serif';c.fillText('차곡차곡 쌓이는 나의 독서 시간',80,715);c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 명예의 전당 열기',80,885);
 }texture.needsUpdate=true});
 }
 invalidate(){this.keys=[]}
 faceHall(camera:T.Camera){const hall=this.surfaces.find(surface=>surface.id==='marathon');if(hall)hall.plane.quaternion.copy(camera.quaternion)}
 dispose(){for(const {texture,plane}of this.surfaces){texture.dispose();plane.geometry.dispose();plane.material.dispose();plane.removeFromParent()}this.surfaces=[]}
}
