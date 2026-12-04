import {describe,it,expect} from 'vitest';
import {move, canMove, elapsedSeconds, seoulDay, sanitizeCell, parseState, createSession, finishSession, SEATS,secondsOnDay,nearbyStation,STATIONS} from '../src/core';
describe('movement',()=>{
 it('blocks walls and table interiors but allows the central aisle',()=>{expect(canMove({x:0,z:0})).toBe(true);expect(canMove({x:3.8,z:0})).toBe(false);expect(canMove({x:12.5,z:0})).toBe(false)});
 it('normalizes diagonal speed and caps delayed frames',()=>{const p=move({x:0,z:6},{x:1,z:1},1/60);expect(Math.hypot(p.x,p.z-6)).toBeCloseTo(3.2/60);expect(move({x:0,z:6},{x:1,z:0},20).x).toBeCloseTo(.16)});
 it('provides 30 distinct seat positions with reachable exits',()=>{expect(new Set(SEATS.map(s=>s.id)).size).toBe(30);for(const s of SEATS)expect(canMove(s.exit)).toBe(true)});
 it('opens spatial interaction only near its station',()=>{expect(nearbyStation({x:0,z:6.3})).toBeNull();expect(nearbyStation({x:6.7,z:2.05})?.id).toBe('guest');expect(nearbyStation({x:6.6,z:5.85})?.id).toBe('records')});
 it('has reachable station approaches outside furniture collisions',()=>{for(const s of STATIONS)expect(canMove(s.approach),s.id).toBe(true)});
});
describe('reading clock',()=>{
 it('uses wall time instead of frame ticks and never negative',()=>{expect(elapsedSeconds(1000,61000)).toBe(60);expect(elapsedSeconds(1000,0)).toBe(0)});
 it('finishes exactly once and records elapsed time',()=>{const s=createSession(1000,'s1');expect(finishSession(s,61000)).toMatchObject({seconds:60,endedAt:61000});expect(finishSession({...s,endedAt:61000},80000)).toBeNull()});
 it('groups dates in Seoul across midnight UTC',()=>expect(seoulDay(Date.UTC(2026,11,3,16))).toBe('2026-12-04'));
 it('counts only today portion of a session across Seoul midnight',()=>{expect(secondsOnDay(Date.UTC(2026,11,3,14,59),Date.UTC(2026,11,3,15,2),'2026-12-04')).toBe(120)});
});
describe('local data boundaries',()=>{
 it('recovers corrupt storage and rejects malformed collections',()=>{expect(parseState('{bad')).toBeNull();expect(parseState('{"version":1,"posts":42}')).toBeNull()});
 it('keeps formula-like content as literal export text',()=>{expect(sanitizeCell('=1+1')).toBe("'=1+1");expect(sanitizeCell('  @SUM(A1)')).toBe("'  @SUM(A1)");expect(sanitizeCell('책 이야기')).toBe('책 이야기')});
});
