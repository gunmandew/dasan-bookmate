import {COAT_COLORS,DEFAULT_COAT,validCoatColor} from '../src/kori-colors';
import {pbkdf2} from '@noble/hashes/pbkdf2.js';
import {sha256} from '@noble/hashes/sha2.js';
import {bytesToHex} from '@noble/hashes/utils.js';
import type {State,Post,Guest} from '../src/data';
import {changeReadingRecord,type ReadingRecordChange} from '../src/reading';
import {seoulDay,type Session} from '../src/core';
import type {OperatorState,Cohort} from '../src/operator';
import {normalizeBoardForm,postInputError} from '../src/board-form';
import {seoulWeek,weeklyReadingSeconds} from '../src/marathon';

export type Member={studentId:string;name:string;nickname:string;role:'student'|'operator'};
export type VersionedPost=Post&{revision:number};
export type VersionedGuest=Guest&{revision:number};
export type Comment={id:string;postId:string;author:string;authorId:string;body:string;createdAt:number;photoId?:string};
export type Account=Member&{salt:string;passwordHash:string;publicId?:string;initialCoat?:string;deletedAt?:number};
export type Database={version:1;members:Account[];allowedStudents:string[];invites:{studentId:string;hash:string;expiresAt:number;purpose?:'reset'}[];tokens:{hash:string;studentId:string;expiresAt:number}[];failures:{key:string;count:number;windowAt:number;blockedUntil:number}[];personal:{studentId:string;state:State;revision:number;visitDays?:string[];writeDays?:string[]}[];posts:VersionedPost[];postLikes:{postId:string;voters:string[]}[];guestbook:VersionedGuest[];comments:Comment[];requests:{studentId:string;requestId:string;commentId:string;fingerprint:string}[];settings:OperatorState;garbagePhotos:string[]};
export type CryptoProvider={password:(password:string,salt:string)=>string;hash:(text:string)=>string};
export interface BackendHost {now():number;randomBytes(length:number):Uint8Array;crypto?:CryptoProvider;reservedAdminId?:string;assertOwner():void;withLock<T>(fn:()=>T,waitMs?:number):T;read():Database|null;write(db:Database):void;cacheGet(key:string):string|null;cachePut(key:string,value:string,ttlSeconds:number):void;decodeBase64(text:string):Uint8Array;encodeBase64(bytes:Uint8Array):string;createPhoto(bytes:Uint8Array,mime:string,cohortId:string):string;readPhoto(id:string):{bytes:Uint8Array;mime:string};deletePhoto(id:string):void}
export type Request={action:string;token?:string;payload?:Record<string,unknown>;requestId?:string};
export type Response={ok:true;data:any}|{ok:false;error:{code:string;message:string}};
// GAS V8 does not supply TextEncoder. Convert to UTF-8 before calling audited noble primitives.
function utf8Bytes(value:string){const bytes:number[]=[];for(const character of value){let n=character.codePointAt(0)!;if(n>=0xd800&&n<=0xdfff)n=0xfffd;if(n<=0x7f)bytes.push(n);else if(n<=0x7ff)bytes.push(0xc0|(n>>6),0x80|(n&63));else if(n<=0xffff)bytes.push(0xe0|(n>>12),0x80|((n>>6)&63),0x80|(n&63));else bytes.push(0xf0|(n>>18),0x80|((n>>12)&63),0x80|((n>>6)&63),0x80|(n&63))}return new Uint8Array(bytes)}export const passwordCrypto:CryptoProvider={password:(p,s)=>bytesToHex(pbkdf2(sha256,utf8Bytes(p),utf8Bytes(s),{c:600000,dkLen:32})),hash:t=>bytesToHex(sha256(utf8Bytes(t)))};
const clone=<T>(v:T):T=>JSON.parse(JSON.stringify(v));
export class RpcError extends Error{constructor(readonly code:string,message:string){super(message)}}
function fail(code:string,message='요청을 처리할 수 없어요.'):never{throw new RpcError(code,message)}
function text(v:unknown,max:number,min=0){if(typeof v!=='string'||v.length>max||v.trim().length<min)fail('VALIDATION','입력 내용을 확인해 주세요.');return v.trim()}
function id(v:unknown){const s=text(v,120,1);if(!/^[\p{L}\p{N}_:.-]+$/u.test(s))fail('VALIDATION');return s}
function student(v:unknown){const s=text(v,12,3).normalize('NFKC');if(!/^\d{3,12}$/.test(s))fail('VALIDATION');return s}
function password(v:unknown,min=8){if(typeof v!=='string'||v.length<min||v.length>128)fail('VALIDATION',`비밀번호는 ${min}~128자로 입력해 주세요.`);return v}
function integer(v:unknown,min:number,max:number){if(typeof v!=='number'||!Number.isSafeInteger(v)||v<min||v>max)fail('VALIDATION');return v}
function object(v:unknown):Record<string,any>{if(!v||typeof v!=='object'||Array.isArray(v))fail('VALIDATION');return v as Record<string,any>}
function list(v:unknown,max=2000):any[]{if(!Array.isArray(v)||v.length>max)fail('VALIDATION');return v}
function same(a:string,b:string){let n=a.length^b.length;for(let i=0;i<Math.max(a.length,b.length);i++)n|=(a.charCodeAt(i)||0)^(b.charCodeAt(i)||0);return n===0}
const member=(m:Member):Member=>({studentId:m.studentId,name:m.name,nickname:m.nickname,role:m.role});
const author=(m:Member)=>m.nickname||m.name;
const cohortId=(p:Post)=>p.cohortId||'cohort-default';
const normalizeTitle=(s:unknown)=>typeof s==='string'?s.normalize('NFKC').trim().replace(/\s+/g,' ').toLocaleLowerCase():'';
function initialSettings():OperatorState{return{version:1,revision:0,defaultCohortId:'cohort-default',boardForm:normalizeBoardForm(undefined),site:{title:'다산의 서재',menus:{board:'게시판',marathon:'명예의 전당',guest:'방명록',records:'내 독서 기록',memos:'메모 교환'},footer:'함께 읽는 시간',descriptions:{board:'함께 읽고 나눠요.',guest:'인사를 남겨 주세요.',records:'내 독서 기록',marathon:'함께 읽는 시간'}},cohorts:[{id:'cohort-default',title:'독서클럽 1기',bookTitle:'',requiredWeeks:[1,2,3],participantIds:[],archived:false}]}}
function emptyDb():Database{return{version:1,members:[],allowedStudents:[],invites:[],tokens:[],failures:[],personal:[],posts:[],postLikes:[],guestbook:[],comments:[],requests:[],settings:initialSettings(),garbagePhotos:[]}}
function emptyPersonal(m:Member&{initialCoat?:string}):State{return{version:1,profile:{studentId:m.studentId,name:m.name,nickname:author(m),color:m.initialCoat??DEFAULT_COAT},posts:[],guestbook:[],sessions:[],active:null}}
function cleanSettings(input:unknown):OperatorState{const v=object(input),site=object(v.site),menus=object(site.menus),descriptions=object(site.descriptions);if(v.version!==1)fail('VALIDATION');const cohorts=list(v.cohorts,100).map((c0):Cohort=>{const c=object(c0),weeks=[...new Set<number>(list(c.requiredWeeks,12).map(w=>integer(w,1,12)))];if(!weeks.length)fail('VALIDATION');return{id:id(c.id),title:text(c.title,60,1),bookTitle:text(c.bookTitle,200),bookAuthor:c.bookAuthor===undefined?undefined:text(c.bookAuthor,100),bookIsbn:c.bookIsbn===undefined?undefined:text(c.bookIsbn,32),bookCoverUrl:safeUrl(c.bookCoverUrl),bookSourceUrl:safeUrl(c.bookSourceUrl),requiredWeeks:weeks.sort((a,b)=>a-b),participantIds:[...new Set(list(c.participantIds,10000).map(student))],archived:c.archived===true}});if(!cohorts.length||new Set(cohorts.map(c=>c.id)).size!==cohorts.length||!cohorts.some(c=>c.id==='cohort-default'))fail('VALIDATION');const defaults=initialSettings().site;return{version:1,cohorts,defaultCohortId:(cohorts.find(c=>c.id===v.defaultCohortId&&!c.archived)||cohorts.find(c=>!c.archived)||cohorts[0]).id,boardForm:normalizeBoardForm(v.boardForm),site:{title:text(site.title,40,1),footer:text(site.footer,240),menus:Object.fromEntries(Object.keys(defaults.menus).map(k=>[k,text(menus[k]??(defaults.menus as any)[k],24,1)])) as any,descriptions:Object.fromEntries(Object.keys(defaults.descriptions).map(k=>[k,text(descriptions[k],500)])) as any}}}
function safeUrl(v:unknown):string|undefined{if(v===undefined||v==='')return undefined;const s=text(v,2000);if(!/^https:\/\/[^\s]+$/i.test(s))fail('VALIDATION');return s}
function cleanSession(v0:unknown,m:Member,active:boolean):Session{const v=object(v0);const startedAt=integer(v.startedAt,1,Number.MAX_SAFE_INTEGER),endedAt=active?null:integer(v.endedAt,startedAt,Number.MAX_SAFE_INTEGER);if(active&&v.endedAt!==null)fail('VALIDATION');if(v.studentId!==undefined&&v.studentId!==m.studentId)fail('FORBIDDEN');const s:Session={id:id(v.id),studentId:m.studentId,startedAt,endedAt,seconds:integer(v.seconds,0,315360000),day:text(v.day,10,10)};if(!/^\d{4}-\d{2}-\d{2}$/.test(s.day))fail('VALIDATION');for(const k of ['seatId','cohortId','bookTitle'] as const)if(v[k]!==undefined)s[k]=text(v[k],k==='bookTitle'?200:120);for(const k of ['lastSeenAt','pagesRead','pageReached'] as const)if(v[k]!==undefined)s[k]=integer(v[k],0,Number.MAX_SAFE_INTEGER);return s}
function cleanPersonal(v0:unknown,m:Member,previous:State):State{const v=object(v0),p=object(v.profile);if(v.version!==1)fail('VALIDATION');if(p.studentId!==undefined&&p.studentId!==m.studentId)fail('FORBIDDEN');const sessions=list(v.sessions,10000).map(s=>cleanSession(s,m,false));const historical=new Map(previous.sessions.map(s=>[s.id,s]));for(const s of sessions){if(!historical.has(s.id))historical.set(s.id,s)}const active=v.active===null||v.active===undefined?null:cleanSession(v.active,m,true);const state=emptyPersonal(m);state.profile.color=validCoatColor(p.color)?p.color:previous.profile.color;if(typeof p.koriId==='string'&&/^kori-[a-z-]+$/.test(p.koriId))state.profile.koriId=p.koriId;state.sessions=[...historical.values()];state.active=active&&!historical.has(active.id)?active:null;if(v.lastBookTitle!==undefined)state.lastBookTitle=text(v.lastBookTitle,200);if(v.currentCohortId!==undefined)state.currentCohortId=id(v.currentCohortId);if(v.marathonGoalHours!==undefined)state.marathonGoalHours=integer(v.marathonGoalHours,1,10000);if(v.memoReadPages!==undefined){const pages=object(v.memoReadPages);if(Object.keys(pages).length>10000)fail('VALIDATION');state.memoReadPages=Object.fromEntries(Object.entries(pages).map(([k,n])=>[text(k,200,1),integer(n,0,10000000)]))}return state}

