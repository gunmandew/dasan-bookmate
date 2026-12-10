import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';
import {afterEach,expect,it,vi} from 'vitest';

afterEach(()=>{vi.unstubAllGlobals();vi.resetModules()});
function bridge(role:'student'|'operator'='operator',rejectInvite=false){
 const requests:{action:string;payload?:Record<string,unknown>;token?:string}[]=[];const stored=new Map<string,string>();
 const runner=(success:(value:unknown)=>void=()=>{}):unknown=>({withSuccessHandler:(fn:(value:unknown)=>void)=>runner(fn),withFailureHandler:()=>runner(success),bookmate:(request:{action:string;payload?:Record<string,unknown>;token?:string})=>{requests.push(request);success(request.action==='auth.enter'?{ok:true,data:{token:'authenticated-token',member:{studentId:'20250105',name:'운영자',nickname:'사서',role},expiresAt:1}}:rejectInvite?{ok:false,error:{code:'ALREADY_REGISTERED',message:'이미 가입한 학번이에요.'}}:{ok:true,data:{code:'one-time-invite'}})}});
 vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}},dispatchEvent:()=>{}});vi.stubGlobal('sessionStorage',{getItem:(key:string)=>stored.get(key)??null,setItem:(key:string,value:string)=>stored.set(key,value),removeItem:(key:string)=>stored.delete(key)});return{requests,stored};
}
it('forwards the first signup invitation with anonymous auth without persisting the code',async()=>{
 const {requests,stored}=bridge('student');const {remoteAuth}=await import('../src/remote');
 await remoteAuth.enter({studentId:'123',name:'학생',nickname:'친구',password:'password8',inviteCode:'first-signup-code'});
 expect(requests[0]).toMatchObject({action:'auth.enter',payload:{studentId:'123',inviteCode:'first-signup-code'}});expect(requests[0].token).toBeUndefined();expect([...stored.values()]).not.toContain('first-signup-code');
});
it('issues a student-bound invitation through the authenticated operator RPC',async()=>{
 const {requests}=bridge();const {remoteAuth}=await import('../src/remote');const {invitationRepository}=await import('../src/repositories');
 await remoteAuth.enter({studentId:'20250105',name:'운영자',nickname:'사서',password:'operator-password'});
 await expect(invitationRepository.issue('20250105',' １２３ ')).resolves.toEqual({code:'one-time-invite'});expect(requests[1]).toMatchObject({action:'invite.issue',payload:{studentId:'123'},token:'authenticated-token'});
 const before=requests.length;await expect(invitationRepository.issue('20250105','wrong')).rejects.toThrow('학번');expect(requests).toHaveLength(before);
});
it('surfaces server issuance errors and prevents student-side issuing',async()=>{
 bridge('operator',true);const {remoteAuth}=await import('../src/remote');const {invitationRepository}=await import('../src/repositories');await remoteAuth.enter({studentId:'20250105',name:'운영자',nickname:'사서',password:'operator-password'});await expect(invitationRepository.issue('20250105','123')).rejects.toThrow('이미 가입한 학번');
 await expect(invitationRepository.issue('123','456')).rejects.toThrow('운영자만');
});
it('shows a first-signup-only optional invitation field on remote entry and keeps local entry unchanged',async()=>{
 bridge();const {MemberEntry}=await import('../src/MemberEntry');const remote=renderToStaticMarkup(createElement(MemberEntry,{onEnter:async()=>{}}));expect(remote).toContain('초대 코드');expect(remote).toContain('가입 명단의 학번으로 처음 입장하면 계정이 만들어져요.');expect(remote).toContain('처음 가입할 때만 입력');
 vi.stubGlobal('window',{});const local=renderToStaticMarkup(createElement(MemberEntry,{onEnter:async()=>{}}));expect(local).not.toContain('초대 코드');
});
