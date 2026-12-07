import {loadState,persist,SEED,STORAGE_KEY,type State} from './data';
export type Member={studentId:string;name:string;nickname:string};
export interface AuthRepository{enter(input:Member):Promise<Member>;current():Promise<Member|null>;leave():Promise<void>}
export interface LibraryRepository{load(member:Member):Promise<State>;save(studentId:string,state:State):Promise<void>}
export const MEMBERS_KEY='dasan-bookmate-members-v1',CURRENT_MEMBER_KEY='dasan-bookmate-current-member-v1',LEGACY_OWNER_KEY='dasan-bookmate-legacy-owner-v1',SHARED_BOARD_KEY='dasan-bookmate-board-v1';
export const memberStateKey=(id:string)=>`${STORAGE_KEY}:student:${id}`;
export function normalizeMemberInput(input:Member):Member{const studentId=input.studentId.normalize('NFKC').trim(),name=input.name.trim(),nickname=input.nickname.trim();if(!/^\d{3,12}$/.test(studentId))throw new Error('학번은 숫자 3~12자리로 입력해 주세요.');if(!name||name.length>30)throw new Error('이름을 30자 이내로 입력해 주세요.');if(!nickname||nickname.length>16)throw new Error('닉네임을 16자 이내로 입력해 주세요.');return{studentId,name,nickname}}
function members():Record<string,Member>{try{const raw=JSON.parse(localStorage.getItem(MEMBERS_KEY)||'{}');const result:Record<string,Member>={};for(const value of Object.values(raw)){try{const member=normalizeMemberInput(value as Member);result[member.studentId]=member}catch{/* Ignore malformed profiles. */}}return result}catch{return{}}}
export const localMembers:AuthRepository={
 async enter(input){const member=normalizeMemberInput(input);const all=members();if(!Object.keys(all).length&&!localStorage.getItem(LEGACY_OWNER_KEY))localStorage.setItem(LEGACY_OWNER_KEY,member.studentId);all[member.studentId]=member;localStorage.setItem(MEMBERS_KEY,JSON.stringify(all));localStorage.setItem(CURRENT_MEMBER_KEY,member.studentId);return member},
 async current(){const id=localStorage.getItem(CURRENT_MEMBER_KEY);return id?members()[id]??null:null},
 async leave(){localStorage.removeItem(CURRENT_MEMBER_KEY)}
};
function ownState(state:State,member:Member):State{return{...state,profile:{...state.profile,...member},sessions:state.sessions.filter(s=>!s.studentId||s.studentId===member.studentId).map(s=>({...s,studentId:member.studentId})),active:state.active&&(!state.active.studentId||state.active.studentId===member.studentId)?{...state.active,studentId:member.studentId}:null}}
function mergeOwned<T extends{id:string;owner:string;ownerId?:string}>(current:T[],desired:T[],studentId:string):T[]{const owned=(row:T)=>row.owner==='local'&&row.ownerId===studentId;const next=new Map(desired.map(row=>[row.id,row]));const ids=new Set(current.map(row=>row.id));const kept=current.flatMap(row=>{if(!owned(row))return[row];const proposed=next.get(row.id);return proposed?[owned(proposed)?proposed:row]:[]});return[...kept,...desired.filter(row=>!ids.has(row.id)&&owned(row))]}
export function canManagePost(postId:string,studentId:string){const post=loadState(SHARED_BOARD_KEY).posts.find(p=>p.id===postId);return post?.owner==='local'&&post.ownerId===studentId}
export const localLibrary:LibraryRepository={
 async load(member){const key=memberStateKey(member.studentId);const legacy=localStorage.getItem(LEGACY_OWNER_KEY)===member.studentId&&!localStorage.getItem(key);let state=localStorage.getItem(key)?loadState(key):legacy?loadState():structuredClone(SEED);
  if(legacy){state.posts=state.posts.map(p=>p.owner==='local'&&!p.ownerId?{...p,ownerId:member.studentId}:p);state.guestbook=state.guestbook.map(g=>g.owner==='local'&&!g.ownerId?{...g,ownerId:member.studentId}:g)}
  if(localStorage.getItem(SHARED_BOARD_KEY)){const shared=loadState(SHARED_BOARD_KEY);state={...state,posts:shared.posts,guestbook:shared.guestbook}}
  state=ownState(state,member);await localLibrary.save(member.studentId,state);return state;
 },
 async save(studentId,state){const member=normalizeMemberInput({studentId,name:state.profile.name||'로컬 이용자',nickname:state.profile.nickname});const safe=ownState(state,member);const shared=loadState(SHARED_BOARD_KEY);safe.posts=mergeOwned(shared.posts,safe.posts,studentId);safe.guestbook=mergeOwned(shared.guestbook,safe.guestbook,studentId).sort((a,b)=>b.createdAt-a.createdAt);if(!persist(safe,memberStateKey(studentId)))throw new Error('개인 기록을저장하지 못했어요.');if(!persist({...structuredClone(SEED),posts:safe.posts,guestbook:safe.guestbook},SHARED_BOARD_KEY))throw new Error('게시판을 저장하지 못했어요.')}
};
// Replace these implementations with remote adapters; components depend on contracts above.
export const authRepository:AuthRepository=localMembers;
export const libraryRepository:LibraryRepository=localLibrary;
export type BookEdition={isbn:string;title:string;authors:string[];pageCount:number|null;heightMm:number|null;widthMm:number|null;thicknessMm:number|null;coverUrl:string|null;source:string;dimensionsVerified:boolean};
export interface BookCatalogProvider{search(query:string):Promise<BookEdition[]>;getEdition(isbn:string):Promise<BookEdition|null>}
