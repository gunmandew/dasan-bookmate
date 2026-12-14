import {SITE} from './content';
export type Point={x:number;z:number};
export type Orbit={yaw:number;pitch:number};
export const DEFAULT_ORBIT:Orbit={yaw:Math.atan2(4.7,11.3),pitch:.55};
export function orbitCamera(orbit:Orbit,dx:number,dy:number):Orbit{return{yaw:orbit.yaw-dx*.006,pitch:Math.min(1.25,Math.max(.25,orbit.pitch+dy*.005))}}
export function cameraMovement(input:Point,yaw:number):Point{return{x:input.x*Math.cos(yaw)+input.z*Math.sin(yaw),z:-input.x*Math.sin(yaw)+input.z*Math.cos(yaw)}}
export function cameraPosition(focus:Point,orbit:Orbit){const horizontal=10.5*Math.cos(orbit.pitch);return{x:focus.x+Math.sin(orbit.yaw)*horizontal,y:1+10.5*Math.sin(orbit.pitch),z:focus.z+Math.cos(orbit.yaw)*horizontal}}
export type Session={id:string;visitorNickname?:string;studentId?:string;seatId?:string;cohortId?:string;startedAt:number;endedAt:number|null;seconds:number;day:string;lastSeenAt?:number;bookTitle?:string;pagesRead?:number;pageReached?:number};
export const ROOM={left:-7.8,right:16.15,back:-6.8,front:18.7};
export const TABLES=[-4.5,4.5].flatMap(x=>[-4,1,6].map(z=>({x,z})));
export type Seat=Point&{id:string;rotation:number;exit:Point;kind?:'chair'|'beanbag'};
export const SEATS:Seat[]=TABLES.flatMap((t,i)=>[-.72,.72].flatMap((dx,j)=>[-1,1].map((side,k)=>({id:`${i+1}-${j*2+k+1}`,x:t.x+dx,z:t.z+side*1.32,rotation:side<0?0:Math.PI,exit:{x:t.x+dx,z:t.z+side*1.95}}))));
export function canUseDeskNote(position:Point,seat:Seat|null,table:Point){return seat?seat.kind!=='beanbag'&&Math.abs(seat.x-table.x)<1.6&&Math.abs(seat.z-table.z)<1.7:Math.hypot(position.x-table.x,position.z-table.z)<=3.2}
export const BEANBAGS:Seat[]=[-5.6,-2,2,5.6].map((x,i)=>({id:`beanbag-${i+1}`,kind:'beanbag',x,z:12.8,rotation:[.14,.06,-.06,-.14][i],exit:{x,z:12.8+1.8}}));
export const ALL_SEATS:Seat[]=[...SEATS,...BEANBAGS];
export const SPAWN:Point={x:0,z:10.5};
export const STATIONS=[
 {id:'board',label:SITE.menus.board,x:0,z:-7.4,rotation:0,width:5.6,depth:.4,approach:{x:0,z:-6.1}},
 {id:'marathon',label:'명예의 전당',x:-8.35,z:-4.2,rotation:Math.PI/2,width:3.5,depth:.4,approach:{x:-7,z:-4.2}},
 {id:'memos',label:SITE.menus.memos,x:5.35,z:-7.4,rotation:0,width:4.6,depth:.4,approach:{x:5.35,z:-6.2}},
 {id:'guest',label:SITE.menus.guest,x:10.8,z:1.5,rotation:-Math.PI/2,width:1.5,depth:1,approach:{x:9.8,z:1.5}},
 {id:'records',label:SITE.menus.records,x:11.7,z:10.5,rotation:-Math.PI/2,width:1.5,depth:1,approach:{x:10.7,z:10.5}},
] as const;
export type Station=typeof STATIONS[number];
export function nearbyStation(p:Point):Station|null{return STATIONS.filter(s=>Math.hypot(s.approach.x-p.x,s.approach.z-p.z)<1.45).sort((a,b)=>Math.hypot(a.approach.x-p.x,a.approach.z-p.z)-Math.hypot(b.approach.x-p.x,b.approach.z-p.z))[0]??null}
export function canMove(p:Point){
 if(p.x<ROOM.left||p.x>ROOM.right||p.z<ROOM.back||p.z>ROOM.front)return false;
 if(TABLES.some(t=>Math.abs(t.x-p.x)<1.78&&Math.abs(t.z-p.z)<1.02))return false;
 if(SEATS.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<.5))return false;
 if(BEANBAGS.some(s=>Math.hypot((s.x-p.x)/1.18,(s.z-p.z)/1.35)<1))return false;
 if(STATIONS.some(s=>{const dx=p.x-s.x,dz=p.z-s.z;const x=dx*Math.cos(s.rotation)-dz*Math.sin(s.rotation),z=dx*Math.sin(s.rotation)+dz*Math.cos(s.rotation);return Math.abs(x)<s.width/2+.12&&Math.abs(z)<s.depth/2+.12}))return false;
 return true;
}
export function move(p:Point,input:Point,dt:number):Point{
 const length=Math.hypot(input.x,input.z);if(!length)return p;
 const step=3.2*Math.min(Math.max(dt,0),.05)/Math.max(1,length);
 const next={...p};if(canMove({x:p.x+input.x*step,z:p.z}))next.x+=input.x*step;
 if(canMove({x:next.x,z:p.z+input.z*step}))next.z+=input.z*step;return next;
}
export const elapsedSeconds=(start:number,now=Date.now())=>Math.max(0,Math.floor((now-start)/1000));
export function seoulDay(time=Date.now()){return new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Seoul',year:'numeric',month:'2-digit',day:'2-digit'}).format(time)}
export function secondsOnDay(start:number,end:number,day:string){const midnight=Date.parse(`${day}T00:00:00+09:00`);return Math.max(0,Math.floor((Math.min(end,midnight+86400000)-Math.max(start,midnight))/1000))}
export const normalizeBookTitle=(value:unknown)=>typeof value==='string'?value.trim().slice(0,200)||undefined:undefined;
export const validPagesRead=(value:unknown):value is number=>typeof value==='number'&&Number.isSafeInteger(value)&&value>=0;
export function parsePagesRead(value:string):number|undefined|null{const text=value.trim();if(!text)return undefined;return /^\d+$/.test(text)&&validPagesRead(Number(text))?Number(text):null}
export const createSession=(now=Date.now(),id:string=crypto.randomUUID(),bookTitle?:string):Session=>({id,startedAt:now,endedAt:null,seconds:0,day:seoulDay(now),lastSeenAt:now,bookTitle:normalizeBookTitle(bookTitle)});
export const finishSession=(s:Session,now=Date.now(),metadata:Pick<Session,'bookTitle'|'pagesRead'|'pageReached'>={}):Session|null=>s.endedAt!==null?null:{...s,...metadata,endedAt:now,seconds:elapsedSeconds(s.startedAt,now)};
export const sanitizeCell=(v:string)=>/^\s*[=+\-@\t\r]/.test(v)?`'${v}`:v;
export function parseState(raw:string|null){try{const d=JSON.parse(raw||'null');if(!d||d.version!==1||!Array.isArray(d.posts)||!Array.isArray(d.guestbook)||!Array.isArray(d.sessions))return null;return d}catch{return null}}
export function clock(seconds:number){const s=Math.max(0,Math.floor(seconds));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')}
export const dateTime=(n:number)=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(n);
