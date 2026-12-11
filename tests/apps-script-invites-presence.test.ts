import {it,expect} from 'vitest';
import {createBookmateBackend,createMemoryHost,passwordCrypto} from '../apps-script/backend';
it('returns posts written after another reader entered',()=>{
 const {rpc,enter}=fixture();
 const reader=enter('321','Reader');
 const writer=enter('123','Writer');
 expect(rpc('library.shared',{},reader.token).data.posts).toEqual([]);
 const {state}=rpc('library.load',{},writer.token).data;
 const post={id:'shared-post',type:'reading',title:'읽은 책',body:'오늘의 기록',week:1};
 expect(rpc('library.save',{personal:state,expectedRevision:0,posts:{put:[post]}},writer.token).ok).toBe(true);
 expect(rpc('library.shared',{},reader.token).data.posts[0]).toMatchObject(post);
});
it('erases account credentials while preserving anonymous records',()=>{
 const {rpc,op,enter,host}=fixture();
 const account=enter('123','Alice');
 const {state}=rpc('library.load',{},account.token).data;
 state.sessions=[{id:'finished',studentId:'123',startedAt:100,endedAt:1100,seconds:1,day:'2026-12-11'}];
 const guestbook={put:[{id:'guest',owner:'local',body:'Hello'}]};
 expect(rpc('library.save',{personal:state,expectedRevision:0,guestbook},account.token).ok).toBe(true);
 const {publicId}=rpc('operator.members',{},op.token).data.members[0];
 const target={studentId:'123',publicId};
 expect(rpc('operator.deleteMember',target,account.token).error.code).toBe('FORBIDDEN');
 expect(rpc('operator.deleteMember',target,op.token).ok).toBe(true);
 expect(rpc('auth.current',{},account.token).error.code).toBe('AUTH_EXPIRED');
 const db=host.inspect()!;
 expect(db.members.some(member=>member.studentId==='123')).toBe(false);
 expect(db.tokens.some(token=>token.studentId==='123')).toBe(false);
 expect(db.personal[0].state.sessions[0]).toMatchObject({id:'finished',seconds:1});
 expect(db.personal[0].state.sessions[0].studentId).toBeUndefined();
 expect(db.guestbook[0]).toMatchObject({author:'익명 이용자',body:'Hello'});
 expect(db.guestbook[0].ownerId).not.toBe('123');
 const replacement=enter('123','New reader');
 expect(rpc('library.load',{},replacement.token).data.state.sessions).toEqual([]);
 expect(rpc('operator.deleteMember',target,op.token).error.code).toBe('CONFLICT');
});
it('allows only operators to delete and restore a student while keeping accounts and records linked',()=>{
 const {rpc,op,enter,host}=fixture();
 const student=enter('123','Alice');
 const pose={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:''};
 expect(rpc('presence.sync',pose,student.token).ok).toBe(true);
 expect(rpc('operator.setMemberDeleted',{studentId:'123',deleted:true},student.token).error.code).toBe('FORBIDDEN');
 expect(rpc('operator.setMemberDeleted',{studentId:'20250105',deleted:true},op.token).error.code).toBe('NOT_FOUND');
 const state=rpc('library.load',{},student.token).data.state;
 state.lastBookTitle='Saved book';
 expect(rpc('library.save',{personal:state,expectedRevision:0},student.token).ok).toBe(true);
 expect(rpc('operator.setMemberDeleted',{studentId:'123',deleted:true},op.token).ok).toBe(true);
 expect(rpc('auth.current',{},student.token).ok).toBe(false);
 expect(rpc('presence.sync',pose,student.token).ok).toBe(false);
 expect(rpc('presence.sync',pose,op.token).data).toEqual([]);
 expect(rpc('auth.enter',{studentId:'123',name:'Alice',password:'password8'}).ok).toBe(false);
 expect(rpc('operator.issueReset',{studentId:'123'},op.token).ok).toBe(false);
 expect(rpc('operator.members',{},op.token).data.members[0].deletedAt).toBeDefined();
 expect(host.inspect()?.personal[0].state.lastBookTitle).toBe('Saved book');
 expect(rpc('operator.setMemberDeleted',{studentId:'123',deleted:false},op.token).ok).toBe(true);
 const restored=rpc('auth.enter',{studentId:'123',name:'Alice',password:'password8'}).data;
 expect(rpc('library.load',{},restored.token).data.state.lastBookTitle).toBe('Saved book');
});
it('can return a protected library snapshot with password login or session restore',()=>{
 const {rpc,op}=fixture();
 const settings=rpc('operator.load',{},op.token).data;
 settings.cohorts[0].participantIds=['123','98654'];
 expect(rpc('operator.save',{settings},op.token).ok).toBe(true);
 const login=rpc('auth.enter',{studentId:'123',name:'Alice',password:'password8',includeLibrary:true});
 expect(login.ok).toBe(true);
 const {member,token,library}=login.data;
 expect(library.revision).toBe(0);
 expect(library.settings.cohorts[0].participantIds).toEqual(['123']);
 expect(library.state.profile.studentId).toBe('123');
 expect(rpc('auth.current',{includeLibrary:true},token).data).toEqual({member,library});
 expect(rpc('auth.current',{includeLibrary:true}).ok).toBe(false);
});
it('assigns a new student a reusable starting coat and persists a different palette choice',()=>{
 const host=createMemoryHost({
  crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash},
  randomBytes:n=>n===1?Uint8Array.of(7):crypto.getRandomValues(new Uint8Array(n)),
 });
 const api=createBookmateBackend(host);
 api.setup_({name:'Owner',password:'owner-password'});
 const call=(action:string,payload:Record<string,unknown>={},token?:string)=>{
  const result=api.bookmate({action,payload,token});
  if(!result.ok)throw Error(result.error.message);
  return result.data;
 };
 const credentials={studentId:'123',name:'Alice',password:'password8'};
 const {token}=call('auth.enter',credentials);
 const {state,revision}=call('library.load',{},token);
 expect(state.profile.color).toBe('#8876a4');
 expect(call('library.load',{},call('auth.enter',credentials).token).state.profile.color).toBe('#8876a4');
 state.profile.color='#c8899d';
 call('library.save',{personal:state,expectedRevision:revision},token);
 expect(call('library.load',{},token).state.profile.color).toBe('#c8899d');
});
it('allows batch-approved signups and protects single-use password resets for existing students',()=>{
 const {rpc,op,host}=fixture();
 expect(rpc('operator.allowStudents',{studentIds:['123','456','123']},op.token).data).toEqual(['123','456']);
 const credentials={studentId:'123',name:'Alice',password:'password8'};
 const original=rpc('auth.enter',credentials).data;
 expect(original.member.studentId).toBe('123');
 expect(rpc('operator.members',{},original.token).error.code).toBe('FORBIDDEN');
 expect(rpc('operator.issueReset',{studentId:'123'},original.token).error.code).toBe('FORBIDDEN');
 expect(rpc('operator.issueReset',{studentId:'20250105'},op.token).ok).toBe(false);
 const old=rpc('operator.issueReset',{studentId:'123'},op.token).data.code;
 const code=rpc('operator.issueReset',{studentId:'123'},op.token).data.code;
 expect(JSON.stringify(host.inspect()?.invites)).not.toContain(code);
 const replacement={...credentials,password:'better-pass'};
 expect(rpc('auth.enter',{...replacement,resetCode:old}).ok).toBe(false);
 expect(rpc('auth.enter',{...replacement,resetCode:code}).ok).toBe(true);
 expect(rpc('auth.current',{},original.token).ok).toBe(false);
 expect(rpc('auth.enter',{...replacement,resetCode:code}).ok).toBe(false);
 expect(rpc('auth.enter',credentials).ok).toBe(false);
 expect(rpc('auth.enter',replacement).ok).toBe(true);
 expect(rpc('operator.removeAllowed',{studentId:'456'},op.token).ok).toBe(true);
 expect(rpc('auth.enter',{studentId:'456',name:'Bob',password:'password8'}).ok).toBe(true);
});
function fixture(){let now=1_000_000;const host=createMemoryHost({now:()=>now,crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}});const api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password'});const rpc=(action:string,payload:any={},token?:string)=>api.bookmate({action,payload,token}) as any;const op=rpc('auth.enter',{studentId:'20250105',name:'Owner',password:'owner-password'}).data;const invite=(studentId:string)=>rpc('invite.issue',{studentId},op.token).data?.code;const enter=(studentId:string,name:string,inviteCode=invite(studentId))=>rpc('auth.enter',{studentId,name,password:'password8',inviteCode}).data;return{api,host,rpc,op,invite,enter,now:(value:number)=>{now=value}}}
it('allows no-code signup and validates legacy invites only when supplied',()=>{const {rpc,op,invite,enter,host}=fixture();expect(rpc('auth.enter',{studentId:'321',name:'Guest',password:'password8'}).ok).toBe(true);const code=invite('123');expect(typeof code).toBe('string');expect(JSON.stringify(host.inspect())).not.toContain(code);expect(rpc('auth.enter',{studentId:'456',name:'Bob',password:'password8',inviteCode:code}).error?.code).toBe('INVITE_INVALID');const a=enter('123','Alice',code);expect(a.member.studentId).toBe('123');expect(rpc('auth.enter',{studentId:'123',name:'Alice',password:'password8'}).ok).toBe(true);expect(rpc('invite.issue',{studentId:'789'},a.token).error?.code).toBe('FORBIDDEN');expect(rpc('invite.issue',{studentId:'123'},op.token).error?.code).toBe('ALREADY_REGISTERED');expect(rpc('invite.issue',{studentId:'20250105'},op.token).ok).toBe(false);expect(host.inspect()!.invites).toHaveLength(0)});
it('expires invites and invalidates replacement codes',()=>{const {rpc,invite,now}=fixture();const old=invite('123'),replacement=invite('123');expect(rpc('auth.enter',{studentId:'123',name:'Alice',password:'password8',inviteCode:old}).error?.code).toBe('INVITE_INVALID');now(1_000_000+86400001);expect(rpc('auth.enter',{studentId:'123',name:'Alice',password:'password8',inviteCode:replacement}).error?.code).toBe('INVITE_INVALID')});
it('redacts foreign student IDs across posts, guests, comments, settings and ranking while preserving self/operator access',()=>{const {rpc,enter,op}=fixture();const a=enter('123','Alice'),b=enter('456','Bob');const personal={version:1,profile:{studentId:'123',nickname:'Alice'},sessions:[],active:null};expect(rpc('library.save',{personal,expectedRevision:0,posts:{put:[{id:'post',owner:'local',ownerId:'123',author:'Alice',week:1,type:'reading',title:'Title',body:'Text',createdAt:1}]},guestbook:{put:[{id:'guest',owner:'local',ownerId:'123',author:'Alice',body:'Hi',createdAt:1}]}},a.token).ok).toBe(true);rpc('comments.add',{postId:'post',body:'hi',requestId:'c'},a.token);const shared=rpc('library.shared',{},b.token).data;expect(shared.posts[0].ownerId).not.toBe('123');expect(shared.guestbook[0].ownerId).not.toBe('123');expect(shared.settings.cohorts[0].participantIds).toEqual([]);expect(rpc('comments.list',{postId:'post'},b.token).data[0].authorId).not.toBe('123');expect(rpc('library.shared',{},a.token).data.posts[0].ownerId).toBe('123');expect(rpc('operator.load',{},a.token).data.cohorts[0].participantIds).toEqual(['123']);expect(rpc('library.shared',{},op.token).data.posts[0].ownerId).toBe('123');expect(rpc('operator.load',{},op.token).data.cohorts[0].participantIds).toEqual(['123']);const rank=rpc('marathon.list',{},b.token).data.rows.find((r:any)=>r.nickname==='Alice');expect(rank.id).not.toBe(passwordCrypto.hash('123').slice(0,16));});
it('syncs private temporary presence with server identity, expiry, validation and no persistent writes',()=>{const {rpc,host,enter,now}=fixture();const a=enter('123','Alice'),b=enter('456','Bob');let writes=0;const write=host.write;host.write=d=>{writes++;write(d)};const p={x:1,z:2,yaw:.5,color:'#344d81',seatId:'1-1',reading:true,bookTitle:'Book',id:'forged',nickname:'Spoof',studentId:'123'};expect(rpc('presence.sync',p).error?.code).toBe('AUTH_EXPIRED');expect(rpc('presence.sync',p,a.token).data).toEqual([]);const peers=rpc('presence.sync',{...p,x:3,reading:false},b.token).data;expect(peers).toHaveLength(1);expect(peers[0]).toMatchObject({nickname:'Alice',x:1,z:2,reading:true,bookTitle:'Book'});expect(peers[0].id).not.toBe('forged');expect(peers[0].id).not.toBe('123');expect(peers[0]).not.toHaveProperty('studentId');expect(rpc('presence.sync',{...p,x:NaN},a.token).error?.code).toBe('VALIDATION');now(1_000_000+45001);expect(rpc('presence.sync',p,b.token).data).toEqual([]);expect(writes).toBe(0)});
it('uses expiring presence auth tickets without DB reads on cache hits and rejects revoked tokens',()=>{const {rpc,host,enter}=fixture();const a=enter('123','Alice');const p={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:''};let reads=0;const read=host.read;host.read=()=>{reads++;return read()};expect(rpc('presence.sync',p,a.token).ok).toBe(true);expect(reads).toBe(1);expect(rpc('presence.sync',p,a.token).ok).toBe(true);expect(reads).toBe(1);expect(rpc('auth.leave',{},a.token).ok).toBe(true);expect(rpc('presence.sync',p,a.token).error?.code).toBe('AUTH_EXPIRED')});
it('invalidates presence auth tickets on nickname and password changes and on epoch eviction',()=>{const {rpc,host,enter}=fixture();const a=enter('123','Alice'),b=enter('456','Bob');const p={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:''};rpc('presence.sync',p,a.token);rpc('member.update',{nickname:'New nickname'},a.token);rpc('presence.sync',p,a.token);expect(rpc('presence.sync',p,b.token).data[0].nickname).toBe('New nickname');const changed=rpc('auth.password',{oldPassword:'password8',newPassword:'newpass8'},a.token).data;expect(rpc('presence.sync',p,a.token).error?.code).toBe('AUTH_EXPIRED');expect(rpc('presence.sync',p,changed.token).ok).toBe(true);host.cachePut('bookmate-presence-epoch','replacement-epoch',60);let reads=0;const read=host.read;host.read=()=>{reads++;return read()};expect(rpc('presence.sync',p,changed.token).ok).toBe(true);expect(reads).toBe(1)});

