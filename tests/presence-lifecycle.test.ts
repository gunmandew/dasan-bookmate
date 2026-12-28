import {afterEach,expect,it,vi} from 'vitest';
import {syncRoomPresence,type Peer} from '../src/presence';
import {remoteRpc} from '../src/remote';

vi.mock('../src/remote',()=>({remoteRpc:vi.fn()}));
const rpc=vi.mocked(remoteRpc);
const pose={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:''};

function browser(){
 const windowEvents=Object.assign(new EventTarget(),{__BOOKMATE_WEB_APP_URL__:'https://example.test/exec'});
 const documentEvents=Object.assign(new EventTarget(),{hidden:false});
 const sendBeacon=vi.fn(()=>true);
 vi.stubGlobal('window',windowEvents);
 vi.stubGlobal('document',documentEvents);
 vi.stubGlobal('navigator',{sendBeacon});
 return {windowEvents,sendBeacon};
}

afterEach(()=>{
 vi.useRealTimers();
 vi.unstubAllGlobals();
 rpc.mockReset();
});

it('sends the active lease when a browser tab closes and reopens with a new lease on history restore',async()=>{
 vi.useFakeTimers();
 const {windowEvents,sendBeacon}=browser();
 rpc.mockResolvedValue([]);
 const show=vi.fn();
 const stop=syncRoomPresence(()=>pose,show);
 const first=rpc.mock.calls[0][1] as {leaseId:string};
 await vi.advanceTimersByTimeAsync(0);
 windowEvents.dispatchEvent(new Event('pagehide'));
 await vi.advanceTimersByTimeAsync(1000);
 expect(sendBeacon).toHaveBeenCalledWith(windowEvents.__BOOKMATE_WEB_APP_URL__,first.leaseId);
 expect(rpc).toHaveBeenCalledTimes(1);
 windowEvents.dispatchEvent(new Event('pageshow'));
 const next=rpc.mock.calls[1][1] as {leaseId:string};
 expect(next.leaseId).not.toBe(first.leaseId);
 stop();
 expect(rpc).toHaveBeenLastCalledWith('presence.leave',{leaseId:next.leaseId},true);
});

it('removes an expired peer even while the next room response is stalled',async()=>{
 vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});
 browser();
 const peer:Peer={...pose,id:'reader',nickname:'독자'};
 rpc.mockResolvedValueOnce([{...peer,remainingMs:1200}]).mockImplementation(()=>new Promise(()=>{}));
 const show=vi.fn();
 const stop=syncRoomPresence(()=>pose,show);
 await vi.advanceTimersByTimeAsync(800);
 expect(rpc).toHaveBeenCalledTimes(2);
 expect(show).toHaveBeenLastCalledWith([expect.objectContaining({id:'reader'})]);
 await vi.advanceTimersByTimeAsync(400);
 expect(show).toHaveBeenLastCalledWith([]);
 stop();
});

it('reduces presence requests when the room is empty and returns to the faster interval when a peer arrives',async()=>{
 vi.useFakeTimers({toFake:['setTimeout','clearTimeout','performance']});
 browser();
 const peer:Peer={...pose,id:'reader',nickname:'독자'};
 rpc.mockResolvedValueOnce([]).mockResolvedValue([{...peer,remainingMs:10000}]);
 const stop=syncRoomPresence(()=>pose,vi.fn());
 await vi.advanceTimersByTimeAsync(1500);
 expect(rpc).toHaveBeenCalledTimes(1);
 await vi.advanceTimersByTimeAsync(700);
 expect(rpc).toHaveBeenCalledTimes(2);
 await vi.advanceTimersByTimeAsync(750);
 expect(rpc).toHaveBeenCalledTimes(3);
 stop();
});