export function createBookmateBackend(host:BackendHost){
 const crypto=host.crypto??passwordCrypto,reserved=host.reservedAdminId??'20250105';
 const random=(n=32)=>bytesToHex(host.randomBytes(n));
 const getDb=()=>{const d=host.read();if(!d)fail('NOT_CONFIGURED','운영자가 서버 초기 설정을 완료해야 해요.');const result=clone(d);result.invites??=[];result.postLikes??=[];result.allowedStudents??=[];for(const account of result.members)account.publicId??=crypto.hash('bookmate-public:'+account.salt+':'+account.studentId).slice(0,32);result.settings.revision??=0;for(const post of result.posts)if(post.type==='notice'&&post.ownerId===reserved&&post.publicNotice===undefined)post.publicNotice=true;if(['독서마라톤','독서 마라톤'].includes(result.settings.site.menus.marathon))result.settings.site.menus.marathon='명예의 전당';return result};
 function createAccount(d:Database,v:Record<string,any>,role:'student'|'operator'){const sid=student(v.studentId),salt=random(16);const m:Account={studentId:sid,name:text(v.name,60,1),nickname:v.nickname===undefined?'':text(v.nickname,30),role,salt,publicId:random(16),passwordHash:crypto.password(password(v.password,role==='operator'?12:8),salt)};if(role==='student')m.initialCoat=COAT_COLORS[host.randomBytes(1)[0]%COAT_COLORS.length].value;d.members.push(m);return m}
 function issue(d:Database,m:Member,rememberMe=false){
  const token=random(),expiresAt=host.now()+(rememberMe?28:7)*86400000;d.tokens=d.tokens.filter(t=>t.expiresAt>host.now());d.tokens.push({hash:crypto.hash(token),studentId:m.studentId,expiresAt});return{member:member(m),token,expiresAt}}
 function authenticate(d:Database,token:unknown){if(typeof token!=='string'||token.length<32||token.length>200)fail('AUTH_EXPIRED','다시 로그인해 주세요.');const hashed=crypto.hash(token),t=d.tokens.find(t=>same(t.hash,hashed)&&t.expiresAt>host.now()),m=t&&d.members.find(m=>m.studentId===t.studentId);if(!m||m.deletedAt!==undefined)fail('AUTH_EXPIRED','다시 로그인해 주세요.');return m}
 function operator(m:Member){if(m.role!=='operator')fail('FORBIDDEN','운영자만 사용할 수 있어요.')}
 function cohort(d:Database,cid:string,write=false){const c=d.settings.cohorts.find(c=>c.id===cid);if(!c)fail('VALIDATION','기수를 찾을 수 없어요.');if(write&&c.archived)fail('ARCHIVED','보관한 기수는 변경할 수 없어요.');return c}
 function postAccess(d:Database,pid:unknown,write=false,visitor=false){const p=d.posts.find(p=>p.id===id(pid));if(!p||(visitor&&(p.owner==='sample'||p.publicNotice===false)))fail('NOT_FOUND');if(p.type==='memo')fail('FORBIDDEN','메모에는 댓글을 남길 수 없어요.');cohort(d,cohortId(p),write);return p}
 function enroll(d:Database,m:Member,cid:string){const c=cohort(d,cid,true);if(m.role==='student'&&!m.studentId.startsWith('visitor-')&&!c.participantIds.includes(m.studentId)){c.participantIds.push(m.studentId);d.settings.revision=(d.settings.revision??0)+1}}
 function removeComments(d:Database,pid:string,deleted:string[]){const removed=d.comments.filter(c=>c.postId===pid);deleted.push(...removed.flatMap(c=>c.photoId?[c.photoId]:[]));d.comments=d.comments.filter(c=>c.postId!==pid)}
 function putPost(d:Database,m:Member,v0:unknown,uploaded:string[],deleted:string[]){const v=object(v0),pid=id(v.id),old=d.posts.find(p=>p.id===pid),revision=integer(v.revision??0,0,Number.MAX_SAFE_INTEGER);if((old?.revision??0)!==revision)fail('CONFLICT','다른 창에서 바뀐 글이에요. 새로고침해 주세요.');if(old){if(m.role!=='operator'&&old.ownerId!==m.studentId)fail('FORBIDDEN');cohort(d,cohortId(old),true);if(m.role!=='operator'&&(old.type==='notice'||old.type==='prompt'))fail('FORBIDDEN')}
 const type=v.type;if(!['notice','prompt','mission','reading','memo'].includes(type))fail('VALIDATION');if(m.role!=='operator'&&(type==='notice'||type==='prompt'))fail('FORBIDDEN');if(v.ownerId!==undefined&&v.ownerId!==m.studentId&&(!old||v.ownerId!==old.ownerId))fail('FORBIDDEN');if(v.owner!==undefined&&v.owner!=='local')fail('FORBIDDEN');const cid=v.cohortId===undefined?(old?.cohortId||'cohort-default'):id(v.cohortId);if(m.role!=='operator'&&old&&(old.type!==type||cohortId(old)!==cid))fail('FORBIDDEN');const scope=type==='memo'&&v.scope==='library'?'library':undefined;if(v.scope!==undefined&&v.scope!=='library')fail('VALIDATION');if(scope===undefined)cohort(d,cid,true);else if(old&&old.scope!=='library'&&m.role!=='operator')fail('FORBIDDEN');const p:VersionedPost={id:pid,owner:old?.owner??'local',ownerId:old?.ownerId??m.studentId,author:old?.author??author(m),type,title:text(v.title,300),body:text(v.body,10000,1),week:integer(v.week,0,12),createdAt:old?.createdAt??host.now(),cohortId:cid,revision:revision+1};if(scope)p.scope=scope;if(typeof v.publicNotice==='boolean')p.publicNotice=v.publicNotice;
 for(const k of ['bookTitle','quote','koriId'] as const)if(v[k]!==undefined)p[k]=text(v[k],k==='quote'||k==='bookTitle'?200:120);const bookIsbn=m.role==='operator'&&v.bookIsbn!==undefined?text(v.bookIsbn,120):m.role==='operator'?undefined:old?.bookIsbn;if(bookIsbn!==undefined)p.bookIsbn=bookIsbn;if(v.bookCoverUrl!==undefined)p.bookCoverUrl=safeUrl(v.bookCoverUrl);if(v.pageNumber!==undefined)p.pageNumber=integer(v.pageNumber,0,10000000);if(v.readingSessionId!==undefined)p.readingSessionId=id(v.readingSessionId);const err=postInputError(p,normalizeBoardForm(d.settings.boardForm));if(err)fail('VALIDATION',err);if(v.clearPhoto!==undefined&&typeof v.clearPhoto!=='boolean')fail('VALIDATION');if(v.photoId!==undefined&&v.photoId!==old?.photoId)fail('FORBIDDEN');if(v.photoUpload!==undefined&&v.clearPhoto===true)fail('VALIDATION');if(type==='memo'&&(v.photoUpload!==undefined||v.photoId!==undefined||v.photoDataUrl!==undefined))fail('VALIDATION','메모에는 사진을 첨부할 수 없어요.');if(type!=='memo'){p.photoId=old?.photoId;if(v.clearPhoto===true)delete p.photoId;if(v.photoUpload!==undefined)p.photoId=uploadPhoto(v.photoUpload,cid,uploaded)}if(old?.photoId&&old.photoId!==p.photoId)deleted.push(old.photoId);if(old)d.posts[d.posts.indexOf(old)]=p;else d.posts.push(p);if(type==='reading'||type==='mission')enroll(d,m,cid)
 }
 function uploadPhoto(input:unknown,cid:string,uploaded:string[]){const photo=object(input),mime=text(photo.mime,40,1),base64=text(photo.base64,1398104,1);if(!/^(?:[A-Za-z0-9+/]{4})*(?:[A-Za-z0-9+/]{2}==|[A-Za-z0-9+/]{3}=)?$/.test(base64))fail('VALIDATION');const bytes=host.decodeBase64(base64);if(!bytes.length||bytes.length>1048576)fail('VALIDATION','사진은 1MiB 이하여야 해요.');if(!photoMime(bytes)||mime!==photoMime(bytes))fail('VALIDATION','JPEG, PNG, WebP 사진만 사용할 수 있어요.');const key=host.createPhoto(bytes,mime,cid);uploaded.push(key);return key}
 function currentGuests(d:Database){return d.guestbook.map(g=>{const owner=d.members.find(m=>m.studentId===g.ownerId);return owner?{...g,author:author(owner)}:g})}
 function putGuest(d:Database,m:Member,v0:unknown){const v=object(v0),gid=id(v.id),old=d.guestbook.find(g=>g.id===gid),rev=integer(v.revision??0,0,Number.MAX_SAFE_INTEGER);if((old?.revision??0)!==rev)fail('CONFLICT');if(old&&m.role!=='operator'&&old.ownerId!==m.studentId)fail('FORBIDDEN');if(v.ownerId!==undefined&&v.ownerId!==m.studentId&&v.ownerId!==old?.ownerId)fail('FORBIDDEN');if(v.owner!==undefined&&v.owner!=='local')fail('FORBIDDEN');const g:VersionedGuest={id:gid,owner:old?.owner??'local',ownerId:old?.ownerId??m.studentId,author:old?.author??author(m),body:text(v.body,2000,1),createdAt:old?.createdAt??host.now(),revision:rev+1};if(old)d.guestbook[d.guestbook.indexOf(old)]=g;else d.guestbook.push(g)}
 function stateFor(d:Database,m:Member){const row=d.personal.find(p=>p.studentId===m.studentId);const state=clone(row?.state??emptyPersonal(m));state.profile={...state.profile,studentId:m.studentId,name:m.name,nickname:author(m)};state.posts=d.posts;state.guestbook=currentGuests(d);return{state,revision:row?.revision??0}}
 function transferVisitor(d:Database,account:Account,visitor:Member){
  const source=d.personal.find(row=>row.studentId===visitor.studentId);
  if(source?.state.sessions.length){
   let target=d.personal.find(row=>row.studentId===account.studentId);
   if(!target){
    target={studentId:account.studentId,state:emptyPersonal(account),revision:0};
    d.personal.push(target);
   }
   const ids=new Set(target.state.sessions.map(session=>session.id));
   if(target.state.active)ids.add(target.state.active.id);
   for(const session of source.state.sessions){
    if(ids.has(session.id))continue;
    const {visitorNickname,...record}=session;
    target.state.sessions.push({...record,studentId:account.studentId});
    ids.add(session.id);
   }
   target.state.sessions.sort((a,b)=>b.startedAt-a.startedAt);
   target.state.lastBookTitle??=target.state.sessions.find(s=>s.bookTitle)?.bookTitle;
   target.revision++;
   // Keep visit statistics without counting the same reading time twice.
   source.state.sessions=[];
   source.revision++;
  }
  for(const post of d.posts){
   if(post.ownerId!==visitor.studentId)continue;
   post.ownerId=account.studentId;
   post.author=author(account);
   post.revision++;
   const club=d.settings.cohorts.find(c=>c.id===cohortId(post));
   if(club&&!club.archived&&(post.type==='reading'||post.type==='mission'))enroll(d,account,club.id);
  }
  for(const guest of d.guestbook){
   if(guest.ownerId!==visitor.studentId)continue;
   guest.ownerId=account.studentId;
   guest.revision++;
  }
 }
 function dispatch(d:Database,r:Request,uploaded:string[],deleted:string[]){const p=object(r.payload??{});

 if(r.action==='auth.enter'){
  const sid=student(p.studentId),key=crypto.hash(sid),now=host.now();let f=d.failures.find(f=>f.key===key);
  if(f&&f.blockedUntil>now)fail('THROTTLED','잠시 뒤 다시 로그인해 주세요.');
  function rejected(code:string,message:string):never{if(!f||now-f.windowAt>900000){f={key,count:0,windowAt:now,blockedUntil:0};d.failures=d.failures.filter(x=>x.key!==key);d.failures.push(f)}f.count++;if(f.count>=5)f.blockedUntil=now+900000;host.write(d);return fail(code,message)}
  let account=d.members.find(m=>m.studentId===sid);const pw=password(p.password),name=text(p.name,60,1);
  if(account?.deletedAt!==undefined)fail('AUTH_INVALID','입장할 수 없어요. 학번과 비밀번호를 확인하거나 운영자에게 문의해 주세요.');
  if(p.resetCode!==undefined){
   const code=text(p.resetCode,128,1);
   const reset=d.invites.find(i=>i.purpose==='reset'&&i.studentId===sid&&i.expiresAt>now&&(same(i.hash,crypto.hash(code))||same(i.hash,crypto.hash(code.toUpperCase()))));
   if(!account||account.role!=='student'||account.name!==name||!reset)rejected('RESET_INVALID','학번, 이름, 재설정 코드를 확인해 주세요.');
   const target=account!;
   target.salt=random(16);
   target.passwordHash=crypto.password(pw,target.salt);
   d.tokens=d.tokens.filter(token=>token.studentId!==sid);
   d.invites=d.invites.filter(i=>i!==reset);
   rotatePresenceEpoch();
  }else{
   if((!account&&sid===reserved)||(account&&(!same(account.passwordHash,crypto.password(pw,account.salt))||account.name!==name)))rejected('AUTH_INVALID','학번, 이름, 비밀번호를 확인해 주세요.');
   if(!account){
    if(p.inviteCode!==undefined&&!d.allowedStudents.includes(sid)&&!d.settings.cohorts.some(c=>!c.archived&&c.participantIds.includes(sid))){
     const code=text(p.inviteCode,128,1);
     const invite=d.invites.find(i=>!i.purpose&&i.studentId===sid&&i.expiresAt>now&&same(i.hash,crypto.hash(code)));
     if(!invite)rejected('INVITE_INVALID','초대 코드와 학번을 확인해 주세요.');
    }
    account=createAccount(d,p,'student');
    d.invites=d.invites.filter(i=>i.studentId!==sid);
   }
  }
  d.failures=d.failures.filter(f=>f.key!==key);
  if(p.visitorKey!==undefined)transferVisitor(d,account!,visitorIdentity(p));
  const auth=issue(d,account!,p.rememberMe===true);
  if(p.includeLibrary!==true)return auth;
  const library=publicResponse(d,{...stateFor(d,account!),settings:d.settings},account!);
  return {...auth,library};
 }
 const m=authenticate(d,r.token);
 switch(r.action){
 case 'post.likes':return postLikes(d,m);
 case 'post.like':return setPostLike(d,m,p);
 case 'operator.visitors':operator(m);return visitorStats(d);
 case 'operator.members':operator(m);return {members:d.members.filter(a=>a.role==='student').map(a=>({...member(a),publicId:a.publicId,deletedAt:a.deletedAt})),allowedStudents:d.allowedStudents};
 case 'operator.deleteMember':{
  operator(m);
  const sid=student(p.studentId);
  const account=d.members.find(a=>a.role==='student'&&a.studentId===sid);
  if(!account)fail('NOT_FOUND','이용자 목록을 새로고침해 주세요.');
  if(account.publicId!==p.publicId)fail('CONFLICT','계정이 변경됐어요. 이용자 목록을 새로고침해 주세요.');

  const archiveId='anonymous-'+random(16), anonymous='익명 이용자';
  for(const row of d.personal.filter(row=>row.studentId===sid)){
   row.studentId=archiveId;
   row.state={version:1,profile:{nickname:anonymous,color:DEFAULT_COAT},posts:[],guestbook:[],active:null,
    sessions:row.state.sessions.map(session=>({...session,studentId:undefined}))};
  }
  for(const entries of [d.posts,d.guestbook]){
   for(const entry of entries.filter(entry=>entry.ownerId===sid)){
    entry.ownerId=archiveId;
    entry.author=anonymous;
    entry.revision++;
    if('koriId' in entry)delete entry.koriId;
   }
  }
  for(const comment of d.comments.filter(comment=>comment.authorId===sid)){
   comment.authorId=archiveId;
   comment.author=anonymous;
  }
  const cohorts=d.settings.cohorts.filter(c=>c.participantIds.includes(sid));
  for(const c of cohorts)c.participantIds=c.participantIds.filter(id=>id!==sid);
  if(cohorts.length)d.settings.revision=(d.settings.revision??0)+1;
  d.allowedStudents=d.allowedStudents.filter(id=>id!==sid);
  d.invites=d.invites.filter(invite=>invite.studentId!==sid);
  d.requests=d.requests.filter(request=>request.studentId!==sid);
  d.failures=d.failures.filter(entry=>entry.key!==crypto.hash(sid));
  for(const token of d.tokens.filter(token=>token.studentId===sid))host.cachePut('bookmate-presence-auth:'+token.hash,'null',1);
  d.tokens=d.tokens.filter(token=>token.studentId!==sid);
  d.members=d.members.filter(member=>member!==account);
  removePresence(sid);
  rotatePresenceEpoch();
  return {deleted:true};
 }
 case 'operator.setMemberDeleted':{
  operator(m);
  const sid=student(p.studentId);
  if(typeof p.deleted!=='boolean')fail('VALIDATION');
  const account=d.members.find(a=>a.role==='student'&&a.studentId===sid);
  if(!account)fail('NOT_FOUND','가입한 학생 학번을 확인해 주세요.');
  if(p.deleted){
   account.deletedAt??=host.now();
   d.tokens=d.tokens.filter(token=>token.studentId!==sid);
   d.invites=d.invites.filter(invite=>invite.studentId!==sid);
   removePresence(sid);
  }else delete account.deletedAt;
  rotatePresenceEpoch();
  return {...member(account),publicId:account.publicId,deletedAt:account.deletedAt};
 }
 case 'operator.allowStudents':{
  operator(m);
  const ids=[...new Set(list(p.studentIds,1000).map(student))];
  if(ids.includes(reserved))fail('VALIDATION','운영자 학번은 가입 명단에 추가할 수 없어요.');
  const next=[...new Set([...d.allowedStudents,...ids])];
  if(next.length>10000)fail('VALIDATION','가입 명단은 10,000명까지 등록할 수 있어요.');
  d.allowedStudents=next;
  return d.allowedStudents;
 }
 case 'operator.removeAllowed':{
  operator(m);
  const sid=student(p.studentId);
  if(d.settings.cohorts.some(c=>!c.archived&&c.participantIds.includes(sid)))fail('VALIDATION','이 학번은 참여 중인 기수의 명단에서도 제거해야 해요.');
  d.allowedStudents=d.allowedStudents.filter(id=>id!==sid);
  d.invites=d.invites.filter(i=>i.studentId!==sid||i.purpose==='reset');
  return d.allowedStudents;
 }
 case 'operator.issueReset':{
  operator(m);
  const sid=student(p.studentId);
  if(!d.members.some(a=>a.role==='student'&&a.studentId===sid&&a.deletedAt===undefined))fail('NOT_FOUND','가입한 학생 학번을 확인해 주세요.');
  const alphabet='ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  const code=Array.from(host.randomBytes(8),byte=>alphabet[byte%alphabet.length]).join('');
  const expiresAt=host.now()+86400000;
  d.invites=d.invites.filter(i=>i.expiresAt>host.now()&&(i.studentId!==sid||i.purpose!=='reset'));
  d.invites.push({studentId:sid,hash:crypto.hash(code),expiresAt,purpose:'reset'});
  d.failures=d.failures.filter(f=>f.key!==crypto.hash(sid));
  return {code,expiresAt};
 }
 case 'invite.issue':{operator(m);const sid=student(p.studentId);if(sid===reserved)fail('FORBIDDEN');if(d.members.some(account=>account.studentId===sid))fail('ALREADY_REGISTERED','이미 등록한 학번이에요.');const code=random(16);d.invites=d.invites.filter(i=>i.studentId!==sid&&i.expiresAt>host.now());d.invites.push({studentId:sid,hash:crypto.hash(code),expiresAt:host.now()+86400000});return{code}}
 case 'presence.sync':return syncPresence(m,p);
 case 'auth.current':return p.includeLibrary===true
  ? {member:member(m),library:{...stateFor(d,m),settings:d.settings}}
  : member(m);
 case 'auth.leave':d.tokens=d.tokens.filter(t=>!same(t.hash,crypto.hash(r.token!)));removePresence(m.studentId);return null;
 case 'auth.password':if(!same(m.passwordHash,crypto.password(password(p.oldPassword),m.salt)))fail('AUTH_INVALID');m.salt=random(16);m.passwordHash=crypto.password(password(p.newPassword,m.role==='operator'?12:8),m.salt);d.tokens=d.tokens.filter(t=>t.studentId!==m.studentId);return issue(d,m);
 case 'member.update':m.nickname=text(p.nickname,30);return member(m);
 case 'member.list':operator(m);return d.members.map(member);
 case 'library.load':return stateFor(d,m);
 case 'library.shared':return{posts:d.posts,guestbook:currentGuests(d),settings:d.settings};
 case 'marathon.list':return marathonSnapshot(d,m);
 case 'library.session.patch':return patchReading(d,m,p);
 case 'library.save':{const previous=d.personal.find(x=>x.studentId===m.studentId);if(integer(p.expectedRevision,0,Number.MAX_SAFE_INTEGER)!==(previous?.revision??0))fail('CONFLICT','다른 창에서 독서 기록이 바뀌었어요.');const personal=cleanPersonal(p.personal,m,previous?.state??emptyPersonal(m));for(const kind of ['posts','guestbook'] as const){const changes=object(p[kind]??{});const puts=list(changes.put??[]),removes=list(changes.remove??[]);const touched=new Set<string>();for(const v of [...puts,...removes]){const key=id(object(v).id);if(touched.has(key))fail('VALIDATION');touched.add(key)}for(const v of puts)kind==='posts'?putPost(d,m,v,uploaded,deleted):putGuest(d,m,v);for(const v0 of removes){const v=object(v0),rows=d[kind],row=rows.find(x=>x.id===id(v.id));if(!row)fail('CONFLICT');if(row.revision!==integer(v.revision,1,Number.MAX_SAFE_INTEGER))fail('CONFLICT');if(m.role!=='operator'&&row.ownerId!==m.studentId)fail('FORBIDDEN');if(kind==='posts'){const post=row as VersionedPost;if(m.role!=='operator'&&(post.type==='notice'||post.type==='prompt'))fail('FORBIDDEN');cohort(d,cohortId(post),true);removeComments(d,row.id,deleted);d.postLikes=d.postLikes.filter(like=>like.postId!==row.id);if(post.photoId)deleted.push(post.photoId)}rows.splice(rows.indexOf(row as any),1)}}const row={studentId:m.studentId,state:personal,revision:(previous?.revision??0)+1};if(previous)d.personal[d.personal.indexOf(previous)]=row;else d.personal.push(row);return stateFor(d,m)}
 case 'operator.load':return d.settings;
 case 'operator.save':{operator(m);const settings=object(p.settings);if(integer(settings.revision??0,0,Number.MAX_SAFE_INTEGER)!==(d.settings.revision??0))fail('CONFLICT','다른 곳에서 운영 설정이나 참여자가 바뀌었어요. 새로고침 후 다시 저장해 주세요.');const cleaned=cleanSettings(settings);cleaned.revision=(d.settings.revision??0)+1;d.settings=cleaned;return d.settings;}
 case 'cohort.join':enroll(d,m,id(p.cohortId));return d.settings;
 case 'comments.list':case 'comments.add':case 'comments.remove':case 'comments.removeForPost':return dispatchComments(d,r,m,uploaded,deleted);
 case 'photo.get':{const photoId=id(p.id),post=d.posts.find(post=>post.photoId===photoId&&post.type!=='memo'),c=d.comments.find(c=>c.photoId===photoId);if(post)postAccess(d,post.id);else if(c)postAccess(d,c.postId);else fail('NOT_FOUND');const file=host.readPhoto(photoId);return{base64:host.encodeBase64(file.bytes),mime:file.mime}}
 case 'report.collect':{operator(m);const c=cohort(d,id(p.cohortId));const posts=d.posts.filter(post=>cohortId(post)===c.id&&post.type!=='memo'&&(post.owner!=='sample'||p.includeSamples===true));const selected=new Set(posts.map(p=>p.id));const bookMemos=d.posts.filter(p=>p.type==='memo').map(p=>({...p,bookTitle:normalizeTitle(p.bookTitle)?p.bookTitle:d.settings.cohorts.find(c=>c.id===cohortId(p))?.bookTitle})).filter(p=>normalizeTitle(p.bookTitle)===normalizeTitle(c.bookTitle)&&!!normalizeTitle(c.bookTitle));return{cohort:c,createdAt:host.now(),posts,students:[],sessions:[],includeSamples:p.includeSamples===true,comments:d.comments.filter(c=>selected.has(c.postId)),bookMemos}}
 default:fail('UNKNOWN_ACTION','지원하지 않는 요청이에요.')
 }
 }

 const presenceTtl=10000,presenceCache='bookmate-presence-v1';
 type PresenceRow={accountId:string;nickname:string;expiresAt:number;leaseId?:string;waveId?:string;waveUntil?:number;peer:Record<string,unknown>};
 function livePresence(now:number):PresenceRow[]{
  try{
   const cached=JSON.parse(host.cacheGet(presenceCache)||'[]');
   if(Array.isArray(cached))return cached.filter(row=>row&&typeof row.accountId==='string'&&row.expiresAt>now);
  }catch{}
  return [];
 }
 function writePresence(rows:PresenceRow[]){host.cachePut(presenceCache,JSON.stringify(rows.slice(-80)),presenceTtl/1000)}
 function presenceLease(value:unknown){
  if(typeof value!=='string'||!/^[0-9a-f]{8}(?:-[0-9a-f]{4}){3}-[0-9a-f]{12}$/.test(value))fail('VALIDATION');
  return value;
 }
 const closedPresenceKey=(leaseId:string)=>'bookmate-presence-closed:'+leaseId;
 function closePresence(leaseId:string){
  const rows=livePresence(host.now());
  const remaining=rows.filter(row=>row.leaseId!==leaseId);
  if(remaining.length===rows.length)return;
  host.cachePut(closedPresenceKey(leaseId),'1',60);
  writePresence(remaining);
 }
 function syncPresence(m:Member&{publicId?:string},p:Record<string,any>,visitor=false){
  const leaseId=p.leaseId===undefined?undefined:presenceLease(p.leaseId);
  const now=host.now(),rows=livePresence(now);
  if(leaseId&&!rows.some(row=>row.accountId===m.studentId&&row.leaseId===leaseId)&&host.cacheGet(closedPresenceKey(leaseId)))return [];
  const finite=(v:unknown,min:number,max:number)=>{if(typeof v!=='number'||!Number.isFinite(v)||v<min||v>max)fail('VALIDATION');return v};
  const x=finite(p.x,-10,20),z=finite(p.z,-10,22),yaw=finite(p.yaw,-1000000,1000000);if(typeof p.reading!=='boolean')fail('VALIDATION');
  const color=validCoatColor(p.color)?p.color:DEFAULT_COAT,seatId=p.seatId===null||p.seatId===undefined?null:text(p.seatId,40);if(seatId&&!/^(?:[1-6]-[1-4]|beanbag-[1-4])$/.test(seatId))fail('VALIDATION');
  const peer={id:m.publicId!,nickname:author(m),x,z,yaw,color,seatId,reading:p.reading,bookTitle:p.reading&&p.bookTitle!==undefined?text(p.bookTitle,200):''};
  const previous=rows.find(row=>row.accountId===m.studentId);
  const waveId=p.waveId===undefined?previous?.waveId:presenceLease(p.waveId);
  const waveUntil=waveId&&waveId!==previous?.waveId?now+4000:previous?.waveUntil;
  const live=rows.filter(row=>row.accountId!==m.studentId);
  const peers=live.map(row=>({...row.peer,remainingMs:Math.min(presenceTtl,row.expiresAt-now),...(row.waveUntil&&row.waveUntil>now?{waving:true}:{}),...(visitor?{nickname:row.nickname||'접속자',bookTitle:''}:{})}));
  writePresence([...live,{accountId:m.studentId,nickname:m.nickname,expiresAt:now+presenceTtl,leaseId,peer,waveId,waveUntil}]);
  return peers;
 }
 function presenceEpoch(){let epoch=host.cacheGet('bookmate-presence-epoch');if(!epoch){epoch=random();host.cachePut('bookmate-presence-epoch',epoch,21600)}return epoch}
 function removePresence(studentId:string){
  writePresence(livePresence(host.now()).filter(row=>row.accountId!==studentId));
 }
 function rotatePresenceEpoch(){host.cachePut('bookmate-presence-epoch',random(),21600)}
 function presenceRequest(r:Request){
  const p=object(r.payload??{});if(typeof r.token!=='string'||r.token.length<32||r.token.length>200)fail('AUTH_EXPIRED','다시 로그인해 주세요.');
  const key='bookmate-presence-auth:'+crypto.hash(r.token),epoch=presenceEpoch();let ticket:{identity:Member&{publicId:string};epoch:string;expiresAt:number}|undefined;
  try{const cached=JSON.parse(host.cacheGet(key)||'null');if(cached&&cached.epoch===epoch&&cached.expiresAt>host.now()&&cached.identity&&typeof cached.identity.publicId==='string'&&typeof cached.identity.studentId==='string')ticket=cached}catch{}
  if(!ticket){const d=getDb(),account=authenticate(d,r.token),session=d.tokens.find(t=>same(t.hash,crypto.hash(r.token!))&&t.studentId===account.studentId)!;ticket={identity:{...member(account),publicId:account.publicId!},expiresAt:Math.min(session.expiresAt,host.now()+60000),epoch};host.cachePut(key,JSON.stringify(ticket),Math.max(1,Math.ceil((ticket.expiresAt-host.now())/1000)))}
  return syncPresence(ticket.identity,p);
 }

 function dispatchComments(d:Database,r:Request,m:Member,uploaded:string[],deleted:string[],visitor=false){
  const p=object(r.payload??{});
  switch(r.action){
 case 'comments.list':postAccess(d,p.postId,false,visitor);return d.comments.filter(c=>c.postId===p.postId);
 case 'comments.add':{const post=postAccess(d,p.postId,true,visitor),requestId=text(p.requestId??r.requestId,120,1),body=text(p.body,2000),photo=p.photo===undefined?undefined:object(p.photo);if(!body&&!photo)fail('VALIDATION');const fingerprint=crypto.hash(JSON.stringify({postId:post.id,body,photo}));const prior=d.requests.find(x=>x.studentId===m.studentId&&x.requestId===requestId);if(prior){if(prior.fingerprint!==fingerprint)fail('CONFLICT','같은 요청 ID의 내용이 달라요.');const c=d.comments.find(c=>c.id===prior.commentId);if(!c)fail('CONFLICT');return c}const c:Comment={id:random(16),postId:post.id,author:author(m),authorId:m.studentId,body,createdAt:host.now()};if(photo)c.photoId=uploadPhoto(photo,cohortId(post),uploaded);d.comments.push(c);d.requests.push({studentId:m.studentId,requestId,commentId:c.id,fingerprint});return c}
 case 'comments.remove':{const c=d.comments.find(c=>c.id===id(p.id));if(!c)fail('NOT_FOUND');postAccess(d,c.postId,true,visitor);if(c.authorId!==m.studentId&&m.role!=='operator')fail('FORBIDDEN');if(c.photoId)deleted.push(c.photoId);d.comments=d.comments.filter(x=>x.id!==c.id);return null}
 case 'comments.removeForPost':{const post=postAccess(d,p.postId,true);if(post.ownerId!==m.studentId&&m.role!=='operator')fail('FORBIDDEN');removeComments(d,post.id,deleted);return null}
  default:fail('UNKNOWN_ACTION');
  }
 }
 function visitorIdentity(p:Record<string,any>){
  const key=text(p.visitorKey,36,36);
  if(!/^[0-9a-f-]{36}$/.test(key))fail('VALIDATION');
  const publicId=crypto.hash('visitor:'+key).slice(0,32);
  return {studentId:'visitor-'+publicId,publicId,nickname:p.nickname===undefined?'방문자':text(p.nickname,16)||'방문자',name:'방문자',role:'student' as const};
 }
 function marathonSnapshot(d:Database,m?:Member){
  const asOf=host.now(),week=seoulWeek(asOf);
  const rows=d.members.filter(member=>member.deletedAt===undefined).flatMap(member=>{
   const personal=d.personal.find(row=>row.studentId===member.studentId)?.state;
   const seconds=weeklyReadingSeconds(personal?.sessions??[],personal?.active??null,asOf,{capActiveAtCheckpoint:true});
   if(member.role==='operator'&&seconds===0)return [];
   const isMe=member.studentId===m?.studentId;
   return [{id:isMe?'local':member.publicId!,nickname:author(member),koriId:personal?.profile.koriId,seconds,isMe}];
  }).sort((a,b)=>b.seconds-a.seconds||a.id.localeCompare(b.id));
  const guests=d.personal.filter(row=>row.studentId.startsWith('visitor-')).map(({state})=>({
   nickname:state.profile.nickname+' · 방문자',seconds:weeklyReadingSeconds(state.sessions,null,asOf),isMe:false
  })).filter(row=>row.seconds>0).map((row,index)=>({...row,id:'visitor-'+index}));
  const visible=m?rows:rows.filter(row=>row.seconds>0).map((row,index)=>({id:String(index+1),nickname:'독자 '+(index+1),seconds:row.seconds,isMe:false}));
  return{rows:[...visible,...guests].sort((a,b)=>b.seconds-a.seconds||a.id.localeCompare(b.id)),startDay:week.startDay,endDay:week.endDay,asOf}}
 function publicOperatorPhoto(d:Database,post:Post){
  return post.type!=='memo'&&post.owner!=='sample'&&post.publicNotice!==false&&
   d.members.some(member=>member.role==='operator'&&member.studentId===post.ownerId)?post.photoId:undefined;
 }
 function readPublicPhoto(d:Database,p:Record<string,any>){
  const photoId=id(p.id);
  const comment=d.comments.find(c=>c.photoId===photoId);
  if(comment)postAccess(d,comment.postId,false,true);
  else if(!d.posts.some(post=>post.photoId===photoId&&publicOperatorPhoto(d,post)===photoId))fail('NOT_FOUND','공개된 게시글 사진을 찾을 수 없어요.');
  const file=host.readPhoto(photoId);
  return {base64:host.encodeBase64(file.bytes),mime:file.mime};
 }
 function publicLibrary(d:Database,visitor?:Member){
  const settings=initialSettings();
  settings.site=d.settings.site;
  settings.defaultCohortId=d.settings.defaultCohortId;
  settings.cohorts=d.settings.cohorts.map(({id,title,requiredWeeks,archived,bookTitle,bookIsbn,bookCoverUrl})=>({
   id,title,requiredWeeks,archived,bookTitle,bookIsbn,bookCoverUrl,participantIds:[]
  }));
  const posts=d.posts.filter(p=>p.owner!=='sample'&&p.publicNotice!==false).map(p=>({
   id:p.id,cohortId:p.cohortId,owner:'public',author:p.type==='notice'||p.type==='prompt'?'운영자':p.ownerId?.startsWith('visitor-')?p.author:d.members.find(member=>member.studentId===p.ownerId)?.nickname||'익명 독자',
   title:p.title,body:p.body,createdAt:p.createdAt,type:p.type,week:p.type==='notice'||p.type==='prompt'?0:p.week,
   scope:p.scope,bookTitle:p.bookTitle,pageNumber:p.pageNumber,quote:p.quote,bookIsbn:p.bookIsbn,bookCoverUrl:p.bookCoverUrl,photoId:publicOperatorPhoto(d,p),
   ...(visitor&&p.ownerId===visitor.studentId?{visitorOwned:true,revision:p.revision}:{})
  }));
  const guestbook=d.guestbook.filter(g=>g.owner==='visitor').map(g=>({id:g.id,body:g.body,createdAt:g.createdAt,owner:'public',author:g.author,...(visitor&&g.ownerId===visitor.studentId?{visitorOwned:true,revision:g.revision}:{})}));
  return {posts,guestbook,settings};
 }
 function recordVisitor(d:Database,p:Record<string,any>,wrote=false){
  const actor=visitorIdentity(p),day=seoulDay(host.now());
  const cutoff=seoulDay(host.now()-29*86400000);
  let row=d.personal.find(record=>record.studentId===actor.studentId);
  if(!row){row={studentId:actor.studentId,state:emptyPersonal(actor),revision:0};d.personal.push(row)}
  const visited=row.visitDays?.includes(day);
  const written=row.writeDays?.includes(day);
  if(!visited)row.visitDays=[...(row.visitDays??[]).filter(date=>date>=cutoff),day];
  if(wrote&&!written)row.writeDays=[...(row.writeDays??[]).filter(date=>date>=cutoff),day];
  return !visited||(wrote&&!written);
 }
 function likedPost(post:Post,visitor:boolean){
  return post.owner!=='sample'&&(!visitor||post.publicNotice!==false);
 }
 function voterId(d:Database,m:Member){
  const account=d.members.find(account=>account.studentId===m.studentId);
  return crypto.hash('post-like:'+(account?.publicId??m.studentId));
 }
 function likeSummary(voters:string[],key:string){return {count:voters.length,liked:voters.includes(key)}}
 function postLikes(d:Database,m:Member,visitor=false){
  const visible=new Set(d.posts.filter(post=>likedPost(post,visitor)).map(post=>post.id));
  const key=voterId(d,m);
  return Object.fromEntries(d.postLikes.filter(row=>visible.has(row.postId)).map(row=>[row.postId,likeSummary(row.voters,key)]));
 }
 function setPostLike(d:Database,m:Member,input:Record<string,any>,visitor=false){
  const postId=id(input.postId),post=d.posts.find(post=>post.id===postId);
  if(!post||!likedPost(post,visitor))fail('NOT_FOUND','게시글을 찾을 수 없어요.');
  if(typeof input.liked!=='boolean')fail('VALIDATION');
  const likes=d.postLikes;
  const old=likes.find(row=>row.postId===postId);
  const voters=old?.voters??[],key=voterId(d,m);
  const next=input.liked?[...new Set([...voters,key])]:voters.filter(voter=>voter!==key);
  if(old)old.voters=next;
  else if(next.length)likes.push({postId,voters:next});
  return likeSummary(next,key);
 }
 function visitorStats(d:Database){
  const now=host.now();
  const visitors=d.personal.filter(row=>row.studentId.startsWith('visitor-'));
  return [1,7,30].map(days=>{
   const start=seoulDay(now-(days-1)*86400000);
   return {days,visitors:visitors.filter(row=>row.visitDays?.some(day=>day>=start)).length,
    writers:visitors.filter(row=>row.writeDays?.some(day=>day>=start)).length};
  });
 }
 function saveVisitorPost(d:Database,p:Record<string,any>){
  storeVisitorPost(d,p);
  recordVisitor(d,p,true);
  host.write(d);
  return publicLibrary(d,visitorIdentity(p)).posts;
 }
 function storeVisitorPost(d:Database,p:Record<string,any>){
  const visitor=visitorIdentity(p),input=object(p.post),pid=id(input.id);
  if(!['reading','mission','memo'].includes(input.type))fail('FORBIDDEN');
  const existing=d.posts.find(post=>post.id===pid);
  if(existing){
   if(existing.ownerId!==visitor.studentId)fail('CONFLICT');
   return;
  }
  const recent=d.posts.filter(post=>post.ownerId?.startsWith('visitor-')&&host.now()-post.createdAt<60000);
  if(recent.length>=20||recent.some(post=>post.ownerId===visitor.studentId&&host.now()-post.createdAt<10000))fail('THROTTLED','잠시 뒤 다시 남겨 주세요.');
  const post={id:pid,owner:'local',ownerId:visitor.studentId,revision:0,type:input.type,title:input.title,body:input.body,
   cohortId:input.cohortId,week:input.week,bookTitle:input.bookTitle,pageNumber:input.pageNumber,quote:input.quote,scope:input.scope,publicNotice:true};
  putPost(d,visitor,post,[],[]);
 }
 function changeVisitorPost(d:Database,p:Record<string,any>,remove:boolean){
  const visitor=visitorIdentity(p),input=object(p.post);
  const old=d.posts.find(post=>post.id===id(input.id));
  if(!old)fail('NOT_FOUND');
  if(old.ownerId!==visitor.studentId||!['reading','mission','memo'].includes(old.type))fail('FORBIDDEN');
  if(old.revision!==integer(input.revision,1,Number.MAX_SAFE_INTEGER))fail('CONFLICT','다른 창에서 글이 변경됐어요. 새로고침해 주세요.');
  if(old.scope!=='library')cohort(d,cohortId(old),true);
  const deleted:string[]=[];
  if(remove){
   removeComments(d,old.id,deleted);
   d.postLikes=d.postLikes.filter(like=>like.postId!==old.id);
   if(old.photoId)deleted.push(old.photoId);
   d.posts=d.posts.filter(post=>post.id!==old.id);
  }else{
   putPost(d,visitor,{...old,title:input.title,body:input.body,week:input.week,bookTitle:input.bookTitle,pageNumber:input.pageNumber,quote:input.quote},[],deleted);
  }
  d.garbagePhotos=[...new Set([...d.garbagePhotos,...deleted])];
  host.write(d);
  for(const photo of deleted){try{host.deletePhoto(photo)}catch{/* Retry cleanup on the next successful mutation. */}}
  return publicLibrary(d,visitor).posts;
 }
 function patchReading(d:Database,m:Member,p:Record<string,any>,visitor=false){
  const row=d.personal.find(personal=>personal.studentId===m.studentId);
  const sessionId=id(p.sessionId);
  if(!visitor&&integer(p.expectedRevision,0,Number.MAX_SAFE_INTEGER)!==(row?.revision??0))fail('CONFLICT','다른 창에서 기록이 바뀌었어요. 새로고침해 주세요.');
  if(!row||!row.state.sessions.some(session=>session.id===sessionId))fail('NOT_FOUND','해당 독서 기록을 찾을 수 없어요.');
  const change:ReadingRecordChange=p.remove===true?{remove:true}:{pageReached:p.pageReached===null?null:integer(p.pageReached,0,Number.MAX_SAFE_INTEGER)};
  row.state.sessions=changeReadingRecord(row.state.sessions,sessionId,change);
  row.revision++;
  return {sessions:row.state.sessions,revision:row.revision};
 }
 function visitorReading(d:Database,p:Record<string,any>,save=false){
  const actor=visitorIdentity(p);
  let row=d.personal.find(record=>record.studentId===actor.studentId);
  if(!save)return row?.state.sessions??[];
  const input=object(p.session);
  const session=cleanSession({...input,studentId:actor.studentId},actor,false);
  const now=host.now(),end=session.endedAt!;
  if(end>now+60000||end<now-86400000||end-session.startedAt>43200000)fail('VALIDATION','독서 시각을 확인해 주세요.');
  session.seconds=Math.floor((end-session.startedAt)/1000);
  const prior=row?.state.sessions??[];
  if(prior.some(s=>s.id===session.id))return prior;
  if(prior.length>=10000||prior.some(s=>s.startedAt<end&&(s.endedAt??0)>session.startedAt))fail('CONFLICT','겹치는 독서 시간이 이미 저장됐어요.');
  session.visitorNickname=actor.nickname;
  if(p.post!==undefined)storeVisitorPost(d,p);
  if(!row){
   row={studentId:actor.studentId,state:emptyPersonal(actor),revision:0};
   d.personal.push(row);
  }
  row.state.profile.nickname=actor.nickname;
  row.state.sessions=[session,...prior];
  row.revision++;
  recordVisitor(d,p,p.post!==undefined);
  host.write(d);
  return row.state.sessions;
 }
 function visit(d:Database,p:Record<string,any>){
  const actor=visitorIdentity(p),gid=id(p.id),body=text(p.body,300,1);
  const nickname=p.nickname===undefined?'':text(p.nickname,16);
  const author=nickname&&nickname!=='방문자'?`${nickname} · 방문자`:'방문자';
  const existing=d.guestbook.find(g=>g.id===gid);
  if(existing){
   if(existing.ownerId!==actor.studentId||existing.body!==body)fail('CONFLICT');
   return publicLibrary(d,actor).guestbook;
  }
  if(d.guestbook.filter(g=>g.owner==='visitor'&&host.now()-g.createdAt<60000).length>=20||
     d.guestbook.some(g=>g.ownerId===actor.studentId&&host.now()-g.createdAt<30000))fail('THROTTLED','잠시 뒤 다시 남겨 주세요.');
  recordVisitor(d,p,true);
  d.guestbook.push({id:gid,owner:'visitor',ownerId:actor.studentId,author,body,createdAt:host.now(),revision:1});
  host.write(d);
  return publicLibrary(d,actor).guestbook;
 }
 function changeVisitorGuest(d:Database,p:Record<string,any>,remove:boolean){
  const visitor=visitorIdentity(p),entry=d.guestbook.find(g=>g.id===id(p.id));
  if(!entry)fail('NOT_FOUND');
  if(entry.owner!=='visitor'||entry.ownerId!==visitor.studentId)fail('FORBIDDEN');
  if(entry.revision!==integer(p.revision,1,Number.MAX_SAFE_INTEGER))fail('CONFLICT','다른 창에서 글이 변경됐어요. 새로고침해 주세요.');
  if(remove)d.guestbook=d.guestbook.filter(g=>g.id!==entry.id);
  else{entry.body=text(p.body,300,1);entry.revision++}
  host.write(d);
  return publicLibrary(d,visitor).guestbook;
 }
 function publicResponse(d:Database,value:any,actor:Account|undefined){
  if(!actor||actor.role==='operator')return clone(value);
  const opaque=(sid:unknown)=>{if(typeof sid!=='string'||sid===actor.studentId)return sid;return d.members.find(account=>account.studentId===sid)?.publicId??crypto.hash('legacy-public:'+d.members[0].salt+':'+sid).slice(0,32)};
  function project(v:any):any{if(Array.isArray(v))return v.map(project);if(!v||typeof v!=='object')return v;return Object.fromEntries(Object.entries(v).map(([key,child])=>[key,key==='participantIds'?(Array.isArray(child)?child.filter(sid=>sid===actor!.studentId):[]):['ownerId','authorId','studentId'].includes(key)?opaque(child):project(child)]))}
  return project(value);
 }
 function limitRequests(limits:Array<[string,number]>){
  const window=Math.floor(host.now()/60000);
  const counters=limits.map(([key,limit])=>{
   const cacheKey='bookmate-rate:'+key+':'+window;
   const count=Number(host.cacheGet(cacheKey)||0);
   if(count>=limit)fail('THROTTLED','요청이 너무 많아요. 잠시 뒤 다시 시도해 주세요.');
   return {cacheKey,count};
  });
  for(const {cacheKey,count} of counters)host.cachePut(cacheKey,String(count+1),120);
 }
 function bookmate(request:Request):Response{
  const uploaded:string[]=[],deleted:string[]=[];
  try{
   const r=object(request) as Request;
   if(typeof r.action!=='string'||!ACTIONS.has(r.action))fail('UNKNOWN_ACTION');
   const presence= r.action.startsWith('presence.')||r.action.startsWith('visitor.presence');
   return host.withLock(()=>{
    if(r.action==='presence.leave'){closePresence(presenceLease(object(r.payload).leaseId));return {ok:true,data:null}}
    if(r.action==='presence.sync')return {ok:true,data:clone(presenceRequest(r))};
    if(r.action==='visitor.presence.leave'){removePresence(visitorIdentity(object(r.payload)).studentId);return {ok:true,data:null}}
    if(r.action==='visitor.presence'){const p=object(r.payload);return {ok:true,data:syncPresence(visitorIdentity(p),{...p,reading:false,bookTitle:''},true)}}

    if(r.action==='auth.enter'){
     const sid=student(object(r.payload).studentId);
     limitRequests([[sid===reserved?'operator-login':'login',sid===reserved?15:90]]);
    }
    if(VISITOR_WRITE_ACTIONS.has(r.action)){
     const visitor=visitorIdentity(object(r.payload));
     limitRequests([['visitor-write',240],[visitor.studentId,30]]);
    }
    if(VISITOR_READ_ACTIONS.has(r.action)){
     const p=object(r.payload??{});
     const limits:Array<[string,number]>=[r.action==='visitor.photo'?['visitor-photo',600]:['visitor-read',360]];
     if(p.visitorKey!==undefined)limits.push(['read:'+visitorIdentity(p).studentId,60]);
     limitRequests(limits);
    }
    const trackKey=r.action==='visitor.track'?'bookmate-visit:'+visitorIdentity(object(r.payload)).studentId+':'+seoulDay(host.now()):undefined;
    if(trackKey&&host.cacheGet(trackKey))return {ok:true,data:null};
    if(trackKey)limitRequests([['visitor-track',180]]);
    const d=getDb();
    if(r.action==='visitor.likes'||r.action==='visitor.like'){
     const p=object(r.payload),visitor=visitorIdentity(p);
     if(r.action==='visitor.likes')return {ok:true,data:postLikes(d,visitor,true)};
     const data=setPostLike(d,visitor,p,true);host.write(d);return {ok:true,data};
    }
    if(r.action==='visitor.photo')return {ok:true,data:readPublicPhoto(d,object(r.payload))};
    if(r.action==='visitor.marathon')return {ok:true,data:marathonSnapshot(d)};
    if(r.action==='visitor.library'){const p=object(r.payload??{});return {ok:true,data:publicLibrary(d,p.visitorKey===undefined?undefined:visitorIdentity(p))}}
    if(r.action==='visitor.track'){
     if(recordVisitor(d,object(r.payload)))host.write(d);
     host.cachePut(trackKey!,'1',21600);
     return {ok:true,data:null};
    }
    if(r.action==='visitor.session.patch'){const p=object(r.payload);const data=patchReading(d,visitorIdentity(p),p,true);host.write(d);return {ok:true,data}}
    if(r.action==='visitor.reading')return {ok:true,data:visitorReading(d,object(r.payload))};
    if(r.action==='visitor.reading.save')return {ok:true,data:visitorReading(d,object(r.payload),true)};
    if(r.action==='visitor.post.update'||r.action==='visitor.post.delete')return {ok:true,data:changeVisitorPost(d,object(r.payload),r.action==='visitor.post.delete')};
    if(r.action==='visitor.guestbook.update'||r.action==='visitor.guestbook.delete')return {ok:true,data:changeVisitorGuest(d,object(r.payload),r.action==='visitor.guestbook.delete')};
    if(r.action==='visitor.post')return {ok:true,data:saveVisitorPost(d,object(r.payload))};
    if(r.action==='visitor.guestbook')return {ok:true,data:visit(d,object(r.payload))};
    const visitorComments=['visitor.comments.list','visitor.comments.add','visitor.comments.remove'].includes(r.action);
    const visitor=visitorComments?visitorIdentity(object(r.payload)):undefined;
    const actor=visitorComments||r.action==='auth.enter'?undefined:authenticate(d,r.token);
    const result:any=visitor?dispatchComments(d,{...r,action:r.action.slice('visitor.'.length)},visitor,uploaded,deleted,true):dispatch(d,r,uploaded,deleted);
    const projectComment=(c:Comment)=>({id:c.id,postId:c.postId,body:c.body,createdAt:c.createdAt,photoId:c.photoId,
     author:c.authorId.startsWith('visitor-')?c.author+' · 방문자':d.members.find(m=>m.studentId===c.authorId)?.nickname||'익명 독자',
     visitorOwned:c.authorId===visitor?.studentId});
    const data=visitorComments?(Array.isArray(result)?result.map(projectComment):result?projectComment(result):null):publicResponse(d,result,actor);
    if(['auth.leave','auth.password','member.update'].includes(r.action))rotatePresenceEpoch();
    if(READ_ACTIONS.has(r.action)||r.action==='visitor.comments.list')return {ok:true,data:clone(data)};
    d.garbagePhotos=d.garbagePhotos.filter(photo=>{try{host.deletePhoto(photo);return false}catch{return true}});
    d.garbagePhotos=[...new Set([...d.garbagePhotos,...deleted])];
    host.write(d);
    for(const photo of d.garbagePhotos){try{host.deletePhoto(photo)}catch{/* Retry cleanup on the next successful RPC. */}}
    return {ok:true,data:clone(data)};
   },presence?350:5000);
  }catch(e){
   console.error('[bookmate 저장 오류]',e instanceof RpcError?e.code:'INTERNAL',e instanceof Error?e.stack:String(e));
   for(const photo of uploaded){try{host.deletePhoto(photo)}catch{/* A later owner cleanup can remove the private file. */}}
   return {ok:false,error:{code:e instanceof RpcError?e.code:'INTERNAL',message:e instanceof RpcError?e.message:'서버 저장 중 오류가 발생했어요. 다시 시도해 주세요.'}};
  }
 }
 function setup_(config:{studentId?:string;name:string;nickname?:string;password:string}){host.assertOwner();return host.withLock(()=>{if(host.read())fail('ALREADY_CONFIGURED');if(config.studentId!==undefined&&config.studentId!==reserved)fail('VALIDATION');const d=emptyDb();createAccount(d,{...config,studentId:reserved},'operator');host.write(d);return{configured:true}})}
 function resetPassword_(sid:string,newPassword:string){host.assertOwner();return host.withLock(()=>{const d=getDb(),m=d.members.find(m=>m.studentId===student(sid));if(!m)fail('NOT_FOUND');m.salt=random(16);m.passwordHash=crypto.password(password(newPassword,m.role==='operator'?12:8),m.salt);d.tokens=d.tokens.filter(t=>t.studentId!==m.studentId);rotatePresenceEpoch();host.write(d);return{reset:true}})}
 return{bookmate,setup_,resetPassword_};
}
const READ_ACTIONS=new Set(['post.likes','operator.visitors','operator.members','presence.sync','auth.current','member.list','library.load','library.shared','marathon.list','operator.load','comments.list','photo.get','report.collect']);
const VISITOR_WRITE_ACTIONS=new Set(['visitor.comments.add','visitor.comments.remove','visitor.like','visitor.session.patch','visitor.reading.save','visitor.post','visitor.post.update','visitor.post.delete','visitor.guestbook','visitor.guestbook.update','visitor.guestbook.delete']);
const VISITOR_READ_ACTIONS=new Set(['visitor.comments.list','visitor.library','visitor.likes','visitor.reading','visitor.marathon','visitor.photo']);
const ACTIONS=new Set(['visitor.comments.list','visitor.comments.add','visitor.comments.remove','visitor.post.update','visitor.post.delete','visitor.guestbook.update','visitor.guestbook.delete','presence.leave','visitor.presence.leave','library.session.patch','visitor.session.patch','visitor.photo','post.likes','post.like','visitor.likes','visitor.like','operator.visitors','visitor.track','visitor.reading','visitor.reading.save','visitor.post','visitor.marathon','visitor.library','visitor.guestbook','visitor.presence','operator.deleteMember','operator.setMemberDeleted','operator.members','operator.allowStudents','operator.removeAllowed','operator.issueReset','presence.sync','invite.issue','auth.enter','auth.current','auth.leave','auth.password','member.update','member.list','library.load','library.shared','marathon.list','library.save','operator.load','operator.save','cohort.join','comments.list','comments.add','comments.remove','comments.removeForPost','photo.get','report.collect']);
export function photoMime(bytes:Uint8Array):string|undefined{if(bytes.length>=8&&[137,80,78,71,13,10,26,10].every((v,i)=>bytes[i]===v))return'image/png';if(bytes.length>=3&&bytes[0]===255&&bytes[1]===216&&bytes[2]===255)return'image/jpeg';if(bytes.length>=12&&String.fromCharCode(...bytes.slice(0,4))==='RIFF'&&String.fromCharCode(...bytes.slice(8,12))==='WEBP')return'image/webp';return undefined}
export function createMemoryHost(options:{crypto?:CryptoProvider;now?:()=>number;reservedAdminId?:string;owner?:boolean;randomBytes?:(n:number)=>Uint8Array}={}){let db:Database|null=null,counter=0;const files=new Map<string,{bytes:Uint8Array;mime:string;cohortId:string}>();const cache=new Map<string,{value:string;expiresAt:number}>();let locked=false;const host:BackendHost&{files:typeof files;inspect:()=>Database|null}={crypto:options.crypto,reservedAdminId:options.reservedAdminId,now:options.now??(()=>Date.now()),randomBytes:options.randomBytes??(n=>globalThis.crypto.getRandomValues(new Uint8Array(n))),assertOwner:()=>{if(options.owner===false)fail('FORBIDDEN')},withLock:fn=>{if(locked)fail('LOCKED');locked=true;try{return fn()}finally{locked=false}},read:()=>db?clone(db):null,write:v=>{db=clone(v)},cacheGet:key=>{const entry=cache.get(key);return entry&&entry.expiresAt>host.now()?entry.value:null},cachePut:(key,value,ttlSeconds)=>{cache.set(key,{value,expiresAt:host.now()+ttlSeconds*1000})},decodeBase64:s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)),encodeBase64:b=>{let raw='';for(let i=0;i<b.length;i+=8192)raw+=String.fromCharCode(...b.slice(i,i+8192));return btoa(raw)},createPhoto:(bytes,mime,cohortId)=>{const key=`photo-${++counter}`;files.set(key,{bytes:bytes.slice(),mime,cohortId});return key},readPhoto:key=>{const f=files.get(key);if(!f)fail('NOT_FOUND');return{bytes:f.bytes.slice(),mime:f.mime}},deletePhoto:key=>{files.delete(key)},files,inspect:()=>db?clone(db):null};return host}











