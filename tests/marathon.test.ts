import {expect,it,vi} from 'vitest';
import {canMove,createSession,finishSession,nearbyStation,STATIONS} from '../src/core';
import {weeklyMarathon,marathonRanking,normalizeGoalHours} from '../src/marathon';
import {loadState,persist,SEED} from '../src/data';
it('replaces the side board with two reachable front wall stations',()=>{
 const board=STATIONS.find(s=>s.id==='board')!;const race=STATIONS.find(s=>s.id==='marathon')!;
 expect(board.z).toBeLessThan(-7);expect(race).toBeDefined();expect(race.z).toBeLessThan(-7);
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
it('labels all synthetic leaderboard rows and keeps real time separate',()=>{
 const rows=marathonRanking('초록책갈피',12000);expect(rows).toHaveLength(4);expect(rows.filter(r=>r.example)).toHaveLength(3);
 expect(rows[0]).toMatchObject({id:'local',seconds:12000,example:false});expect(marathonRanking('나',0).find(r=>r.id==='local')?.seconds).toBe(0);
});
it('persists supported goals and safely defaults legacy or corrupt goals',()=>{
 let raw='';vi.stubGlobal('localStorage',{getItem:()=>raw,setItem:(_k:string,v:string)=>{raw=v}});
 try{persist({...structuredClone(SEED),marathonGoalHours:3});expect(loadState().marathonGoalHours).toBe(3);persist({...structuredClone(SEED),marathonGoalHours:999});expect(loadState().marathonGoalHours).toBe(5);expect(normalizeGoalHours(undefined)).toBe(5)}finally{vi.unstubAllGlobals()}
});
