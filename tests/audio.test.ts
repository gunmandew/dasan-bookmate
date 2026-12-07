import {expect,it} from 'vitest';
import {crossfadeLoop} from '../src/audio';
it('joins the end of a recording into the start without a hard loop edge',()=>{
 const source=Float32Array.from([0,1,2,3,4,5,6,7,8,9]);const loop=crossfadeLoop([source],10,.2)[0];expect(loop).toHaveLength(8);expect(loop[0]).toBe(8);expect(loop[1]).toBeCloseTo(5);expect(loop[2]).toBe(2);expect(source[0]).toBe(0);
});
it('keeps stereo channels separate and leaves tiny recordings intact',()=>{expect(crossfadeLoop([Float32Array.from([1,2]),Float32Array.from([3,4])],10,.7).map(c=>[...c])).toEqual([[1,2],[3,4]])});
