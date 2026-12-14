import {normalizeBookTitle,seoulDay,secondsOnDay,validPagesRead,type Session} from './core';
export function lastPageReached(sessions:Session[],title:string):number|undefined{
 const book=normalizeBookTitle(title);if(!book)return undefined;
 return sessions.filter(s=>s.endedAt!==null&&normalizeBookTitle(s.bookTitle)===book&&validPagesRead(s.pageReached)).sort((a,b)=>b.startedAt-a.startedAt)[0]?.pageReached;
}
export function readingProgress(sessions:Session[],title:string,page:number|undefined):{pageReached?:number;pagesRead?:number}{
 const previous=lastPageReached(sessions,title);
 return {pageReached:page,pagesRead:page!==undefined&&previous!==undefined&&page>=previous?page-previous:undefined};
}
export type ReadingRecordChange={remove:true}|{pageReached:number|null};
export function changeReadingRecord(sessions:Session[],id:string,change:ReadingRecordChange):Session[]{
 const target=sessions.find(session=>session.id===id);
 if(!target)return sessions;
 const book=normalizeBookTitle(target.bookTitle);
 const changed=sessions.flatMap(session=>{
  if(session.id!==id)return [session];
  if('remove' in change)return [];
  return [{...session,pageReached:change.pageReached??undefined,pagesRead:undefined}];
 });
 if(!book)return changed;
 const updates=new Map<string,Session>();
 let previous:number|undefined;
 const ordered=changed.filter(session=>normalizeBookTitle(session.bookTitle)===book)
  .sort((a,b)=>a.startedAt-b.startedAt);
 for(const session of ordered){
  const page=session.pageReached;
  if(validPagesRead(page)){
   if(session.startedAt>=target.startedAt)updates.set(session.id,{
    ...session,pagesRead:previous!==undefined&&page>=previous?page-previous:undefined,
   });
   previous=page;
  }
 }
 return changed.map(session=>updates.get(session.id)??session);
}
export function readingGarden(sessions:Session[],active:Session|null,now:number):{day:string;seconds:number;future:boolean}[]{
 const today=seoulDay(now);const midnight=Date.parse(`${today}T00:00:00+09:00`);
 const weekday=new Date(`${today}T00:00:00Z`).getUTCDay();const first=midnight-(15*7+weekday)*86400000;
 const all=active?[...sessions,{...active,endedAt:now}]:sessions;
 return Array.from({length:112},(_,i)=>{const day=seoulDay(first+i*86400000);return{day,future:day>today,seconds:all.reduce((n,s)=>n+secondsOnDay(s.startedAt,Math.min(s.endedAt??s.startedAt,now),day),0)}});
}
