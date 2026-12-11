import {MobileJoystick} from './MobileJoystick';
import {KoriAvatar} from './KoriAvatar';
import {useState,type RefObject} from 'react';
import {BookOpen,Flag,Volume2,VolumeX,Settings2,HelpCircle,Plus,Minus,Armchair,Play,Square,LogOut,Menu,X,NotebookPen,MessageCircle,Clock3,Library,Leaf,RotateCcw} from 'lucide-react';
import {clock,type Point,type Seat,type Station} from './core';

import type {SiteSettings} from './operator';
export type ViewPanel='board'|'marathon'|'guest'|'records'|'profile'|'settings'|'help'|'seats'|'recover'|'operator'|'memos'|'desk';
type Props={host:RefObject<HTMLDivElement|null>;twoD:boolean;ready:boolean;blocked:boolean;nickname:string;color:string;koriId?:string;seat:Seat|null;near:Seat|null;station:Station|null;position:Point;reading:boolean;recover:boolean;seconds:number;muted:boolean;soundBusy:boolean;site:SiteSettings;operatorEnabled:boolean;controlsPaused:boolean;onPanel:(panel:ViewPanel)=>void;onInteract:()=>void;onStart:()=>void;onStop:()=>void;onStand:()=>void;onSound:()=>void;onZoom:(delta:number)=>void;onResetCamera:()=>void;onTouch:(x:number,z:number)=>void};
export function ImmersiveView(p:Props){
 const [menu,setMenu]=useState(false);
 return <main className={`world-view ${p.seat?'has-seat':''}`} inert={p.blocked}>
  <div className="world-canvas" ref={p.host} style={{display:p.twoD?'none':undefined}}/>
  {!p.ready&&!p.twoD&&<div className="world-loading"><BookOpen size={36} strokeWidth={1}/><span>로딩 중…</span></div>}
  <header className="world-identity"><h1>{p.site.title}</h1></header>
  <div className="world-actions"><button disabled={p.soundBusy} aria-busy={p.soundBusy} title="벽난로와 빗소리" aria-label={p.muted?'환경음 켜기':'환경음 끄기'} onClick={p.onSound}>{p.muted?<VolumeX size={19}/>:<Volume2 size={19}/>}</button><button aria-label="환경 설정" onClick={()=>p.onPanel('settings')}><Settings2 size={19}/></button><button className="world-avatar" aria-label="프로필 설정" onClick={()=>p.onPanel('profile')}><KoriAvatar id={p.koriId} label="내 코리 프로필"/></button></div>
  {p.twoD&&<section className="world-2d"><Library size={56} strokeWidth={1}/><h2>조용한 2D 서재</h2><div className="world-2d-links"><button onClick={()=>p.onPanel('seats')}><Armchair/>자리 선택</button><button onClick={()=>p.onPanel('board')}><NotebookPen/>{p.site.menus.board}</button><button onClick={()=>p.onPanel('memos')}><BookOpen/>{p.site.menus.memos||'책 속 메모'}</button><button onClick={()=>p.onPanel('marathon')}><Flag/>{p.site.menus.marathon}</button><button onClick={()=>p.onPanel('guest')}><MessageCircle/>{p.site.menus.guest}</button><button onClick={()=>p.onPanel('records')}><Clock3/>{p.site.menus.records}</button></div></section>}
  {!p.twoD&&<div className="world-zoom"><button aria-label="화면 확대" onClick={()=>p.onZoom(.1)}><Plus size={17}/></button><button aria-label="화면 축소" onClick={()=>p.onZoom(-.1)}><Minus size={17}/></button><button aria-label="시점 초기화" onClick={p.onResetCamera}><RotateCcw size={15}/></button></div>}
  {!p.twoD&&<MobileJoystick disabled={p.controlsPaused||p.blocked||!!p.seat} onMove={p.onTouch}/>}
  {p.seat&&<section className="world-reading" aria-label="착석 독서"><span className="world-seat-status">{p.seat.kind==='beanbag'?`빈백 ${p.seat.id.split('-')[1]}에서 ${p.reading?'누워 읽고 있어요':'쉬고 있어요'}`:`${p.seat.id}번 자리에서 ${p.reading?'읽고 있어요':'쉬고 있어요'}`}</span><div className="world-clock" aria-label="독서 경과 시간">{clock(p.reading?p.seconds:0)}</div><button className="world-read-button" onClick={p.reading?p.onStop:p.onStart}>{p.reading?<Square size={14}/>:<Play size={14}/ >}{p.reading?'독서 종료':'독서 시작'}{!p.reading&&<kbd aria-hidden="true">Space</kbd>}</button>{p.seat.kind!=='beanbag'&&<button className="world-stand" onClick={()=>p.onPanel('desk')}><NotebookPen size={14}/>메모지</button>}<button className="world-stand" onClick={p.onStand}><LogOut size={14}/>일어나기<kbd>E</kbd></button></section>}
  {p.recover&&!p.seat&&<button className="world-recover" onClick={()=>p.onPanel('recover')}><Clock3 size={17}/>이전 독서 기록 확인</button>}
  {!p.seat&&(p.station||p.near)&&<button className="world-interact" onClick={p.onInteract}><kbd>E</kbd>{p.station?`${p.site.menus[p.station.id]||p.station.label} 열기`:p.near?.kind==='beanbag'?`빈백 ${p.near.id.split('-')[1]}에 눕기`:`${p.near?.id}번 자리에 앉기`}<span>클릭</span></button>}
  {p.site.footer&&<div className="world-controls world-footer-copy">{p.site.footer}</div>}
  <div className="world-menu"><button className="world-menu-toggle" aria-label="도움 메뉴" aria-expanded={menu} onClick={()=>setMenu(!menu)}>{menu?<X size={19}/>:<Menu size={19}/>}</button>{menu&&<div className="world-menu-content">{p.operatorEnabled&&<button onClick={()=>{p.onPanel('operator');setMenu(false)}}><Settings2 size={16}/>운영자 페이지</button>}<button onClick={()=>{p.onPanel('help');setMenu(false)}}><HelpCircle size={16}/>조작 도움말</button><button onClick={()=>{p.onPanel('profile');setMenu(false)}}><Leaf size={16}/>닉네임 · 캐릭터</button><button onClick={()=>{p.onPanel('settings');setMenu(false)}}><Settings2 size={16}/>설정 · 2D 접근 모드</button></div>}</div>
 </main>;
}
