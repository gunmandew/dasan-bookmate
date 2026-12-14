import * as T from 'three';
import {pickMemoPreview} from './memo-preview';
import type {Post} from './data';
import {normalizeGoalHours,type MarathonRow} from './marathon';
import {clock,STATIONS} from './core';
import type {SiteSettings} from './operator';

export type FrontBoardContent={posts:Post[];memoPosts?:Post[];rankingRows?:MarathonRow[];rankingLoaded?:boolean;nickname:string;seconds:number;goalHours:number;site?:SiteSettings;cohortTitle?:string};
function lines(c:CanvasRenderingContext2D,text:string,x:number,y:number,width:number,lineHeight:number,max=2){
 let line='',row=0;for(const char of text.replace(/\s+/g,' ')){if(c.measureText(line+char).width>width){c.fillText(row===max-1?line.slice(0,-1)+'…':line,x,y+row*lineHeight);line='';row++;if(row>=max)return}line+=char}if(line)c.fillText(line,x,y+row*lineHeight);
}
export class FrontBoards{
 private surfaces:{id:string;canvas:HTMLCanvasElement;texture:T.CanvasTexture;plane:T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>}[]=[];private keys:string[]=[];private memoSeed=crypto.randomUUID();
 constructor(scene:T.Scene){for(const id of ['board','memos','marathon']){const station=STATIONS.find(s=>s.id===id)!;const canvas=document.createElement('canvas');canvas.width=id==='marathon'?900:1600;canvas.height=id==='marathon'?1180:960;const texture=new T.CanvasTexture(canvas);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
 const width=station.width-.35;
 const plane=new T.Mesh(new T.PlaneGeometry(width,3.15),new T.MeshBasicMaterial({map:texture,toneMapped:false}));plane.rotation.y=station.rotation;plane.position.set(station.x+Math.sin(station.rotation)*.18,2.85,station.z+Math.cos(station.rotation)*.18);scene.add(plane);this.surfaces.push({id,canvas,texture,plane})}}
 update(content:FrontBoardContent){
 const fontReady=document.fonts?.check('400 16px Pretendard','도서관')&&document.fonts?.check('700 16px Pretendard','도서관');
 const memos=pickMemoPreview(content.memoPosts??content.posts,undefined,this.memoSeed);
 const keys=[JSON.stringify([fontReady,content.posts,content.site?.menus.board,content.cohortTitle]),JSON.stringify([fontReady,memos,content.site?.menus.memos]),JSON.stringify([fontReady,content.nickname,content.seconds,content.goalHours,content.site?.menus.marathon,content.rankingRows,content.rankingLoaded])];
 this.surfaces.forEach(({id,canvas,texture},i)=>{if(keys[i]===this.keys[i])return;this.keys[i]=keys[i];const c=canvas.getContext('2d')!;if(id==='marathon'){this.drawHall(c,content);texture.needsUpdate=true;return}c.fillStyle=id==='board'?'#3c5245':'#b48b59';c.fillRect(0,0,1600,960);
 c.fillStyle=id==='board'?'#e7d9b5':'#493f2f';c.font='24px "Pretendard","Malgun Gothic",sans-serif';lines(c,id==='board'?content.cohortTitle||'DASAN BOOKMATE':id==='memos'?'NOTES FROM OUR BOOKS':'READING MARATHON',80,75,1440,28,1);c.font='bold 66px "Pretendard","Malgun Gothic",sans-serif';
 const hallLabel=content.site?.menus.marathon;lines(c,id==='board'?content.site?.menus.board||'게시판':id==='memos'?content.site?.menus.memos||'책 속 메모':hallLabel&&hallLabel!=='독서마라톤'?hallLabel:'명예의 전당',80,165,1440,70,1);
 if(id==='board'){
 const posts=[...content.posts.filter(p=>p.type==='notice'),...content.posts.filter(p=>p.type!=='notice'&&p.type!=='memo').sort((a,b)=>b.createdAt-a.createdAt)].filter(p=>p.owner!=='sample').slice(0,3);
 if(!posts.length){c.fillStyle='#eadcbb';c.font='36px "Pretendard","Malgun Gothic",sans-serif';c.fillText('아직 게시글이 없어요.',80,350)}
 for(const [index,p]of posts.entries()){const y=225+index*211;c.fillStyle='#f4ecd8';c.fillRect(65,y,1470,185);c.fillStyle='#916e46';c.font='24px "Pretendard","Malgun Gothic",sans-serif';c.fillText(p.type==='notice'||p.type==='prompt'?'공지':`${p.week}주차 · ${p.type==='mission'?'미션':'인증'}`,95,y+42);c.fillStyle='#384e3e';c.font='bold 38px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.title,95,y+100,1390,42,1);c.font='26px "Pretendard","Malgun Gothic",sans-serif';c.fillStyle='#69735c';lines(c,p.body,95,y+150,1390,30,1)}
 c.fillStyle='#decda7';c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 게시판 열기',80,925);
 }else if(id==='memos'){
 if(!memos.length){c.fillStyle='#f5e8b7';c.fillRect(390,290,820,430);c.fillStyle='#65583b';c.font='38px "Pretendard","Malgun Gothic",sans-serif';c.fillText('책에서 만난 생각을',470,430);c.fillText('이곳에 모아 보세요.',470,490);c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('책상 위 메모지를 눌러 남길 수 있어요.',470,600)}
 for(const [index,p]of memos.entries()){const x=70+index%3*490,y=225+Math.floor(index/3)*320;c.fillStyle=['#f5e7a5','#e7e8c3','#edcfaf','#e5dfb4','#edd9a6','#e2dcca'][index];c.fillRect(x,y,460,292);c.fillStyle='#9c684e';c.fillRect(x+212,y+14,36,12);c.fillStyle='#524d36';c.font='bold 32px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.bookTitle||p.title,x+24,y+62,412,38,1);c.font='28px "Pretendard","Malgun Gothic",sans-serif';lines(c,p.body,x+24,y+116,412,36,3);c.fillStyle='#7b7051';c.font='24px "Pretendard","Malgun Gothic",sans-serif';lines(c,`${p.author}${p.pageNumber!==undefined?` · ${p.pageNumber}쪽`:''}`,x+24,y+263,412,28,1)}
 c.fillStyle='#493f2f';c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 책 속 메모 열기',80,925);
 }texture.needsUpdate=true});
 }
 private drawHall(c:CanvasRenderingContext2D,content:FrontBoardContent){
  c.fillStyle='#e9dfc3';c.fillRect(0,0,900,1180);c.fillStyle='#68705a';c.font='22px "Pretendard","Malgun Gothic",sans-serif';c.fillText('READING MARATHON',50,55);
  const title=content.site?.menus.marathon;c.fillStyle='#3f543e';c.font='bold 54px "Pretendard","Malgun Gothic",sans-serif';lines(c,title&&title!=='독서마라톤'?title:'명예의 전당',50,130,800,58,1);
  c.font='28px "Pretendard","Malgun Gothic",sans-serif';lines(c,`${content.nickname} · 나의 이번 주`,50,205,800,34,1);c.font='bold 68px "Pretendard","Malgun Gothic",sans-serif';c.fillText(clock(content.seconds),50,290);
  const goalHours=normalizeGoalHours(content.goalHours),ratio=Math.min(1,Math.max(0,content.seconds)/(goalHours*3600));c.font='26px "Pretendard","Malgun Gothic",sans-serif';c.fillText(`목표 ${goalHours}시간`,50,340);c.fillStyle='#c4c9ab';c.fillRect(50,365,800,18);c.fillStyle='#537451';c.fillRect(50,365,800*ratio,18);
  c.fillStyle='#3f543e';c.font='bold 30px "Pretendard","Malgun Gothic",sans-serif';c.fillText('이번 주 TOP 5',50,452);
  const rows=[...(content.rankingRows??[])].filter(row=>Number.isFinite(row.seconds)&&row.seconds>=0).sort((a,b)=>b.seconds-a.seconds||a.id.localeCompare(b.id)).slice(0,5),leader=Math.max(1,rows[0]?.seconds??0);
  if(!content.rankingLoaded){c.font='25px "Pretendard","Malgun Gothic",sans-serif';lines(c,'가까이에서 순위를 확인해 주세요.',50,565,800,36,2)}
  else if(!rows.length){c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.fillText('아직 독서 기록이 없어요.',50,565)}
  else for(const [index,row]of rows.entries()){const y=490+index*113;c.fillStyle=row.isMe?'#d1dfc3':'#f4edda';c.fillRect(40,y,820,101);c.fillStyle='#9b7b45';c.beginPath();c.arc(87,y+35,23,0,Math.PI*2);c.fill();c.fillStyle='#fff8e8';c.font='bold 25px "Pretendard","Malgun Gothic",sans-serif';c.textAlign='center';c.fillText(String(index+1),87,y+44);c.textAlign='left';c.fillStyle='#3f543e';c.font='30px "Pretendard","Malgun Gothic",sans-serif';lines(c,row.nickname,130,y+42,450,34,1);c.font='27px "Pretendard","Malgun Gothic",sans-serif';c.textAlign='right';c.fillText(clock(row.seconds),830,y+42);c.textAlign='left';c.fillStyle='#d8ddcb';c.fillRect(130,y+70,700,10);c.fillStyle='#789263';c.fillRect(130,y+70,700*Math.min(1,row.seconds/leader),10)}
  c.fillStyle='#68705a';c.font='24px "Pretendard","Malgun Gothic",sans-serif';c.fillText('가까이 다가가 E · 명예의 전당 열기',50,1140);
 }
 invalidate(){this.keys=[]}
 dispose(){for(const {texture,plane}of this.surfaces){texture.dispose();plane.geometry.dispose();plane.material.dispose();plane.removeFromParent()}this.surfaces=[]}
}
