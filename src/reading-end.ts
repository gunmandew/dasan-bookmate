import {finishSession,normalizeBookTitle} from './core';
import type {Post,State} from './data';
import {DEFAULT_COHORT_ID,canOperate,type OperatorState} from './operator';
import {postInputError,resolveBoardForm} from './board-form';
import {readingProgress} from './reading';
export type ReadingMemo={title?:string;body:string;pageNumber?:number;quote?:string};
export function finishReadingWithMemo(state:State,cutoff:number,input:{title:string;pageReached?:number;memo?:ReadingMemo},settings:OperatorState):State{
 const active=state.active;if(!active)throw new Error('진행 중인 독서가 없어요.');
 const bookTitle=normalizeBookTitle(input.title);const done=finishSession(active,cutoff,{bookTitle,...readingProgress(state.sessions,bookTitle??'',input.pageReached)});
 let posts=state.posts;
 if(input.memo){const studentId=state.profile.studentId||active.studentId;if(!studentId)throw new Error('로그인을 확인해 주세요.');const cohortId=active.cohortId||DEFAULT_COHORT_ID;const cohort=settings.cohorts.find(c=>c.id===cohortId);if(!cohort||(cohort.archived&&!canOperate(studentId)))throw new Error('이 기수에는 메모를 남길 수 없어요. 메모를 해제하면 독서 기록만 저장할 수 있어요.');
 const existing=posts.find(p=>p.readingSessionId===active.id&&p.ownerId===studentId);const form=resolveBoardForm(settings);const memo=input.memo;
 if(form.types.memo.title==='required'&&!memo.title?.trim())throw new Error(`${form.labels.title}을 입력해 주세요.`);
 const post:Post={id:existing?.id??`reading-memo-${active.id}`,readingSessionId:active.id,cohortId,owner:'local',ownerId:studentId,author:state.profile.nickname,koriId:state.profile.koriId,type:'memo',week:existing?.week??1,title:memo.title?.trim()||(memo.pageNumber?`${memo.pageNumber}쪽의 생각`:(bookTitle?`${bookTitle} 독서 메모`:'독서 메모')),body:memo.body.trim(),pageNumber:memo.pageNumber,quote:memo.quote?.trim()||undefined,bookTitle,createdAt:existing?.createdAt??cutoff};
 const error=postInputError(post,form);if(error)throw new Error(error);posts=existing?posts.map(p=>p.id===post.id?post:p):[post,...posts];
 }
 return{...state,posts,active:null,lastBookTitle:bookTitle||state.lastBookTitle,sessions:done?[done,...state.sessions.filter(s=>s.id!==done.id)]:state.sessions};
}
