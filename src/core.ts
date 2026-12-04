export type Point={x:number;z:number};
export type Session={id:string;startedAt:number;endedAt:number|null;seconds:number;day:string;lastSeenAt?:number};
export const TABLES=[-4,4].flatMap(x=>[-4,0,4].map(z=>({x,z})));
export const SEATS=TABLES.flatMap((t,i)=>[
 ...[-.72,.72].flatMap((dx,j)=>[-1,1].map((side,k)=>({id:`${i+1}-${j*2+k+1}`,x:t.x+dx,z:t.z+side*1.32,rotation:side<0?0:Math.PI,exit:{x:t.x+dx,z:t.z+side*1.95}}))),
 {id:`${i+1}-5`,x:t.x+Math.sign(t.x)*2.05,z:t.z,rotation:t.x<0?Math.PI/2:-Math.PI/2,exit:{x:t.x+Math.sign(t.x)*2.9,z:t.z}}
]);
export type Seat=typeof SEATS[number];
export const STATIONS=[
 {id:'board',label:'공지 · 주차별 게시판',x:6.85,z:-6,approach:{x:6.65,z:-4.85}},
 {id:'guest',label:'방명록',x:7.25,z:2.05,approach:{x:6.45,z:2.05}},
 {id:'records',label:'내 독서 기록',x:6.9,z:6.1,approach:{x:6.1,z:5.85}},
] as const;
export type Station=typeof STATIONS[number];
export function nearbyStation(p:Point):Station|null{return STATIONS.find(s=>Math.hypot(s.approach.x-p.x,s.approach.z-p.z)<1.45)??null}
export function canMove(p:Point){
 if(Math.abs(p.x)>7.65||p.z< -6.8||p.z>7.1)return false;
 if(TABLES.some(t=>Math.abs(t.x-p.x)<1.78&&Math.abs(t.z-p.z)<1.02))return false;
 if(SEATS.some(s=>Math.hypot(s.x-p.x,s.z-p.z)<.5))return false;
 if(p.z< -5.8&&Math.abs(p.x)<1.8)return false;
 if(STATIONS.filter(s=>s.id!=='board').some(s=>Math.abs(s.x-p.x)<.55&&Math.abs(s.z-p.z)<.45))return false;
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
export const createSession=(now=Date.now(),id:string=crypto.randomUUID()):Session=>({id,startedAt:now,endedAt:null,seconds:0,day:seoulDay(now),lastSeenAt:now});
export const finishSession=(s:Session,now=Date.now()):Session|null=>s.endedAt!==null?null:{...s,endedAt:now,seconds:elapsedSeconds(s.startedAt,now)};
export const sanitizeCell=(v:string)=>/^\s*[=+\-@\t\r]/.test(v)?`'${v}`:v;
export function parseState(raw:string|null){try{const d=JSON.parse(raw||'null');if(!d||d.version!==1||!Array.isArray(d.posts)||!Array.isArray(d.guestbook)||!Array.isArray(d.sessions))return null;return d}catch{return null}}
export function clock(seconds:number){const s=Math.max(0,Math.floor(seconds));return [Math.floor(s/3600),Math.floor(s/60)%60,s%60].map(n=>String(n).padStart(2,'0')).join(':')}
export const dateTime=(n:number)=>new Intl.DateTimeFormat('ko-KR',{timeZone:'Asia/Seoul',month:'long',day:'numeric',hour:'2-digit',minute:'2-digit',hour12:false}).format(n);
