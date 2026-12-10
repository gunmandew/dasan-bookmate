import {afterEach,expect,it,vi} from 'vitest';
import {createSession,finishSession} from '../src/core';
import {SEED,STORAGE_KEY} from '../src/data';
import {CURRENT_MEMBER_KEY,LEGACY_OWNER_KEY,MEMBERS_KEY,memberStateKey} from '../src/repositories';
import {marathonRowProgress,seoulWeek,sortMarathonRows,weeklyReadingSeconds} from '../src/marathon';
import {localMarathonSnapshot,marathonRepository} from '../src/marathon-repository';

afterEach(()=>vi.unstubAllGlobals());
const now=Date.parse('2026-12-10T12:00:00+09:00');
function storage(){const values=new Map<string,string>();const setItem=vi.fn((key:string,value:string)=>{values.set(key,value)});vi.stubGlobal('localStorage',{getItem:(key:string)=>values.get(key)??null,setItem,removeItem:(key:string)=>values.delete(key)});return{values,setItem}}
const session=(id:string,seconds:number)=>finishSession(createSession(now-seconds*1000,id),now)!;

it('uses Seoul Monday boundaries across Sunday midnight and the year boundary',()=>{
 expect(seoulWeek(Date.parse('2026-12-06T14:59:59Z'))).toMatchObject({startDay:'2026-11-30',endDay:'2026-12-06'});
 expect(seoulWeek(Date.parse('2026-12-06T15:00:00Z'))).toMatchObject({startDay:'2026-12-07',endDay:'2026-12-13'});
 expect(seoulWeek(Date.parse('2027-01-01T00:00:00+09:00'))).toMatchObject({startDay:'2026-12-28',endDay:'2027-01-03'});
});
it('clips reading to the week and snapshot and limits active reading to the latest checkpoint',()=>{
 const monday=Date.parse('2026-12-07T00:00:00+09:00');const cutoff=monday+600000;
 const spanning=finishSession(createSession(monday-600000,'span'),cutoff+600000)!;
 expect(weeklyReadingSeconds([spanning],null,cutoff)).toBe(600);
 const active={...createSession(now-3600000,'active'),lastSeenAt:now-1800000};
 expect(weeklyReadingSeconds([],active,now,{capActiveAtCheckpoint:true})).toBe(1800);
 expect(weeklyReadingSeconds([],active,now)).toBe(3600);
 expect(weeklyReadingSeconds([],{...active,lastSeenAt:undefined},now,{capActiveAtCheckpoint:true})).toBe(0);
 expect(weeklyReadingSeconds([session('active',60)],active,now,{capActiveAtCheckpoint:true})).toBe(60);
});
it('ranks every real local student, excludes operators and foreign sessions, and returns no private member fields',()=>{
 const {values,setItem}=storage();values.set(CURRENT_MEMBER_KEY,'123');values.set(MEMBERS_KEY,JSON.stringify({a:{studentId:'123',name:'학생',nickname:'내별명',password:'secret'},b:{studentId:'456',name:'친구',nickname:'친구별명'},op:{studentId:'20250105',name:'정서림',nickname:'운영자'},invalid:{studentId:'bad',name:'오류',nickname:'오류'}}));
 values.set(memberStateKey('123'),JSON.stringify({...SEED,profile:{...SEED.profile,nickname:'현재별명',koriId:'kori-study'},sessions:[session('mine',60),{...session('foreign',9000),studentId:'456'}]}));
 values.set(memberStateKey('456'),JSON.stringify({...SEED,profile:{...SEED.profile,nickname:'친구별명'},sessions:[session('friend',120)]}));
 const snapshot=localMarathonSnapshot(now);expect(snapshot.rows.map(r=>r.seconds)).toEqual([120,60]);expect(snapshot.rows[0].id).toMatch(/^[a-f0-9]{64}$/);expect(snapshot.rows[0].isMe).toBe(false);expect(snapshot.rows[1]).toMatchObject({id:'local',isMe:true,nickname:'내별명',koriId:'kori-study'});
 expect(snapshot.rows[1].nickname).toBe('내별명');expect(JSON.stringify(snapshot)).not.toMatch(/studentId|password|secret|20250105|현재별명/);expect(setItem).not.toHaveBeenCalled();
});
it('keeps zero-time students and blank nickname name fallback, and attributes legacy reading only to its owner',()=>{
 const {values}=storage();values.set(MEMBERS_KEY,JSON.stringify({a:{studentId:'123',name:'실제이름',nickname:''},b:{studentId:'456',name:'친구',nickname:''}}));values.set(LEGACY_OWNER_KEY,'123');values.set(STORAGE_KEY,JSON.stringify({...SEED,profile:{...SEED.profile,nickname:''},sessions:[session('legacy',120)]}));
 const rows=localMarathonSnapshot(now).rows;expect(rows.map(r=>r.nickname)).toEqual(['실제이름','친구']);expect(rows.map(r=>r.seconds)).toEqual([120,0]);
});
it('compares bars with the leader and uses stable tie ordering without changing the snapshot',()=>{
 const rows=[{id:'b',nickname:'B',seconds:60,isMe:false},{id:'a',nickname:'A',seconds:120,isMe:true},{id:'c',nickname:'C',seconds:60,isMe:false}];
 expect(sortMarathonRows(rows).map(r=>r.id)).toEqual(['a','b','c']);expect(rows[0].id).toBe('b');expect(marathonRowProgress(60,120)).toBe(50);expect(marathonRowProgress(0,0)).toBe(0);
});
it('uses the authenticated remote ranking RPC without local directory reads',async()=>{
 const {setItem}=storage();let request:unknown;const result={rows:[],startDay:'2026-12-07',endDay:'2026-12-13',asOf:now};
 const runner=(success:(r:unknown)=>void=()=>{}):unknown=>({withSuccessHandler:(fn:(r:unknown)=>void)=>runner(fn),withFailureHandler:()=>runner(success),bookmate:(r:unknown)=>{request=r;success({ok:true,data:result})}});
 vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}}});vi.stubGlobal('sessionStorage',{getItem:()=> 'session-token'});
 await expect(marathonRepository.list()).resolves.toEqual(result);expect(request).toMatchObject({action:'marathon.list',token:'session-token'});expect(setItem).not.toHaveBeenCalled();
});

