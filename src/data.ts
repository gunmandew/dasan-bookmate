import {DEFAULT_COAT,validCoatColor} from './kori-colors';
import {normalizeIsbn,httpsBookUrl} from './cohort-books';
import {validMemoPage} from './exchange';
import {validKoriId} from './kori';
import {normalizeGoalHours} from './marathon';
import {parseState,normalizeBookTitle,validPagesRead,type Session} from './core';
export type Post={visitorOwned?:boolean;revision?:number;publicNotice?:boolean;photoId?:string;photoDataUrl?:string;clearPhoto?:boolean;scope?:'library';bookIsbn?:string;bookCoverUrl?:string;id:string;cohortId?:string;author:string;owner:string;ownerId?:string;week:number;type:'notice'|'prompt'|'mission'|'reading'|'memo';title:string;body:string;createdAt:number;readingSessionId?:string;pageNumber?:number;quote?:string;bookTitle?:string;koriId?:string};
export type Guest={visitorOwned?:boolean;revision?:number;id:string;author:string;owner:string;ownerId?:string;body:string;createdAt:number};
export type State={version:1;profile:{nickname:string;color:string;koriId?:string;studentId?:string;name?:string};posts:Post[];guestbook:Guest[];sessions:Session[];active:Session|null;lastBookTitle?:string;marathonGoalHours?:number;currentCohortId?:string;memoReadPages?:Record<string,number>};
export const STORAGE_KEY='dasan-bookmate-local-v1';
export const SEED:State={version:1,profile:{nickname:'책숲지기',color:DEFAULT_COAT},sessions:[],active:null,posts:[],guestbook:[]};
function validPost(p:unknown):p is Post{if(!p||typeof p!=='object')return false;const v=p as Post;return typeof v.id==='string'&&typeof v.title==='string'&&typeof v.body==='string'&&typeof v.author==='string'&&typeof v.owner==='string'&&Number.isFinite(v.createdAt)&&Number.isInteger(v.week)&&v.week>=0&&v.week<=12&&['notice','prompt','mission','reading','memo'].includes(v.type)}
function validSession(s:unknown):s is Session{if(!s||typeof s!=='object')return false;const v=s as Session;return typeof v.id==='string'&&Number.isFinite(v.startedAt)&&v.startedAt>0&&(v.endedAt===null||Number.isFinite(v.endedAt))&&Number.isFinite(v.seconds)&&v.seconds>=0&&typeof v.day==='string'}
function cleanSession(s:Session):Session{return {...s,bookTitle:normalizeBookTitle(s.bookTitle),pagesRead:validPagesRead(s.pagesRead)?s.pagesRead:undefined,pageReached:validPagesRead(s.pageReached)?s.pageReached:undefined,lastSeenAt:Number.isFinite(s.lastSeenAt)?s.lastSeenAt:undefined}}
export function loadState(key=STORAGE_KEY):State{
 const fallback=()=>structuredClone(SEED);
 try{const d=parseState(localStorage.getItem(key));if(!d)return fallback();
 return {version:1,profile:{koriId:validKoriId(d.profile?.koriId)?d.profile.koriId:undefined,nickname:typeof d.profile?.nickname==='string'?d.profile.nickname.slice(0,30):'책숲지기',color:validCoatColor(d.profile?.color)?d.profile.color:DEFAULT_COAT},posts:d.posts.filter(validPost).filter((p:Post)=>p.owner!=='sample').map((p:Post)=>({...p,scope:p.type==='memo'&&p.scope==='library'?'library':undefined,bookIsbn:normalizeIsbn(p.bookIsbn),bookCoverUrl:httpsBookUrl(p.bookCoverUrl),pageNumber:validMemoPage(p.pageNumber)?p.pageNumber:undefined,quote:typeof p.quote==='string'?p.quote.slice(0,200):undefined,bookTitle:typeof p.bookTitle==='string'?p.bookTitle.slice(0,200):undefined,koriId:validKoriId(p.koriId)?p.koriId:undefined})),guestbook:d.guestbook.filter((g:Guest)=>g&&g.owner!=='sample'&&typeof g.id==='string'&&typeof g.author==='string'&&typeof g.owner==='string'&&typeof g.body==='string'&&Number.isFinite(g.createdAt)),sessions:d.sessions.filter(validSession).filter((s:Session)=>s.endedAt!==null).map(cleanSession),active:validSession(d.active)&&d.active.endedAt===null?cleanSession(d.active):null,lastBookTitle:normalizeBookTitle(d.lastBookTitle),marathonGoalHours:normalizeGoalHours(d.marathonGoalHours),memoReadPages:d.memoReadPages&&typeof d.memoReadPages==='object'?Object.fromEntries(Object.entries(d.memoReadPages).filter(([,v])=>validMemoPage(v)).map(([k,v])=>[k,Number(v)])):undefined,currentCohortId:typeof d.currentCohortId==='string'?d.currentCohortId:undefined};
 }catch{return fallback()}
}
export function persist(state:State,key=STORAGE_KEY){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}}
