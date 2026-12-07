import {it,expect} from 'vitest';
import {orbitCamera,cameraMovement,cameraPosition,canMove} from '../src/core';
it('rotates camera around character and clamps vertical angles',()=>{const a=orbitCamera({yaw:0,pitch:.6},200,-10000);expect(a.yaw).not.toBe(0);expect(a.pitch).toBeLessThanOrEqual(1.25);expect(orbitCamera(a,0,10000).pitch).toBeGreaterThanOrEqual(.25)});
it('keeps keyboard movement aligned after a quarter camera turn',()=>{expect(cameraMovement({x:0,z:-1},Math.PI/2).x).toBeCloseTo(-1);expect(cameraMovement({x:0,z:-1},Math.PI/2).z).toBeCloseTo(0)});
it('allows the expanded floor edges but blocks shelves and off-floor positions',()=>{expect(canMove({x:15.7,z:18})).toBe(true);expect(canMove({x:0,z:18.6})).toBe(true);expect(canMove({x:16.5,z:0})).toBe(false);expect(canMove({x:0,z:19.3})).toBe(false);expect(canMove({x:-8.5,z:0})).toBe(false)});
it('preserves orbit direction and distance at floor corners',()=>{const p=cameraPosition({x:12.15,z:14.7},{yaw:Math.PI/4,pitch:.55});expect(Math.atan2(p.x-12.15,p.z-14.7)).toBeCloseTo(Math.PI/4);expect(Math.hypot(p.x-12.15,p.z-14.7)).toBeGreaterThan(8)});
