import {normalizeIsbn,httpsBookUrl} from './cohort-books';
import {validMemoPage} from './exchange';
import {validKoriId} from './kori';
import {normalizeGoalHours} from './marathon';
import {parseState,normalizeBookTitle,validPagesRead,type Session} from './core';
export type Post={scope?:'library';bookIsbn?:string;bookCoverUrl?:string;id:string;cohortId?:string;author:string;owner:string;ownerId?:string;week:number;type:'notice'|'prompt'|'mission'|'reading'|'memo';title:string;body:string;createdAt:number;readingSessionId?:string;pageNumber?:number;quote?:string;bookTitle?:string;koriId?:string};
export type Guest={id:string;author:string;owner:string;ownerId?:string;body:string;createdAt:number};
export type State={version:1;profile:{nickname:string;color:string;koriId?:string;studentId?:string;name?:string};posts:Post[];guestbook:Guest[];sessions:Session[];active:Session|null;lastBookTitle?:string;marathonGoalHours?:number;currentCohortId?:string;memoReadPages?:Record<string,number>};
export const STORAGE_KEY='dasan-bookmate-local-v1';
const sampleTime=Date.UTC(2026,11,4,0);
export const SEED:State={version:1,profile:{nickname:'책숲지기',color:'#344d81'},sessions:[],active:null,posts:[
 {id:'notice',owner:'sample',author:'다산 사서 · 예시',week:0,type:'notice',title:'우리의 속도로, 함께 읽어요',body:'다산의 서재에 오신 것을 환영합니다. 마음에 드는 자리에 앉아 책을 펼쳐 보세요.\n\n이 공간은 Phase 0 로컬 프로토타입입니다. 게시글은 익명의 합성 예시이며, 여러분이 남긴 글과 독서 기록은 이 브라우저에만 저장됩니다. 실제 개인정보를 입력하지 마세요.',createdAt:sampleTime},
 {id:'mission1',owner:'sample',author:'다산 사서 · 예시',week:1,type:'mission',title:'첫 번째 책갈피, 나를 멈춰 세운 문장',body:'이번 주 읽은 책에서 오래 머무르고 싶은 문장 하나를 골라 보세요. 그 문장이 지금의 나에게 어떤 말을 건네고 있나요? 자유롭게 기록해 주세요.',createdAt:sampleTime},
 {id:'reading1',owner:'sample',author:'느린산책 · 예시',week:1,type:'reading',title:'조금 느리게 읽어도 괜찮아서',body:'오늘은 창가에 앉아 책을 읽었습니다. 열 장 남짓 읽었지만, 마음에 남는 문장을 여러 번 되짚었어요. 속도보다 머무는 시간이 소중한 하루였습니다.',createdAt:sampleTime+3600000},
 {id:'mission2',owner:'sample',author:'다산 사서 · 예시',week:2,type:'mission',title:'책 속의 장면을 일상으로 가져온다면',body:'책 속에서 만난 생각을 오늘의 일상에 연결해 보세요. 작은 발견도 좋습니다.',createdAt:sampleTime},
 {id:'mission3',owner:'sample',author:'다산 사서 · 예시',week:3,type:'mission',title:'책을 덮은 뒤에도 남는 것',body:'독서 전과 후, 나에게 달라진 것이 있다면 무엇인가요? 함께 읽은 시간을 돌아보아요.',createdAt:sampleTime}
],guestbook:[{id:'guest1',owner:'sample',author:'초록책갈피 · 예시',body:'나란히 조용히 읽는 이 시간이 참 좋아요. 오늘도 반가워요.',createdAt:sampleTime}]};
function validPost(p:unknown):p is Post{if(!p||typeof p!=='object')return false;const v=p as Post;return typeof v.id==='string'&&typeof v.title==='string'&&typeof v.body==='string'&&typeof v.author==='string'&&typeof v.owner==='string'&&Number.isFinite(v.createdAt)&&Number.isInteger(v.week)&&v.week>=0&&v.week<=12&&['notice','prompt','mission','reading','memo'].includes(v.type)}
function validSession(s:unknown):s is Session{if(!s||typeof s!=='object')return false;const v=s as Session;return typeof v.id==='string'&&Number.isFinite(v.startedAt)&&v.startedAt>0&&(v.endedAt===null||Number.isFinite(v.endedAt))&&Number.isFinite(v.seconds)&&v.seconds>=0&&typeof v.day==='string'}
function cleanSession(s:Session):Session{return {...s,bookTitle:normalizeBookTitle(s.bookTitle),pagesRead:validPagesRead(s.pagesRead)?s.pagesRead:undefined,pageReached:validPagesRead(s.pageReached)?s.pageReached:undefined,lastSeenAt:Number.isFinite(s.lastSeenAt)?s.lastSeenAt:undefined}}
export function loadState(key=STORAGE_KEY):State{
 const fallback=()=>structuredClone(SEED);
 try{const d=parseState(localStorage.getItem(key));if(!d)return fallback();
 return {version:1,profile:{koriId:validKoriId(d.profile?.koriId)?d.profile.koriId:undefined,nickname:typeof d.profile?.nickname==='string'?d.profile.nickname.slice(0,30):'책숲지기',color:['#344d81','#7c3545','#42624e'].includes(d.profile?.color)?d.profile.color:'#344d81'},posts:d.posts.filter(validPost).map((p:Post)=>({...p,scope:p.type==='memo'&&p.scope==='library'?'library':undefined,bookIsbn:normalizeIsbn(p.bookIsbn),bookCoverUrl:httpsBookUrl(p.bookCoverUrl),pageNumber:validMemoPage(p.pageNumber)?p.pageNumber:undefined,quote:typeof p.quote==='string'?p.quote.slice(0,200):undefined,bookTitle:typeof p.bookTitle==='string'?p.bookTitle.slice(0,200):undefined,koriId:validKoriId(p.koriId)?p.koriId:undefined})),guestbook:d.guestbook.filter((g:Guest)=>g&&typeof g.id==='string'&&typeof g.author==='string'&&typeof g.owner==='string'&&typeof g.body==='string'&&Number.isFinite(g.createdAt)),sessions:d.sessions.filter(validSession).filter((s:Session)=>s.endedAt!==null).map(cleanSession),active:validSession(d.active)&&d.active.endedAt===null?cleanSession(d.active):null,lastBookTitle:normalizeBookTitle(d.lastBookTitle),marathonGoalHours:normalizeGoalHours(d.marathonGoalHours),memoReadPages:d.memoReadPages&&typeof d.memoReadPages==='object'?Object.fromEntries(Object.entries(d.memoReadPages).filter(([,v])=>validMemoPage(v)).map(([k,v])=>[k,Number(v)])):undefined,currentCohortId:typeof d.currentCohortId==='string'?d.currentCohortId:undefined};
 }catch{return fallback()}
}
export function persist(state:State,key=STORAGE_KEY){try{localStorage.setItem(key,JSON.stringify(state));return true}catch{return false}}
