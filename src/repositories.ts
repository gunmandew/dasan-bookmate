import {COAT_COLORS} from './kori-colors';
import {remoteEnabled,remoteAuth,remoteLibrary,remoteRpc} from './remote';
import {postInputError,resolveBoardForm} from './board-form';
import {validMemoPage} from './exchange';
import {randomKoriId,validKoriId} from './kori';
import {canOperate,assertOperator,postCohort,loadOperatorState,registerSubmission} from './operator';
import {loadState,SEED,STORAGE_KEY,type State} from './data';
export type Member={studentId:string;name:string;nickname:string;role?:'student'|'operator'};
export type AuthInput=Member&{password?:string;inviteCode?:string;resetCode?:string;rememberMe?:boolean;visitorKey?:string};
export interface AuthRepository{enter(input:AuthInput):Promise<Member>;current():Promise<Member|null>;leave():Promise<void>;update?(nickname:string):Promise<Member>}
export interface LibraryRepository{load(member:Member):Promise<State>;save(studentId:string,state:State,basis?:State):Promise<void>}
export const MEMBERS_KEY='dasan-bookmate-members-v1',CURRENT_MEMBER_KEY='dasan-bookmate-current-member-v1',LEGACY_OWNER_KEY='dasan-bookmate-legacy-owner-v1',SHARED_BOARD_KEY='dasan-bookmate-board-v1';
export const memberStateKey=(id:string)=>`${STORAGE_KEY}:student:${id}`;
export function normalizeMemberInput(input:Member):Member{const studentId=input.studentId.normalize('NFKC').trim().toLowerCase(),name=input.name.trim(),nickname=input.nickname.trim();if(!/^\d{3,12}$/.test(studentId))throw new Error('학번은 숫자 3~12자리로 입력해 주세요.');if(!name||name.length>30)throw new Error('이름을 30자 이내로 입력해 주세요.');if(nickname.length>16)throw new Error('닉네임을 16자 이내로 입력해 주세요.');return{studentId,name,nickname}}
function members():Record<string,Member>{try{const raw=JSON.parse(localStorage.getItem(MEMBERS_KEY)||'{}');const result:Record<string,Member>={};for(const value of Object.values(raw)){try{const member=normalizeMemberInput(value as Member);result[member.studentId]=member}catch{/* Ignore malformed profiles. */}}return result}catch{return{}}}
export const memberDirectory={async list(actorId:string){if(remoteEnabled())return remoteRpc<Member[]>('member.list');assertOperator(actorId);return Object.values(members())}};
export const invitationRepository={async issue(actorId:string,studentId:string):Promise<{code:string}>{
 assertOperator(actorId);if(!remoteEnabled())throw new Error('학생 초대 코드는 서버에 연결된 서재에서 발급할 수 있어요.');
 const id=studentId.normalize('NFKC').trim();if(!/^\d{3,12}$/.test(id))throw new Error('학번은 숫자 3~12자리로 입력해 주세요.');
 return remoteRpc<{code:string}>('invite.issue',{studentId:id});
}};
export const localMembers:AuthRepository={
 async enter(input){const member=normalizeMemberInput(input);const all=members();if(!Object.keys(all).length&&!localStorage.getItem(LEGACY_OWNER_KEY))localStorage.setItem(LEGACY_OWNER_KEY,member.studentId);all[member.studentId]=member;localStorage.setItem(MEMBERS_KEY,JSON.stringify(all));localStorage.setItem(CURRENT_MEMBER_KEY,member.studentId);return member},
 async current(){const id=localStorage.getItem(CURRENT_MEMBER_KEY);return id?members()[id]??null:null},
 async leave(){localStorage.removeItem(CURRENT_MEMBER_KEY)}
};
function ownState(state:State,member:Member):State{return{...state,profile:{...state.profile,...member,nickname:member.nickname||member.name},sessions:state.sessions.filter(s=>!s.studentId||s.studentId===member.studentId).map(s=>({...s,studentId:member.studentId})),active:state.active&&(!state.active.studentId||state.active.studentId===member.studentId)?{...state.active,studentId:member.studentId}:null}}
function mergeOwned<T extends{id:string;owner:string;ownerId?:string}>(current:T[],desired:T[],studentId:string):T[]{if(canOperate(studentId))return desired;const owned=(row:T)=>row.owner==='local'&&row.ownerId===studentId;const next=new Map(desired.map(row=>[row.id,row]));const ids=new Set(current.map(row=>row.id));const kept=current.flatMap(row=>{if(!owned(row))return[row];const proposed=next.get(row.id);return proposed?[owned(proposed)?proposed:row]:[]});return[...kept,...desired.filter(row=>!ids.has(row.id)&&owned(row))]}
function writablePost(post:import('./data').Post|undefined,studentId:string){if(!post)return false;if(post.type==='memo'&&post.scope==='library')return true;const cohort=loadOperatorState().cohorts.find(c=>c.id===postCohort(post));return !!cohort&&(canOperate(studentId)||!cohort.archived)}
export function canCommentOnPost(postId:string,studentId:string){const post=loadState(SHARED_BOARD_KEY).posts.find(p=>p.id===postId);return !!post&&post.type!=='memo'&&writablePost(post,studentId)}
export function canManagePost(postId:string,studentId:string){const post=loadState(SHARED_BOARD_KEY).posts.find(p=>p.id===postId);return !!post&&writablePost(post,studentId)&&(canOperate(studentId)||(post.owner==='local'&&post.ownerId===studentId))}
export const localLibrary:LibraryRepository={
 async load(member){const key=memberStateKey(member.studentId);const legacy=localStorage.getItem(LEGACY_OWNER_KEY)===member.studentId&&!localStorage.getItem(key);const hasState=!!localStorage.getItem(key);let state=hasState?loadState(key):legacy?loadState():structuredClone(SEED);if(!hasState&&(!legacy||!localStorage.getItem(STORAGE_KEY)))state.profile.color=COAT_COLORS[Math.floor(Math.random()*COAT_COLORS.length)].value;
  if(legacy){state.posts=state.posts.map(p=>p.owner==='local'&&!p.ownerId?{...p,ownerId:member.studentId}:p);state.guestbook=state.guestbook.map(g=>g.owner==='local'&&!g.ownerId?{...g,ownerId:member.studentId}:g)}
  if(localStorage.getItem(SHARED_BOARD_KEY)){const shared=loadState(SHARED_BOARD_KEY);state={...state,posts:shared.posts,guestbook:shared.guestbook}}
  if(!validKoriId(state.profile.koriId))state.profile.koriId=randomKoriId();
  state.guestbook=state.guestbook.map(g=>{const person=g.ownerId?members()[g.ownerId]:undefined;return person?{...g,author:person.nickname||person.name}:g});state=ownState(state,member);await localLibrary.save(member.studentId,state);return state;
 },
 async save(studentId,state){const member=normalizeMemberInput({studentId,name:state.profile.name||'로컬 이용자',nickname:state.profile.nickname===state.profile.name?'':state.profile.nickname});const safe=ownState(state,member);const shared=loadState(SHARED_BOARD_KEY);const config=loadOperatorState();
  for(const post of safe.posts){const old=shared.posts.find(p=>p.id===post.id);if(JSON.stringify(post)!==JSON.stringify(old)&&(canOperate(studentId)||post.ownerId===studentId)){if(post.pageNumber!==undefined&&!validMemoPage(post.pageNumber))throw new Error('쪽수는 1~100,000 사이의 정수로 입력해 주세요.');const error=postInputError(post,resolveBoardForm(config));if(error)throw new Error(error);if(!post.body.trim()||post.body.length>10000)throw new Error('내용은 1~10,000자로 입력해 주세요.');if(post.bookTitle!==undefined&&(typeof post.bookTitle!=='string'||post.bookTitle.length>200))throw new Error('책 제목을 확인해 주세요.');}}
  if(!canOperate(studentId))for(const old of shared.posts){if(old.owner==='local'&&old.ownerId===studentId){const next=safe.posts.find(p=>p.id===old.id);if(JSON.stringify(next)!==JSON.stringify(old)&&old.scope!=='library'&&config.cohorts.find(c=>c.id===postCohort(old))?.archived)throw new Error('보관된 기수의 글은 변경할 수 없어요.')}}
  for(const post of safe.posts){const old=shared.posts.find(p=>p.id===post.id);if(post.owner==='local'&&post.ownerId===studentId&&JSON.stringify(post)!==JSON.stringify(old)&&!canOperate(studentId)){const cohort=config.cohorts.find(c=>c.id===postCohort(post));if(!(post.type==='memo'&&post.scope==='library')&&(!cohort||cohort.archived||!['reading','mission','memo'].includes(post.type)))throw new Error('이 기수에 글을 남길 수 없어요.');if(post.type!=='memo')registerSubmission(studentId,cohort!.id)}}
  safe.posts=mergeOwned(shared.posts,safe.posts,studentId);safe.guestbook=mergeOwned(shared.guestbook,safe.guestbook,studentId).sort((a,b)=>b.createdAt-a.createdAt);const writes:[[string,string],[string,string]]=[[memberStateKey(studentId),JSON.stringify(safe)],[SHARED_BOARD_KEY,JSON.stringify({...structuredClone(SEED),posts:safe.posts,guestbook:safe.guestbook})]];const previous=writes.map(([key])=>({key,value:localStorage.getItem(key)}));try{for(const [key,value]of writes)localStorage.setItem(key,value)}catch{for(const old of previous){if(localStorage.getItem(old.key)!==old.value){try{if(old.value===null)localStorage.removeItem(old.key);else localStorage.setItem(old.key,old.value)}catch{/* Preserve recoverable copies if storage itself is unavailable. */}}}throw new Error('기록을 저장하지 못했어요. 다시 시도해 주세요.')}}
};
// Replace these implementations with remote adapters; components depend on contracts above.
export const authRepository:AuthRepository={enter:input=>remoteEnabled()?remoteAuth.enter(input):localMembers.enter(input),current:()=>remoteEnabled()?remoteAuth.current():localMembers.current(),leave:()=>remoteEnabled()?remoteAuth.leave():localMembers.leave(),update:async nickname=>{if(remoteEnabled())return remoteAuth.update(nickname);const current=await localMembers.current();if(!current)throw new Error('로그인을 확인해 주세요.');return localMembers.enter({...current,nickname})}};
export const libraryRepository:LibraryRepository={load:async member=>{if(!remoteEnabled())return localLibrary.load(member);const state=await remoteLibrary.load(member);if(!validKoriId(state.profile.koriId))state.profile.koriId=randomKoriId();return state},save:(id,state,basis)=>remoteEnabled()?remoteLibrary.save(id,state,basis):localLibrary.save(id,state)};
export type BookEdition={isbn:string;title:string;authors:string[];pageCount:number|null;heightMm:number|null;widthMm:number|null;thicknessMm:number|null;coverUrl:string|null;source:string;dimensionsVerified:boolean};
export interface BookCatalogProvider{search(query:string):Promise<BookEdition[]>;getEdition(isbn:string):Promise<BookEdition|null>}
