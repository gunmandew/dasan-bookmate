import {describe,it,expect} from 'vitest';
import {createBookmateBackend,createMemoryHost,passwordCrypto} from '../apps-script/backend';
const crypto={password:(p:string,s:string)=>passwordCrypto.hash(p+s),hash:passwordCrypto.hash};
const photo={mime:'image/png',base64:'iVBORw0KGgo='};
function fixture(){const host=createMemoryHost({crypto,now:()=>Date.parse('2026-12-10T03:00:00Z')});const api=createBookmateBackend(host);api.setup_({name:'Owner',password:'owner-password'});const rpc=(action:string,payload:any={},token?:string)=>api.bookmate({action,payload,token}) as any;const op=rpc('auth.enter',{studentId:'20250105',name:'Owner',password:'owner-password'}).data;const enter=(studentId:string,name:string)=>rpc('auth.enter',{studentId,name,password:'student-password',inviteCode:rpc('invite.issue',{studentId},op.token).data.code}).data;const a=enter('123','Alice'),b=enter('456','Bob');const state={version:1,profile:{color:'#344d81'},sessions:[],active:null};const post={id:'p1',owner:'local',type:'reading',week:1,title:'Title',body:'Body',createdAt:1};const save=(put:any[],rev=0,remove:any[]=[],token=a.token,personal=state)=>rpc('library.save',{personal,expectedRevision:rev,posts:{put,remove}},token);return{host,rpc,a,b,save,post,state}}
describe('private weekly post photos',()=>{
 it('restores attachments on public operator posts for a fresh visitor',()=>{
  const {rpc,a,save,post}=fixture();
  const op=rpc('auth.enter',{studentId:'20250105',name:'Owner',password:'owner-password'}).data;
  const student=save([{...post,photoUpload:photo}],0,[],a.token).data.state.posts[0];
  const uploaded=save([
   {...post,id:'operator-public',publicNotice:true,photoUpload:photo},
   {...post,id:'operator-private',publicNotice:false,photoUpload:photo}
  ],0,[],op.token).data.state.posts;
  const publicId=uploaded.find((p:any)=>p.id==='operator-public').photoId;
  const privateId=uploaded.find((p:any)=>p.id==='operator-private').photoId;
  const visitor=rpc('visitor.library').data.posts;
  expect(visitor.find((p:any)=>p.id==='operator-public').photoId).toBe(publicId);
  expect(visitor.find((p:any)=>p.id===student.id).photoId).toBeUndefined();
  expect(rpc('visitor.photo',{id:publicId}).data).toEqual(photo);
  expect(rpc('visitor.photo',{id:privateId}).ok).toBe(false);
  expect(rpc('visitor.photo',{id:student.photoId}).ok).toBe(false);
 });
 it('includes completed operator reading in the weekly ranking',()=>{
  const {rpc,save,state}=fixture();
  const op=rpc('auth.enter',{studentId:'20250105',name:'Owner',password:'owner-password'}).data;
  const start=Date.parse('2026-12-07T03:00:00Z');
  const session={id:'operator-session',startedAt:start,endedAt:start+120000,seconds:120,day:'2026-12-07'};
  expect(save([],0,[],op.token,{...state,sessions:[session]} as any).ok).toBe(true);
  expect(rpc('marathon.list',{},op.token).data.rows[0]).toMatchObject({id:'local',seconds:120,isMe:true});
  expect(rpc('visitor.marathon').data.rows[0]).toEqual({id:'1',nickname:'독자 1',seconds:120,isMe:false});
 });
 it('saves only private IDs, preserves on text edits, and removes explicitly after commit',()=>{const {host,rpc,a,save,post}=fixture();const result=save([{...post,photoUpload:photo}]);expect(result.ok).toBe(true);const row=result.data.state.posts[0];expect(row.photoId).toMatch(/^photo-/);expect(row).not.toHaveProperty('photoUpload');expect(rpc('photo.get',{id:row.photoId}).ok).toBe(false);expect(rpc('photo.get',{id:row.photoId},a.token).ok).toBe(true);expect(save([{...post,revision:1,body:'New'}],1).data.state.posts[0].photoId).toBe(row.photoId);expect(save([{...post,revision:2,clearPhoto:true}],2).ok).toBe(true);expect(host.files.size).toBe(0);expect(rpc('photo.get',{id:row.photoId},a.token).ok).toBe(false)});
 it('rejects ownership, foreign attachment, memo, malformed MIME and oversized uploads',()=>{const {save,post,b,host}=fixture();const row=save([{...post,photoUpload:photo}]).data.state.posts[0];expect(save([{...post,revision:1,photoUpload:photo}],0,[],b.token).ok).toBe(false);for(const item of [{...post,id:'p2',photoId:row.photoId},{...post,id:'p2',type:'memo',pageNumber:1,photoUpload:photo},{...post,id:'p2',photoUpload:{...photo,mime:'image/jpeg'}},{...post,id:'p2',photoUpload:{...photo,base64:'bad!'}},{...post,id:'p2',photoUpload:{...photo,base64:'A'.repeat(1398108)}}])expect(save([item],1).ok).toBe(false);expect(host.files.size).toBe(1)});
 it('rolls back uploads and preserves old photo and metadata when commit fails',()=>{const {host,save,post}=fixture();const row=save([{...post,photoUpload:photo}]).data.state.posts[0];const write=host.write;host.write=()=>{throw Error('disk failure')};expect(save([{...post,revision:1,photoUpload:photo}],1).ok).toBe(false);expect(host.files.size).toBe(1);expect(host.files.has(row.photoId)).toBe(true);expect(host.inspect()!.posts[0].photoId).toBe(row.photoId);host.write=write;expect(save([],1,[{id:'p1',revision:1}]).ok).toBe(true);expect(host.files.size).toBe(0)});
 it('rolls back an uploaded photo when a later row fails validation',()=>{const {host,save,post}=fixture();expect(save([{...post,photoUpload:photo},{...post,id:'p2',body:''}]).ok).toBe(false);expect(host.files.size).toBe(0);expect(host.inspect()!.posts).toEqual([])});
 it('retries private file cleanup after a committed replacement and read RPCs never write',()=>{const {host,rpc,a,save,post}=fixture();const row=save([{...post,photoUpload:photo}]).data.state.posts[0];const remove=host.deletePhoto;host.deletePhoto=()=>{throw Error('drive down')};const replaced=save([{...post,revision:1,photoUpload:photo}],1);expect(replaced.ok).toBe(true);expect(replaced.data.state.posts[0].photoId).not.toBe(row.photoId);expect(host.files.size).toBe(2);const write=host.write;host.write=()=>{throw Error('readonly wrote')};expect(rpc('photo.get',{id:row.photoId},a.token).ok).toBe(false);expect(rpc('photo.get',{id:replaced.data.state.posts[0].photoId},a.token).ok).toBe(true);host.write=write;host.deletePhoto=remove;expect(rpc('member.update',{nickname:'New nickname'},a.token).ok).toBe(true);expect(host.files.size).toBe(1)});
 it('returns current guest nickname without rewriting stored rows',()=>{const {rpc,a,host,state}=fixture();expect(rpc('library.save',{personal:state,expectedRevision:0,guestbook:{put:[{id:'g',owner:'local',body:'Hello'}]}},a.token).ok).toBe(true);expect(rpc('member.update',{nickname:'Changed'},a.token).ok).toBe(true);const before=JSON.stringify(host.inspect());expect(rpc('library.shared',{},a.token).data.guestbook[0].author).toBe('Changed');expect(rpc('library.load',{},a.token).data.state.guestbook[0].author).toBe('Changed');expect(JSON.stringify(host.inspect())).toBe(before);expect(host.inspect()!.guestbook[0].author).toBe('Alice')});
 it('lists anonymous weekly marathon totals without writing or leaking identity',()=>{const {host,rpc,a,save,state}=fixture();const start=Date.parse('2026-12-07T03:00:00Z');expect(save([],0,[],a.token,{...state,sessions:[{id:'s',startedAt:start,endedAt:start+60000,seconds:60,day:'2026-12-07'}],active:{id:'a',startedAt:start+60000,endedAt:null,lastSeenAt:start+90000,seconds:0,day:'2026-12-07'}} as any).ok).toBe(true);const before=JSON.stringify(host.inspect());host.write=()=>{throw Error('read wrote')};const result=rpc('marathon.list',{},a.token);expect(result.ok).toBe(true);expect(result.data.startDay).toBe('2026-12-07');expect(result.data.endDay).toBe('2026-12-13');expect(result.data.rows[0]).toMatchObject({id:'local',nickname:'Alice',seconds:90,isMe:true});expect(result.data.rows[1]).toMatchObject({nickname:'Bob',seconds:0,isMe:false});expect(result.data.rows[1].id).not.toBe('456');expect(JSON.stringify(result)).not.toContain('studentId');expect(JSON.stringify(host.inspect())).toBe(before);expect(rpc('marathon.list').ok).toBe(false)});
});
