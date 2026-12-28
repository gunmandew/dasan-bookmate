import {afterEach,expect,it,vi} from 'vitest';
import {createBookmateBackend,createMemoryHost,passwordCrypto,type Request} from '../apps-script/backend';
function inviteTestMember(api: ReturnType<typeof createBookmateBackend>, studentId: string) {
  const auth = api.bookmate({action:'auth.enter',payload:{studentId:'20250105',name:'Owner',password:'owner-password-123'}});
  if (!auth.ok) throw Error(auth.error.message);
  const invite = api.bookmate({action:'invite.issue',token:auth.data.token,payload:{studentId}});
  if (!invite.ok) throw Error(invite.error.message);
  return invite.data.code as string;
}
afterEach(()=>{vi.unstubAllGlobals();vi.resetModules()});
it('restores only opted-in logins after the tab closes and clears them on logout',async()=>{
 const host=createMemoryHost({crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}});
 const api=createBookmateBackend(host);
 api.setup_({name:'Owner',password:'owner-password-123'});
 const runner=(success:(value:any)=>void=()=>{}):any=>({
  withSuccessHandler:(fn:any)=>runner(fn),withFailureHandler:()=>runner(success),
  bookmate:(request:Request)=>success(api.bookmate(request)),
 });
 const storage=()=>{
  const values=new Map<string,string>();
  return {getItem:(key:string)=>values.get(key)??null,setItem:(key:string,value:string)=>values.set(key,value),removeItem:(key:string)=>values.delete(key)};
 };
 vi.stubGlobal('window',{google:{script:{run:runner()}}});
 vi.stubGlobal('localStorage',storage());
 vi.stubGlobal('sessionStorage',storage());
 const login={studentId:'123',name:'Alice',nickname:'',password:'student-password'};
 const reopen=async()=>{
  vi.resetModules();
  vi.stubGlobal('sessionStorage',storage());
  return import('../src/remote');
 };
 const client=await import('../src/remote');
 await client.enterRemoteLibrary(login);
 expect(await (await reopen()).restoreRemoteLibrary()).toBeNull();
 await (await import('../src/remote')).enterRemoteLibrary({...login,rememberMe:true});
 const restored=await reopen();
 expect((await restored.restoreRemoteLibrary())?.user.studentId).toBe('123');
 await restored.remoteAuth.leave();
 expect(await (await reopen()).restoreRemoteLibrary()).toBeNull();
});
it('retries a busy server with the same request ID without retrying ambiguous failures',async()=>{
 const requests:Request[]=[];
 const runner=(success:(value:any)=>void=()=>{}):any=>({
  withSuccessHandler:(fn:any)=>runner(fn),
  withFailureHandler:()=>runner(success),
  bookmate:(request:Request)=>{
   requests.push(request);
   const reply=requests.length===1?{ok:false,error:{code:'BUSY',message:'busy'}}:requests.length===2?{ok:true,data:'saved'}:{ok:false,error:{code:'INTERNAL',message:'failed'}};
   queueMicrotask(()=>success(reply));
  },
 });
 vi.stubGlobal('window',{google:{script:{run:runner()}}});
 const {remoteRpc}=await import('../src/remote');
 expect(await remoteRpc('visitor.post',{id:'example'},true)).toBe('saved');
 expect(requests[0]).toEqual(requests[1]);
 await expect(remoteRpc('visitor.post',{id:'another'},true)).rejects.toMatchObject({code:'INTERNAL'});
 expect(requests).toHaveLength(3);
});
it('queued stale autosave preserves pending post creation and private preference changes',async()=>{vi.resetModules();const host=createMemoryHost({randomBytes:n=>n===1?new Uint8Array(1):crypto.getRandomValues(new Uint8Array(n)),crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}});const api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password-123'});let release:(()=>void)|undefined;let hold=true;const requests:Request[]=[];const runner=(success:(value:any)=>void=()=>{},failure:(value:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn,failure),withFailureHandler:(fn:any)=>runner(success,fn),bookmate:(request:Request)=>{requests.push(request);const run=()=>success(api.bookmate(request));if(request.action==='library.save'&&hold){hold=false;release=run}else queueMicrotask(run)}});const values=new Map<string,string>();vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}},dispatchEvent:()=>{}});vi.stubGlobal('sessionStorage',{getItem:(k:string)=>values.get(k)||null,setItem:(k:string,v:string)=>values.set(k,v),removeItem:(k:string)=>values.delete(k)});const {remoteAuth,remoteLibrary}=await import('../src/remote');const member=await remoteAuth.enter({inviteCode:inviteTestMember(api,'123'),studentId:'123',name:'Alice',nickname:'',password:'student-password-123'});const initial=await remoteLibrary.load(member);const post={id:'new-post',owner:'local',ownerId:'123',author:'Alice',type:'reading' as const,week:1,title:'First',body:'Body',createdAt:1};const first=remoteLibrary.save('123',{...initial,profile:{...initial.profile,color:'#7c3545'},posts:[post]});await vi.waitFor(()=>expect(release).toBeTypeOf('function'));const second=remoteLibrary.save('123',{...initial,marathonGoalHours:10});release!();await Promise.all([first,second]);const final=host.inspect()!;expect(final.posts.map(p=>p.id)).toEqual(['new-post']);expect(final.personal[0].state.profile.color).toBe('#7c3545');expect(final.personal[0].state.marathonGoalHours).toBe(10);const saves=requests.filter(r=>r.action==='library.save');expect((saves[1].payload as any).posts.remove).toEqual([])});

it('explicit view bases preserve deliberate preference reverts and optimistic guest deletion',async()=>{vi.resetModules();const host=createMemoryHost({randomBytes:n=>n===1?new Uint8Array(1):crypto.getRandomValues(new Uint8Array(n)),crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}}),api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password-123'});let release:(()=>void)|undefined,hold=true;const runner=(success:(value:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn),withFailureHandler:()=>runner(success),bookmate:(request:Request)=>{const run=()=>success(api.bookmate(request));if(request.action==='library.save'&&hold){hold=false;release=run}else queueMicrotask(run)}});vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}},dispatchEvent:()=>{}});vi.stubGlobal('sessionStorage',{getItem:()=>null,setItem:()=>{},removeItem:()=>{}});const {remoteAuth,remoteLibrary}=await import('../src/remote');const member=await remoteAuth.enter({inviteCode:inviteTestMember(api,'123'),studentId:'123',name:'Alice',nickname:'',password:'student-password-123'});const initial=await remoteLibrary.load(member);const red={...initial,profile:{...initial.profile,color:'#7c3545'},guestbook:[{id:'optimistic-guest',owner:'local',ownerId:'123',author:'Alice',body:'Soon deleted',createdAt:1}]};const first=remoteLibrary.save('123',red,initial);await vi.waitFor(()=>expect(release).toBeTypeOf('function'));const second=remoteLibrary.save('123',initial,red);release!();await Promise.all([first,second]);expect(host.inspect()!.guestbook).toEqual([]);expect(host.inspect()!.personal[0].state.profile.color).toBe(initial.profile.color)});

it('any failed write blocks partial later saves and logout instead of silently discarding an optimistic change',async()=>{vi.resetModules();const host=createMemoryHost({randomBytes:n=>n===1?new Uint8Array(1):crypto.getRandomValues(new Uint8Array(n)),crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}}),api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password-123'});const runner=(success:(value:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn),withFailureHandler:()=>runner(success),bookmate:(request:Request)=>queueMicrotask(()=>success(api.bookmate(request)))});vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}},dispatchEvent:()=>{}});vi.stubGlobal('sessionStorage',{getItem:()=>null,setItem:()=>{},removeItem:()=>{}});const {remoteAuth,remoteLibrary}=await import('../src/remote');const member=await remoteAuth.enter({inviteCode:inviteTestMember(api,'123'),studentId:'123',name:'Alice',nickname:'',password:'student-password-123'});const initial=await remoteLibrary.load(member);const desired={...initial,guestbook:[{id:'not-saved',owner:'local',ownerId:'123',author:'Alice',body:'Draft',createdAt:1}]};const write=host.write;host.write=()=>{throw Error('simulated Sheets outage')};await expect(remoteLibrary.save('123',desired,initial)).rejects.toMatchObject({code:'INTERNAL'});host.write=write;await expect(remoteLibrary.save('123',{...desired,marathonGoalHours:10},desired)).rejects.toMatchObject({code:'CONFLICT'});await expect(remoteAuth.leave()).rejects.toMatchObject({code:'UNSAVED'});expect(host.inspect()!.guestbook).toEqual([])});

it('logout flushes all queued writes before revoking the server session',async()=>{vi.resetModules();const host=createMemoryHost({randomBytes:n=>n===1?new Uint8Array(1):crypto.getRandomValues(new Uint8Array(n)),crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}}),api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password-123'});let release:(()=>void)|undefined,hold=true;const actions:string[]=[];const runner=(success:(value:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn),withFailureHandler:()=>runner(success),bookmate:(request:Request)=>{actions.push(request.action);const run=()=>success(api.bookmate(request));if(request.action==='library.save'&&hold){hold=false;release=run}else queueMicrotask(run)}});vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}},dispatchEvent:()=>{}});vi.stubGlobal('sessionStorage',{getItem:()=>null,setItem:()=>{},removeItem:()=>{}});const {remoteAuth,remoteLibrary}=await import('../src/remote');const member=await remoteAuth.enter({inviteCode:inviteTestMember(api,'123'),studentId:'123',name:'Alice',nickname:'',password:'student-password-123'});const initial=await remoteLibrary.load(member),red={...initial,profile:{...initial.profile,color:'#7c3545'}};const first=remoteLibrary.save('123',red,initial);await vi.waitFor(()=>expect(release).toBeTypeOf('function'));const second=remoteLibrary.save('123',{...red,marathonGoalHours:10},red);const leave=remoteAuth.leave();await new Promise(resolve=>setTimeout(resolve,0));const revokedEarly=actions.includes('auth.leave');release!();await Promise.all([first,second,leave]);expect(revokedEarly).toBe(false);expect(actions.at(-1)).toBe('auth.leave');expect(host.inspect()!.personal[0].state).toMatchObject({profile:{color:'#7c3545'},marathonGoalHours:10})});

it('canonicalizes uploaded post photos so later saves never upload the same draft again',async()=>{vi.resetModules();const host=createMemoryHost({randomBytes:n=>n===1?new Uint8Array(1):crypto.getRandomValues(new Uint8Array(n)),crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}}),api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password-123'});const requests:Request[]=[];const runner=(success:(v:any)=>void=()=>{}):any=>({withSuccessHandler:(fn:any)=>runner(fn),withFailureHandler:()=>runner(success),bookmate:(request:Request)=>{requests.push(request);queueMicrotask(()=>success(api.bookmate(request)))}});vi.stubGlobal('window',{__BOOKMATE_REMOTE__:true,google:{script:{run:runner()}},dispatchEvent:()=>{}});vi.stubGlobal('sessionStorage',{getItem:()=>null,setItem:()=>{},removeItem:()=>{}});const {remoteAuth,remoteLibrary,remoteSavedPosts}=await import('../src/remote');const member=await remoteAuth.enter({inviteCode:inviteTestMember(api,'123'),studentId:'123',name:'Alice',nickname:'별명',password:'password8'}),initial=await remoteLibrary.load(member);const draft={id:'photo-post',owner:'local',ownerId:'123',author:'별명',type:'reading' as const,week:1,title:'Photo',body:'Body',createdAt:1,photoDataUrl:'data:image/png;base64,iVBORw0KGgo='};await remoteLibrary.save('123',{...initial,posts:[draft]},initial);const posts=remoteSavedPosts()!;expect(posts[0].photoId).toBeTruthy();expect(posts[0].photoDataUrl).toBeUndefined();expect(posts[0].clearPhoto).toBeUndefined();const canonical={...initial,posts};await remoteLibrary.save('123',{...canonical,marathonGoalHours:10},canonical);expect(host.files.size).toBe(1);expect(requests.filter(r=>r.action==='library.save').flatMap(r=>(r.payload as any).posts.put).filter(p=>p.photoUpload)).toHaveLength(1);await remoteLibrary.save('123',{...canonical,posts:[{...posts[0],photoId:undefined,clearPhoto:true}]},canonical);expect(host.files.size).toBe(0);expect(remoteSavedPosts()![0].photoId).toBeUndefined()});
