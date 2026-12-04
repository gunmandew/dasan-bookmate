import {seoulDay,secondsOnDay,type Session} from './core';
export const GOAL_HOURS=[1,3,5,10];
export function normalizeGoalHours(value:unknown){return typeof value==='number'&&GOAL_HOURS.includes(value)?value:5}
export function weeklyMarathon(sessions:Session[],active:Session|null,now:number,hours:number){
 const today=seoulDay(now);const weekday=new Date(`${today}T00:00:00Z`).getUTCDay();
 const start=Date.parse(`${today}T00:00:00+09:00`)-((weekday+6)%7)*86400000;
 const all=active?[...sessions,{...active,endedAt:now}]:sessions;
 const daily=Array.from({length:7},(_,i)=>{const day=seoulDay(start+i*86400000);return all.reduce((n,s)=>n+secondsOnDay(s.startedAt,Math.min(s.endedAt??s.startedAt,now),day),0)});
 const seconds=daily.reduce((a,b)=>a+b,0);const goalSeconds=normalizeGoalHours(hours)*3600;
 return{seconds,days:daily.filter(n=>n>0).length,percent:Math.min(100,seconds/goalSeconds*100),goalSeconds,startDay:seoulDay(start),endDay:seoulDay(start+6*86400000)};
}
export type MarathonRow={id:string;nickname:string;seconds:number;example:boolean};
export function marathonRanking(nickname:string,seconds:number):MarathonRow[]{return[
 {id:'sample-1',nickname:'느린산책',seconds:9600,example:true},
 {id:'sample-2',nickname:'달빛서가',seconds:6600,example:true},
 {id:'sample-3',nickname:'초록책갈피',seconds:2700,example:true},
 {id:'local',nickname,seconds:Math.max(0,seconds),example:false}
].sort((a,b)=>b.seconds-a.seconds||a.id.localeCompare(b.id))}
