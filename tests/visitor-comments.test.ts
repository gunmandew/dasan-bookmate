import {describe,expect,it,vi} from 'vitest';
import {createBookmateBackend,createMemoryHost,passwordCrypto} from '../apps-script/backend';

const visitorKey='aaaaaaaa-aaaa-4aaa-aaaa-aaaaaaaaaaaa';
const otherKey='bbbbbbbb-bbbb-4bbb-bbbb-bbbbbbbbbbbb';
const photo={mime:'image/png',base64:'iVBORw0KGgo='};

it('retains the production error log without exposing diagnostic stacks in the RPC response',()=>{
 const log=vi.spyOn(console,'error').mockImplementation(()=>{});
 try{
  const {visit}=setup();const result=visit('list',{postId:'private'});
  expect(result.error.code).toBe('NOT_FOUND');
  expect(log).toHaveBeenCalledWith('[bookmate 저장 오류]','NOT_FOUND',expect.any(String));
  expect(result.error).not.toHaveProperty('stack');
 }finally{log.mockRestore()}
});
function setup(){
 const host=createMemoryHost({crypto:{password:(p,s)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash}});
 const api=createBookmateBackend(host);api.setup_({name:'Private Owner Name',nickname:'운영자',password:'owner-password'});
 const rpc=(action:string,payload:Record<string,unknown>={},token?:string)=>api.bookmate({action,payload,token}) as any;
 const op=rpc('auth.enter',{studentId:'20250105',name:'Private Owner Name',password:'owner-password'}).data;
 const member=rpc('auth.enter',{studentId:'12345',name:'Private Student Name',nickname:'책친구',password:'student-password'}).data;
 const db=host.inspect()!;
 db.posts.push(...['public','private','memo','sample'].map(id=>({id,owner:id==='sample'?'sample':'local',ownerId:'12345',author:'Private Student Name',revision:1,type:id==='memo'?'memo' as const:'reading' as const,publicNotice:id!=='private',title:id,body:'본문',week:1,createdAt:1})));
 host.write(db);
 const visit=(action:string,payload:Record<string,unknown>={},key=visitorKey)=>rpc('visitor.comments.'+action,{visitorKey:key,nickname:'방문 독자',...payload});
 return{api,host,rpc,visit,op,member};
}
describe('public visitor comments',()=>{
 it('reads member replies and adds text/photo replies without authentication or leaking identities',()=>{
  const {rpc,visit,member}=setup();
  expect(rpc('comments.add',{postId:'public',body:'회원 댓글',requestId:'member'},member.token).ok).toBe(true);
  const added=visit('add',{postId:'public',body:'방문 댓글',photo,requestId:'visitor'});
  expect(added.ok).toBe(true);expect(added.data.visitorOwned).toBe(true);
  const rows=visit('list',{postId:'public'}).data;
  expect(rows.map((c:any)=>c.body)).toEqual(['회원 댓글','방문 댓글']);
  expect(rows[0]).toMatchObject({author:'책친구',visitorOwned:false});
  expect(rows[1].author).toBe('방문 독자 · 방문자');
  expect(JSON.stringify(rows)).not.toMatch(/12345|studentId|authorId|passwordHash|Private Student Name|visitorKey/);
  expect(visit('list',{postId:'public'},otherKey).data.every((c:any)=>!c.visitorOwned)).toBe(true);
  expect(rpc('visitor.photo',{id:added.data.photoId}).data).toEqual(photo);
  expect(rpc('comments.list',{postId:'public'},member.token).data).toHaveLength(2);
 });
 it('rejects guessed private, deleted, sample and memo parent IDs before reading or adding',()=>{
  const {rpc,visit,member}=setup();
  const c=rpc('comments.add',{postId:'private',body:'비공개 댓글',photo,requestId:'private'},member.token).data;
  for(const postId of ['private','missing','sample','memo']){
   expect(visit('list',{postId}).ok).toBe(false);
   expect(visit('add',{postId,body:'bad',requestId:postId}).ok).toBe(false);
  }
  expect(rpc('visitor.photo',{id:c.photoId}).ok).toBe(false);
  expect(rpc('comments.list',{postId:'private'},member.token).data[0].body).toBe('비공개 댓글');
  expect(rpc('photo.get',{id:c.photoId},member.token).data).toEqual(photo);
  expect(rpc('comments.list',{postId:'private'}).error.code).toBe('AUTH_EXPIRED');
 });
 it('rechecks visibility after publication and blocks replies and photos when a post becomes private',()=>{
  const {host,rpc,visit}=setup();const c=visit('add',{postId:'public',body:'공개 댓글',photo,requestId:'1'}).data;
  const db=host.inspect()!;db.posts.find(p=>p.id==='public')!.publicNotice=false;host.write(db);
  expect(visit('list',{postId:'public'}).error.code).toBe('NOT_FOUND');
  expect(visit('remove',{id:c.id}).error.code).toBe('NOT_FOUND');
  expect(rpc('visitor.photo',{id:c.photoId}).error.code).toBe('NOT_FOUND');
 });
 it('keeps archives readable and forbids writes, deletion, and unsupported visitor actions',()=>{
  const {host,rpc,visit}=setup();const c=visit('add',{postId:'public',body:'hello',requestId:'1'}).data;
  const db=host.inspect()!;db.settings.cohorts[0].archived=true;host.write(db);
  expect(visit('list',{postId:'public'}).data).toHaveLength(1);
  expect(visit('add',{postId:'public',body:'new',requestId:'2'}).error.code).toBe('ARCHIVED');
  expect(visit('remove',{id:c.id}).error.code).toBe('ARCHIVED');
  expect(rpc('visitor.comments.removeForPost',{visitorKey,postId:'public'}).error.code).toBe('UNKNOWN_ACTION');
 });
 it('allows only the browser owner or authenticated operator to remove a reply',()=>{
  const {visit,rpc,op,host}=setup();const c=visit('add',{postId:'public',body:'hello',photo,requestId:'1'}).data;
  expect(visit('remove',{id:c.id},otherKey).error.code).toBe('FORBIDDEN');
  expect(visit('remove',{id:c.id,authorId:'forged'}).ok).toBe(true);
  expect(host.files.size).toBe(0);
  const c2=visit('add',{postId:'public',body:'moderate',requestId:'2'}).data;
  expect(rpc('comments.remove',{id:c2.id},op.token).ok).toBe(true);
 });
 it('deduplicates retries, scopes request IDs by visitor, and never resurrects deleted replies',()=>{
  const {visit}=setup();const request={postId:'public',body:'hello',photo,requestId:'same'};
  const first=visit('add',request).data;
  expect(visit('add',request).data.id).toBe(first.id);
  expect(visit('add',{...request,body:'changed'}).error.code).toBe('CONFLICT');
  expect(visit('add',request,otherKey).data.id).not.toBe(first.id);
  expect(visit('list',{postId:'public'}).data).toHaveLength(2);
  visit('remove',{id:first.id});expect(visit('add',request).error.code).toBe('CONFLICT');
 });
 it('validates identity/content/images and rolls back uploaded files on persistence failure',()=>{
  const {host,visit}=setup();
  expect(visit('add',{postId:'public',body:'',requestId:'empty'}).error.code).toBe('VALIDATION');
  expect(visit('add',{postId:'public',body:'x'.repeat(2001),requestId:'long'}).error.code).toBe('VALIDATION');
  expect(visit('list',{postId:'public',visitorKey:'invalid'}).error.code).toBe('VALIDATION');
  expect(visit('add',{postId:'public',body:'bad image',photo:{...photo,mime:'image/jpeg'},requestId:'mime'}).error.code).toBe('VALIDATION');
  const write=host.write;host.write=()=>{throw Error('failure')};
  expect(visit('add',{postId:'public',body:'photo',photo,requestId:'rollback'}).error.code).toBe('INTERNAL');
  host.write=write;expect(host.files.size).toBe(0);expect(visit('list',{postId:'public'}).data).toEqual([]);
 });
 it('performs reads without Sheet writes and throttles visitor writes',()=>{
  const {host,visit}=setup();let writes=0;const write=host.write;host.write=db=>{writes++;write(db)};
  expect(visit('list',{postId:'public'}).ok).toBe(true);expect(writes).toBe(0);
  for(let n=0;n<30;n++)expect(visit('add',{postId:'public',body:'reply',requestId:String(n)}).ok).toBe(true);
  expect(visit('add',{postId:'public',body:'reply',requestId:'over'}).error.code).toBe('THROTTLED');
 });
});

it('preserves existing completed sessions including patched metadata and appends only new IDs',()=>{
 const {host,rpc,member}=setup();
 const session={id:'old',studentId:'12345',startedAt:1,endedAt:1000,seconds:1,day:'2026-12-09',pageReached:42,bookTitle:'원본'};
 const db=host.inspect()!;db.personal.push({studentId:'12345',revision:1,state:{version:1,profile:{nickname:'책친구',color:'#344d81'},posts:[],guestbook:[],sessions:[session],active:null}});host.write(db);
 const fresh={...session,id:'new',bookTitle:'신규'};
 const result=rpc('library.save',{expectedRevision:1,personal:{version:1,profile:{studentId:'12345'},sessions:[{...session,pageReached:10,bookTitle:'오래된 클라이언트'},fresh],active:{...session,endedAt:null}}},member.token);
 expect(result.ok).toBe(true);expect(result.data.state.sessions).toEqual([session,fresh]);expect(result.data.state.active).toBeNull();
 const again=rpc('library.save',{expectedRevision:2,personal:{version:1,profile:{studentId:'12345'},sessions:[],active:null}},member.token);
 expect(again.data.state.sessions).toEqual([session,fresh]);
});
