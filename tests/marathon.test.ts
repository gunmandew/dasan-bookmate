import {expect,it,vi} from 'vitest';
import {canMove,createSession,finishSession,nearbyStation,STATIONS} from '../src/core';
import {weeklyMarathon,marathonRanking,normalizeGoalHours} from '../src/marathon';
import {loadState,persist,SEED} from '../src/data';
it('places the narrower hall of fame beside the front posts board',()=>{
 const board=STATIONS.find(s=>s.id==='board')!;const race=STATIONS.find(s=>s.id==='marathon')!;
 expect(board.z).toBeLessThan(-7);expect(board.x).toBe(0);expect(race.x).toBeLessThan(-7);expect(race.rotation).toBe(Math.PI/2);expect(race.width).toBeLessThan(board.width);
 for(const s of [board,race]){expect(canMove(s.approach)).toBe(true);expect(nearbyStation(s.approach)?.id).toBe(s.id)}
 expect(canMove({x:0,z:-6.3})).toBe(true);
});
it('counts only the Seoul Monday week and caps sessions at now',()=>{
 const now=Date.parse('2026-12-07T00:10:00+09:00');const start=now-1200000;
 const session=finishSession(createSession(start,'boundary'),now+600000)!;
 const race=weeklyMarathon([session],null,now,1);
 expect(race.seconds).toBe(600);expect(race.days).toBe(1);expect(race.percent).toBeCloseTo(600/3600*100);expect(race.startDay).toBe('2026-12-07');
});
it('handles empty, active and completed goals without inventing activity',()=>{
 const now=Date.parse('2026-12-04T12:00:00+09:00');
 expect(weeklyMarathon([],null,now,5)).toMatchObject({seconds:0,days:0,percent:0,goalSeconds:18000});
 expect(weeklyMarathon([],createSession(now-7200000,'active'),now,1)).toMatchObject({seconds:7200,days:1,percent:100});
});
it('shows only actual personal time without synthetic leaderboard rows',()=>{
 const rows=marathonRanking('초록책갈피',12000);expect(rows).toHaveLength(1);expect(rows.filter(r=>r.example)).toHaveLength(0);
 expect(rows[0]).toMatchObject({id:'local',seconds:12000,example:false});expect(marathonRanking('나',0).find(r=>r.id==='local')?.seconds).toBe(0);
});
it('persists supported goals and safely defaults legacy or corrupt goals',()=>{
 let raw='';vi.stubGlobal('localStorage',{getItem:()=>raw,setItem:(_k:string,v:string)=>{raw=v}});
 try{persist({...structuredClone(SEED),marathonGoalHours:3});expect(loadState().marathonGoalHours).toBe(3);persist({...structuredClone(SEED),marathonGoalHours:999});expect(loadState().marathonGoalHours).toBe(5);expect(normalizeGoalHours(undefined)).toBe(5)}finally{vi.unstubAllGlobals()}
});

it('removes only legacy sample posts and guest entries while preserving real records',()=>{const saved={...structuredClone(SEED),posts:[{id:'demo',owner:'sample',author:'예시',week:1,type:'reading',title:'예시',body:'예시',createdAt:1},{id:'real',owner:'local',ownerId:'123',author:'학생',week:1,type:'reading',title:'직접 쓴 글',body:'기록',createdAt:1}],guestbook:[{id:'demo-g',owner:'sample',author:'예시',body:'예시',createdAt:1},{id:'real-g',owner:'local',author:'학생',body:'실제 인사',createdAt:1}],sessions:[{id:'real-session',startedAt:1000,endedAt:61000,seconds:60,day:'1970-01-01'}]};vi.stubGlobal('localStorage',{getItem:()=>JSON.stringify(saved)});try{const state=loadState();expect(SEED.posts).toEqual([]);expect(SEED.guestbook).toEqual([]);expect(state.posts.map(p=>p.id)).toEqual(['real']);expect(state.guestbook.map(g=>g.id)).toEqual(['real-g']);expect(state.sessions.map(s=>s.id)).toEqual(['real-session'])}finally{vi.unstubAllGlobals()}});

it('desk paper can only be used near its table or from a chair at that table',async()=>{const {canUseDeskNote,TABLES,SEATS,BEANBAGS}=await import('../src/core');const t=TABLES[0];expect(canUseDeskNote(SEATS[0].exit,SEATS[0],t)).toBe(true);expect(canUseDeskNote(SEATS[5].exit,SEATS[5],t)).toBe(false);expect(canUseDeskNote(BEANBAGS[0].exit,BEANBAGS[0],t)).toBe(false);expect(canUseDeskNote({x:t.x,z:t.z+2},null,t)).toBe(true);expect(canUseDeskNote({x:15,z:17},null,t)).toBe(false)});
