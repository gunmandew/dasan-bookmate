import {seoulDay,secondsOnDay,type Session} from './core';
export const GOAL_HOURS=[1,3,5,10];
export function normalizeGoalHours(value:unknown){return typeof value==='number'&&GOAL_HOURS.includes(value)?value:5}
export function seoulWeek(now:number){
 const today=seoulDay(now);const weekday=new Date(`${today}T00:00:00Z`).getUTCDay();
 const start=Date.parse(`${today}T00:00:00+09:00`)-((weekday+6)%7)*86400000;
 return{start,end:start+7*86400000,startDay:seoulDay(start),endDay:seoulDay(start+6*86400000)};
}
export function weeklyReadingSeconds(sessions:Session[],active:Session|null,now:number,options:{capActiveAtCheckpoint?:boolean}={}){
 const week=seoulWeek(now);const completed=new Map(sessions.filter(s=>s.endedAt!==null).map(s=>[s.id,s]));
 const all=[...completed.values()];if(active&&!completed.has(active.id))all.push(active);
 return all.reduce((total,s)=>{
  const end=s.endedAt??(options.capActiveAtCheckpoint?(Number.isFinite(s.lastSeenAt)?s.lastSeenAt!:s.startedAt):now);
  if(!Number.isFinite(s.startedAt)||!Number.isFinite(end))return total;
  return total+Math.max(0,Math.floor((Math.min(end,now,week.end)-Math.max(s.startedAt,week.start))/1000));
 },0);
}
export function weeklyMarathon(sessions:Session[],active:Session|null,now:number,hours:number){
 const today=seoulDay(now);const weekday=new Date(`${today}T00:00:00Z`).getUTCDay();
 const start=Date.parse(`${today}T00:00:00+09:00`)-((weekday+6)%7)*86400000;
 const all=active?[...sessions,{...active,endedAt:now}]:sessions;
 const daily=Array.from({length:7},(_,i)=>{const day=seoulDay(start+i*86400000);return all.reduce((n,s)=>n+secondsOnDay(s.startedAt,Math.min(s.endedAt??s.startedAt,now),day),0)});
 const seconds=daily.reduce((a,b)=>a+b,0);const goalSeconds=normalizeGoalHours(hours)*3600;
 return{seconds,days:daily.filter(n=>n>0).length,percent:Math.min(100,seconds/goalSeconds*100),goalSeconds,startDay:seoulDay(start),endDay:seoulDay(start+6*86400000)};
}
export type MarathonRow={id:string;nickname:string;koriId?:string;seconds:number;isMe:boolean};
export type MarathonSnapshot={rows:MarathonRow[];startDay:string;endDay:string;asOf:number};
export function sortMarathonRows(rows:MarathonRow[]):MarathonRow[]{return [...rows].sort((a,b)=>b.seconds-a.seconds||a.id.localeCompare(b.id))}
export function marathonRowProgress(seconds:number,leaderSeconds:number){return leaderSeconds>0?Math.max(0,Math.min(100,seconds/leaderSeconds*100)):0}
// The room's printed board can show personal time without inventing competitors.
export function marathonRanking(nickname:string,seconds:number):(MarathonRow&{example:boolean})[]{return [{id:'local',nickname,seconds:Math.max(0,seconds),example:false,isMe:true}]}
