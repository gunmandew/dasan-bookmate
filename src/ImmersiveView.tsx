import {useState,type RefObject} from 'react';
import {BookOpen,Volume2,VolumeX,Settings2,HelpCircle,Plus,Minus,Armchair,Play,Square,LogOut,Menu,X,NotebookPen,MessageCircle,Clock3,ArrowUp,ArrowDown,ArrowLeft,ArrowRight,Library,Leaf,RotateCcw} from 'lucide-react';
import {clock,type Point,type Seat,type Station} from './core';
import {SITE} from './content';
export type ViewPanel='board'|'guest'|'records'|'profile'|'settings'|'help'|'seats'|'recover'|'export';
type Props={host:RefObject<HTMLDivElement|null>;twoD:boolean;ready:boolean;blocked:boolean;nickname:string;color:string;seat:Seat|null;near:Seat|null;station:Station|null;position:Point;reading:boolean;recover:boolean;seconds:number;muted:boolean;onPanel:(panel:ViewPanel)=>void;onInteract:()=>void;onStart:()=>void;onStop:()=>void;onStand:()=>void;onSound:()=>void;onZoom:(delta:number)=>void;onResetCamera:()=>void;onTouch:(x:number,z:number)=>void};
export function ImmersiveView(p:Props){
 const [menu,setMenu]=useState(false);
 return <main className={`world-view ${p.seat?'has-seat':''}`} inert={p.blocked}>
  <div className="world-canvas" ref={p.host} style={{display:p.twoD?'none':undefined}}/>
  {!p.ready&&!p.twoD&&<div className="world-loading"><BookOpen size={36} strokeWidth={1}/><span>로딩 중…</span></div>}
  <header className="world-identity"><h1>{SITE.title}</h1></header>
  <div className="world-actions"><button aria-label={p.muted?'환경음 켜기':'환경음 끄기'} onClick={p.onSound}>{p.muted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button><button aria-label="환경 설정" onClick={()=>p.onPanel('settings')}><Settings2 size={19}/></button><button className="world-avatar" aria-label="프로필 설정" onClick={()=>p.onPanel('profile')}><span style={{borderBottomColor:p.color}}>ᴥ</span></button></div>
  {p.twoD&&<section className="world-2d"><Library size={56} strokeWidth={1}/><h2>조용한 2D 서재</h2><div className="world-2d-links"><button onClick={()=>p.onPanel('seats')}><Armchair/>자리 선택</button><button onClick={()=>p.onPanel('board')}><NotebookPen/>{SITE.menus.board}</button><button onClick={()=>p.onPanel('guest')}><MessageCircle/>{SITE.menus.guest}</button><button onClick={()=>p.onPanel('records')}><Clock3/>{SITE.menus.records}</button></div></section>}
  {!p.twoD&&<div className="world-zoom"><button aria-label="화면 확대" onClick={()=>p.onZoom(.1)}><Plus size={17}/></button><button aria-label="화면 축소" onClick={()=>p.onZoom(-.1)}><Minus size={17}/></button><button aria-label="시점 초기화" onClick={p.onResetCamera}><RotateCcw size={15}/></button></div>}
  {!p.twoD&&<div className="world-touch" aria-label="터치 이동">{[{x:0,z:-1,name:'위로 이동',icon:ArrowUp},{x:-1,z:0,name:'왼쪽 이동',icon:ArrowLeft},{x:0,z:1,name:'아래로 이동',icon:ArrowDown},{x:1,z:0,name:'오른쪽 이동',icon:ArrowRight}].map(({x,z,name,icon:Icon})=><button key={name} aria-label={name} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);p.onTouch(x,z)}} onPointerUp={()=>p.onTouch(0,0)} onPointerCancel={()=>p.onTouch(0,0)}><Icon size={23}/></button>)}</div>}
  {p.seat&&<section className="world-reading" aria-label="착석 독서"><span className="world-seat-status">{p.seat.id}번 자리에서 {p.reading?'읽고 있어요':'쉬고 있어요'}</span><div className="world-clock" aria-label="독서 경과 시간">{clock(p.reading?p.seconds:0)}</div><button className="world-read-button" onClick={p.reading?p.onStop:p.onStart}>{p.reading?<Square size={14}/>:<Play size={14}/ >}{p.reading?'독서 종료':'독서 시작'}{!p.reading&&<kbd aria-hidden="true">Space</kbd>}</button><button className="world-stand" onClick={p.onStand}><LogOut size={14}/>일어나기<kbd>E</kbd></button></section>}
  {p.recover&&!p.seat&&<button className="world-recover" onClick={()=>p.onPanel('recover')}><Clock3 size={17}/>이전 독서 기록 확인</button>}
  {!p.seat&&(p.station||p.near)&&<button className="world-interact" onClick={p.onInteract}><kbd>E</kbd>{p.station?`${p.station.label} 열기`:`${p.near?.id}번 자리에 앉기`}<span>클릭</span></button>}
  <div className="world-controls"><span><kbd>W</kbd><kbd>A</kbd><kbd>S</kbd><kbd>D</kbd> 이동</span><i/><span><kbd>E</kbd> 살펴보기 / 앉기</span><i/><span>우클릭 드래그 · 시점</span></div>
  <div className="world-menu"><button className="world-menu-toggle" aria-label="도움 메뉴" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={19}/>:<Menu size={19}/>}</button>{menu&&<div className="world-menu-content"><button onClick={()=>{p.onPanel('help');setMenu(false)}}><HelpCircle size={16}/>조작 도움말</button><button onClick={()=>{p.onPanel('profile');setMenu(false)}}><Leaf size={16}/>닉네임 · 캐릭터</button><button onClick={()=>{p.onPanel('settings');setMenu(false)}}><Settings2 size={16}/>설정 · 2D 접근 모드</button></div>}</div>
 </main>;
}
