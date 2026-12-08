import {expect,it} from 'vitest';
import {BEANBAG_POSE as pose} from '../src/beanbag-pose';
it('supports the head above the back cushion instead of behind the beanbag',()=>{
 const c=Math.cos(pose.bodyRotationX),s=Math.sin(pose.bodyRotationX);
 const head={y:pose.bodyY+1.63*c,z:pose.bodyZ+1.63*s};
 const lowerHead=head.y-Math.hypot(.55*c,.5*s);
 expect(head.z).toBeGreaterThan(-.85);expect(head.z).toBeLessThan(-.3);
 expect(lowerHead).toBeGreaterThan(1.0);expect(lowerHead).toBeLessThan(1.18);
});
it('lays the feet on the front cushion with horizontal legs',()=>{
 const c=Math.cos(pose.bodyRotationX),s=Math.sin(pose.bodyRotationX);
 const footY=pose.bodyY+.19*c-pose.legZ*s;
 const footZ=pose.bodyZ+.19*s+pose.legZ*c;
 const seatSurface=.36+.24*Math.sqrt(1-(.2/.87)**2-((footZ-.31)/.72)**2);
 expect(pose.bodyRotationX+pose.legRotationX).toBeCloseTo(-Math.PI/2);
 expect(footZ).toBeGreaterThan(.4);expect(footZ).toBeLessThan(.9);
 expect(footY-.16).toBeGreaterThanOrEqual(seatSurface-.02);
 expect(footY-.16).toBeLessThanOrEqual(seatSurface+.07);
});
