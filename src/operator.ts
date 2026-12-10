import {remoteEnabled,remoteMember,remoteSettings,remoteOperator} from './remote';
import {normalizeIsbn,httpsBookUrl} from './cohort-books';
import {normalizeBoardForm,type BoardFormSettings} from './board-form';
import type {Post} from './data';
import {SITE} from './content';
export const LOCAL_ADMIN_ID='20250105',LOCAL_ADMIN_NAME='정서림',DEFAULT_COHORT_ID='cohort-default';
export type Cohort={id:string;title:string;bookTitle:string;bookAuthor?:string;bookIsbn?:string;bookCoverUrl?:string;bookSourceUrl?:string;requiredWeeks:number[];participantIds:string[];archived:boolean};
export type SiteSettings={title:string;menus:{board:string;marathon:string;guest:string;records:string;memos?:string};footer:string;descriptions:{board:string;guest:string;records:string;marathon:string}};
export type OperatorState={revision?:number;version:1;site:SiteSettings;cohorts:Cohort[];boardForm?:BoardFormSettings;defaultCohortId?:string};
export const OPERATOR_KEY='dasan-bookmate-operator-v1';
export function isOperator(id:string,name?:string){
 if(remoteEnabled())return remoteMember()?.studentId===id&&remoteMember()?.role==='operator';
 if(id!==LOCAL_ADMIN_ID)return false;
 if(name!==undefined)return name.trim()===LOCAL_ADMIN_NAME;
 try{return JSON.parse(localStorage.getItem('dasan-bookmate-members-v1')||'{}')[id]?.name===LOCAL_ADMIN_NAME}catch{return false}
}
export const canOperate=(id:string)=>isOperator(id)&&(remoteEnabled()||localStorage.getItem('dasan-bookmate-current-member-v1')===id);
export function assertOperator(id:string){if(!canOperate(id))throw new Error('운영자만 변경할 수 있어요.')}
export function postCohort(post:Pick<Post,'cohortId'>){return post.cohortId||DEFAULT_COHORT_ID}
function initialState():OperatorState{let participants:string[]=[];try{const posts=JSON.parse(localStorage.getItem('dasan-bookmate-board-v1')||'{}').posts||[];participants=[...new Set<string>(posts.filter((p:Post)=>p.owner==='local'&&['reading','mission'].includes(p.type)&&postCohort(p)===DEFAULT_COHORT_ID&&/^\d{3,12}$/.test(p.ownerId||'')).map((p:Post)=>p.ownerId!))]}catch{/* No legacy board. */}
 return{version:1,defaultCohortId:DEFAULT_COHORT_ID,boardForm:normalizeBoardForm(undefined),site:{title:SITE.title,menus:{...SITE.menus},footer:'WASD 이동 · E 살펴보기 / 앉기 · 우클릭 드래그 · 시점',descriptions:{board:'로컬 게시판',guest:'이 브라우저에 저장됩니다.',records:'독서 모드 실행 시간입니다.',marathon:'서울 시간 월요일부터 일요일까지 집계해요.'}},cohorts:[{id:DEFAULT_COHORT_ID,title:'독서클럽 1기',bookTitle:'',requiredWeeks:[1,2,3],participantIds:participants,archived:false}]};
}
function text(value:unknown,max:number,empty=false){if(typeof value!=='string'||value.length>max||(!empty&&!value.trim()))throw new Error('이름과 안내 문구의 길이를 확인해 주세요.');return value.trim()}
function normalized(input:OperatorState):OperatorState{
 const defaults=initialState();if(input.version!==1||!Array.isArray(input.cohorts)||!input.cohorts.length)throw new Error('기수가 하나 이상 필요해요.');
 if(['독서마라톤','독서 마라톤'].includes(input.site.menus.marathon))input={...input,site:{...input.site,menus:{...input.site.menus,marathon:'명예의 전당'}}};
 const cohorts=input.cohorts.map(c=>{const weeks=[...new Set(c.requiredWeeks)].sort((a,b)=>a-b);if(!weeks.length||weeks.some(n=>!Number.isInteger(n)||n<1||n>12))throw new Error('필수 주차는 1~12 사이에서 하나 이상 선택해 주세요.');const ids=[...new Set(c.participantIds.map(s=>s.normalize('NFKC').trim()))];if(ids.some(s=>!/^\d{3,12}$/.test(s)))throw new Error('참가 학번은 숫자 3~12자리로 입력해 주세요.');return{id:text(c.id,80),title:text(c.title,60),bookTitle:text(c.bookTitle,200,true),bookAuthor:typeof c.bookAuthor==='string'?c.bookAuthor.trim().slice(0,100):undefined,bookIsbn:normalizeIsbn(c.bookIsbn),bookCoverUrl:httpsBookUrl(c.bookCoverUrl),bookSourceUrl:httpsBookUrl(c.bookSourceUrl),requiredWeeks:weeks,participantIds:ids,archived:!!c.archived}});
 if(new Set(cohorts.map(c=>c.id)).size!==cohorts.length)throw new Error('기수 ID가 중복돼요.');if(!cohorts.some(c=>c.id===DEFAULT_COHORT_ID))throw new Error('기존 기록의 기본 기수는 보관해 주세요.');
 const menus={...defaults.site.menus},descriptions={...defaults.site.descriptions};for(const key of Object.keys(menus) as (keyof typeof menus)[])menus[key]=text(input.site.menus[key]??defaults.site.menus[key],24);for(const key of Object.keys(descriptions) as (keyof typeof descriptions)[])descriptions[key]=text(input.site.descriptions[key],500,true);
 return{version:1,defaultCohortId:(cohorts.find(c=>c.id===input.defaultCohortId&&!c.archived)??cohorts.find(c=>!c.archived)??cohorts[0]).id,boardForm:normalizeBoardForm(input.boardForm),site:{title:text(input.site.title,40),menus,footer:text(input.site.footer,240,true),descriptions},cohorts};
}
export function loadOperatorState():OperatorState{if(remoteEnabled())return remoteSettings()??initialState();try{const raw=localStorage.getItem(OPERATOR_KEY);return raw?normalized(JSON.parse(raw)):initialState()}catch{return initialState()}}
export interface OperatorRepository{load():Promise<OperatorState>;save(actorId:string,state:OperatorState):Promise<OperatorState>}
export const operatorRepository:OperatorRepository={async load(){return remoteEnabled()?remoteOperator.load():loadOperatorState()},async save(actor,state){if(remoteEnabled())return remoteOperator.save(actor,state);assertOperator(actor);const clean=normalized(state);localStorage.setItem(OPERATOR_KEY,JSON.stringify(clean));return clean}};
export async function joinCohort(studentId:string,cohortId:string){if(remoteEnabled())return remoteOperator.join(cohortId);if(!/^\d{3,12}$/.test(studentId)||localStorage.getItem('dasan-bookmate-current-member-v1')!==studentId)throw new Error('현재 로그인한 학번으로 참여해 주세요.');registerSubmission(studentId,cohortId);return loadOperatorState()}
export function registerSubmission(studentId:string,cohortId:string){if(isOperator(studentId))return;const state=loadOperatorState();const cohort=state.cohorts.find(c=>c.id===cohortId);if(!cohort||cohort.archived)throw new Error('현재 글을 남길 수 없는 기수예요.');if(!cohort.participantIds.includes(studentId)){cohort.participantIds.push(studentId);localStorage.setItem(OPERATOR_KEY,JSON.stringify(state))}}
export function evaluateCompletion(cohort:Cohort,posts:Post[],studentId:string){const eligible=posts.filter(p=>postCohort(p)===cohort.id&&p.owner==='local'&&p.ownerId===studentId&&p.body.trim());const weeks=cohort.requiredWeeks.map(week=>({week,reading:eligible.some(p=>p.week===week&&p.type==='reading'),mission:eligible.some(p=>p.week===week&&p.type==='mission')}));const submitted=weeks.reduce((n,w)=>n+Number(w.reading)+Number(w.mission),0),total=weeks.length*2;return{complete:cohort.participantIds.includes(studentId)&&total>0&&submitted===total,submitted,total,weeks}}