it('suppresses idle book titles and invalidates cached presence authentication after owner password recovery',()=>{const {api,rpc,enter}=fixture();const a=enter('123','Alice'),b=enter('456','Bob');const p={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:'Private idle book'};rpc('presence.sync',p,a.token);expect(rpc('presence.sync',p,b.token).data[0].bookTitle).toBe('');api.resetPassword_('123','recovered8');expect(rpc('presence.sync',p,a.token).error?.code).toBe('AUTH_EXPIRED')});
it('bounds auth tickets to session expiry and reauthenticates after a short ticket expires',()=>{const {host,rpc,enter,now}=fixture();const a=enter('123','Alice');const db=host.inspect()!;db.tokens.find(t=>t.studentId==='123')!.expiresAt=1_001_000;host.write(db);const p={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:''};expect(rpc('presence.sync',p,a.token).ok).toBe(true);now(1_001_001);expect(rpc('presence.sync',p,a.token).error?.code).toBe('AUTH_EXPIRED')});
it('does not let rejected unauthenticated mutations invalidate presence auth cache epochs',()=>{const {rpc,host,enter}=fixture();const a=enter('123','Alice'),p={x:1,z:2,yaw:0,color:'#344d81',seatId:null,reading:false,bookTitle:''};rpc('presence.sync',p,a.token);const epoch=host.cacheGet('bookmate-presence-epoch');expect(rpc('auth.leave').error?.code).toBe('AUTH_EXPIRED');expect(host.cacheGet('bookmate-presence-epoch')).toBe(epoch);expect(rpc('auth.password',{oldPassword:'wrong888',newPassword:'newpass8'},a.token).error?.code).toBe('AUTH_INVALID');expect(host.cacheGet('bookmate-presence-epoch')).toBe(epoch)});
it('uses private entropy for opaque IDs even for legacy authors without account rows',()=>{const {host,rpc,enter}=fixture();const a=enter('123','Alice');const db=host.inspect()!;db.posts.push({id:'legacy',owner:'local',ownerId:'999',author:'Legacy',week:1,type:'reading',title:'Title',body:'Text',createdAt:1,revision:1});host.write(db);const foreign=rpc('library.shared',{},a.token).data.posts[0].ownerId;expect(foreign).not.toBe('999');expect(foreign).not.toBe(passwordCrypto.hash('legacy-public:'+db.members[0].publicId+':999').slice(0,32))});
