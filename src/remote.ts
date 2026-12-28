import type {ReadingRecordChange} from './reading';
import type {AuthInput,Member} from './repositories';
import type {State,Post,Guest} from './data';
import type {OperatorState} from './operator';
export type RemoteMember=Member&{role:'student'|'operator'};
type Reply<T>={ok:true;data:T}|{ok:false;error:{code:string;message:string}};
type Runner={withSuccessHandler(fn:(reply:Reply<unknown>)=>void):Runner;withFailureHandler(fn:(error:unknown)=>void):Runner;bookmate(request:unknown):void};
declare global{interface Window{__BOOKMATE_REMOTE__?:boolean;__BOOKMATE_WEB_APP_URL__?:string;google?:{script:{run:Runner}}}}
const TOKEN_KEY='dasan-bookmate-remote-session-v1';let token='',member:RemoteMember|null=null,settings:OperatorState|undefined,baseline:State|undefined,revision=0;let requiresReload=false;let queue:Promise<unknown>=Promise.resolve();const writtenVersions=new Map<string,number>();
export const remoteEnabled=()=>typeof window!=='undefined'&&window.__BOOKMATE_REMOTE__===true;
export const remoteMember=()=>member;
export const remoteSettings=()=>settings;
export const remoteSavedPosts=()=>baseline?.posts;
const clone=<T,>(value:T):T=>JSON.parse(JSON.stringify(value));
function storedToken(){
 try{const current=sessionStorage.getItem(TOKEN_KEY);if(current)return current}catch{}
 try{return localStorage.getItem(TOKEN_KEY)||''}catch{return ''}
}
function setToken(value:string,rememberMe=false){
 const previous=token;
 token=value;
 try{
  if(value&&!rememberMe)sessionStorage.setItem(TOKEN_KEY,value);
  else sessionStorage.removeItem(TOKEN_KEY);
 }catch{/* Keep the session in memory when browser storage is unavailable. */}
 try{
  if(value&&rememberMe)localStorage.setItem(TOKEN_KEY,value);
  else if(value||localStorage.getItem(TOKEN_KEY)===previous)localStorage.removeItem(TOKEN_KEY);
 }catch{/* A blocked browser store cannot retain a login after closing. */}
}
function clearSession(){setToken('');member=null;settings=undefined;baseline=undefined;revision=0;requiresReload=false;writtenVersions.clear()}
export class RemoteError extends Error{constructor(public code:string,message:string){super(message);this.name='RemoteError'}}
function sendRpc<T>(action:string,payload:unknown,requestToken:string|undefined,requestId:string):Promise<T>{
 return new Promise((resolve,reject)=>{
  const runner=typeof window!=='undefined'?window.google?.script?.run:undefined;
  if(!runner){reject(new RemoteError('NO_BRIDGE','Apps Script 연결을 찾지 못했어요. 배포된 웹앱 주소로 접속해 주세요.'));return}
  let settled=false;
  const timer=setTimeout(()=>{if(!settled){settled=true;reject(new RemoteError('TIMEOUT','서버 응답이 늦어지고 있어요. 잠시 뒤 다시 시도해 주세요.'))}},60000);
  const finish=(reply:Reply<unknown>)=>{
   if(settled)return;
   settled=true;clearTimeout(timer);
   if(reply.ok){resolve(reply.data as T);return}
   if(requestToken&&requestToken===(token||storedToken())&&['AUTH_EXPIRED','UNAUTHORIZED'].includes(reply.error.code)){
    clearSession();window.dispatchEvent(new Event('bookmate-session-expired'));
   }
   reject(new RemoteError(reply.error.code,reply.error.message));
  };
  try{runner.withSuccessHandler(finish).withFailureHandler(()=>finish({ok:false,error:{code:'NETWORK',message:'서버와 연결하지 못했어요. 입력한 내용은 유지됩니다.'}})).bookmate({action,payload,token:requestToken,requestId})}
  catch{finish({ok:false,error:{code:'NETWORK',message:'서버와 연결하지 못했어요. 다시 시도해 주세요.'}})}
 });
}
export async function remoteRpc<T>(action:string,payload:unknown={},anonymous=false):Promise<T>{
 const requestToken=anonymous?undefined:token||storedToken(),requestId=crypto.randomUUID();
 const retryLimit=action.startsWith('presence.')||action.startsWith('visitor.presence')?0:2;
 for(let attempt=0;;attempt++){
  try{return await sendRpc<T>(action,payload,requestToken,requestId)}
  catch(error){
   if(!(error instanceof RemoteError)||error.code!=='BUSY'||attempt>=retryLimit)throw error;
   await new Promise(resolve=>setTimeout(resolve,350*2**attempt+Math.random()*300));
  }
 }
}
type AuthReply={member:RemoteMember;token:string;expiresAt:number};
type LibrarySnapshot={state:State;revision:number;settings:OperatorState};
type EntrySnapshot={user:RemoteMember;initial:State;settings:OperatorState};
function acceptAuth(reply:AuthReply,rememberMe=false){clearSession();setToken(reply.token,rememberMe);member=reply.member;return reply.member}
function installEntry(user:RemoteMember,library:LibrarySnapshot):EntrySnapshot{
 member=user;
 settings=library.settings;
 baseline=clone(library.state);
 revision=library.revision;
 requiresReload=false;
 writtenVersions.clear();
 return {user,initial:library.state,settings:library.settings};
}
export async function enterRemoteLibrary(input:AuthInput):Promise<EntrySnapshot>{
 const reply=await remoteRpc<AuthReply&{library?:LibrarySnapshot}>('auth.enter',{...input,includeLibrary:true},true);
 const user=acceptAuth(reply,input.rememberMe);
 if(!reply.library)return {user,initial:await remoteLibrary.load(user),settings:await remoteOperator.load()};
 return installEntry(user,reply.library);
}
let restoring:Promise<EntrySnapshot|null>|undefined;
export function restoreRemoteLibrary():Promise<EntrySnapshot|null>{
 if(restoring)return restoring;
 token=token||storedToken();
 if(!token)return Promise.resolve(null);
 restoring=remoteRpc<RemoteMember|{member:RemoteMember;library:LibrarySnapshot}>('auth.current',{includeLibrary:true})
  .then(async reply=>'library' in reply
   ? installEntry(reply.member,reply.library)
   : installEntry(reply,{state:await remoteLibrary.load(reply),revision,settings:await remoteOperator.load()}))
  .catch(error=>{
   if(error instanceof RemoteError&&['AUTH_EXPIRED','UNAUTHORIZED'].includes(error.code))return null;
   throw error;
  }).finally(()=>{restoring=undefined});
 return restoring;
}
export const remoteAuth={async enter(input:AuthInput){if(!input.password)throw new Error('비밀번호를 입력해 주세요.');return acceptAuth(await remoteRpc<AuthReply>('auth.enter',input,true),input.rememberMe)},async current(){token=token||storedToken();if(!token)return null;try{member=await remoteRpc<RemoteMember>('auth.current');return member}catch(error){if(error instanceof RemoteError&&['AUTH_EXPIRED','UNAUTHORIZED'].includes(error.code))return null;throw error}},async leave(){return serialized(async()=>{if(requiresReload)throw new RemoteError('UNSAVED','저장되지 않은 변경 사항을 확인한 뒤 로그아웃해 주세요.');if(token||storedToken())await remoteRpc('auth.leave');clearSession()})},async update(nickname:string){return serialized(async()=>{member=await remoteRpc<RemoteMember>('member.update',{nickname});return member})},async password(oldPassword:string,newPassword:string){return serialized(async()=>{if(requiresReload)throw new RemoteError('UNSAVED','저장되지 않은 변경 사항을 먼저 확인해 주세요.');const reply=await remoteRpc<AuthReply>('auth.password',{oldPassword,newPassword});const previous=baseline;const previousRevision=revision;acceptAuth(reply);baseline=previous;revision=previousRevision;return reply.member})}};
function serialized<T>(operation:()=>Promise<T>):Promise<T>{const result=queue.then(operation,operation);queue=result.catch(()=>{});return result}
export function patchRemoteReading(sessionId:string,change:ReadingRecordChange,visitorKey?:string){
 return serialized(async()=>{
  if(!visitorKey&&requiresReload)throw new RemoteError('UNSAVED','저장 상태를 먼저 확인해 주세요.');
  const reply=await remoteRpc<{sessions:State['sessions'];revision:number}>(
   visitorKey?'visitor.session.patch':'library.session.patch',{sessionId,...change,visitorKey,expectedRevision:revision},!!visitorKey
  );
  if(!visitorKey&&baseline){baseline={...baseline,sessions:reply.sessions};revision=reply.revision}
  return reply.sessions;
 });
}
export function refreshRemoteShared(){
 return serialized(async()=>{
  if(requiresReload)throw new RemoteError('UNSAVED','저장 상태를 먼저 확인해 주세요.');
  const shared=await remoteRpc<Pick<State,'posts'|'guestbook'>&{settings:OperatorState}>('library.shared');
  if(baseline)baseline={...baseline,posts:shared.posts,guestbook:shared.guestbook};
  settings=shared.settings;
  return shared;
 });
}
type Row={id:string;revision?:number};
const fingerprint=(row:Row)=>{const value={...row};delete value.revision;return JSON.stringify(value)};
function changes<T extends Row>(before:T[],after:T[],kind:string){const old=new Map(before.map(row=>[row.id,row]));const next=new Map(after.map(row=>[row.id,row]));return{put:after.filter(row=>!old.has(row.id)||fingerprint(row)!==fingerprint(old.get(row.id)!)).map(row=>({...row,revision:Math.max(old.get(row.id)?.revision||0,writtenVersions.get(kind+row.id)||0)})),remove:before.filter(row=>!next.has(row.id)).map(row=>({id:row.id,revision:Math.max(row.revision||0,writtenVersions.get(kind+row.id)||0)}))}}
function personalPatch(before:State,after:State){const top:Record<string,unknown>={},profile:Record<string,unknown>={};for(const key of new Set([...Object.keys(before),...Object.keys(after)])){if(['posts','guestbook','profile'].includes(key))continue;const a=(before as any)[key],b=(after as any)[key];if(JSON.stringify(a)!==JSON.stringify(b))top[key]=b===undefined?undefined:clone(b)}for(const key of new Set([...Object.keys(before.profile),...Object.keys(after.profile)])){const a=(before.profile as any)[key],b=(after.profile as any)[key];if(JSON.stringify(a)!==JSON.stringify(b))profile[key]=b}return{top,profile}}
function applyPersonal(state:State,patch:ReturnType<typeof personalPatch>){const next=clone(state);for(const [key,value]of Object.entries(patch.top)){if(value===undefined)delete(next as any)[key];else(next as any)[key]=clone(value)}for(const [key,value]of Object.entries(patch.profile)){if(value===undefined)delete(next.profile as any)[key];else(next.profile as any)[key]=value}return next}
function applyRows<T extends Row>(rows:T[],delta:{put:T[];remove:{id:string}[]}){const removed=new Set(delta.remove.map(r=>r.id)),put=new Map(delta.put.map(r=>[r.id,r])),old=new Set(rows.map(r=>r.id));return[...rows.filter(r=>!removed.has(r.id)).map(r=>put.get(r.id)||r),...delta.put.filter(r=>!old.has(r.id))]}
function rebase<T extends Row>(delta:{put:T[];remove:{id:string;revision:number}[]},kind:string){return{put:delta.put.map(row=>({...row,revision:Math.max(row.revision||0,writtenVersions.get(kind+row.id)||0)})),remove:delta.remove.map(row=>({...row,revision:Math.max(row.revision||0,writtenVersions.get(kind+row.id)||0)}))}}
export const remoteLibrary={async load(_user:Member){return serialized(async()=>{const reply=await remoteRpc<{state:State;revision:number}>('library.load');baseline=clone(reply.state);revision=reply.revision;requiresReload=false;writtenVersions.clear();return reply.state})},save(studentId:string,state:State,basis?:State){if(!baseline)return Promise.reject(new Error('기록을 먼저 불러와 주세요.'));const desired=clone(state),view=clone(basis||baseline);const intent={personal:personalPatch(view,desired),posts:changes(view.posts as (Post&Row)[],desired.posts as (Post&Row)[],'post:'),guestbook:changes(view.guestbook as (Guest&Row)[],desired.guestbook as (Guest&Row)[],'guest:')};return serialized(async()=>{if(!member||member.studentId!==studentId||!baseline)throw new Error('로그인을 다시 확인해 주세요.');if(requiresReload)throw new RemoteError('CONFLICT','서버 저장 결과를 다시 확인해야 해요. 입력 내용을 복사한 뒤 새로고침해 주세요.');const effective=<T extends Row>(delta:{put:T[];remove:{id:string;revision:number}[]},current:T[])=>({put:delta.put.filter(row=>{const old=current.find(r=>r.id===row.id);return !old||fingerprint(old)!==fingerprint(row)}),remove:delta.remove.filter(row=>current.some(r=>r.id===row.id))});const postIntent=effective(intent.posts,baseline.posts as (Post&Row)[]),guestIntent=effective(intent.guestbook,baseline.guestbook as (Guest&Row)[]);const posts=rebase(postIntent,'post:'),guestbook=rebase(guestIntent,'guest:');const merged=applyPersonal(baseline,intent.personal);if(!posts.put.length&&!posts.remove.length&&!guestbook.put.length&&!guestbook.remove.length&&JSON.stringify({...merged,posts:[],guestbook:[]})===JSON.stringify({...baseline,posts:[],guestbook:[]}))return;const reply=await remoteRpc<{state:State;revision:number}>('library.save',{personal:{...merged,posts:[],guestbook:[]},expectedRevision:revision,posts:{...posts,put:posts.put.map(row=>{const out={...row} as any;if(row.photoDataUrl){const match=/^data:(image\/(?:jpeg|png|webp));base64,([A-Za-z0-9+/]+={0,2})$/.exec(row.photoDataUrl);if(!match)throw new Error('사진 형식을 확인해 주세요.');out.photoUpload={mime:match[1],base64:match[2]}}delete out.photoDataUrl;return out})},guestbook}).catch(error=>{requiresReload=true;throw error});revision=reply.revision;for(const row of reply.state.posts as (Post&Row)[])if(posts.put.some(p=>p.id===row.id))writtenVersions.set('post:'+row.id,row.revision||0);for(const row of reply.state.guestbook as (Guest&Row)[])if(guestbook.put.some(g=>g.id===row.id))writtenVersions.set('guest:'+row.id,row.revision||0);for(const row of posts.remove)writtenVersions.delete('post:'+row.id);for(const row of guestbook.remove)writtenVersions.delete('guest:'+row.id);merged.posts=applyRows(baseline.posts,{...postIntent,put:postIntent.put.map(row=>reply.state.posts.find(p=>p.id===row.id)||row)});merged.guestbook=applyRows(baseline.guestbook,guestIntent);merged.active=reply.state.active;merged.sessions=reply.state.sessions;baseline=merged})}};
export const remoteOperator={async load(){settings=await remoteRpc<OperatorState>('operator.load');return settings},async save(_actorId:string,value:OperatorState){settings=await remoteRpc<OperatorState>('operator.save',{settings:value});return settings},async join(cohortId:string){settings=await remoteRpc<OperatorState>('cohort.join',{cohortId});return settings}};
export async function getRemotePhoto(id:string,visitor=false){const photo=await remoteRpc<{base64:string;mime:string}>(visitor?'visitor.photo':'photo.get',{id},visitor);if(!['image/jpeg','image/png','image/webp'].includes(photo.mime))throw new Error('지원하지 않는 사진 형식이에요.');const raw=atob(photo.base64);return new Blob([Uint8Array.from(raw,c=>c.charCodeAt(0))],{type:photo.mime})}
export async function encodePhoto(photo:Blob){const bytes=new Uint8Array(await photo.arrayBuffer());let value='';for(let i=0;i<bytes.length;i+=16384)value+=String.fromCharCode(...bytes.subarray(i,i+16384));return{base64:btoa(value),mime:photo.type}}

