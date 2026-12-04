import {normalizeBookTitle,seoulDay,secondsOnDay,validPagesRead,type Session} from './core';
export function lastPageReached(sessions:Session[],title:string):number|undefined{
 const book=normalizeBookTitle(title);if(!book)return undefined;
 return sessions.filter(s=>s.endedAt!==null&&normalizeBookTitle(s.bookTitle)===book&&validPagesRead(s.pageReached)).sort((a,b)=>b.startedAt-a.startedAt)[0]?.pageReached;
}
export function readingProgress(sessions:Session[],title:string,page:number|undefined):{pageReached?:number;pagesRead?:number}{
 const previous=lastPageReached(sessions,title);
 return {pageReached:page,pagesRead:page!==undefined&&previous!==undefined&&page>=previous?page-previous:undefined};
}
export function readingGarden(sessions:Session[],active:Session|null,now:number):{day:string;seconds:number;future:boolean}[]{
 const today=seoulDay(now);const midnight=Date.parse(`${today}T00:00:00+09:00`);
 const weekday=new Date(`${today}T00:00:00Z`).getUTCDay();const first=midnight-(15*7+weekday)*86400000;
 const all=active?[...sessions,{...active,endedAt:now}]:sessions;
 return Array.from({length:112},(_,i)=>{const day=seoulDay(first+i*86400000);return{day,future:day>today,seconds:all.reduce((n,s)=>n+secondsOnDay(s.startedAt,Math.min(s.endedAt??s.startedAt,now),day),0)}});
}
