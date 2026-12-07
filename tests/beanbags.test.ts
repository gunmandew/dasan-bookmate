import {describe,it,expect} from 'vitest';
import * as core from '../src/core';

describe('foreground beanbag reading places',()=>{
 it('adds four beanbags while retaining all 24 table chairs',()=>{
  expect(core.BEANBAGS).toHaveLength(4);
  expect(core.BEANBAGS.map(s=>s.id)).toEqual(['beanbag-1','beanbag-2','beanbag-3','beanbag-4']);
  expect(core.BEANBAGS.map(s=>s.x)).toEqual([-5.6,-2,2,5.6]);
  expect(core.BEANBAGS.every(s=>s.kind==='beanbag'&&s.z===12.8)).toBe(true);
  expect(core.SEATS).toHaveLength(24);
  expect(core.ALL_SEATS).toHaveLength(28);
  expect(new Set(core.ALL_SEATS.map(s=>s.id)).size).toBe(28);
 });
 it('keeps every exit reachable and blocks walking through the beanbags',()=>{
  expect(core.BEANBAGS).toBeDefined();
  for(const seat of core.BEANBAGS){
   expect(seat.exit).toEqual({x:seat.x,z:seat.z+1.8});
   expect(core.canMove(seat.exit),seat.id).toBe(true);
   expect(core.canMove(seat),seat.id).toBe(false);
   expect(core.canMove({x:seat.x+.75,z:seat.z}),seat.id).toBe(false);
   expect(seat.exit.z).toBeLessThan(core.ROOM.front);
  }
  for(const seat of core.SEATS)expect(core.canMove(seat.exit),seat.id).toBe(true);
 });
 it('starts in the foreground aisle with a walkable route to beanbag exits',()=>{
  expect(core.SPAWN).toEqual({x:0,z:10.5});
  expect(core.canMove(core.SPAWN)).toBe(true);
  for(let z=10.5;z<=14.6;z+=.1)expect(core.canMove({x:0,z})).toBe(true);
  for(let x=-5.6;x<=5.6;x+=.1)expect(core.canMove({x,z:14.6})).toBe(true);
 });
});
